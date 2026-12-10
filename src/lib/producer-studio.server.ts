import { generateImage } from '@lovable.dev/ai-gateway';
import { supabaseAdmin } from '@/integrations/supabase/client.server';
import { normalizeCast } from './cast';
import { loadVisualAccess } from './visual-access.server';
import { CHARACTER_CARD_COST, characterCardPrompt, type CharacterCard } from './producer-studio';
import { type VisualStyle } from './visual-ladder';

export async function studioData(userId: string, storyId: string) {
  const access = await loadVisualAccess(userId);
  if (!access.isPro) return { isPro: false, cast: [], cards: [] as CharacterCard[] };
  const [{ data: story, error }, { data: rows, error: cardsError }] = await Promise.all([
    supabaseAdmin.from('stories').select('story_cast').eq('id', storyId).is('archived_at', null).maybeSingle(),
    supabaseAdmin.from('character_cards').select('id,character_name,anchor,style,media_path,status,profiles:producer_id(handle)').eq('story_id', storyId).order('created_at').limit(6),
  ]);
  if (error || cardsError || !story) throw new Error('Story unavailable');
  const cards = await Promise.all((rows ?? []).map(async r => {
    const signed = r.status === 'ready' && r.media_path ? await supabaseAdmin.storage.from('drop-visuals').createSignedUrl(r.media_path, Math.max(1, Math.min(60, Math.floor(((access.proUntil ?? Date.now()) - Date.now()) / 1000)))) : null;
    return { id: r.id, name: r.character_name, anchor: r.anchor, style: r.style as VisualStyle, status: r.status, portraitUrl: signed?.data?.signedUrl ?? null, producer: r.profiles?.handle ?? null };
  }));
  return { isPro: true, cast: normalizeCast(story.story_cast), cards };
}

export async function generateCharacterCard(userId: string, storyId: string, name: string, chosenStyle: VisualStyle) {
  if (!(await loadVisualAccess(userId)).isPro) throw new Error('Pro is required to produce character cards');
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
    if (paymentError) { await supabaseAdmin.storage.from('drop-visuals').remove([path]); throw new Error('Could not finish the card. Check your stars and Pro access.'); }
    return { ok: true };
  } catch (error) {
    await supabaseAdmin.from('character_cards').delete().eq('id', card.id).eq('status', 'generating');
    console.error('Character card failed', error);
    throw new Error('Character card could not be completed. No stars were charged.');
  }
}
