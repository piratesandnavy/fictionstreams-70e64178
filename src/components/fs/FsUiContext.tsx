import { createContext, useContext, useEffect, useState, useCallback, useRef, type ReactNode } from "react";
import type { Notification, NotificationType } from "@/lib/mock-notifications";
import { supabase } from "@/integrations/supabase/client";
import { getMyProfile, upsertMyProfile } from "@/lib/profile.functions";
import {
  getSocialFn,
  toggleFollowFn,
  addNotificationFn,
  markAllReadFn,
  type NotificationKind,
  type SocialState,
} from "@/lib/social.functions";
import { useServerFn } from "@tanstack/react-start";
import { useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export type User = { id: string; handle: string; hue: string } | null;

type FsUi = {
  authorHandle: string | null;
  openAuthor: (handle: string) => void;
  closeAuthor: () => void;
  walletOpen: boolean;
  openWallet: () => void;
  closeWallet: () => void;
  storeOpen: boolean;
  openStore: () => void;
  closeStore: () => void;
  user: User;
  authReady: boolean;
  signIn: (handle: string, hue: string) => void;
  signOut: () => void;
  signInOpen: boolean;
  openSignIn: () => void;
  closeSignIn: () => void;
  notifications: Notification[];
  unreadCount: number;
  markAllRead: () => void;
  addNotification: (n: Omit<Notification, "id" | "when" | "unread">) => void;
  following: string[];
  isFollowing: (handle: string) => boolean;
  toggleFollow: (handle: string) => void;
  keymapOpen: boolean;
  openKeymap: () => void;
  closeKeymap: () => void;
  introOpen: boolean;
  openIntro: () => void;
  closeIntro: () => void;
  claimHandleOpen: boolean;
  openClaimHandle: () => void;
  closeClaimHandle: () => void;
};

const Ctx = createContext<FsUi | null>(null);

const PENDING_PROFILE_KEY = "fs_pending_profile";

type PendingProfile = { handle?: string; hue?: string };

function readPending(): PendingProfile {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(PENDING_PROFILE_KEY);
    return raw ? (JSON.parse(raw) as PendingProfile) : {};
  } catch {
    return {};
  }
}

function writePending(p: PendingProfile) {
  if (typeof window === "undefined") return;
  if (Object.keys(p).length === 0) localStorage.removeItem(PENDING_PROFILE_KEY);
  else localStorage.setItem(PENDING_PROFILE_KEY, JSON.stringify(p));
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d === 1) return "yesterday";
  if (d < 7) return `${d}d ago`;
  return new Date(iso).toLocaleDateString();
}

const KIND_TO_TYPE: Record<NotificationKind, NotificationType> = {
  branch_canon: "branch_canon",
  follow: "follow",
  reaction: "reaction",
  reply: "reply",
  round_settled: "round_settled",
  stake_lost: "stake_lost",
  stake_won: "stake_won",
  system: "system",
  collab_invite: "collab_invite",
  collab_accepted: "collab_accepted",
  invite_pending: "invite_pending",
  season_opened: "season_opened",
  vote_opened: "vote_opened",
  vote_resolved: "vote_resolved",
  publish_live: "publish_live",
  mention: "mention",
};

const TYPE_TO_KIND: Record<NotificationType, NotificationKind> = {
  branch_canon: "branch_canon",
  follow: "follow",
  reaction: "reaction",
  reply: "reply",
  round_settled: "round_settled",
  stake_lost: "stake_lost",
  stake_won: "stake_won",
  system: "system",
  collab_invite: "collab_invite",
  collab_accepted: "collab_accepted",
  invite_pending: "invite_pending",
  season_opened: "season_opened",
  vote_opened: "vote_opened",
  vote_resolved: "vote_resolved",
  publish_live: "publish_live",
  mention: "mention",
};

function mapSocial(social: SocialState): Notification[] {
  return social.notifications.map((n) => ({
    id: n.id,
    type: KIND_TO_TYPE[n.kind] ?? "system",
    actor: n.actor ?? undefined,
    storyId: n.storyId ?? undefined,
    deeplink: n.deeplink ?? undefined,
    text: n.body ?? n.title,
    when: timeAgo(n.createdAt),
    unread: !n.readAt,
  }));
}

