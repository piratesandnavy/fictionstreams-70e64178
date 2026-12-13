import type { CastMember } from './cast';
import { artStyleDirective, type VisualStyle } from './art-styles';
export const CHARACTER_CARD_COST = 50;
export type CharacterCard = { id: string; name: string; anchor: string; style: VisualStyle; portraitUrl: string | null; producer: string | null; status: string };

export function producerRank(videoCount: number) {
 const count = Math.max(0, Math.floor(videoCount));
 if (count >= 10) return { title: 'Executive Producer', tagline: 'The final cut is yours. You have earned the crown.', executive: true };
 if (count >= 6) return { title: 'Producer', tagline: 'A proven eye for the screen. Executive Producer awaits at 10 videos.', executive: false };
 if (count >= 3) return { title: 'Associate Producer', tagline: 'Your name is moving up the call sheet. Producer awaits at 6 videos.', executive: false };
 if (count >= 1) return { title: 'Junior Producer', tagline: 'On the call sheet at last. Associate Producer awaits at 3 videos.', executive: false };
 return { title: 'Production Assistant', tagline: 'Fetching scripts and iced coffees. Produce your first video to get on the call sheet.', executive: false };
}

export function characterCardPrompt(title: string, member: CastMember, style: VisualStyle) {
  return `Create a single character reference portrait for "${title}". Character: ${member.name}. Appearance: ${member.anchor || 'derive a distinctive, consistent appearance suited to the story'}. Art style: ${artStyleDirective(style)}. Clear face, three-quarter portrait, signature wardrobe visible, simple neutral background, no text or labels, general audience. This portrait will be the locked appearance reference for later scenes.`;
}
export function applyCharacterCards(cast: CastMember[], cards: { character_name: string; anchor: string; status: string }[]) {
  return cast.map(member => ({ ...member, anchor: cards.find(c => c.status === 'ready' && c.character_name.toLowerCase() === member.name.toLowerCase())?.anchor ?? member.anchor }));
}
