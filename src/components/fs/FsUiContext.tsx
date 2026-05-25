import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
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
};

const Ctx = createContext<FsUi | null>(null);
const USER_KEY = "fs_user";

export function FsUiProvider({ children }: { children: ReactNode }) {
  const [authorHandle, setAuthorHandle] = useState<string | null>(null);
  const [walletOpen, setWalletOpen] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);
  const [user, setUser] = useState<User>(null);
  const [notifs, setNotifs] = useState<Notification[]>(initialNotifications);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const raw = localStorage.getItem(USER_KEY);
    if (raw) {
      try { setUser(JSON.parse(raw)); } catch { /* noop */ }
    }
  }, []);

  const signIn = (handle: string, hue: string) => {
    const u = { handle, hue };
    setUser(u);
    if (typeof window !== "undefined") localStorage.setItem(USER_KEY, JSON.stringify(u));
  };
  const signOut = () => {
    setUser(null);
    if (typeof window !== "undefined") localStorage.removeItem(USER_KEY);
  };

  const unreadCount = notifs.filter((n) => n.unread).length;
  const markAllRead = () => setNotifs((prev) => prev.map((n) => ({ ...n, unread: false })));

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
