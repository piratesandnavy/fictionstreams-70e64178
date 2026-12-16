import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { useFsUi } from "@/components/fs/FsUiContext";
import { castStoryVoteFn, getMyStoryVoteFn, withdrawStoryVoteFn } from "./story-votes.functions";
import { voteActionState } from "./story-vote-action";

export function useStoryVote(storyId: string) {
  const { user, openSignIn } = useFsUi();
  const qc = useQueryClient();
  const getVote = useServerFn(getMyStoryVoteFn);
  const cast = useServerFn(castStoryVoteFn);
  const withdraw = useServerFn(withdrawStoryVoteFn);
  const key = ["storyVote", storyId, user?.id ?? "anon"];
  const query = useQuery({ queryKey: key, queryFn: () => getVote({ data: { storyId } }), enabled: !!user, refetchInterval: 10_000 });
  const mutation = useMutation({
    mutationKey: ["castStoryVote", storyId],
    mutationFn: ({ branchId, remove }: { branchId: string; remove: boolean }) => remove ? withdraw({ data: { storyId, branchId } }) : cast({ data: { storyId, branchId } }),
    onSuccess: (branchId) => {
      qc.setQueryData(key, branchId);
      void qc.invalidateQueries({ queryKey: ["proposalTallies", storyId] });
      void qc.invalidateQueries({ queryKey: ["story", storyId] });
    },
    onError: (error: Error) => toast.error(error.message),
  });
  const { mutate } = mutation;
  /** Casts or switches to this branch; unlike vote(), it never withdraws. */
  const back = useCallback((branchId: string) => mutate({ branchId, remove: false }), [mutate]);
  return { back, branchId: query.data ?? null, pending: mutation.isPending || (!!user && query.isPending), vote: (branchId: string) => user ? mutation.mutate({ branchId, remove: voteActionState(query.data === branchId, null, Date.now()).withdraw }) : openSignIn() };
}