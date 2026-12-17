import { ProducerStudio } from "@/components/fs/ProducerStudio";
import { CollaboratorsButton } from "@/components/fs/CollaboratorsSheet";
import { createFileRoute, notFound, Link, redirect } from "@tanstack/react-router";
import { parseStoryEntrySearch, readerEntryRedirect } from "@/lib/story-entry";
import { useState } from "react";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { TopBar } from "@/components/fs/TopBar";
import { ContributorsRail } from "@/components/fs/ContributorsRail";
import { SeasonUpcoming } from "@/components/fs/SeasonUpcoming";
import { StoryHeader } from "@/components/fs/StoryHeader";
import { AuthorTools } from "@/components/fs/AuthorTools";
import { useFsUi } from "@/components/fs/FsUiContext";
import { useRealtimeStory } from "@/lib/use-realtime-story";
import { getStoryFn } from "@/lib/stories.functions";
import { SoftDissolve } from "@/components/fs/SoftDissolve";
import socialPreview from "@/assets/walkthrough/social-preview.jpg.asset.json";
import { getRequestOrigin } from "@/lib/origin.functions";

const storyQuery = (id: string) =>
  queryOptions({
    queryKey: ["story", id],
    queryFn: () => getStoryFn({ data: { id } }),
    refetchInterval: 15_000,
  });

export const Route = createFileRoute("/s/$storyId/")({
  validateSearch: parseStoryEntrySearch,
  beforeLoad: ({ params, search, location }) => {
    const target = readerEntryRedirect(params.storyId, search, location.hash);
    if (target) throw redirect(target);
  },
  loader: async ({ params, context }) => {
    const [story, origin] = await Promise.all([
      context.queryClient.ensureQueryData(storyQuery(params.storyId)),
      getRequestOrigin(),
    ]);
    if (!story) throw notFound();
    return { story, origin };
  },
  head: ({ params, loaderData }) => {
    const url = `https://fictionstreams.com/s/${params.storyId}?view=jacket`;
    const story = loaderData?.story;
    const title = story ? `${story.title} — story details · fictionstreams` : "story details — fictionstreams";
    const description = story
      ? `${story.synopsis ?? story.tagline} · A collaborative story on fictionstreams by ${story.author}. Vote on what becomes canon and join the next round.`
      : "A collaborative story on fictionstreams. Vote on what becomes canon and join the next round.";
    const meta: Array<Record<string, string>> = [
      { title },
      { name: "description", content: description.slice(0, 300) },
      { property: "og:title", content: title },
      { property: "og:description", content: description.slice(0, 300) },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: url },
    ];
    const previewImage = story?.cover?.startsWith("https://")
      ? story.cover
      : loaderData
        ? `${loaderData.origin}${socialPreview.url}`
        : undefined;
    if (previewImage) {
      meta.push({ property: "og:image", content: previewImage });
      meta.push({ name: "twitter:image", content: previewImage });
    }
    return {
      meta,
      links: [{ rel: "canonical", href: url }],
      scripts: story
        ? [
            {
              type: "application/ld+json",
              children: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "CreativeWork",
                name: story.title,
                description: story.synopsis ?? story.tagline,
                url,
                image: story.cover,
                author: { "@type": "Person", name: story.author },
              }),
            },
          ]
        : undefined,
    };
  },
  component: StoryRoute,
  errorComponent: ({ error }) => (
    <div className="min-h-screen flex flex-col items-center justify-center text-center px-6">
      <p className="font-serif text-2xl lowercase">couldn't load story.</p>
      <p className="mt-2 text-[12px] text-foreground/50">{error instanceof Error ? error.message : "unknown error"}</p>
    </div>
  ),
  notFoundComponent: () => (
    <div className="min-h-screen flex flex-col items-center justify-center text-center px-6">
      <p className="font-serif text-2xl lowercase">story not found.</p>
      <Link to="/" className="mt-4 text-[12px] text-foreground/50 hover:text-foreground lowercase">
        ← back to discovery
      </Link>
    </div>
  ),
});

function StoryRoute() {
  const { storyId } = Route.useParams();
  const { beat } = Route.useSearch();
  const { user } = useFsUi();
  useRealtimeStory(storyId);
  const { data: story } = useSuspenseQuery(storyQuery(storyId));
  const [activeSeasonId, setActiveSeasonId] = useState("s01");
  if (!story) throw notFound();
  const isAuthor = !!user?.id && user.id === story.authorId;
  if (story.archived && !isAuthor) throw notFound();
  const isUpcoming = activeSeasonId !== "s01";

  return (
    <SoftDissolve className="min-h-screen bg-background text-foreground selection:bg-accent/20">
      <TopBar
        storyId={story.id}
        activeSeasonId={activeSeasonId}
        onSeasonChange={setActiveSeasonId}
        story={story}
      />
      <main className="mx-auto max-w-[480px] px-5 pt-3 pb-24 space-y-4">
        {story.archived && isAuthor && (
          <p className="text-xs text-muted-foreground">Archived — only you can see this story.</p>
        )}
        {isUpcoming ? (
          <SeasonUpcoming seasonId={activeSeasonId} />
        ) : (
          <>
            <StoryHeader story={story} {...(beat ? { beat } : {})} />
            <ContributorsRail
              participants={story.participants}
              action={isAuthor ? <CollaboratorsButton storyId={storyId} storyTitle={story.title} /> : undefined}
            />
          </>
        )}
      </main>
      {!isUpcoming && (
      <div className="fixed bottom-4 right-4 z-30 flex items-center gap-2 sm:right-[calc(50%-240px+12px)]">
      <ProducerStudio compact target={{ storyId }} />
      <AuthorTools
        inline
        visible={isAuthor && !isUpcoming}
        storyOnly
        closed={false}
        onCloseRound={() => {}}
        onPinBeat={() => {}}
        onMarkCanon={() => {}}
        storyId={story.id}
        storyTitle={story.title}
        storyTagline={story.tagline}
        currentCover={story.cover}
        archived={!!story.archived}
      />
      </div>
      )}
    </SoftDissolve>
  );
}
