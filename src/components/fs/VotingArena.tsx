import { useCountdown } from '@/lib/use-countdown';
import { arenaStanding, arenaUrgency, type ArenaTally } from '@/lib/voting-arena';
import { CANON_QUORUM } from '@/lib/quorum';
import { cn } from '@/lib/utils';
import { WRITER_RAKE_PCT } from '@/lib/voting-arena';

export function QuorumMeter({ votes }: { votes: number }) {
  return <div role="meter" aria-label="Votes toward canon quorum" aria-valuemin={0} aria-valuemax={CANON_QUORUM} aria-valuenow={Math.min(CANON_QUORUM, votes)} aria-valuetext={`${votes} votes; ${CANON_QUORUM} needed for quorum`} className="flex gap-1.5">
    {Array.from({ length: CANON_QUORUM }, (_, i) => <span key={i} className={cn('h-1.5 flex-1 rounded-full transition-colors motion-reduce:transition-none', i < votes ? 'bg-accent' : 'bg-foreground/10')} />)}
  </div>;
}

export function VotingArena({ closesAt, tallies, loading, failed, closed, onCompare, pot = 0 }: {
  closesAt?: string; pot?: number; tallies: ArenaTally[]; loading: boolean; failed: boolean; closed: boolean;
  onCompare: (branchId: string) => void;
}) {
  const countdown = useCountdown(closesAt);
  const standing = arenaStanding(tallies);
  const urgency = arenaUrgency(countdown.totalMs);
  const live = countdown.phase !== 'closed' && countdown.phase !== 'pending' && !closed;
  const tense = live && (urgency === 'sprint' || urgency === 'final-minute');
  const heading = closed ? 'Round finished' : countdown.phase === 'closed' ? 'Round awaiting a winner' : 'Voting arena';
  return <div data-testid="voting-arena" className={cn('rounded-2xl border p-4 space-y-3', tense ? 'border-accent/40 bg-accent/5' : 'border-border bg-card')}>
    <div className="flex items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest">
        <span aria-hidden className={cn('size-2 shrink-0 rounded-full', live ? 'bg-accent' : 'bg-foreground/35', tense && 'motion-safe:animate-pulse')} />{heading}
      </h2>
      {live && <span className="text-xs font-semibold tabular-nums shrink-0">{countdown.label}</span>}
    </div>
    {tense && <p className="text-xs font-medium text-accent-foreground">{urgency === 'final-minute' ? 'Final minute · every vote matters' : 'Final sprint · make your choice'}</p>}
    <p role="status" className="text-xs leading-relaxed text-foreground/75">
      {failed ? 'Vote counts unavailable · reconnecting…' : loading ? 'Updating vote counts…' : closed ? 'This round has finished.' : standing.message}
    </p>
    {!closed && countdown.phase === 'closed' && <p className="text-[11px] leading-relaxed text-foreground/65">{!loading && !failed && standing.needed === 0 && !standing.tied ? 'Awaiting settlement — canon is not confirmed yet.' : 'The countdown ended. A vote can reopen this unfinished round.'}</p>}
    {!loading && !failed && <div className="flex flex-wrap gap-2" aria-label="Live branch comparison">
      {tallies.map((t, i) => <button key={t.branchId} type="button" onClick={() => onCompare(t.branchId)} aria-label={`Compare branch ${i + 1}, ${t.voterCount} votes`} className={cn('min-h-11 rounded-xl border px-3 py-2 text-left text-xs transition-colors hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-ring', t.branchId === standing.leaderId ? 'border-accent/40 bg-accent/10' : 'border-border')}>
        <span className="block text-[10px] text-foreground/65">Branch {i + 1}{t.branchId === standing.leaderId ? ' · Leader' : standing.tied && t.voterCount === standing.best ? ' · Tied' : ''}</span>
        <span className="font-semibold tabular-nums">{t.voterCount} {t.voterCount === 1 ? 'vote' : 'votes'}</span>
      </button>)}
    </div>}
    {pot > 0 && <div data-testid="arena-pot" className="flex items-baseline justify-between gap-2 rounded-xl bg-foreground/5 px-3 py-2">
      <span className="text-[10px] uppercase tracking-widest text-foreground/65">Round pot</span>
      <span className="text-sm font-semibold tabular-nums">{pot.toLocaleString()}★</span>
    </div>}
    <p className="text-[10px] leading-relaxed text-foreground/65">Votes choose canon. Star bets are a separate pool · the winning writer earns {WRITER_RAKE_PCT}% of stars bet on losing branches.</p>
  </div>;
}
