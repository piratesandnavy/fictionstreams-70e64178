import { createContext, useContext, useState, type ReactNode } from "react";

type FsUi = {
  authorHandle: string | null;
  openAuthor: (handle: string) => void;
  closeAuthor: () => void;
  walletOpen: boolean;
  openWallet: () => void;
  closeWallet: () => void;
};

const Ctx = createContext<FsUi | null>(null);

export function FsUiProvider({ children }: { children: ReactNode }) {
  const [authorHandle, setAuthorHandle] = useState<string | null>(null);
  const [walletOpen, setWalletOpen] = useState(false);

  return (
    <Ctx.Provider
      value={{
        authorHandle,
        openAuthor: setAuthorHandle,
        closeAuthor: () => setAuthorHandle(null),
        walletOpen,
        openWallet: () => setWalletOpen(true),
        closeWallet: () => setWalletOpen(false),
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