export function FsUiProvider({ children }: { children: ReactNode }) {
  const [authorHandle, setAuthorHandle] = useState<string | null>(null);
  const [walletOpen, setWalletOpen] = useState(false);
  const [storeOpen, setStoreOpen] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);
  const [user, setUser] = useState<User>(null);
  const [authReady, setAuthReady] = useState(false);
  const [notifs, setNotifs] = useState<Notification[]>([]);
  const [following, setFollowing] = useState<string[]>([]);
  const [keymapOpen, setKeymapOpen] = useState(false);
  const [introOpen, setIntroOpen] = useState(false);
  const [claimHandleOpen, setClaimHandleOpen] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();
  const promptedClaim = useRef(false);

  const fetchProfile = useServerFn(getMyProfile);
  const upsertProfile = useServerFn(upsertMyProfile);
  const fetchSocial = useServerFn(getSocialFn);
  const flipFollow = useServerFn(toggleFollowFn);
  const pushNotif = useServerFn(addNotificationFn);
  const markRead = useServerFn(markAllReadFn);

  // Hydrate user from Supabase session + listen for changes.
  useEffect(() => {
    let mounted = true;

    const loadProfile = async (sessionUserId: string, fallbackHandle: string | null) => {
      try {
        const pending = readPending();
        if (pending.handle || pending.hue) {
          try {
            await upsertProfile({ data: pending });
            writePending({});
          } catch (e) {
            console.warn("apply pending profile failed", e);
          }
        }
        let profile = await fetchProfile();
        if (!mounted) return;
        const isFirstRun = !profile || !profile.handle;
        // Backfill a handle in the DB when the user has one in their session
        // but the profile row is missing one. Prevents server fns that require
        // a handle (e.g. createStoryFn) from throwing on first use.
        if ((!profile || !profile.handle) && fallbackHandle) {
          try {
            await upsertProfile({ data: { handle: fallbackHandle, hue: profile?.hue ?? "bg-amber-200" } });
            profile = await fetchProfile();
          } catch (e) {
            console.warn("backfill handle failed", e);
          }
        }
        if (profile) {
          setUser({
            id: sessionUserId,
            handle: profile.handle ?? fallbackHandle ?? "@you",
            hue: profile.hue,
          });
        } else {
          setUser({ id: sessionUserId, handle: fallbackHandle ?? "@you", hue: "bg-amber-200" });
        }
        // First-run handle claim: if this is a fresh account, prompt the user
        // to pick a real handle instead of the implicit email-derived one.
        if (isFirstRun && !promptedClaim.current) {
          promptedClaim.current = true;
          setClaimHandleOpen(true);
        }
        try {
          const social = await fetchSocial();
          if (mounted) {
            setFollowing(social.follows.map((f) => f.handle));
            setNotifs(mapSocial(social));
          }
        } catch (e) {
          console.warn("loadSocial failed", e);
        }
      } catch (e) {
        console.warn("loadProfile failed", e);
        if (mounted) setUser({ id: sessionUserId, handle: fallbackHandle ?? "@you", hue: "bg-amber-200" });
      }
    };

    // Single auth listener handles INITIAL_SESSION (fires right after subscribe)
    // and all subsequent transitions. Avoids the duplicate getSession()+listener
    // pattern that caused loadProfile to fire twice on cold load.
    let lastLoadedUserId: string | null = null;
    let notifChannel: ReturnType<typeof supabase.channel> | null = null;

    const attachNotifChannel = (userId: string) => {
      if (notifChannel) void supabase.removeChannel(notifChannel);
      notifChannel = supabase
        .channel(`notif:${userId}:${Math.random().toString(36).slice(2, 8)}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
          async () => {
            try {
              const social = await fetchSocial();
              if (mounted) {
                setFollowing(social.follows.map((f) => f.handle));
                setNotifs(mapSocial(social));
              }
            } catch (e) {
              console.warn("realtime notif refetch failed", e);
            }
          },
        )
        .subscribe();
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      if (session?.user) {
        // Strip auth tokens left in the address bar by magic-link / OAuth returns.
        const h = window.location.hash;
        if (h && /(access_token|refresh_token|token_type|error_description)=/.test(h)) {
          window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
        }
        const uid = session.user.id;
        if (lastLoadedUserId !== uid) {
          lastLoadedUserId = uid;
          loadProfile(
            uid,
            session.user.email?.split("@")[0]
              ? `@${session.user.email!.split("@")[0].toLowerCase()}`
              : null,
          );
          attachNotifChannel(uid);
        }
      } else {
        lastLoadedUserId = null;
        setUser(null);
        setNotifs([]);
        setFollowing([]);
        if (notifChannel) {
          void supabase.removeChannel(notifChannel);
          notifChannel = null;
        }
      }
      setAuthReady(true);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
      if (notifChannel) void supabase.removeChannel(notifChannel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signIn = useCallback(
    (handle: string, hue: string) => {
      const cleanHandle = handle.startsWith("@") ? handle : `@${handle}`;
      setUser((prev) => (prev ? { ...prev, handle: cleanHandle, hue } : prev));
      if (user) {
        upsertProfile({ data: { handle: cleanHandle, hue } }).catch((e) => {
          console.warn("upsertProfile failed", e);
          toast.error(e instanceof Error ? e.message : "couldn't save your handle");
        });
      } else {
        writePending({ handle: cleanHandle, hue });
      }
    },
    [user, upsertProfile],
  );

  const signOut = useCallback(async () => {
    // Ordered teardown so the back button can't restore stale auth state.
    if (typeof window !== "undefined") {
      // Cancel any active realtime channels before clearing the session.
      try {
        await supabase.removeAllChannels();
      } catch (e) {
        console.warn("removeAllChannels failed", e);
      }
    }
    await supabase.auth.signOut();
    setUser(null);
    setFollowing([]);
    setNotifs([]);
    promptedClaim.current = false;
    try {
      router.navigate({ to: "/", replace: true });
    } catch {
      // Router may not be ready (SSR shell); ignore.
    }
  }, [router]);

  const isFollowing = useCallback((handle: string) => following.includes(handle), [following]);
  const toggleFollow = useCallback(
    (handle: string) => {
      if (!user) {
        toast.error("sign in to back authors.");
        return;
      }
      const willFollow = !following.includes(handle);
      setFollowing((prev) => (willFollow ? [...prev, handle] : prev.filter((h) => h !== handle)));
      flipFollow({ data: { handle } })
        .then((res) => {
          queryClient.invalidateQueries({ queryKey: ["profile-hub"] });
          setFollowing((prev) => {
            const exists = prev.includes(res.handle);
            if (res.following && !exists) return [...prev, res.handle];
            if (!res.following && exists) return prev.filter((h) => h !== res.handle);
            return prev;
          });
        })
        .catch((e) => {
          setFollowing((prev) => (willFollow ? prev.filter((h) => h !== handle) : [...prev, handle]));
          toast.error(e instanceof Error ? e.message : "couldn't update follow");
        });
    },
    [user, following, flipFollow, queryClient],
  );

  const addNotification = useCallback(
    (n: Omit<Notification, "id" | "when" | "unread">) => {
      // Optimistic insert.
      const tempId = `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const optimistic: Notification = {
        ...n,
        id: tempId,
        when: "just now",
        unread: true,
      };
      setNotifs((prev) => [optimistic, ...prev].slice(0, 50));
      if (!user) return;
      pushNotif({
        data: {
          kind: TYPE_TO_KIND[n.type] ?? "system",
          title: n.text,
          body: n.text,
          storyId: n.storyId,
          actor: n.actor,
        },
      }).catch((e) => {
        console.warn("addNotification failed", e);
      });
    },
    [user, pushNotif],
  );

  const unreadCount = (notifs ?? []).filter((n) => n?.unread).length;
  const markAllRead = useCallback(() => {
    setNotifs((prev) => prev.map((n) => ({ ...n, unread: false })));
    if (!user) return;
    markRead({}).catch((e) => console.warn("markAllRead failed", e));
  }, [user, markRead]);

  return (
    <Ctx.Provider
      value={{
        authorHandle,
        openAuthor: setAuthorHandle,
        closeAuthor: () => setAuthorHandle(null),
        walletOpen,
        openWallet: () => setWalletOpen(true),
        closeWallet: () => setWalletOpen(false),
        storeOpen,
        openStore: () => setStoreOpen(true),
        closeStore: () => setStoreOpen(false),
        user,
        authReady,
        signIn,
        signOut,
        signInOpen,
        openSignIn: () => setSignInOpen(true),
        closeSignIn: () => setSignInOpen(false),
        notifications: notifs,
        unreadCount,
        markAllRead,
        addNotification,
        following,
        isFollowing,
        toggleFollow,
        keymapOpen,
        openKeymap: () => setKeymapOpen(true),
        closeKeymap: () => setKeymapOpen(false),
        introOpen,
        openIntro: () => setIntroOpen(true),
        closeIntro: () => setIntroOpen(false),
        claimHandleOpen,
        openClaimHandle: () => setClaimHandleOpen(true),
        closeClaimHandle: () => setClaimHandleOpen(false),
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useFsUi() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useFsUi must be used inside FsUiProvider");
  return v;
}
