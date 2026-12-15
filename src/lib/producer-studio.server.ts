import { generateImage } from '@lovable.dev/ai-gateway';
import { supabaseAdmin } from '@/integrations/supabase/client.server';
import { normalizeCast } from './cast';
import { CHARACTER_CARD_COST, characterCardPrompt, producerRank } from './producer-studio';
import { DEFAULT_ART_STYLE, isArtStyle, resolveCharacterCardStyle, type ArtStyleId, type VisualStyle } from './art-styles';
import { loadVisualAccess } from './visual-access.server';
import { assertArtStyleAccess } from './art-style-access.server';
import { canEditStoryCast } from './security-guards';

/** Whether this account is the story's creator or an invited co-author/editor. */
export async function isCastEditor(userId: string, storyId: string) {
  const [{ data: story }, { data: collab }] = await Promise.all([
    supabaseAdmin.from('stories').select('author_id').eq('id', storyId).is('archived_at', null).maybeSingle(),
    supabaseAdmin.from('story_collaborators').select('role').eq('story_id', storyId).eq('user_id', userId).maybeSingle(),
  ]);
  return !!story && canEditStoryCast(userId, story.author_id, collab?.role);
}

export async function studioData(userId: string, storyId: string) {
  const [{ data: story, error }, { data: rows, error: cardsError }, access, { count }, canEditCast] = await Promise.all([
    supabaseAdmin.from('stories').select('story_cast,cover_style').eq('id', storyId).is('archived_at', null).maybeSingle(),
    supabaseAdmin.from('character_cards').select('id,character_name,anchor,style,media_path,status,profiles:producer_id(handle)').eq('story_id', storyId).order('created_at').limit(6),
    loadVisualAccess(userId),
    supabaseAdmin.from('drop_visuals').select('id', { count: 'exact', head: true }).eq('producer_id', userId).eq('kind', 'video').eq('status', 'ready'),
    isCastEditor(userId, storyId),
  ]);
  if (error || cardsError || !story) throw new Error('Story unavailable');
  const cards = await Promise.all((rows ?? []).map(async r => {
    const signed = r.status === 'ready' && r.media_path ? await supabaseAdmin.storage.from('drop-visuals').createSignedUrl(r.media_path, 60) : null;
    return { id: r.id, name: r.character_name, anchor: r.anchor, style: r.style as VisualStyle, status: r.status, portraitUrl: signed?.data?.signedUrl ?? null, producer: r.profiles?.handle ?? null };
  }));
  const storyStyle = isArtStyle(story.cover_style) ? story.cover_style : DEFAULT_ART_STYLE;
  const activeStyle = resolveCharacterCardStyle({ coverStyle: storyStyle, chosenStyle: storyStyle, existingStyles: rows ?? [], isPro: access.isPro });
  return { rank: producerRank(count ?? 0), cast: normalizeCast(story.story_cast), cards, isPro: access.isPro, storyStyle, activeStyle, canEditCast };
}

export async function generateCharacterCard(userId: string, storyId: string, name: string, chosenStyle: ArtStyleId) {
  const [{ data: story }, access] = await Promise.all([
    supabaseAdmin.from('stories').select('title,story_cast,cover_style').eq('id', storyId).is('archived_at', null).maybeSingle(),
    loadVisualAccess(userId),
  ]);
  const member = normalizeCast(story?.story_cast).find(m => m.name.toLowerCase() === name.toLowerCase());
  if (!story || !member) throw new Error('Choose a character from the saved story cast');
  const { data: existing } = await supabaseAdmin.from('character_cards').select('id,status,style').eq('story_id', storyId).order('created_at').limit(6);
  const style = resolveCharacterCardStyle({ coverStyle: story.cover_style, chosenStyle, existingStyles: existing ?? [], isPro: access.isPro });
  if (isArtStyle(style)) await assertArtStyleAccess(userId, style);
  const { data: wallet } = await supabaseAdmin.from('wallet_balances').select('available').eq('user_id', userId).maybeSingle();
  if (Number(wallet?.available ?? 0) < CHARACTER_CARD_COST) throw new Error('A character card costs 50 stars');
  const { data: card, error } = await supabaseAdmin.from('character_cards').insert({ story_id: storyId, character_name: member.name, anchor: member.anchor, style, producer_id: userId, cost: CHARACTER_CARD_COST }).select('id').single();
  if (error || !card) throw new Error('This character already has a card or is being produced');
  try {
    const result = await generateImage({ model: 'openai/gpt-image-2.5-sunburst', prompt: characterCardPrompt(story.title, member, style), size: '1024x1536', n: 1 });
    const b64 = result.data?.[0]?.b64_json;
    if (!b64) throw new Error('The portrait could not be drawn');
    const path = `characters/${card.id}.png`;
    const { error: uploadError } = await supabaseAdmin.storage.from('drop-visuals').upload(path, Uint8Array.from(atob(b64), c => c.charCodeAt(0)), { contentType: 'image/png' });
    if (uploadError) throw new Error('The portrait could not be saved');
    const { error: paymentError } = await supabaseAdmin.rpc('finish_character_card', { _card_id: card.id, _user_id: userId, _media_path: path });
    if (paymentError) { await supabaseAdmin.storage.from('drop-visuals').remove([path]); throw new Error('Could not finish the card. Check your stars.'); }
    return { ok: true };
  } catch (error) {
    await supabaseAdmin.from('character_cards').delete().eq('id', card.id).eq('status', 'generating');
    console.error('Character card failed', error);
    throw new Error('Character card could not be completed. No stars were charged.');
  }
}

