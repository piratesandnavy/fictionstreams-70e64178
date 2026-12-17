import type { ReactNode } from 'react';
import { useCountdown } from '@/lib/use-countdown';
import { arenaStanding, arenaUrgency, type ArenaTally } from '@/lib/voting-arena';
import { CANON_QUORUM } from '@/lib/quorum';
import { cn } from '@/lib/utils';
import { WRITER_RAKE_PCT } from '@/lib/voting-arena';

function arenaClockLabel(countdown: ReturnType<typeof useCountdown>) {
  if (countdown.d > 0) {
    return `${countdown.d}D ${String(countdown.h).padStart(2, '0')}H ${String(countdown.m).padStart(2, '0')}M ${String(countdown.s).padStart(2, '0')}S`;
  }
  if (countdown.h > 0) {
    return `${countdown.h}H ${String(countdown.m).padStart(2, '0')}M ${String(countdown.s).padStart(2, '0')}S`;
  }
  return countdown.label;
}

export function QuorumMeter({ votes }: { votes: number }) {
  return <div role="meter" aria-label="Votes toward canon quorum" aria-valuemin={0} aria-valuemax={CANON_QUORUM} aria-valuenow={Math.min(CANON_QUORUM, votes)} aria-valuetext={`${votes} votes; ${CANON_QUORUM} needed for quorum`} className="flex gap-1.5">
    {Array.from({ length: CANON_QUORUM }, (_, i) => <span key={i} className={cn('h-1.5 flex-1 rounded-full transition-colors motion-reduce:transition-none', i < votes ? 'bg-accent' : 'bg-foreground/10')} />)}
  </div>;
}

