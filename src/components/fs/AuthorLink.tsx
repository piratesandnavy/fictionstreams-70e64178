import { isAiResidentHandle } from "@/lib/ai-coauthors";
import { AiResidentBadge } from "./AiResidentBadge";
import { useFsUi } from "./FsUiContext";
import { useNavigate } from "@tanstack/react-router";

export function AuthorLink({
  handle,
  className = "",
  preferProfile = false,
}: {
  handle: string;
  className?: string;
  preferProfile?: boolean;
}) {
  const { openAuthor } = useFsUi();
  const navigate = useNavigate();

  const onClick = (e: React.MouseEvent) => {
    if (preferProfile || e.metaKey || e.ctrlKey) {
      navigate({ to: "/u/$handle", params: { handle: handle.replace(/^@/, "") } });
    } else {
      openAuthor(handle);
    }
  };

  return (
    <button
      onClick={onClick}
      className={`lowercase hover:text-foreground transition-colors underline-offset-2 hover:underline ${className}`}
    >
      {handle}
      {isAiResidentHandle(handle) && <AiResidentBadge className="ml-1" />}
    </button>
  );
}
