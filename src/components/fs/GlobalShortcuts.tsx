import { useNavigate } from "@tanstack/react-router";
import { useFsUi } from "./FsUiContext";
import { useShortcuts } from "@/lib/use-shortcuts";

export function GlobalShortcuts() {
  const navigate = useNavigate();
  const { openKeymap } = useFsUi();
  useShortcuts(
    {
      "?": () => openKeymap(),
      "/": (e) => { e.preventDefault(); navigate({ to: "/search" }); },
    },
    [navigate, openKeymap],
  );
  return null;
}
