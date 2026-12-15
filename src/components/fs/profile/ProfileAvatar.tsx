import { cn } from "@/lib/utils";

export function ProfileAvatar({
  handle,
  avatarUrl,
  hueClass,
  size = 96,
  eager = false,
  className,
}: {
  handle: string;
  avatarUrl?: string | null;
  hueClass?: string;
  size?: number;
  eager?: boolean;
  className?: string;
}) {
  const initial = handle.replace(/^@/, "").trim().charAt(0).toUpperCase() || "F";

  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-full bg-secondary font-serif text-foreground ring-1 ring-foreground/10",
        hueClass,
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.max(18, size * 0.38) }}
      data-testid="profile-avatar"
    >
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt=""
          width={size}
          height={size}
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : "auto"}
          className="size-full object-cover"
        />
      ) : (
        <span className="flex size-full items-center justify-center pb-[0.08em]" aria-hidden="true">
          {initial}
        </span>
      )}
    </div>
  );
}
