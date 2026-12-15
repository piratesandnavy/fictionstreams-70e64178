import { useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { BadgeCheck, Clapperboard, Crown, ImageIcon, Loader2, Lock, Plus, RefreshCw, ScanSearch, Sparkles, UserRound, Video } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { producerStudioFn, generateCharacterCardFn, redesignCharacterCardFn, addCastMemberFn, scanCastFn } from '@/lib/producer-studio.functions';
import { CAST_ROYALTY, CHARACTER_CARD_COST, DECK_TITLE_MAX, deckLabel, defaultDeck } from '@/lib/producer-studio';
import { ART_STYLES, DEFAULT_ART_STYLE, artStyleLabel, isProArtStyle, type ArtStyleId } from '@/lib/art-styles';
import { ProStyleBadge } from './ProStyleBadge';
import { CAST_MAX, CAST_NAME_MAX, CAST_ANCHOR_MAX } from '@/lib/cast';
import { useFsUi } from './FsUiContext';
import { useWallet } from '@/lib/use-wallet';
import { FilmCrew } from './FilmCrew';
import { cn } from '@/lib/utils';

function StudioStep({ number, title, aside, children }: { number: string; title: string; aside?: ReactNode; children: ReactNode }) {
  return <section className="space-y-3 border-t border-border pt-4">
    <div className="flex items-center justify-between gap-3">
      <h3 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground/75"><span className="grid size-5 place-items-center rounded-full bg-foreground text-[9px] text-background">{number}</span>{title}</h3>
      {aside}
    </div>
    {children}
  </section>;
}

const NEW_DECK = 'new';

export function ProducerStudio({ target, compact = false, label = "Producer Studio" }: { target: { storyId: string } | { branchId: string }; compact?: boolean; label?: string }) {
  const [open, setOpen] = useState(false);
  const [styleChoice, setStyleChoice] = useState<ArtStyleId | null>(null);
  const [deckChoice, setDeckChoice] = useState<string | null>(null);
  const [deckTitle, setDeckTitle] = useState('');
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
  const openStudio = () => { setStyleChoice(null); setDeckChoice(null); setDeckTitle(''); if (user) setOpen(true); else openSignIn(); };
  const add = useMutation({ mutationFn: () => {
    if (!studio.data?.storyId) throw new Error('Story unavailable');
    return addFn({ data: { storyId: studio.data.storyId, name: newName, anchor: newAnchor } });
  }, onSuccess: () => { setAdding(false); setNewName(''); setNewAnchor(''); toast.success('Character added'); refresh(); }, onError: e => toast.error(e.message) });
  const scan = useMutation({ mutationFn: () => {
    if (!studio.data?.storyId) throw new Error('Story unavailable');
    return scanFn({ data: { storyId: studio.data.storyId } });
  }, onSuccess: r => { toast.success(r.added ? `Found ${r.added} new character${r.added === 1 ? '' : 's'}` : 'No new characters found'); refresh(); }, onError: e => toast.error(e.message) });
  const studio = useQuery({ queryKey: ['producer-studio', target, user?.id], queryFn: () => load({ data: target }), enabled: open && !!user, refetchInterval: open ? 30_000 : false });

  const decks = studio.data?.decks ?? [];
  const myDeck = decks.find(d => d.isMine) ?? null;
  // Each producer owns one deck per story; "new" is offered only until they have one.
  const fallback = defaultDeck(decks);
  const deck = deckChoice === NEW_DECK ? null : decks.find(d => d.id === deckChoice) ?? fallback;
  const drafting = !deck && !myDeck;
  const canEdit = drafting || !!deck?.isMine;
  const style = styleChoice ?? studio.data?.storyStyle ?? DEFAULT_ART_STYLE;
  const shownStyle = deck ? deck.style : style;
  const proStyleLocked = canEdit && isProArtStyle(shownStyle) && !studio.data?.isPro;
  const make = useMutation({ mutationFn: (request: { name: string; cardId?: string }) => {
    if (!studio.data?.storyId) throw new Error('Story unavailable');
    if (request.cardId) return redesign({ data: { storyId: studio.data.storyId, cardId: request.cardId } });
    return generate({ data: { storyId: studio.data.storyId, name: request.name, style, ...(deckTitle.trim() ? { title: deckTitle.trim() } : {}) } });
  }, onSuccess: (_, request) => { toast.success(request.cardId ? 'Character card redesigned' : 'Character card locked'); setDeckChoice(null); refresh(); void qc.invalidateQueries({ queryKey: ['wallet'] }); }, onError: e => toast.error(e.message) });
  const openStudioStore = () => { setOpen(false); openStore(); };
  const requestCard = (request: { name: string; cardId?: string }) => {
    if (proStyleLocked || balance < CHARACTER_CARD_COST) {
      openStudioStore();
      return;
    }
    make.mutate(request);
  };

  return <>
    {compact ? <button type="button" onClick={openStudio} className="flex items-center gap-1 rounded-full bg-background px-3 py-1.5 text-[11px] font-medium lowercase text-foreground/70 shadow-lg ring-1 ring-foreground/10 transition-colors hover:text-foreground/80 hover:ring-foreground/25"><Clapperboard className="size-3" />producer studio</button> : <Button variant="outline" size="sm" className="gap-2" onClick={openStudio}>{label === "Producer Studio" ? <Clapperboard className="size-4" /> : <UserRound className="size-4" />}{label}</Button>}
    <Dialog open={open} onOpenChange={value => { if (!make.isPending) setOpen(value); }}>
      <DialogContent className="max-h-[92dvh] max-w-2xl gap-4 overflow-y-auto p-4 sm:p-6">
        <DialogHeader className="pr-6 text-left">
          <DialogTitle className="font-serif text-3xl tracking-tight sm:text-4xl">{label}</DialogTitle>
          <DialogDescription>Cast the characters. Keep the look. Produce the scene.</DialogDescription>
        </DialogHeader>
        {studio.isLoading && <p role="status" className="flex gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" />Opening studio…</p>}
        {studio.isError && <div role="alert"><p>Could not open this studio.</p><Button variant="outline" onClick={() => void studio.refetch()}>Retry</Button></div>}
        {studio.data && <>
          <div className="flex items-center justify-between gap-3 rounded-lg bg-muted px-3 py-2 text-xs">
            <span className="flex items-center gap-1.5 font-medium text-foreground">{studio.data.rank.executive ? <Crown className="size-3.5 text-accent" /> : <Clapperboard className="size-3.5" />}{studio.data.rank.title}</span>
            <span className="shrink-0 tabular-nums text-foreground/70">{balance.toLocaleString()} ★</span>
          </div>

          <StudioStep number="01" title={`Cast decks · ${decks.length}`} aside={<span className="text-[10px] text-foreground/65">One look per deck</span>}>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Cast decks">
              {decks.map(item => {
                const selected = deck?.id === item.id;
                return <button key={item.id} type="button" data-testid="cast-deck" aria-pressed={selected} onClick={() => setDeckChoice(item.id)} className={cn('w-40 shrink-0 rounded-lg border px-3 py-2.5 text-left transition-colors', selected ? 'border-accent bg-accent/10' : 'border-border hover:border-foreground/30')}>
                  <span className="flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-foreground/65">{item.official && <BadgeCheck className="size-3 text-accent" />}{item.official ? 'Author’s vision' : item.isMine ? 'Your deck' : 'Producer deck'}</span>
                  <span className="mt-1 block truncate font-serif text-lg leading-tight">{deckLabel(item)}</span>
                  <span className="mt-0.5 block truncate text-[10px] text-foreground/65">{artStyleLabel(item.style)}{item.owner ? ` · by ${item.owner}` : ''}</span>
                  <span className="mt-0.5 block text-[10px] text-foreground/65">{item.cards.filter(c => c.status === 'ready').length}/{studio.data!.cast.length} cast · {item.scenes} scene{item.scenes === 1 ? '' : 's'}</span>
                </button>;
              })}
              {!myDeck && <button type="button" data-testid="new-cast-deck" aria-pressed={!deck} onClick={() => setDeckChoice(NEW_DECK)} className={cn('flex w-32 shrink-0 flex-col items-start justify-center gap-1 rounded-lg border border-dashed px-3 py-2.5 text-left transition-colors', !deck ? 'border-accent bg-accent/10' : 'border-border hover:border-foreground/30')}>
                <Plus className="size-4 text-foreground/65" />
                <span className="font-serif text-lg leading-tight">New deck</span>
                <span className="text-[10px] text-foreground/65">{CHARACTER_CARD_COST}★ first portrait</span>
              </button>}
            </div>

            {drafting ? <div className="space-y-2.5 rounded-lg border border-border p-3">
              <p className="text-[11px] leading-4 text-foreground/70">Pick the look for your own deck. Your first portrait locks it in, and you earn {CAST_ROYALTY}★ whenever a reader unlocks another producer’s video made with your cast.</p>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Deck style">
                {ART_STYLES.map(item => {
                  const selected = style === item.id;
                  return <Button key={item.id} type="button" variant={selected ? 'default' : 'outline'} size="sm" aria-pressed={selected} onClick={() => (item.pro && !studio.data!.isPro ? openStudioStore() : setStyleChoice(item.id))} className="h-8 gap-1 px-2.5 text-[11px]">
                    {item.label}{item.pro && <ProStyleBadge />}
                  </Button>;
                })}
              </div>
              <input value={deckTitle} onChange={e => setDeckTitle(e.target.value)} maxLength={DECK_TITLE_MAX} aria-label="Deck title" placeholder={`Deck title (optional) · ${artStyleLabel(style)} Cut`} className="w-full border-b border-border bg-transparent py-1 text-sm outline-hidden focus:border-foreground/40" />
            </div> : deck && <div className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate font-serif text-xl">{artStyleLabel(deck.style)}</p>
                <p className="mt-0.5 text-[10px] leading-4 text-foreground/65">{deck.isMine ? 'Shared by every portrait and scene in your deck' : `Likenesses by ${deck.owner ?? 'another producer'} · pick this deck in Producer Cut; they earn ${CAST_ROYALTY}★ per video unlock`}</p>
              </div>
              <span className="flex shrink-0 items-center gap-1 text-[10px] text-foreground/65"><Lock className="size-3" />Locked</span>
            </div>}
            {proStyleLocked && <div className="flex items-center justify-between gap-3 rounded-lg border border-accent/30 bg-accent/5 px-3 py-2.5"><p className="text-[11px] leading-4 text-foreground/70">This deck uses a Pro-exclusive style. Pro is required to generate new portraits.</p><Button variant="outline" size="sm" className="shrink-0" onClick={openStudioStore}>Explore Pro</Button></div>}
          </StudioStep>

          <StudioStep number="02" title={`Cast & likeness · ${studio.data.cast.length}/${CAST_MAX}`} aside={canEdit ? <span className="text-[10px] text-foreground/65">50★ per portrait</span> : undefined}>
            {make.isPending && <div role="status"><FilmCrew /><p className="text-center text-sm text-muted-foreground">{make.variables?.cardId ? 'Redesigning' : 'Creating'} {make.variables?.name}’s character card…</p></div>}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {studio.data.cast.map((member, index) => {
                const card = deck?.cards.find(c => c.name.toLowerCase() === member.name.toLowerCase());
                return <article key={member.name} className="min-w-0 overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                  <div className="flex h-7 items-center justify-between bg-foreground px-2.5 text-[9px] uppercase tracking-[0.16em] text-background">
                    <span>Cast {String(index + 1).padStart(2, '0')}</span>
                    {card?.status === 'ready' ? <Lock className="size-3" /> : card ? <Loader2 className="size-3 animate-spin" /> : <Clapperboard className="size-3" />}
                  </div>
                  <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-muted">
                    {card?.portraitUrl ? <button type="button" className="size-full" aria-label={`View ${member.name} full size`} onClick={() => card.portraitUrl && setPreview({ url: card.portraitUrl, name: member.name })}><img src={card.portraitUrl} alt={`${member.name} character reference`} className="size-full object-cover object-top transition-transform duration-300 hover:scale-[1.02]" /></button> : <div className="flex flex-col items-center gap-1.5 text-foreground/45"><UserRound className="size-8 stroke-[1.25]" /><span className="text-[9px] uppercase tracking-widest">{canEdit ? 'Awaiting portrait' : 'Not cast yet'}</span></div>}
                  </div>
                  <div className="space-y-2 p-2.5">
                    <div><h4 className="break-words font-serif text-lg leading-tight">{member.name}</h4><p className="mt-1 min-h-8 text-[11px] leading-4 text-foreground/70 line-clamp-2">{member.anchor || 'Appearance to be defined'}</p></div>
                    {card && card.status !== 'ready' ? <p className="flex h-8 items-center justify-center gap-1 text-[10px] text-foreground/65"><Loader2 className="size-3 animate-spin" />In production</p> : canEdit && (card ? <Button variant="outline" size="sm" className="h-8 w-full gap-1 px-2 text-[10px]" disabled={make.isPending} onClick={() => requestCard({ name: member.name, cardId: card.id })}><RefreshCw className="size-3 shrink-0" />Redesign · {CHARACTER_CARD_COST}★</Button> : <Button variant="outline" size="sm" className="h-8 w-full gap-1 px-2 text-[10px]" disabled={make.isPending} onClick={() => requestCard({ name: member.name })}><Sparkles className="size-3 shrink-0" />Generate · {CHARACTER_CARD_COST}★</Button>)}
                    <p className="min-h-3 break-words text-[9px] leading-3 text-foreground/65">{card && deck?.owner ? `Card by ${deck.owner}` : ''}</p>
                  </div>
                </article>;
              })}
            </div>
            {studio.data.cast.length === 0 && <p className="text-sm text-muted-foreground">No characters yet.{studio.data.canEditCast ? ' Add one or scan the story to cast it.' : ' The story’s writers haven’t named a cast.'}</p>}
            {studio.data.canEditCast && studio.data.cast.length < CAST_MAX && (adding ? <form className="space-y-2 rounded-lg border border-border p-3" onSubmit={e => { e.preventDefault(); add.mutate(); }}>
              <input autoFocus value={newName} onChange={e => setNewName(e.target.value)} maxLength={CAST_NAME_MAX} placeholder="Character name" className="w-full border-b border-border bg-transparent py-1 text-sm outline-hidden focus:border-foreground/40" />
              <input value={newAnchor} onChange={e => setNewAnchor(e.target.value)} maxLength={CAST_ANCHOR_MAX} placeholder="Look or role, e.g. leather jacket, dark bun" className="w-full border-b border-border bg-transparent py-1 text-sm outline-hidden focus:border-foreground/40" />
              <div className="flex justify-end gap-2"><Button type="button" variant="ghost" size="sm" onClick={() => setAdding(false)}>Cancel</Button><Button type="submit" size="sm" disabled={!newName.trim() || add.isPending}>{add.isPending && <Loader2 className="size-3 animate-spin" />}Save character</Button></div>
            </form> : <div className="grid grid-cols-2 gap-2"><Button variant="outline" size="sm" className="gap-1" onClick={() => setAdding(true)}><Plus className="size-3" />Add character</Button><Button variant="outline" size="sm" className="gap-1" disabled={scan.isPending} onClick={() => scan.mutate()}>{scan.isPending ? <Loader2 className="size-3 animate-spin" /> : <ScanSearch className="size-3" />}Scan story</Button></div>)}
          </StudioStep>

          <StudioStep number="03" title="Produce & earn">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-lg border border-border p-3"><ImageIcon className="size-4 text-foreground/65" /><p className="mt-2 font-medium">Panel · 50★</p><p className="mt-1 text-[11px] leading-4 text-foreground/65">Readers unlock for 2★<br /><strong className="text-foreground">You earn 1★</strong></p></div>
              <div className="rounded-lg border border-border p-3"><Video className="size-4 text-foreground/65" /><p className="mt-2 font-medium">Video · 250★</p><p className="mt-1 text-[11px] leading-4 text-foreground/65">Readers unlock for 20★<br /><strong className="text-foreground">You earn 9★</strong></p></div>
            </div>
            <p className="text-[11px] leading-4 text-foreground/65">Open a canon drop and tap <strong className="text-foreground">Producer Cut</strong>, then choose a cast deck. Video writers earn 3★. Direct a video with another producer’s deck and {CAST_ROYALTY}★ of your 9★ goes to them; when others use yours, you earn it.</p>
          </StudioStep>
        </>}
        <Button variant="outline" disabled={make.isPending} onClick={() => setOpen(false)}>Done — choose a drop to produce</Button>
      </DialogContent>
    </Dialog>
    <Dialog open={!!preview} onOpenChange={v => { if (!v) setPreview(null); }}>
      <DialogContent className="max-w-md p-2"><DialogHeader className="sr-only"><DialogTitle>{preview?.name}</DialogTitle><DialogDescription>Character portrait</DialogDescription></DialogHeader>{preview && <img src={preview.url} alt={`${preview.name} character reference`} className="w-full rounded-md" />}</DialogContent>
    </Dialog>
  </>;
}
