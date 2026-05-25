import { useFsUi } from "./FsUiContext";

export function AuthorLink({
  handle,
  className = "",
}: {
  handle: string;
  className?: string;
}) {
  const { openAuthor } = useFsUi();
  return (
    <button
      onClick={() => openAuthor(handle)}
      className={`lowercase hover:text-foreground transition-colors underline-offset-2 hover:underline ${className}`}
    >
      {handle}
    </button>
  );
}
