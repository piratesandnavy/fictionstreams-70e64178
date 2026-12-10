import { generateImage } from '@lovable.dev/ai-gateway';
import { supabaseAdmin } from '@/integrations/supabase/client.server';
import { normalizeCast } from './cast';
import { CHARACTER_CARD_COST, characterCardPrompt, type CharacterCard } from './producer-studio';
import { type VisualStyle } from './visual-ladder';

export async function studioData(userId: string, storyId: string) {
  const [{ data: story, error }, { data: rows, error: cardsError }] = await Promise.all([
    supabaseAdmin.from('stories').select('story_cast').eq('id', storyId).is('archived_at', null).maybeSingle(),
    supabaseAdmin.from('character_cards').select('id,character_name,anchor,style,media_path,status,profiles:producer_id(handle)').eq('story_id', storyId).order('created_at').limit(6),
  ]);
  if (error || cardsError || !story) throw new Error('Story unavailable');
  const cards = await Promise.all((rows ?? []).map(async r => {
    const signed = r.status === 'ready' && r.media_path ? await supabaseAdmin.storage.from('drop-visuals').createSignedUrl(r.media_path, 60) : null;
    return { id: r.id, name: r.character_name, anchor: r.anchor, style: r.style as VisualStyle, status: r.status, portraitUrl: signed?.data?.signedUrl ?? null, producer: r.profiles?.handle ?? null };
  }));
  const { count } = await supabaseAdmin.from('drop_visuals').select('id', { count: 'exact', head: true }).eq('producer_id', userId).eq('kind', 'video').eq('status', 'ready');
  return { isProducer: (count ?? 0) > 0, cast: normalizeCast(story.story_cast), cards };
}

export async function generateCharacterCard(userId: string, storyId: string, name: string, chosenStyle: VisualStyle) {
  const { data: story } = await supabaseAdmin.from('stories').select('title,story_cast').eq('id', storyId).is('archived_at', null).maybeSingle();
  const member = normalizeCast(story?.story_cast).find(m => m.name.toLowerCase() === name.toLowerCase());
  if (!story || !member) throw new Error('Choose a character from the saved story cast');
  const { data: existing } = await supabaseAdmin.from('character_cards').select('id,status,style').eq('story_id', storyId).order('created_at').limit(6);
  const prior = existing?.find(c => c.status !== 'failed');
  const style = (prior?.style ?? chosenStyle) as VisualStyle;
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

/** Append characters to the saved story cast; normalizeCast dedupes and caps at CAST_MAX. */
export async function addToStoryCast(storyId: string, members: { name: string; anchor: string }[]) {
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
