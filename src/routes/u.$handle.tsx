import { isAiResidentHandle } from "@/lib/ai-coauthors";
import { AiResidentBadge } from "@/components/fs/AiResidentBadge";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  BookOpen,
  Camera,
  Clapperboard,
  HelpCircle,
  LogOut,
  MoreHorizontal,
  Pencil,
  Plus,
  Star,
  Users,
  Wallet,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { getAuthorProfileFn, getAuthorRankFn } from "@/lib/author.functions";
import {
  getMyProfileHubFn,
  getProfileHubFn,
  getProfileVisualMediaFn,
} from "@/lib/profile-hub.functions";
import { ownsProfile } from "@/lib/profile-access";
import type { ProfileStory } from "@/lib/profile-hub.server";
import { upsertMyProfile } from "@/lib/profile.functions";
import { archiveStoryFn, updateStoryCoverFn } from "@/lib/stories.functions";
import { useWallet } from "@/lib/use-wallet";
import { useFsUi } from "@/components/fs/FsUiContext";
import { BackButton } from "@/components/fs/BackButton";
import { CoverPickerDialog } from "@/components/fs/CoverPickerDialog";
import { DictateButton } from "@/components/fs/DictateButton";
import { NotificationsBell } from "@/components/fs/NotificationsBell";
import { ProfileAvatar } from "@/components/fs/profile/ProfileAvatar";
import { ProfileShelf } from "@/components/fs/profile/ProfileShelf";
import { ProfileNetwork } from "@/components/fs/profile/ProfileNetwork";
import { ProfileWallet } from "@/components/fs/profile/ProfileWallet";
import { VisualFrame } from "@/components/fs/VisualFrame";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { toast } from "sonner";
import type { ArtStyleId } from "@/lib/art-styles";
import { supabase } from "@/integrations/supabase/client";
import { optimizeAvatarFile } from "@/lib/avatar-image";

const normalizeHandle = (handle: string) => `@${handle.replace(/^@/, "").toLowerCase()}`;
const authorOptions = (handle: string) =>
  queryOptions({
    queryKey: ["author", handle],
    queryFn: () => getAuthorProfileFn({ data: { handle } }),
  });
const hubOptions = (handle: string) =>
  queryOptions({
    queryKey: ["profile-hub", handle],
    queryFn: () => getProfileHubFn({ data: { handle } }),
    staleTime: 15_000,
  });

export const Route = createFileRoute("/u/$handle")({
  validateSearch: (search): { shelf?: string } => ({
    ...(typeof search["shelf"] === "string" ? { shelf: search["shelf"] } : {}),
  }),
  loader: async ({ context, params }) => {
    const handle = normalizeHandle(params.handle);
    const [author] = await Promise.all([
      context.queryClient.ensureQueryData(authorOptions(handle)),
      context.queryClient.ensureQueryData(hubOptions(handle)),
    ]);
    return { avatarUrl: author?.avatarUrl ?? null };
  },
  head: ({ params, loaderData }) => {
    const handle = params.handle.replace(/^@/, "");
    const title = `@${handle} · Creative profile — FictionStreams`;
    const description = `Explore @${handle}'s stories, canon drops, produced visuals, and creative community on FictionStreams.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "profile" },
        { name: "twitter:card", content: "summary" },
        ...(loaderData?.avatarUrl?.startsWith("https://")
          ? [
              { property: "og:image", content: loaderData.avatarUrl },
              { name: "twitter:image", content: loaderData.avatarUrl },
            ]
          : []),
      ],
      links: [{ rel: "canonical", href: `https://www.fictionstreams.com/u/${handle}` }],
    };
  },
  component: ProfileRoute,
});

const tabClass =
  "min-w-0 flex-1 flex-col sm:flex-row rounded-none px-1 py-3 text-xs gap-1.5 data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-foreground";

