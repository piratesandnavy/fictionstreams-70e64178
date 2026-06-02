import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import { notifications as initialNotifications, type Notification } from "@/lib/mock-notifications";
import { supabase } from "@/integrations/supabase/client";
import { getMyProfile, upsertMyProfile } from "@/lib/profile.functions";
import { getSocialFn, toggleFollowFn } from "@/lib/social.functions";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

export type User = { id: string; handle: string; hue: string } | null;

type FsUi = {
  authorHandle: string | null;
  openAuthor: (handle: string) => void;
  closeAuthor: () => void;
  walletOpen: boolean;
  openWallet: () => void;
  closeWallet: () => void;
  user: User;
  authReady: boolean;
  /** Update handle + hue. If signed in, persists to the profile; otherwise saves a pending choice that's applied right after sign-in. */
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
};

const Ctx = createContext<FsUi | null>(null);
const FOLLOW_KEY = "fs_following";
const NOTIFS_KEY = "fs_notifs_v1";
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

export function FsUiProvider({ children }: { children: ReactNode }) {
  const [authorHandle, setAuthorHandle] = useState<string | null>(null);
  const [walletOpen, setWalletOpen] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);
  const [user, setUser] = useState<User>(null);
  const [authReady, setAuthReady] = useState(false);
  const [notifs, setNotifs] = useState<Notification[]>(initialNotifications);
  const [following, setFollowing] = useState<string[]>([]);
  const [keymapOpen, setKeymapOpen] = useState(false);
  const [introOpen, setIntroOpen] = useState(false);

  const fetchProfile = useServerFn(getMyProfile);
  const upsertProfile = useServerFn(upsertMyProfile);
  const fetchSocial = useServerFn(getSocialFn);
  const flipFollow = useServerFn(toggleFollowFn);

  // Hydrate notifications from localStorage (still client-side for now)
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(NOTIFS_KEY);
      if (raw) setNotifs(JSON.parse(raw));
    } catch { /* noop */ }
  }, []);

  // Hydrate user from Supabase session + listen for changes.
  useEffect(() => {
    let mounted = true;

    const loadProfile = async (sessionUserId: string, fallbackHandle: string | null) => {
      try {
        // Apply any pending intro choice first.
        const pending = readPending();
        if (pending.handle || pending.hue) {
          try {
            await upsertProfile({ data: pending });
            writePending({});
          } catch (e) {
            console.warn("apply pending profile failed", e);
          }
        }
        const profile = await fetchProfile();
        if (!mounted) return;
        if (profile) {
          setUser({
            id: sessionUserId,
            handle: profile.handle ?? fallbackHandle ?? "@you",
            hue: profile.hue,
          });
        } else {
          setUser({ id: sessionUserId, handle: fallbackHandle ?? "@you", hue: "bg-amber-200" });
        }
        // Load follows from DB.
        try {
          const social = await fetchSocial();
          if (mounted) setFollowing(social.follows.map((f) => f.handle));
        } catch (e) {
          console.warn("loadSocial failed", e);
        }
      } catch (e) {
        console.warn("loadProfile failed", e);
        if (mounted) setUser({ id: sessionUserId, handle: fallbackHandle ?? "@you", hue: "bg-amber-200" });
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const s = data.session;
      if (s) loadProfile(s.user.id, s.user.email?.split("@")[0] ? `@${s.user.email!.split("@")[0].toLowerCase()}` : null);
      else setUser(null);
      setAuthReady(true);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      if (session) {
        loadProfile(
          session.user.id,
          session.user.email?.split("@")[0] ? `@${session.user.email!.split("@")[0].toLowerCase()}` : null,
        );
      } else {
        setUser(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const persistNotifs = (next: Notification[]) => {
    setNotifs(next);
    if (typeof window !== "undefined") localStorage.setItem(NOTIFS_KEY, JSON.stringify(next));
  };

  const signIn = useCallback(
    (handle: string, hue: string) => {
      const cleanHandle = handle.startsWith("@") ? handle : `@${handle}`;
      // Optimistic local update so intro UI feels instant.
      setUser((prev) =>
        prev
          ? { ...prev, handle: cleanHandle, hue }
          : prev,
      );
      if (user) {
        upsertProfile({ data: { handle: cleanHandle, hue } }).catch((e) => {
          console.warn("upsertProfile failed", e);
          toast.error(e instanceof Error ? e.message : "couldn't save your handle");
        });
      } else {
        // Not signed in yet — remember for after sign-up.
        writePending({ handle: cleanHandle, hue });
      }
    },
    [user, upsertProfile],
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
    setFollowing([]);
  }, []);

  const isFollowing = useCallback((handle: string) => following.includes(handle), [following]);
  const toggleFollow = useCallback(
    (handle: string) => {
      if (!user) {
        toast.error("sign in to back authors.");
        return;
      }
      const willFollow = !following.includes(handle);
      // Optimistic.
      setFollowing((prev) => (willFollow ? [...prev, handle] : prev.filter((h) => h !== handle)));
      flipFollow({ data: { handle } }).then((res) => {
        // Reconcile: server is source of truth.
        setFollowing((prev) => {
          const exists = prev.includes(res.handle);
          if (res.following && !exists) return [...prev, res.handle];
          if (!res.following && exists) return prev.filter((h) => h !== res.handle);
          return prev;
        });
        if (res.following) {
          const n: Notification = {
            id: `nf-${Date.now()}`,
            type: "author_followed",
            actor: handle,
            text: `you started backing *${handle}*.`,
            when: "just now",
            unread: true,
          };
          setNotifs((prev) => {
            const next = [n, ...prev].slice(0, 30);
            if (typeof window !== "undefined") localStorage.setItem(NOTIFS_KEY, JSON.stringify(next));
            return next;
          });
        }
      }).catch((e) => {
        // Rollback.
        setFollowing((prev) => (willFollow ? prev.filter((h) => h !== handle) : [...prev, handle]));
        toast.error(e instanceof Error ? e.message : "couldn't update follow");
      });
    },
    [user, following, flipFollow],
  );

  const addNotification = useCallback(
    (n: Omit<Notification, "id" | "when" | "unread">) => {
      const full: Notification = {
        ...n,
        id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        when: "just now",
        unread: true,
      };
      setNotifs((prev) => {
        const next = [full, ...prev].slice(0, 30);
        if (typeof window !== "undefined") localStorage.setItem(NOTIFS_KEY, JSON.stringify(next));
        return next;
      });
    },
    [],
  );

  const unreadCount = notifs.filter((n) => n.unread).length;
  const markAllRead = () => persistNotifs(notifs.map((n) => ({ ...n, unread: false })));

  return (
    <Ctx.Provider
      value={{
        authorHandle,
        openAuthor: setAuthorHandle,
        closeAuthor: () => setAuthorHandle(null),
        walletOpen,
        openWallet: () => setWalletOpen(true),
        closeWallet: () => setWalletOpen(false),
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
