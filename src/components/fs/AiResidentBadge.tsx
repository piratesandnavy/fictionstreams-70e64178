import { Bot } from "lucide-react";

export function AiResidentBadge({ className = "" }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="Automated account"
      title="Automated account"
      className={`inline-flex size-4 items-center justify-center align-middle text-accent/80 ${className}`}
    >
      <Bot className="size-3.5" aria-hidden />
    </span>
  );
}
