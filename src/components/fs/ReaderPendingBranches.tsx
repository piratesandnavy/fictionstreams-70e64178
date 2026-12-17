import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PendingBranchesCarousel } from "./PendingBranchesCarousel";
import { VotingArena } from "./VotingArena";
import { YourPosition } from "./YourPosition";
import { ComposerDialog } from "./ComposerDialog";
import { useFsUi } from "./FsUiContext";
import { useLocalState } from "@/lib/use-local-state";
import { useWallet } from "@/lib/use-wallet";
import { getProposalTalliesFn, proposeBranchFn } from "@/lib/story.functions";
import type { Branch, Proposal } from "@/lib/mock-story";
import { shareRally } from "@/lib/rally-share";

export function ReaderPendingBranches({ storyId, storyTitle, proposals, parent, closesAt, cast = [] }: {
  storyId: string;
  storyTitle: string;
  cast?: { name: string; anchor: string }[];
  proposals: Proposal[];
  parent: Branch | undefined;
  closesAt?: string;
}) {
  const { user, openSignIn } = useFsUi();
  const qc = useQueryClient();
  const { stake } = useWallet();
  const propose = useServerFn(proposeBranchFn);
  const [composerOpen, setComposerOpen] = useState(false);
  const [compareTarget, setCompareTarget] = useState<{ branchId: string; revision: number } | null>(null);
  const [roundClosed] = useLocalState<boolean>(`fs_closed_${storyId}`, false);
  const [pinnedBeat] = useLocalState<string | undefined>(`fs_pinned_${storyId}`, undefined);
  const { data: tallies, isPending: talliesLoading, isError: talliesFailed } = useQuery({
    queryKey: ["proposalTallies", storyId],
    queryFn: async () => {
      const result = await getProposalTalliesFn({ data: { storyId } });
      // Refresh the public story clock too, including votes restarting an expired round in another tab.
      void qc.invalidateQueries({ queryKey: ["story", storyId] });
      return result;
    },
    refetchInterval: 10_000,
    staleTime: 5_000,
  });
  const talliesByBranch = useMemo(() => new Map(
    (tallies ?? []).map((t) => [t.branchId, t]),
  ), [tallies]);
  const totalStakeAll = (tallies ?? []).reduce((sum, t) => sum + t.totalStake, 0);
  const proposeMut = useMutation({
    mutationFn: ({ proposal, amount }: { proposal: Proposal; amount: number }) =>
      propose({ data: {
        storyId,
        text: proposal.text,
        beat: proposal.beat,
        ...(parent ? { parentBranchId: parent.id } : {}),
      } }).then((result) => ({ result, proposal, amount })),
    onSuccess: ({ result, proposal, amount }) => {
      void qc.invalidateQueries({ queryKey: ["story", storyId] });
      if (amount > 0) stake({ storyId, branchId: result.id, beatText: proposal.text, amount });
      toast.success("Your branch is in play", {
        description: "It needs votes to become canon.",
        action: { label: "Rally votes", onClick: () => void shareRally({ storyId, storyTitle, branch: { id: result.id, text: proposal.text, author: user?.handle ?? "" }, viewerHandle: user?.handle, closesAt, voterCount: 0 }) },
      });
    },
    onError: (error: Error) => toast.error(error.message),
  });
  const proposeButton = !roundClosed && parent ? (
    <Button
      variant="ghost"
      disabled={proposeMut.isPending}
      onClick={() => user ? setComposerOpen(true) : openSignIn()}
      className="w-full h-auto whitespace-normal py-2.5 rounded-xl bg-foreground/[0.04] ring-1 ring-foreground/10 text-[12px] lowercase text-foreground/70 hover:bg-foreground/[0.07] hover:text-foreground"
    >
      <Plus /> propose a branch
    </Button>
  ) : null;

  return (
    <section className="space-y-4 pt-4 font-sans text-base leading-normal">
      {proposals.length === 0 && proposeButton}
      {proposals.length > 0 && <VotingArena
        closesAt={closesAt}
        tallies={proposals.map(p => ({ branchId: p.id, voterCount: talliesByBranch.get(p.id)?.voterCount ?? 0 }))}
        pot={totalStakeAll}
        loading={talliesLoading}
        failed={talliesFailed}
        closed={roundClosed}
        proposeAction={proposeButton}
        onCompare={(branchId) => setCompareTarget({ branchId, revision: Date.now() })}
      />}
      {pinnedBeat && <p className="text-[11px] text-foreground/45 lowercase italic">next round pinned to {pinnedBeat}.</p>}
      {proposals.length > 0 ? (
        <PendingBranchesCarousel
          compareTarget={compareTarget}
          proposals={proposals}
          storyId={storyId}
          storyTitle={storyTitle}
          closesAt={closesAt}
          closed={roundClosed}
          talliesByBranch={talliesByBranch}
          totalStakeAll={totalStakeAll}
        />
      ) : roundClosed ? (
        <p className="py-2 text-center text-[12px] text-foreground/40 lowercase">this round wrapped quietly. a new drop opens shortly.</p>
      ) : null}
      {user && <YourPosition storyId={storyId} />}
      {parent && (
        <ComposerDialog
          open={composerOpen}
          onOpenChange={setComposerOpen}
          parentText={parent.text}
          lockedBeat={pinnedBeat}
          storyId={storyId}
          cast={cast}
          onSubmit={(proposal, amount) => {
            if (user) proposeMut.mutate({ proposal, amount });
          }}
        />
      )}
    </section>
  );
}