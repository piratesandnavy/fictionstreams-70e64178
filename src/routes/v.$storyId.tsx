import { createFileRoute, redirect } from "@tanstack/react-router";

/** Short, track-free rally links: /v/story?b=branch opens the normal reader voting slip. */
export const Route = createFileRoute("/v/$storyId")({
  validateSearch: (search: Record<string, unknown>): { b?: string } => ({
    ...(typeof search["b"] === "string" && search["b"] ? { b: search["b"] } : {}),
  }),
  beforeLoad: ({ params, search }) => {
    if (!search.b) {
      throw redirect({ to: "/s/$storyId", params: { storyId: params.storyId }, replace: true });
    }
    throw redirect({
      to: "/s/$storyId/read",
      params: { storyId: params.storyId },
      search: { rally: search.b },
      replace: true,
    });
  },
});
