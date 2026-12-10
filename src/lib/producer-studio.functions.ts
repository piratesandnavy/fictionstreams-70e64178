import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { STYLES } from './visual-ladder';
const target = z.object({ storyId: z.string().min(1).max(200).optional(), branchId: z.string().min(1).max(200).optional() }).refine(d => !!d.storyId !== !!d.branchId);
export const producerStudioFn = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).validator(d => target.parse(d)).handler(async ({ data, context }) => {
  let storyId = data.storyId;
  if (data.branchId) {
    const { data: branch } = await context.supabase.from('branches').select('story_id,is_canon').eq('id', data.branchId).maybeSingle();
    if (!branch?.is_canon) throw new Error('Canon drop unavailable');
    storyId = branch.story_id;
  }
  if (!storyId) throw new Error('Story unavailable');
  const { data: story } = await context.supabase.from('stories').select('id').eq('id', storyId).is('archived_at', null).maybeSingle();
  if (!story) throw new Error('Story unavailable');
  const { studioData } = await import('./producer-studio.server');
  return { ...(await studioData(context.userId, storyId)), storyId };
});
export const generateCharacterCardFn = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).validator(d => z.object({ storyId: z.string().min(1).max(200), name: z.string().min(1).max(40), style: z.enum(STYLES) }).parse(d)).handler(async ({ data, context }) => {
  const { data: story } = await context.supabase.from('stories').select('id').eq('id', data.storyId).is('archived_at', null).maybeSingle();
  if (!story) throw new Error('Story unavailable');
  const { generateCharacterCard } = await import('./producer-studio.server');
  return generateCharacterCard(context.userId, data.storyId, data.name, data.style);
});