export function VotingArena({ closesAt, tallies, loading, failed, closed, onCompare, pot = 0, proposeAction }: {
  closesAt?: string; pot?: number; tallies: ArenaTally[]; loading: boolean; failed: boolean; closed: boolean;
  onCompare: (branchId: string) => void;
  proposeAction?: ReactNode;
}) {
  const countdown = useCountdown(closesAt);
  const clockLabel = arenaClockLabel(countdown);
  const standing = arenaStanding(tallies);
  const urgency = arenaUrgency(countdown.totalMs);
  const live = countdown.phase !== 'closed' && countdown.phase !== 'pending' && !closed;
  const tense = live && (urgency === 'sprint' || urgency === 'final-minute');
  const heading = closed ? 'Round finished' : countdown.phase === 'closed' ? 'Round awaiting a winner' : 'Voting arena';
  // Bars race toward quorum; once a branch passes it, the track stretches to the front-runner.
  const scale = Math.max(CANON_QUORUM, standing.best);
  return <div data-testid="voting-arena" className={cn('overflow-hidden rounded-2xl border-2 bg-card shadow-[0_10px_30px_-18px_color-mix(in_oklab,var(--foreground)_55%,transparent)]', tense ? 'border-kn-coral motion-safe:animate-urgent-ring' : 'border-foreground')}>
    <div className="flex items-center justify-between gap-3 bg-foreground px-4 py-3 text-background">
      <h2 className="flex min-w-0 items-center gap-2.5 text-xs font-bold uppercase tracking-[0.18em]">
        <span aria-hidden className="relative flex size-2.5 shrink-0">
          {live && <span className="absolute inset-0 rounded-full bg-kn-coral opacity-70 motion-safe:animate-ping" />}
          <span className={cn('relative size-2.5 rounded-full', live ? 'bg-kn-coral' : 'bg-background/40')} />
        </span>
        <span className="truncate">{heading}</span>
      </h2>
      {live && <span data-testid="arena-clock" className={cn('shrink-0 rounded-full px-3 py-1.5 font-scoreboard text-[15px] font-extrabold uppercase leading-none tracking-tight tabular-nums', tense ? 'bg-kn-coral text-white' : 'bg-accent text-accent-foreground')}>{clockLabel}</span>}
    </div>
    <div className="space-y-3.5 p-4">
      {tense && <p className="text-sm font-bold text-kn-coral">{urgency === 'final-minute' ? 'Final minute · every vote matters' : 'Final sprint · make your choice'}</p>}
      <p role="status" className="font-serif text-lg font-semibold leading-snug text-foreground">
        {failed ? 'Vote counts unavailable · reconnecting…' : loading ? 'Updating vote counts…' : closed ? 'This round has finished.' : standing.message}
      </p>
      {!closed && countdown.phase === 'closed' && <p className="text-xs leading-relaxed text-foreground/70">{!loading && !failed && standing.needed === 0 && !standing.tied ? 'Awaiting settlement — canon is not confirmed yet.' : 'The countdown ended. A vote can reopen this unfinished round.'}</p>}
      {proposeAction}
      {!loading && !failed && <div className="space-y-2" aria-label="Live branch comparison">
        {tallies.map((t, i) => {
          const leader = t.branchId === standing.leaderId;
          const tiedTop = standing.tied && t.voterCount === standing.best;
          return <button key={t.branchId} type="button" onClick={() => onCompare(t.branchId)} aria-label={`Compare branch ${i + 1}, ${t.voterCount} votes`} className={cn('group grid min-h-12 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-ring', leader ? 'border-accent bg-accent/15' : tiedTop ? 'border-kn-coral/50 bg-kn-coral/5' : 'border-border')}>
            <span aria-hidden className={cn('grid size-8 shrink-0 place-items-center rounded-full font-serif text-base font-bold', leader ? 'bg-accent text-accent-foreground' : tiedTop ? 'bg-kn-coral text-white' : 'bg-foreground/10 text-foreground')}>{i + 1}</span>
            <span className="min-w-0 space-y-1.5">
              <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-foreground/75">
                <span className="truncate">Branch {i + 1}</span>
                {leader && <span className="shrink-0 rounded-full bg-foreground px-1.5 py-0.5 text-[9px] text-background">Leader</span>}
                {tiedTop && <span className="shrink-0 rounded-full bg-kn-coral px-1.5 py-0.5 text-[9px] text-white">Tied</span>}
              </span>
              <span aria-hidden className="relative block h-2.5 rounded-full bg-foreground/10">
                <span style={{ width: `${(t.voterCount / scale) * 100}%` }} className={cn('block h-full rounded-full transition-[width] duration-700 ease-out motion-reduce:transition-none', leader ? 'bg-linear-to-r from-kn-sun to-accent' : tiedTop ? 'bg-kn-coral' : 'bg-foreground/45')} />
              </span>
            </span>
            <span className="w-11 shrink-0 text-right leading-none">
              <span className="block font-serif text-2xl font-bold tabular-nums">{t.voterCount}</span>
              <span className="text-[9px] font-semibold uppercase tracking-widest text-foreground/65">{t.voterCount === 1 ? 'vote' : 'votes'}</span>
            </span>
          </button>;
        })}
        <p className="text-[10px] font-medium uppercase tracking-widest text-foreground/60">{CANON_QUORUM} votes needed for quorum · tap a branch to compare</p>
      </div>}
      {pot > 0 && <div data-testid="arena-pot" className="arena-pot relative flex items-center justify-between gap-3 overflow-hidden rounded-xl bg-linear-to-r from-kn-sun via-accent to-kn-sun px-4 py-3 text-accent-foreground">
        <span className="text-[11px] font-bold uppercase tracking-[0.18em]">Round pot</span>
        <span className="font-serif text-3xl font-bold leading-none tabular-nums">{pot.toLocaleString()}<span className="ml-0.5 text-2xl">★</span></span>
      </div>}
      <p className="text-xs leading-relaxed text-foreground/70">Most votes wins canon. Star bets ride on the side · the winning writer takes {WRITER_RAKE_PCT}% of losing bets.</p>
    </div>
  </div>;
}