function ProfileRoute() {
  const { handle } = Route.useParams();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const fullHandle = normalizeHandle(handle);
  const { data: author } = useSuspenseQuery(authorOptions(fullHandle));
  const { data: hub } = useSuspenseQuery(hubOptions(fullHandle));
  const {
    user,
    following: followedPeople,
    isFollowing,
    toggleFollow,
    openWallet,
    openStore,
    signOut,
  } = useFsUi();
  const isOwn = !!author && ownsProfile(user?.id ?? null, author.id);
  const qc = useQueryClient();
  const wallet = useWallet();
  const fetchPrivate = useServerFn(getMyProfileHubFn);
  const fetchMedia = useServerFn(getProfileVisualMediaFn);
  const rankFn = useServerFn(getAuthorRankFn);
  const saveProfile = useServerFn(upsertMyProfile);
  const archive = useServerFn(archiveStoryFn);
  const updateCover = useServerFn(updateStoryCoverFn);
  const [tab, setTab] = useState("creatives");
  const [networkTab, setNetworkTab] = useState("followers");
  const [creativeTab, setCreativeTab] = useState("stories");
  const [editOpen, setEditOpen] = useState(false);
  const [bio, setBio] = useState("");
  const [coverEditFor, setCoverEditFor] = useState<string | null>(null);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const privateQuery = useQuery({
    queryKey: ["profile-private", user?.id ?? "anon"],
    queryFn: () => fetchPrivate(),
    enabled: isOwn,
    staleTime: 10_000,
  });
  const privateData = isOwn ? privateQuery.data : undefined;
  const { data: rank } = useQuery({
    queryKey: ["author-rank", fullHandle],
    queryFn: () => rankFn({ data: { handle: fullHandle } }),
    enabled: !!author,
  });
  const visualIds = (hub?.visuals ?? []).map((v) => v.id);
  const { data: media } = useQuery({
    queryKey: ["drop-visuals", "profile", fullHandle, user?.id ?? "anon", visualIds],
    queryFn: () => fetchMedia({ data: { visualIds } }),
    enabled: !!user && !!visualIds.length,
    staleTime: 15 * 60_000,
  });

  useEffect(() => {
    qc.invalidateQueries({ queryKey: ["profile-hub"] });
  }, [followedPeople, qc]);
  useEffect(() => {
    setTab("creatives");
  }, [fullHandle, isOwn]);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["author", fullHandle] });
    qc.invalidateQueries({ queryKey: ["profile-hub", fullHandle] });
    qc.invalidateQueries({ queryKey: ["profile-private"] });
    qc.invalidateQueries({ queryKey: ["stories"] });
    qc.invalidateQueries({ queryKey: ["story"] });
    qc.invalidateQueries({ queryKey: ["producer-studio"] });
  };
  const edit = useMutation({
    mutationFn: () => saveProfile({ data: { bio } }),
    onSuccess: () => {
      setEditOpen(false);
      refresh();
      toast.success("Profile updated");
    },
    onError: (e) => toast.error(e.message),
  });
  const uploadPhoto = useMutation({
    mutationFn: async (file: File) => {
      if (!user) throw new Error("Sign in to add a profile photo.");
      const { blob, contentType } = await optimizeAvatarFile(file);
      const extension = contentType === "image/webp" ? "webp" : "jpg";
      const path = `${user.id}/avatar.${extension}`;
      const { error } = await supabase.storage
        .from("profile-avatars")
        .upload(path, blob, { contentType, upsert: true });
      if (error) throw new Error("Couldn't upload your photo. Please try again.");
      const {
        data: { publicUrl },
      } = supabase.storage.from("profile-avatars").getPublicUrl(path);
      const updated = await saveProfile({ data: { avatarUrl: `${publicUrl}?v=${Date.now()}` } });
      const previousExtension = extension === "webp" ? "jpg" : "webp";
      await supabase.storage
        .from("profile-avatars")
        .remove([`${user.id}/avatar.${previousExtension}`]);
      return updated;
    },
    onSuccess: () => {
      refresh();
      toast.success("Profile photo updated");
    },
    onError: (error) => toast.error(error.message),
  });
  const removePhoto = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Sign in to change your profile photo.");
      const updated = await saveProfile({ data: { avatarUrl: null } });
      await supabase.storage
        .from("profile-avatars")
        .remove([`${user.id}/avatar.webp`, `${user.id}/avatar.jpg`]);
      return updated;
    },
    onSuccess: () => {
      refresh();
      toast.success("Profile photo removed");
    },
    onError: (error) => toast.error(error.message),
  });
  const archiveMutation = useMutation({
    mutationFn: (story: ProfileStory) =>
      archive({ data: { storyId: story.id, archived: !story.archived } }),
    onSuccess: refresh,
    onError: (e) => toast.error(e.message),
  });
  const coverMutation = useMutation({
    mutationFn: (data: { storyId: string; coverUrl: string | null; coverStyle?: ArtStyleId }) =>
      updateCover({ data }),
    onSuccess: refresh,
    onError: (e) => toast.error(e.message),
  });

  if (!author || !hub)
    return (
      <main className="mx-auto max-w-3xl px-6 py-20">
        <h1 className="font-serif text-3xl">No such reader.</h1>
        <Button asChild variant="link" className="mt-4">
          <Link to="/">Back to discovery</Link>
        </Button>
      </main>
    );

  const ownStories: ProfileStory[] = author.stories.map((s) => ({
    id: s.id,
    title: s.title,
    cover: s.cover,
    tagline: s.tagline ?? "",
    status: s.status,
    archived: s.archived,
    role: "creator",
    lastBranch: null,
    contributors: s.contributors,
    closesAt: s.closesAt,
    canonDrops: 0,
    readDrops: 0,
  }));
  const stories = privateData?.stories ?? [
    ...ownStories,
    ...hub.coStories.filter((s) => !ownStories.some((o) => o.id === s.id)),
  ];
  const hasCreated = stories.some((story) => story.role === "creator");
  const hasContributed = stories.some((story) => story.role !== "creator");
  const shelfFilter =
    search.shelf === "created" || search.shelf === "contributed" ? search.shelf : "all";
  const visibleStories = stories.filter(
    (story) =>
      shelfFilter === "all" ||
      (shelfFilter === "created" ? story.role === "creator" : story.role !== "creator"),
  );
  const visuals = hub.visuals.map((v) => {
    const access = user ? media?.find((m) => m.id === v.id) : undefined;
    return {
      ...v,
      mediaUrl: access?.mediaUrl ?? null,
      panelUrls: access?.panelUrls ?? [],
      locked: !access?.mediaUrl,
      isMine: access?.isMine ?? false,
    };
  });
  const activeCoverStory = stories.find((s) => s.id === coverEditFor);
  const isBacking = isFollowing(author.handle);
  const memberSince = new Date(hub.joinedAt).toLocaleDateString("en", {
    month: "short",
    year: "numeric",
  });

  return (
    <main className="mx-auto min-h-screen max-w-[1080px] px-5 pb-28 sm:px-8">
      <header className="flex items-center justify-between border-b border-border py-4">
        <BackButton fallback={{ to: "/" }} label="Back to discovery" />
        <span className="text-[11px] text-muted-foreground">FictionStreams / Profile</span>
        {isOwn ? (
          <div className="flex items-center gap-1">
            <NotificationsBell />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Profile options">
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild>
                  <Link to="/how-it-works">
                    <HelpCircle />
                    How it works
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setSignOutOpen(true)}>
                  <LogOut />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ) : (
          <span className="w-9" />
        )}
      </header>

      <section className="border-b border-border py-8 sm:py-12">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-5 sm:gap-8">
          <ProfileAvatar
            handle={author.handle}
            avatarUrl={author.avatarUrl}
            hueClass={author.hue}
            size={112}
            eager
            className="mt-1 shadow-[0_10px_30px_color-mix(in_oklab,var(--foreground)_10%,transparent)]"
          />
          <div className="min-w-0">
            <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
              Writer · Reader · Producer
            </p>
            <h1 className="wrap-anywhere font-serif text-3xl italic leading-tight tracking-[-0.01em] text-foreground sm:text-4xl lg:text-5xl">
              {author.handle}
            </h1>
            {isAiResidentHandle(author.handle) && <AiResidentBadge className="mt-3" />}
            <p className="mt-4 text-xs text-muted-foreground">
              Joined {memberSince}
              {rank && rank.rank > 0 ? ` · Writer #${rank.rank} of ${rank.total}` : ""}
            </p>
          </div>
        </div>
        {author.bio && (
          <p className="mt-6 max-w-2xl whitespace-pre-wrap break-words font-book text-lg leading-relaxed text-foreground/80">
            {author.bio}
          </p>
        )}
        <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3">
          <Button
            variant="link"
            className="h-auto gap-2 p-0 text-sm text-foreground"
            onClick={() => {
              setTab("network");
              setNetworkTab("followers");
            }}
          >
            <span className="font-serif text-3xl tabular-nums">{hub.followers.length}</span>
            <span className="text-muted-foreground">Followers</span>
          </Button>
          <Button
            variant="link"
            className="h-auto gap-2 p-0 text-sm text-foreground"
            onClick={() => {
              setTab("network");
              setNetworkTab("following");
            }}
          >
            <span className="font-serif text-3xl tabular-nums">{hub.following.length}</span>
            <span className="text-muted-foreground">Following</span>
          </Button>
          <span className="flex items-baseline gap-2 text-sm text-muted-foreground">
            <strong className="font-serif text-3xl font-normal text-foreground tabular-nums">
              {author.accepted}
            </strong>{" "}
            canon drops
          </span>
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          {isOwn ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setBio(author.bio ?? "");
                  setEditOpen(true);
                }}
              >
                <Pencil />
                Edit profile
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={uploadPhoto.isPending}
                onClick={() => photoInputRef.current?.click()}
              >
                <Camera />
                {uploadPhoto.isPending
                  ? "Uploading…"
                  : author.avatarUrl
                    ? "Change photo"
                    : "Add photo"}
              </Button>
            </>
          ) : (
            <Button
              variant={isBacking ? "secondary" : "default"}
              onClick={() => toggleFollow(author.handle)}
            >
              {isBacking ? <UserCheck /> : <UserPlus />}
              {isBacking ? "Following" : "Follow"}
            </Button>
          )}
        </div>
      </section>

      {isOwn && (
        <section
          aria-label="Your star balance"
          className="flex items-center justify-between gap-3 border-y border-accent/30 bg-accent/10 px-4 py-5 sm:px-6"
        >
          <div>
            <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <Wallet className="size-3" />
              Your wallet
            </p>
            <p className="mt-1 flex items-center gap-2 font-serif text-3xl tabular-nums">
              <Star className="size-5 text-accent" />
              {wallet.isLoading ? "—" : wallet.balance.toLocaleString()}
              <span className="font-sans text-xs text-muted-foreground">stars</span>
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {wallet.pending.toLocaleString()} stars in active rounds
            </p>
            <p className="text-[11px] text-muted-foreground">Earn stars by betting on winning branches</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Button size="sm" onClick={openStore}>
              <Plus />
              Add stars
            </Button>
            <Button
              size="sm"
              variant="link"
              className="h-auto p-0 text-xs"
              onClick={() => setTab("wallet")}
            >
              View activity →
            </Button>
          </div>
        </section>
      )}

      <Tabs value={tab} onValueChange={setTab} className="mt-5">
        <TabsList className="flex h-auto w-full justify-start rounded-none border-b border-border bg-transparent p-0">
          <TabsTrigger value="creatives" className={tabClass}>
            <Clapperboard className="size-3.5" />
            Creatives
          </TabsTrigger>
          {isOwn && (
            <TabsTrigger value="following" className={tabClass}>
              <BookOpen className="size-3.5" />
              Following
            </TabsTrigger>
          )}
          <TabsTrigger value="network" className={tabClass}>
            <Users className="size-3.5" />
            Network
          </TabsTrigger>
          {isOwn && (
            <TabsTrigger value="wallet" className={tabClass}>
              <Wallet className="size-3.5" />
              Wallet
            </TabsTrigger>
          )}
        </TabsList>
        <TabsContent value="creatives" className="mt-7">
          <Tabs value={creativeTab} onValueChange={setCreativeTab}>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <TabsList className="rounded-md">
                <TabsTrigger value="stories" className="text-xs">
                  Stories · {stories.length}
                </TabsTrigger>
                <TabsTrigger value="drops" className="text-xs">
                  Canon · {author.accepted}
                </TabsTrigger>
                <TabsTrigger value="visuals" className="text-xs">
                  Visuals · {visuals.length}
                </TabsTrigger>
              </TabsList>
              {isOwn && (
                <Button variant="ghost" size="sm" asChild>
                  <Link to="/create">
                    <Plus />
                    New story
                  </Link>
                </Button>
              )}
            </div>
            <TabsContent value="stories">
              {((hasCreated && hasContributed) || shelfFilter !== "all") && (
                <div
                  className="mb-6 flex flex-wrap gap-1 rounded-full bg-secondary/60 p-1 sm:inline-flex"
                  aria-label="Filter story shelf"
                >
                  {(
                    [
                      { id: "all", label: "All stories" },
                      { id: "created", label: "Founded" },
                      { id: "contributed", label: "Co-authored" },
                    ] as const
                  ).map((filter) => (
                    <Button
                      key={filter.id}
                      type="button"
                      variant={shelfFilter === filter.id ? "secondary" : "ghost"}
                      size="sm"
                      className="rounded-full text-xs"
                      aria-pressed={shelfFilter === filter.id}
                      onClick={() =>
                        navigate({
                          to: ".",
                          search: filter.id === "all" ? {} : { shelf: filter.id },
                          replace: true,
                        })
                      }
                    >
                      {filter.label}
                    </Button>
                  ))}
                </div>
              )}
              {visibleStories.length === 0 && stories.length > 0 ? (
                <div className="border border-dashed border-border px-6 py-12 text-center">
                  <h3 className="font-serif text-3xl">No stories in this view</h3>
                  <p className="mt-2 font-book text-base text-foreground/70">
                    Return to the full shelf to see every founded and co-authored story.
                  </p>
                  <Button
                    variant="outline"
                    className="mt-5"
                    onClick={() => navigate({ to: ".", search: {}, replace: true })}
                  >
                    All stories
                  </Button>
                </div>
              ) : (
                <ProfileShelf
                  stories={visibleStories}
                  own={isOwn}
                  {...(isOwn
                    ? {
                        onCover: setCoverEditFor,
                        onArchive: (story: ProfileStory) => archiveMutation.mutate(story),
                        busy: archiveMutation.isPending,
                      }
                    : {})}
                />
              )}
            </TabsContent>
            <TabsContent value="drops">
              <h2 className="mb-5 font-serif text-2xl">Canon drops</h2>
              {!author.recent.length && (
                <p className="py-6 text-sm text-muted-foreground">No canon drops yet.</p>
              )}
              <div className="divide-y divide-border">
                {author.recent.map((drop) => (
                  <Link
                    key={drop.id}
                    to="/s/$storyId/read"
                    params={{ storyId: drop.storyId }}
                    search={{ beat: drop.id }}
                    className="block py-6"
                  >
                    <p className="font-serif text-2xl leading-relaxed">{drop.text}</p>
                    <p className="mt-3 text-xs text-muted-foreground">Read in story →</p>
                  </Link>
                ))}
              </div>
            </TabsContent>
            <TabsContent value="visuals">
              {!visuals.length && (
                <p className="py-6 text-sm text-muted-foreground">No produced visuals yet.</p>
              )}
              <div className="grid items-start gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {visuals.map((visual) => (
                  <article key={visual.id} className="min-w-0">
                    <VisualFrame v={visual} />
                    <Link
                      className="mt-2 block font-serif text-xl"
                      to="/s/$storyId/read"
                      params={{ storyId: visual.storyId }}
                      search={{ beat: visual.branchId }}
                    >
                      {visual.storyTitle} →
                    </Link>
                  </article>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </TabsContent>
        {isOwn && (
          <TabsContent value="following" className="mt-7">
            <h2 className="font-serif text-2xl">Your reading shelf</h2>
            <div className="mt-5">
              {privateQuery.isLoading ? (
                <p className="text-sm text-muted-foreground">Loading your stories…</p>
              ) : privateQuery.isError ? (
                <ProfileRetry onRetry={() => privateQuery.refetch()} />
              ) : (
                <ProfileShelf stories={privateData?.shelf ?? []} reading />
              )}
            </div>
          </TabsContent>
        )}
        <TabsContent value="network" className="mt-7">
          <Tabs value={networkTab} onValueChange={setNetworkTab}>
            <TabsList>
              <TabsTrigger value="followers">Followers · {hub.followers.length}</TabsTrigger>
              <TabsTrigger value="following">Following · {hub.following.length}</TabsTrigger>
            </TabsList>
            <TabsContent value="followers">
              <ProfileNetwork people={hub.followers} empty="No followers yet." />
            </TabsContent>
            <TabsContent value="following">
              <ProfileNetwork people={hub.following} empty="Not following anyone yet." />
            </TabsContent>
          </Tabs>
        </TabsContent>
        {isOwn && (
          <TabsContent value="wallet" className="mt-7">
            {privateQuery.isLoading ? (
              <p className="text-sm text-muted-foreground">Loading wallet activity…</p>
            ) : privateQuery.isError ? (
              <ProfileRetry onRetry={() => privateQuery.refetch()} />
            ) : (
              <ProfileWallet
                earnings={privateData?.producerEarned ?? 0}
                unlocks={privateData?.unlockCount ?? 0}
                activity={privateData?.activity ?? []}
                onTopUp={openStore}
              />
            )}
          </TabsContent>
        )}
      </Tabs>

      <Sheet open={editOpen} onOpenChange={setEditOpen}>
        <SheetContent side="bottom" className="mx-auto max-w-lg rounded-t-lg bg-background">
          <SheetHeader>
            <SheetTitle className="font-serif text-3xl font-normal">Edit profile</SheetTitle>
          </SheetHeader>
          <div className="mt-5 flex items-center gap-4 rounded-lg bg-secondary/45 p-4">
            <ProfileAvatar
              handle={author.handle}
              avatarUrl={author.avatarUrl}
              hueClass={author.hue}
              size={72}
            />
            <div className="min-w-0">
              <p className="text-sm font-medium">Profile photo</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                JPEG, PNG or WebP · up to 5 MB
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={uploadPhoto.isPending}
                  onClick={() => photoInputRef.current?.click()}
                >
                  <Camera />
                  {uploadPhoto.isPending ? "Uploading…" : "Choose photo"}
                </Button>
                {author.avatarUrl && (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={removePhoto.isPending}
                    onClick={() => removePhoto.mutate()}
                  >
                    {removePhoto.isPending ? "Removing…" : "Remove"}
                  </Button>
                )}
              </div>
            </div>
          </div>
          <label className="mt-5 block text-xs text-muted-foreground" htmlFor="profile-bio">
            Bio
          </label>
          <div className="relative mt-2">
            <textarea
              id="profile-bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={280}
              rows={4}
              className="w-full resize-none rounded-md border border-input bg-background p-3 pr-12 font-book text-base focus:outline-hidden focus:ring-1 focus:ring-ring"
            />
            <DictateButton
              className="absolute bottom-3 right-3"
              value={bio}
              onChange={setBio}
              maxLength={280}
            />
          </div>
          <p className="mt-1 text-right text-[11px] text-muted-foreground">{bio.length}/280</p>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button disabled={edit.isPending} onClick={() => edit.mutate()}>
              {edit.isPending ? "Saving…" : "Save profile"}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
      <input
        ref={photoInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label="Profile photo upload"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) uploadPhoto.mutate(file);
          event.target.value = "";
        }}
      />
      {activeCoverStory && (
        <CoverPickerDialog
          open={!!coverEditFor}
          onOpenChange={(open) => {
            if (!open) setCoverEditFor(null);
          }}
          current={activeCoverStory.cover}
          title={activeCoverStory.title}
          tagline={activeCoverStory.tagline}
          onPick={(url, coverStyle) => {
            coverMutation.mutate({
              storyId: activeCoverStory.id,
              coverUrl: url,
              ...(coverStyle ? { coverStyle } : {}),
            });
            setCoverEditFor(null);
          }}
        />
      )}
      <AlertDialog open={signOutOpen} onOpenChange={setSignOutOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Sign out?</AlertDialogTitle>
            <AlertDialogDescription>
              Your stories, stars, and follows stay with your account.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => signOut()}>Sign out</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}

function ProfileRetry({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="py-6">
      <p className="text-sm text-muted-foreground">Couldn't load your details.</p>
      <Button variant="outline" size="sm" className="mt-3" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
