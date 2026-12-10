import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Clapperboard, Crown, Loader2, Lock, Sparkles, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { producerStudioFn, generateCharacterCardFn } from '@/lib/producer-studio.functions';
import { CHARACTER_CARD_COST } from '@/lib/producer-studio';
import { STYLES } from '@/lib/visual-ladder';
import { useFsUi } from './FsUiContext';
import { useWallet } from '@/lib/use-wallet';
import { FilmCrew } from './FilmCrew';

export function ProducerStudio({ target, compact = false }: { target: { storyId: string } | { branchId: string }; compact?: boolean }) {
 const [open, setOpen] = useState(false);
 const [style, setStyle] = useState<(typeof STYLES)[number]>(STYLES[0]);
 const { user, openSignIn, openStore } = useFsUi();
 const { balance } = useWallet();
 const load = useServerFn(producerStudioFn);
 const generate = useServerFn(generateCharacterCardFn);
 const qc = useQueryClient();
 const studio = useQuery({ queryKey: ['producer-studio', target, user?.id], queryFn: () => load({ data: target }), enabled: open && !!user, refetchInterval: open ? 30_000 : false });
 const make = useMutation({ mutationFn: (name: string) => {
  if (!studio.data?.storyId) throw new Error('Story unavailable');
  return generate({ data: { storyId: studio.data.storyId, name, style } });
 }, onSuccess: () => { toast.success('Character card locked'); void qc.invalidateQueries({ queryKey: ['producer-studio'] }); void qc.invalidateQueries({ queryKey: ['wallet'] }); }, onError: e => toast.error(e.message) });
 return <>
  {compact ? <button type="button" onClick={() => user ? setOpen(true) : openSignIn()} className="flex items-center gap-1 px-2 py-1 rounded-full text-[10px] lowercase ring-1 ring-foreground/10 text-foreground/55 hover:ring-foreground/25 hover:text-foreground/80 transition-colors"><Clapperboard className="size-3" />producer studio</button> : <Button variant="outline" size="sm" className="gap-2" onClick={() => user ? setOpen(true) : openSignIn()}><Clapperboard className="size-4" />Producer Studio</Button>}
  <Dialog open={open} onOpenChange={value => { if (!make.isPending) setOpen(value); }}>
   <DialogContent className="max-w-xl max-h-[90dvh] overflow-y-auto">
    <DialogHeader><DialogTitle className="font-serif text-2xl">Producer Studio</DialogTitle><DialogDescription>One story. A shared cast. Your production.</DialogDescription></DialogHeader>
    {studio.isLoading && <p role="status" className="flex gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" />Opening studio…</p>}
    {studio.isError && <div role="alert"><p>Could not open this studio.</p><Button variant="outline" onClick={() => void studio.refetch()}>Retry</Button></div>}
    {studio.data && !studio.data.isPro && <div className="space-y-4 py-6"><Crown className="size-8 text-accent" /><h3 className="font-serif text-xl">Become a Producer with Pro</h3><p className="text-sm text-muted-foreground">Create character cards, panels and videos with stars. Join other producers on any canon drop.</p><Button onClick={openStore}>Get Pro</Button></div>}
    {studio.data?.isPro && <>
     <div className="flex justify-between gap-3 text-xs text-muted-foreground"><span className="flex items-center gap-1"><Crown className="size-3 text-accent" />Pro Producer</span><span>{balance.toLocaleString()} ★</span></div>
     <p className="text-sm text-muted-foreground">Lock a portrait for each character. Co-producers share these references for future scenes.</p>
     {studio.data.cards.length === 0 && <div className="flex flex-wrap gap-2" role="group" aria-label="Character card style">{STYLES.map(s => <Button key={s} variant={style === s ? 'default' : 'outline'} size="sm" aria-pressed={style === s} onClick={() => setStyle(s)}>{s}</Button>)}</div>}
     {make.isPending ? <div role="status"><FilmCrew /><p className="text-center text-sm text-muted-foreground">Creating {make.variables}’s character card…</p></div> : <div className="grid grid-cols-2 gap-3">
      {studio.data.cast.map(member => {
       const card = studio.data.cards.find(c => c.name === member.name);
       return <article key={member.name} className="rounded-lg border border-border overflow-hidden">
        <div className="aspect-[3/4] bg-muted flex items-center justify-center">{card?.portraitUrl ? <img src={card.portraitUrl} alt={`${member.name} character reference`} className="w-full h-full object-cover" /> : <UserRound className="size-10 text-muted-foreground" />}</div>
        <div className="p-3 space-y-2"><h3 className="font-serif text-lg break-words">{member.name}</h3><p className="text-xs text-muted-foreground">{member.anchor}</p>
         {card ? <p className="flex items-center gap-1 text-xs text-muted-foreground"><Lock className="size-3" />{card.status === 'ready' ? 'Locked reference' : 'In production'}</p> : <Button variant="outline" className="w-full h-auto whitespace-normal text-xs gap-1 py-2" disabled={balance < CHARACTER_CARD_COST} onClick={() => make.mutate(member.name)}><Sparkles className="size-3 shrink-0" />Generate card · {CHARACTER_CARD_COST}★</Button>}
         {card?.producer && <p className="text-xs text-muted-foreground break-words">Card by {card.producer}</p>}
        </div>
       </article>;
      })}
     </div>}
     {studio.data.cast.length === 0 && <p className="text-sm text-muted-foreground">No characters were detected for this story. You can still produce its canon drops.</p>}
     <p className="border-t border-border pt-3 text-xs text-muted-foreground">Video unlocks: 9★ producer · 3★ drop author · 8★ platform. Panel unlocks: 1★ producer · 1★ platform.</p>
    </>}
    <Button variant="outline" disabled={make.isPending} onClick={() => setOpen(false)}>Done</Button>
   </DialogContent>
  </Dialog>
 </>;
}
