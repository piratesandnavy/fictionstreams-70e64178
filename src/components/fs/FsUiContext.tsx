import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import { notifications as initialNotifications, type Notification } from "@/lib/mock-notifications";

export type User = { handle: string; hue: string } | null;

type FsUi = {
  authorHandle: string | null;
  openAuthor: (handle: string) => void;
  closeAuthor: () => void;
  walletOpen: boolean;
  openWallet: () => void;
  closeWallet: () => void;
  user: User;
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
const USER_KEY = "fs_user";
const FOLLOW_KEY = "fs_following";
const NOTIFS_KEY = "fs_notifs_v1";

export function FsUiProvider({ children }: { children: ReactNode }) {
  const [authorHandle, setAuthorHandle] = useState<string | null>(null);
  const [walletOpen, setWalletOpen] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);
  const [user, setUser] = useState<User>(null);
  const [notifs, setNotifs] = useState<Notification[]>(initialNotifications);
  const [following, setFollowing] = useState<string[]>([]);
  const [keymapOpen, setKeymapOpen] = useState(false);
  const [introOpen, setIntroOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(USER_KEY);
      if (raw) setUser(JSON.parse(raw));
    } catch { /* noop */ }
    try {
      const raw = localStorage.getItem(FOLLOW_KEY);
      if (raw) setFollowing(JSON.parse(raw));
    } catch { /* noop */ }
    try {
      const raw = localStorage.getItem(NOTIFS_KEY);
      if (raw) setNotifs(JSON.parse(raw));
    } catch { /* noop */ }
  }, []);

  const persistNotifs = (next: Notification[]) => {
    setNotifs(next);
    if (typeof window !== "undefined") localStorage.setItem(NOTIFS_KEY, JSON.stringify(next));
  };

  const signIn = (handle: string, hue: string) => {
    const u = { handle, hue };
    setUser(u);
    if (typeof window !== "undefined") localStorage.setItem(USER_KEY, JSON.stringify(u));
  };
  const signOut = () => {
    setUser(null);
    if (typeof window !== "undefined") localStorage.removeItem(USER_KEY);
  };

  const persistFollowing = (next: string[]) => {
    setFollowing(next);
    if (typeof window !== "undefined") localStorage.setItem(FOLLOW_KEY, JSON.stringify(next));
  };

  const isFollowing = useCallback((handle: string) => following.includes(handle), [following]);
  const toggleFollow = useCallback(
    (handle: string) => {
      const willFollow = !following.includes(handle);
      const next = willFollow ? [...following, handle] : following.filter((h) => h !== handle);
      persistFollowing(next);
      if (willFollow) {
        const n: Notification = {
          id: `nf-${Date.now()}`,
          type: "author_followed",
          actor: handle,
          text: `you started backing *${handle}*.`,
          when: "just now",
          unread: true,
        };
        const nextNotifs = [n, ...notifs].slice(0, 30);
        setNotifs(nextNotifs);
        if (typeof window !== "undefined") localStorage.setItem(NOTIFS_KEY, JSON.stringify(nextNotifs));
      }
    },
    [following, notifs],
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