export async function redesignCharacterCard(userId: string, storyId: string, cardId: string) {
  const { data: card } = await supabaseAdmin.from('character_cards').select('id,story_id,character_name,anchor,style,media_path,status,cost').eq('id', cardId).eq('story_id', storyId).maybeSingle();
  if (!card || card.status !== 'ready' || !card.media_path) throw new Error('Character card unavailable');
  if (isArtStyle(card.style)) await assertArtStyleAccess(userId, card.style);
  const { data: story } = await supabaseAdmin.from('stories').select('title,story_cast').eq('id', card.story_id).is('archived_at', null).maybeSingle();
  const member = normalizeCast(story?.story_cast).find(m => m.name.toLowerCase() === card.character_name.toLowerCase());
  if (!story || !member) throw new Error('Choose a character from the saved story cast');
  const { data: wallet } = await supabaseAdmin.from('wallet_balances').select('available').eq('user_id', userId).maybeSingle();
  if (Number(wallet?.available ?? 0) < CHARACTER_CARD_COST) throw new Error('A character card redesign costs 50 stars');

  const previousPath = card.media_path;
  let newPath: string | null = null;
  let paymentAttempted = false;
  try {
    const lockedMember = { name: card.character_name, anchor: card.anchor };
    const result = await generateImage({ model: 'openai/gpt-image-2.5-sunburst', prompt: characterCardPrompt(story.title, lockedMember, card.style as VisualStyle), size: '1024x1536', n: 1 });
    const b64 = result.data?.[0]?.b64_json;
    if (!b64) throw new Error('The portrait could not be drawn');
    newPath = `characters/${card.id}-${crypto.randomUUID()}.png`;
    const { error: uploadError } = await supabaseAdmin.storage.from('drop-visuals').upload(newPath, Uint8Array.from(atob(b64), c => c.charCodeAt(0)), { contentType: 'image/png' });
    if (uploadError) throw new Error('The portrait could not be saved');
    paymentAttempted = true;
    const { data: replacedPath, error: paymentError } = await supabaseAdmin.rpc('redesign_character_card', { _card_id: card.id, _user_id: userId, _media_path: newPath, _expected_media_path: previousPath });
    if (paymentError) throw paymentError;
    if (replacedPath && replacedPath !== newPath) {
      const { error: cleanupError } = await supabaseAdmin.storage.from('drop-visuals').remove([replacedPath]);
      if (cleanupError) console.error('Previous character portrait cleanup failed', cleanupError.message);
    }
    newPath = null;
    return { ok: true };
  } catch (error) {
    if (paymentAttempted && newPath) {
      const { data: latest } = await supabaseAdmin.from('character_cards').select('media_path').eq('id', card.id).maybeSingle();
      if (latest?.media_path === newPath) {
        const { error: cleanupError } = await supabaseAdmin.storage.from('drop-visuals').remove([previousPath]);
        if (cleanupError) console.error('Previous character portrait cleanup failed', cleanupError.message);
        return { ok: true };
      }
      const confirmedRollback = typeof error === 'object' && error !== null && 'code' in error && error.code === 'P0001';
      if (confirmedRollback) {
        await supabaseAdmin.storage.from('drop-visuals').remove([newPath]);
        console.error('Character card redesign rejected', error);
        throw new Error('Character card could not be redesigned. The previous portrait is unchanged and no stars were charged.');
      }
      console.error('Character card redesign outcome uncertain', error);
      throw new Error('The redesign could not be confirmed. Check the card and your stars before retrying.');
    }
    if (newPath) await supabaseAdmin.storage.from('drop-visuals').remove([newPath]);
    console.error('Character card redesign failed', error);
    throw new Error('Character card could not be redesigned. The previous portrait is unchanged and no stars were charged.');
  }
}

/** Append characters to the saved story cast (creator and invited writers only); normalizeCast dedupes and caps at CAST_MAX. */
export async function addToStoryCast(userId: string, storyId: string, members: { name: string; anchor: string }[]) {
  if (!(await isCastEditor(userId, storyId))) throw new Error("Only the story's writers can change its cast");
  const { data: story } = await supabaseAdmin.from('stories').select('story_cast').eq('id', storyId).is('archived_at', null).maybeSingle();
  if (!story) throw new Error('Story unavailable');
  const before = normalizeCast(story.story_cast);
  const next = normalizeCast([...before, ...members]);
  if (next.length === before.length) return { added: 0 };
  const { error } = await supabaseAdmin.from('stories').update({ story_cast: next }).eq('id', storyId);
  if (error) throw new Error('Could not save the cast');
  return { added: next.length - before.length };
}

export async function canonDropText(storyId: string) {
  const { data } = await supabaseAdmin.from('branches').select('text').eq('story_id', storyId).eq('is_canon', true).order('created_at').limit(40);
  return (data ?? []).map(r => r.text).join('\n\n').slice(0, 8000);
}
