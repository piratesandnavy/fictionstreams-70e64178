import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getAuthorProfileFn, getAuthorRankFn } from "@/lib/author.functions";
import { archiveStoryFn, updateStoryCoverFn } from "@/lib/stories.functions";
import { CoverPickerDialog } from "@/components/fs/CoverPickerDialog";
import { useFsUi } from "@/components/fs/FsUiContext";
import { useWallet } from "@/lib/use-wallet";
import { Pencil, MoreHorizontal, HelpCircle, LogOut } from "lucide-react";
import { BackButton } from "@/components/fs/BackButton";
import { DesktopShell, RailSection } from "@/components/fs/DesktopShell";
import { SoftDissolve } from "@/components/fs/SoftDissolve";
import { DictateButton } from "@/components/fs/DictateButton";
import { cn } from "@/lib/utils";

import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { upsertMyProfile } from "@/lib/profile.functions";
import { toast } from "sonner";
import { Sigil } from "@/components/fs/profile/Sigil";
import { Voice } from "@/components/fs/profile/Voice";
import { ConvictionOwn, ConvictionPublic } from "@/components/fs/profile/Conviction";
import { EstateOwn, EstatePublic } from "@/components/fs/profile/Estate";

export const Route = createFileRoute("/u/$handle")({
  head: ({ params }) => {
    const handle = params.handle.replace(/^@/, "");
    const url = `https://fictionstreams.com/u/${handle}`;
    const title = `@${handle} — author profile · fictionstreams`;
    const description = `Browse the canonical beats, live stakes, and contributor stats for @${handle} on fictionstreams — a collaborative micro-fiction community.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: url },
        { property: "og:type", content: "profile" },
        { name: "twitter:card", content: "summary" },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: ProfileRoute,
});

function ProfileRoute() {
  const { handle } = Route.useParams();
  const fullHandle = `@${handle.toLowerCase().replace(/^@/, "")}`;
  const fetchAuthor = useServerFn(getAuthorProfileFn);
  const fetchRank = useServerFn(getAuthorRankFn);
  const upsert = useServerFn(upsertMyProfile);
  const archive = useServerFn(archiveStoryFn);
  const updateCover = useServerFn(updateStoryCoverFn);
  const queryClient = useQueryClient();
  const router = useRouter();
  const [coverEditFor, setCoverEditFor] = useState<string | null>(null);

  const invalidateStoryQueries = () => {
    queryClient.invalidateQueries({ queryKey: ["author", fullHandle] });
    queryClient.invalidateQueries({ queryKey: ["stories"] });
    queryClient.invalidateQueries({ queryKey: ["story"] });
  };

  const archiveMutation = useMutation({
    mutationFn: (vars: { storyId: string; archived: boolean }) =>
      archive({ data: vars }),
    onSuccess: (res) => {
      toast.success(res.archived ? "story archived" : "story restored");
      invalidateStoryQueries();
    },
    onError: (e) =>
      toast.error(e instanceof Error ? e.message : "couldn't update story"),
  });

  const coverMutation = useMutation({
    mutationFn: (vars: { storyId: string; coverUrl: string | null }) =>
      updateCover({ data: vars }),
    onSuccess: () => {
      toast.success("cover updated");
      invalidateStoryQueries();
    },
    onError: (e) =>
      toast.error(e instanceof Error ? e.message : "couldn't update cover"),
  });

  const { user, isFollowing, toggleFollow, openWallet, openIntro, signOut } = useFsUi();
  const wallet = useWallet();

  const { data: author, isLoading } = useQuery({
    queryKey: ["author", fullHandle],
    queryFn: () => fetchAuthor({ data: { handle: fullHandle } }),
  });
  const { data: rank } = useQuery({
    queryKey: ["author-rank", fullHandle],
    queryFn: () => fetchRank({ data: { handle: fullHandle } }),
    enabled: !!author,
  });

  const isOwn = user?.handle === fullHandle;
  const following = author ? isFollowing(author.handle) : false;
  const [bio, setBio] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);

  const liveConvictions = useMemo(
    () => wallet.ledger.filter((r) => r.status === "active"),
    [wallet.ledger],
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-[640px] mx-auto px-6 pt-16 flex items-start gap-6">
          <div className="size-40 rounded-full ring-1 ring-foreground/10 animate-pulse" />
          <div className="flex-1 space-y-3 mt-4">
            <div className="h-px bg-foreground/10" />
            <div className="h-px bg-foreground/5" />
            <div className="h-px bg-foreground/5" />
            <div className="h-px bg-foreground/5" />
          </div>
        </div>
      </div>
    );
  }

  if (!author) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-center px-6">
        <p className="font-serif text-2xl lowercase">no such reader.</p>
        <Link to="/" className="mt-4 text-[12px] text-foreground/50 hover:text-foreground lowercase">
          back to discovery →
        </Link>
      </div>
    );
  }

  const displayBio = bio || author.bio || "";

  const saveBio = async () => {
    try {
      await upsert({ data: { bio: displayBio } });
      setEditOpen(false);
      router.invalidate();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "couldn't save");
    }
  };

  const railLeft = (
    <div>
      <RailSection label="profile">
        <div className="flex flex-col items-start gap-3">
          <Sigil
            handle={author.handle}
            accepted={author.accepted}
            biggestWonStake={author.biggestWonStake}
            hueClass={author.hue}
          />
          <div>
            <div className="font-serif text-lg lowercase">{author.handle}</div>
            {rank && rank.rank > 0 && (
              <div className="text-[10px] text-foreground/45 lowercase tabular-nums mt-0.5">
                #{rank.rank} / {rank.total.toLocaleString()}
              </div>
            )}
          </div>
        </div>
      </RailSection>
      <RailSection label="stats">
        <ul className="space-y-1.5 text-[11px] lowercase">
          <li className="flex justify-between text-foreground/65">
            <span>canonized words</span>
            <span className="tabular-nums">{author.canonizedWords.toLocaleString()}</span>
          </li>
          <li className="flex justify-between text-foreground/65">
            <span>accepted beats</span>
            <span className="tabular-nums">{author.accepted}</span>
          </li>
          {author.winRate > 0 && (
            <li className="flex justify-between text-foreground/65">
              <span>win rate</span>
              <span className="tabular-nums">{author.winRate}%</span>
            </li>
          )}
        </ul>
      </RailSection>
    </div>
  );

  const railRight = (
    <div>
      <RailSection label="conviction">
        {isOwn ? (
          <ConvictionOwn rows={liveConvictions} />
        ) : (
          <ConvictionPublic
            stakeCount={author.activeStakeCount}
            storyCount={author.activeStakeStoryCount}
          />
        )}
      </RailSection>
      <RailSection label="estate">
        {isOwn ? (
          <EstateOwn
            balance={wallet.balance}
            pending={wallet.pending}
            lifetimeEarned={wallet.lifetimeEarned}
            lifetimeLost={wallet.lifetimeLost}
            onAddCredits={openWallet}
          />
        ) : (
          <EstatePublic lifetimeWon={author.lifetimeWon} />
        )}
      </RailSection>
    </div>
  );

  return (
    <SoftDissolve className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-20 bg-background/85 backdrop-blur-sm hidden lg:block">
        <div className="max-w-[640px] mx-auto px-6 py-3 flex items-center gap-2 lg:max-w-[1280px]">
          <BackButton fallback={{ to: "/" }} label="back to discovery" />
          <span className="text-[11px] text-foreground/40 lowercase">profile</span>
        </div>
      </header>

      <DesktopShell
        railTopClassName="top-14"
        left={railLeft}
        right={railRight}
        center={
          <main className="max-w-[640px] mx-auto px-6 pt-3 lg:pt-8 pb-24">
            {/* Identity card — mobile only; desktop uses the left rail */}
            <section className="lg:hidden">
              <div className="relative rounded-3xl bg-gradient-to-b from-foreground/[0.03] to-transparent ring-1 ring-foreground/5 px-6 pt-8 pb-6 overflow-hidden">
                {/* decorative top glow */}
                <div className="pointer-events-none absolute inset-x-0 -top-24 h-48 bg-[radial-gradient(closest-side,_color-mix(in_oklab,_var(--color-accent)_18%,_transparent),_transparent)]" aria-hidden />

                <BackButton
                  fallback={{ to: "/" }}
                  label="back to discovery"
                  className="absolute top-3 left-3 z-10 p-1.5 ring-1 ring-foreground/10 bg-background/60 backdrop-blur-sm text-foreground/55"
                />

                {rank && rank.rank > 0 && (
                  <span
                    className="absolute top-3 right-3 text-[10px] text-foreground/50 lowercase tabular-nums px-2 py-0.5 rounded-full ring-1 ring-foreground/10 bg-background/60 backdrop-blur-sm"
                    title={`${rank.words.toLocaleString()} canonized words`}
                  >
                    #{rank.rank} / {rank.total.toLocaleString()}
                  </span>
                )}

                <div className="relative flex flex-col items-center text-center">
                  <Sigil
                    handle={author.handle}
                    accepted={author.accepted}
                    biggestWonStake={author.biggestWonStake}
                    hueClass={author.hue}
                  />
                  <h1 className="font-serif text-3xl lowercase mt-5 leading-none">
                    {author.handle}
                  </h1>
                  {displayBio && (
                    <p className="mt-2.5 text-[13px] text-foreground/60 lowercase leading-snug max-w-[34ch]">
                      {displayBio}
                    </p>
                  )}

                  {/* stats row */}
                  <dl className="mt-5 flex items-stretch divide-x divide-foreground/10 rounded-full ring-1 ring-foreground/10 bg-background/40 backdrop-blur-sm">
                    <div className="px-4 py-2 text-center">
                      <dt className="text-[9px] tracking-widest uppercase text-foreground/40">words</dt>
                      <dd className="font-serif text-sm tabular-nums text-foreground/85 mt-0.5">
                        {author.canonizedWords.toLocaleString()}
                      </dd>
                    </div>
                    <div className="px-4 py-2 text-center">
                      <dt className="text-[9px] tracking-widest uppercase text-foreground/40">beats</dt>
                      <dd className="font-serif text-sm tabular-nums text-foreground/85 mt-0.5">
                        {author.accepted}
                      </dd>
                    </div>
                    {author.winRate > 0 && (
                      <div className="px-4 py-2 text-center">
                        <dt className="text-[9px] tracking-widest uppercase text-foreground/40">win</dt>
                        <dd className="font-serif text-sm tabular-nums text-foreground/85 mt-0.5">
                          {author.winRate}%
                        </dd>
                      </div>
                    )}
                  </dl>

                  {/* actions */}
                  <div className="flex flex-wrap items-center justify-center gap-2 mt-5">
                    {isOwn ? (
                      <>
                        <button
                          onClick={() => {
                            setBio(author.bio ?? "");
                            setEditOpen(true);
                          }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] lowercase ring-1 ring-foreground/15 hover:ring-foreground/30 bg-background/60 transition-colors"
                        >
                          <Pencil className="size-3" />
                          edit bio
                        </button>
                        <button
                          onClick={openIntro}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] lowercase ring-1 ring-foreground/15 hover:ring-foreground/30 bg-background/60 transition-colors"
                        >
                          <HelpCircle className="size-3" />
                          how it works
                        </button>
                        <button
                          onClick={() => setSignOutOpen(true)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] lowercase ring-1 ring-foreground/15 hover:ring-foreground/30 text-foreground/60 bg-background/60 transition-colors"
                        >
                          <LogOut className="size-3" />
                          sign out
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => toggleFollow(author.handle)}
                        className={cn(
                          "px-4 py-1.5 rounded-full text-[11px] lowercase ring-1 transition-colors",
                          following
                            ? "ring-accent/40 bg-accent/10 text-foreground"
                            : "ring-foreground/15 hover:ring-foreground/30 bg-background/60",
                        )}
                      >
                        {following ? "backing" : "back"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Desktop identity band — name + bio + actions, sigil lives in left rail */}
            <section className="hidden lg:block">
              <h1 className="font-serif text-4xl lowercase">{author.handle}</h1>
              {displayBio && (
                <p className="mt-3 text-[14px] text-foreground/65 lowercase leading-relaxed max-w-prose">
                  {displayBio}
                </p>
              )}
              <div className="flex items-center gap-2 mt-6">
                {isOwn ? (
                  <>
                    <button
                      onClick={() => {
                        setBio(author.bio ?? "");
                        setEditOpen(true);
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] lowercase ring-1 ring-foreground/15 hover:ring-foreground/30 transition-colors"
                    >
                      <Pencil className="size-3" />
                      edit bio
                    </button>
                    <button
                      onClick={openIntro}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] lowercase ring-1 ring-foreground/15 hover:ring-foreground/30 transition-colors"
                    >
                      <HelpCircle className="size-3" />
                      how it works
                    </button>
                    <button
                      onClick={() => setSignOutOpen(true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] lowercase ring-1 ring-foreground/15 hover:ring-foreground/30 text-foreground/60 transition-colors"
                    >
                      <LogOut className="size-3" />
                      sign out
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => toggleFollow(author.handle)}
                    className={cn(
                      "px-3 py-1.5 rounded-full text-[11px] lowercase ring-1 transition-colors",
                      following
                        ? "ring-accent/40 bg-accent/10 text-foreground"
                        : "ring-foreground/15 hover:ring-foreground/30",
                    )}
                  >
                    {following ? "backing" : "back"}
                  </button>
                )}
              </div>
            </section>


            {/* Estate — mobile only (rail on desktop) */}
            <section className="mt-12 pt-8 border-t border-foreground/5 lg:hidden">
              <p className="text-[9px] tracking-[0.18em] text-foreground/30 uppercase mb-4">estate</p>
              {isOwn ? (
                <EstateOwn
                  balance={wallet.balance}
                  pending={wallet.pending}
                  lifetimeEarned={wallet.lifetimeEarned}
                  lifetimeLost={wallet.lifetimeLost}
                  onAddCredits={openWallet}
                />
              ) : (
                <EstatePublic lifetimeWon={author.lifetimeWon} />
              )}
            </section>

            {/* Conviction — mobile only (rail on desktop) */}
            <section className="mt-10 pt-8 border-t border-foreground/5 lg:hidden">
              <p className="text-[9px] tracking-[0.18em] text-foreground/30 uppercase mb-4">conviction</p>
              {isOwn ? (
                <ConvictionOwn rows={liveConvictions} />
              ) : (
                <ConvictionPublic
                  stakeCount={author.activeStakeCount}
                  storyCount={author.activeStakeStoryCount}
                />
              )}
            </section>

            {/* Voice — moved lower, just before stories you steward */}
            <section className="mt-10 pt-8 border-t border-foreground/5">
              <p className="text-[9px] tracking-[0.18em] text-foreground/30 uppercase mb-4">voice</p>
              <Voice beats={author.recent} />
            </section>


            {/* Own-only: stories you steward */}
            {isOwn && author.stories.length > 0 && (
              <section className="mt-10 pt-8 border-t border-foreground/5">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-[9px] tracking-[0.18em] text-foreground/30 uppercase">
                    stories you steward
                  </p>
                  <Link
                    to="/create"
                    className="text-[10px] text-accent hover:opacity-80 lowercase"
                  >
                    + new
                  </Link>
                </div>
                <ul className="space-y-1.5">
                  {author.stories.map((s) => (
                    <li key={s.id} className="flex items-center gap-2 py-1.5 group">
                      <Link
                        to="/s/$storyId"
                        params={{ storyId: s.id }}
                        className="flex-1 min-w-0 flex items-center justify-between gap-3"
                      >
                        <span
                          className={cn(
                            "font-serif text-sm lowercase truncate group-hover:text-foreground",
                            s.archived ? "text-foreground/40 italic" : "text-foreground/80",
                          )}
                        >
                          {s.title}
                        </span>
                        <span className="text-[10px] text-foreground/35 lowercase shrink-0">
                          {s.archived ? "archived" : `${s.status} · ${s.contributors}`}
                        </span>
                      </Link>
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          className="p-1 text-foreground/30 hover:text-foreground/70 transition-colors"
                          aria-label={`actions for ${s.title}`}
                        >
                          <MoreHorizontal className="size-3.5" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="min-w-[160px]">
                          <DropdownMenuItem
                            onSelect={() => setCoverEditFor(s.id)}
                            className="text-xs lowercase"
                          >
                            change cover
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            disabled={archiveMutation.isPending}
                            onSelect={() =>
                              archiveMutation.mutate({ storyId: s.id, archived: !s.archived })
                            }
                            className="text-xs lowercase"
                          >
                            {s.archived ? "unarchive" : "archive"}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </main>
        }
      />


      <Sheet open={editOpen} onOpenChange={setEditOpen}>
        <SheetContent side="bottom" className="bg-background border-foreground/5 rounded-t-2xl sm:max-w-[480px] sm:mx-auto">
          <SheetHeader>
            <SheetTitle className="font-serif text-xl lowercase font-normal">
              edit bio
            </SheetTitle>
          </SheetHeader>
          <div className="relative mt-4">
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value.slice(0, 140))}
              rows={3}
              className="w-full bg-foreground/[0.02] ring-1 ring-foreground/10 rounded-xl p-3 pr-10 text-sm font-serif resize-none focus:outline-none focus:ring-foreground/30"
            />
            <DictateButton
              className="absolute bottom-2 right-2"
              onAppend={(t) =>
                setBio((prev) => (prev ? `${prev} ${t}` : t).slice(0, 140))
              }
            />
          </div>
          <div className="flex justify-end gap-2 mt-3">
            <button
              onClick={() => setEditOpen(false)}
              className="px-3 py-1.5 text-[12px] lowercase text-foreground/60"
            >
              cancel
            </button>
            <button
              onClick={saveBio}
              className="px-4 py-1.5 text-[12px] lowercase bg-foreground text-background rounded-full"
            >
              save
            </button>
          </div>
        </SheetContent>
      </Sheet>

      {(() => {
        const activeStory = author.stories.find((s) => s.id === coverEditFor);
        if (!activeStory) return null;
        return (
          <CoverPickerDialog
            open={!!coverEditFor}
            onOpenChange={(v) => !v && setCoverEditFor(null)}
            current={activeStory.cover}
            title={activeStory.title}
            tagline={activeStory.tagline ?? ""}
            onPick={(url) => {
              coverMutation.mutate({ storyId: activeStory.id, coverUrl: url });
              setCoverEditFor(null);
            }}
          />
        );
      })()}

      <AlertDialog open={signOutOpen} onOpenChange={setSignOutOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="lowercase">sign out?</AlertDialogTitle>
            <AlertDialogDescription className="lowercase">
              you can sign back in any time. your stakes and follows stay.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="lowercase">cancel</AlertDialogCancel>
            <AlertDialogAction
              className="lowercase"
              onClick={() => {
                void signOut();
              }}
            >
              sign out
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SoftDissolve>
  );
}
