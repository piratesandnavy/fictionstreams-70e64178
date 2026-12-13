import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Clapperboard, Crown, Loader2, Lock, Plus, RefreshCw, ScanSearch, Sparkles, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { producerStudioFn, generateCharacterCardFn, redesignCharacterCardFn, addCastMemberFn, scanCastFn } from '@/lib/producer-studio.functions';
import { CHARACTER_CARD_COST } from '@/lib/producer-studio';
import { STYLES } from '@/lib/visual-ladder';
import { CAST_MAX, CAST_NAME_MAX, CAST_ANCHOR_MAX } from '@/lib/cast';
import { useFsUi } from './FsUiContext';
import { useWallet } from '@/lib/use-wallet';
import { FilmCrew } from './FilmCrew';

export function ProducerStudio({ target, compact = false, label = "Producer Studio" }: { target: { storyId: string } | { branchId: string }; compact?: boolean; label?: string }) {
 const [open, setOpen] = useState(false);
 const [style, setStyle] = useState<(typeof STYLES)[number]>(STYLES[0]);
 const { user, openSignIn, openStore } = useFsUi();
 const { balance } = useWallet();
 const load = useServerFn(producerStudioFn);
 const generate = useServerFn(generateCharacterCardFn);
 const redesign = useServerFn(redesignCharacterCardFn);
 const qc = useQueryClient();
 const addFn = useServerFn(addCastMemberFn);
 const scanFn = useServerFn(scanCastFn);
 const [adding, setAdding] = useState(false);
 const [newName, setNewName] = useState('');
 const [newAnchor, setNewAnchor] = useState('');
 const [preview, setPreview] = useState<{ url: string; name: string } | null>(null);
 const refresh = () => void qc.invalidateQueries({ queryKey: ['producer-studio'] });
 const add = useMutation({ mutationFn: () => {
  if (!studio.data?.storyId) throw new Error('Story unavailable');
  return addFn({ data: { storyId: studio.data.storyId, name: newName, anchor: newAnchor } });
 }, onSuccess: () => { setAdding(false); setNewName(''); setNewAnchor(''); toast.success('Character added'); refresh(); }, onError: e => toast.error(e.message) });
 const scan = useMutation({ mutationFn: () => {
  if (!studio.data?.storyId) throw new Error('Story unavailable');
  return scanFn({ data: { storyId: studio.data.storyId } });
 }, onSuccess: r => { toast.success(r.added ? `Found ${r.added} new character${r.added === 1 ? '' : 's'}` : 'No new characters found'); refresh(); }, onError: e => toast.error(e.message) });
 const studio = useQuery({ queryKey: ['producer-studio', target, user?.id], queryFn: () => load({ data: target }), enabled: open && !!user, refetchInterval: open ? 30_000 : false });
 const make = useMutation({ mutationFn: (request: { name: string; cardId?: string }) => {
  if (!studio.data?.storyId) throw new Error('Story unavailable');
  if (request.cardId) return redesign({ data: { storyId: studio.data.storyId, cardId: request.cardId } });
  return generate({ data: { storyId: studio.data.storyId, name: request.name, style } });
 }, onSuccess: (_, request) => { toast.success(request.cardId ? 'Character card redesigned' : 'Character card locked'); void qc.invalidateQueries({ queryKey: ['producer-studio'] }); void qc.invalidateQueries({ queryKey: ['wallet'] }); }, onError: e => toast.error(e.message) });
 return <>
  {compact ? <button type="button" onClick={() => user ? setOpen(true) : openSignIn()} className="flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-medium lowercase ring-1 ring-foreground/10 bg-background shadow-lg text-foreground/70 hover:ring-foreground/25 hover:text-foreground/80 transition-colors"><Clapperboard className="size-3" />producer studio</button> : <Button variant="outline" size="sm" className="gap-2" onClick={() => user ? setOpen(true) : openSignIn()}>{label === "Producer Studio" ? <Clapperboard className="size-4" /> : <UserRound className="size-4" />}{label}</Button>}
  <Dialog open={open} onOpenChange={value => { if (!make.isPending) setOpen(value); }}>
   <DialogContent className="max-w-xl max-h-[90dvh] overflow-y-auto">
    <DialogHeader><DialogTitle className="font-serif text-3xl sm:text-4xl tracking-tight">{label}</DialogTitle><DialogDescription>One story. A shared cast. Your production.</DialogDescription></DialogHeader>
    {studio.isLoading && <p role="status" className="flex gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" />Opening studio…</p>}
    {studio.isError && <div role="alert"><p>Could not open this studio.</p><Button variant="outline" onClick={() => void studio.refetch()}>Retry</Button></div>}
    {studio.data && <>
     <div className="flex items-start justify-between gap-3 text-xs text-muted-foreground"><div><span className="flex items-center gap-1.5 font-medium text-foreground">{studio.data.rank.executive ? <Crown className="size-3.5 text-accent" /> : <Clapperboard className="size-3.5" />}{studio.data.rank.title}</span><p className="mt-1 leading-relaxed">{studio.data.rank.tagline}</p></div><span className="shrink-0">{balance.toLocaleString()} ★</span></div>
     <p className="text-sm text-muted-foreground">Lock a portrait for each character. Co-producers share these references for future scenes.</p>
     <section className="space-y-2"><h3 className="text-[11px] uppercase tracking-widest text-muted-foreground">Visual style</h3>
      {studio.data.cards[0] ? <p className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs"><Lock className="size-3" />{studio.data.cards[0].style}{studio.data.cards[0].producer && <span className="text-muted-foreground"> · locked by {studio.data.cards[0].producer}</span>}</p>
      : <><div className="flex flex-wrap gap-2" role="group" aria-label="Character card style">{STYLES.map(s => <Button key={s} variant={style === s ? 'default' : 'outline'} size="sm" aria-pressed={style === s} onClick={() => setStyle(s)}>{s}</Button>)}</div><p className="text-xs text-muted-foreground">The first portrait locks this style for every future drop.</p></>}
     </section>
     <h3 className="text-[11px] uppercase tracking-widest text-muted-foreground">Cast & portraits ({studio.data.cast.length}/{CAST_MAX})</h3>
     {make.isPending && <div role="status"><FilmCrew /><p className="text-center text-sm text-muted-foreground">{make.variables?.cardId ? 'Redesigning' : 'Creating'} {make.variables?.name}’s character card…</p></div>}
     <div className="grid grid-cols-2 gap-3">
      {studio.data.cast.map(member => {
       const card = studio.data.cards.find(c => c.name === member.name);
       return <article key={member.name} className="rounded-lg border border-border overflow-hidden">
        <div className="aspect-[3/4] bg-muted flex items-center justify-center">{card?.portraitUrl ? <button type="button" className="w-full h-full" aria-label={`View ${member.name} full size`} onClick={() => card.portraitUrl && setPreview({ url: card.portraitUrl, name: member.name })}><img src={card.portraitUrl} alt={`${member.name} character reference`} className="w-full h-full object-cover" /></button> : <UserRound className="size-10 text-muted-foreground" />}</div>
        <div className="p-3 space-y-2"><h3 className="font-serif text-lg break-words">{member.name}</h3><p className="text-xs text-muted-foreground">{member.anchor}</p>
         {card ? <>
          <p className="flex items-center gap-1 text-xs text-muted-foreground"><Lock className="size-3" />{card.status === 'ready' ? 'Locked reference' : 'In production'}</p>
          {card.status === 'ready' && <Button variant="outline" className="w-full h-auto whitespace-normal text-xs gap-1 py-2" disabled={make.isPending || balance < CHARACTER_CARD_COST} onClick={() => make.mutate({ name: member.name, cardId: card.id })}><RefreshCw className="size-3 shrink-0" />Redesign card · {CHARACTER_CARD_COST}★</Button>}
         </> : <Button variant="outline" className="w-full h-auto whitespace-normal text-xs gap-1 py-2" disabled={make.isPending || balance < CHARACTER_CARD_COST} onClick={() => make.mutate({ name: member.name })}><Sparkles className="size-3 shrink-0" />Generate card · {CHARACTER_CARD_COST}★</Button>}
         {card?.producer && <p className="text-xs text-muted-foreground break-words">Card by {card.producer}</p>}
        </div>
       </article>;
      })}
     </div>
     {studio.data.cast.length === 0 && !adding && <p className="text-sm text-muted-foreground">No characters yet. Add one or scan the story’s canon drops.</p>}
     {studio.data.cast.length < CAST_MAX && (adding ? <form className="space-y-2 rounded-lg border border-border p-3" onSubmit={e => { e.preventDefault(); if (newName.trim()) add.mutate(); }}>
       <p className="text-sm font-medium">Add character to cast</p>
       <input aria-label="Character name" value={newName} maxLength={CAST_NAME_MAX} onChange={e => setNewName(e.target.value)} placeholder="Name" className="w-full bg-transparent border-b border-border py-1 text-sm outline-hidden focus:border-foreground/40" />
       <input aria-label="Look or role" value={newAnchor} maxLength={CAST_ANCHOR_MAX} onChange={e => setNewAnchor(e.target.value)} placeholder="Look or role, e.g. leather jacket, dark bun" className="w-full bg-transparent border-b border-border py-1 text-sm outline-hidden focus:border-foreground/40" />
       <div className="flex justify-end gap-2"><Button type="button" variant="ghost" size="sm" onClick={() => setAdding(false)}>Cancel</Button><Button type="submit" size="sm" disabled={!newName.trim() || add.isPending}>{add.isPending && <Loader2 className="size-3 animate-spin" />}Save character</Button></div>
      </form> : <div className="grid grid-cols-2 gap-2 rounded-lg border border-dashed border-border p-3"><Button variant="outline" size="sm" className="gap-1" onClick={() => setAdding(true)}><Plus className="size-3" />Add</Button><Button variant="outline" size="sm" className="gap-1" disabled={scan.isPending} onClick={() => scan.mutate()}>{scan.isPending ? <Loader2 className="size-3 animate-spin" /> : <ScanSearch className="size-3" />}Scan story</Button></div>)}
    </>}
    <Button variant="outline" disabled={make.isPending} onClick={() => setOpen(false)}>Done</Button>
   </DialogContent>
  </Dialog>
  <Dialog open={!!preview} onOpenChange={v => { if (!v) setPreview(null); }}>
   <DialogContent className="max-w-md p-2"><DialogHeader className="sr-only"><DialogTitle>{preview?.name}</DialogTitle><DialogDescription>Character portrait</DialogDescription></DialogHeader>{preview && <img src={preview.url} alt={`${preview.name} character reference`} className="w-full rounded-md" />}</DialogContent>
  </Dialog>
 </>;
}
