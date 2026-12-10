import type { CastMember } from './cast';
import type { VisualStyle } from './visual-ladder';
export const CHARACTER_CARD_COST = 50;
export type CharacterCard = { id: string; name: string; anchor: string; style: VisualStyle; portraitUrl: string | null; producer: string | null; status: string };
export function characterCardPrompt(title: string, member: CastMember, style: VisualStyle) {
  return `Create a single character reference portrait for "${title}". Character: ${member.name}. Appearance: ${member.anchor || 'derive a distinctive, consistent appearance suited to the story'}. Art style: ${style}. Clear face, three-quarter portrait, signature wardrobe visible, simple neutral background, no text or labels, general audience. This portrait will be the locked appearance reference for later scenes.`;
}
export function applyCharacterCards(cast: CastMember[], cards: { character_name: string; anchor: string; status: string }[]) {
  return cast.map(member => ({ ...member, anchor: cards.find(c => c.status === 'ready' && c.character_name.toLowerCase() === member.name.toLowerCase())?.anchor ?? member.anchor }));
}
