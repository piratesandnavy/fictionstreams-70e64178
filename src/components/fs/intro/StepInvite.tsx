export function StepInvite({ signedIn }: { signedIn: boolean }) {
  return (
    <div className="space-y-10 animate-in fade-in duration-500 text-center">
      <div className="flex items-center justify-center">
        <svg
          viewBox="0 0 160 120"
          className="w-36 h-28 text-ink"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          {/* open book / blank page */}
          <path d="M20 30 L 80 24 L 80 100 L 20 106 Z" />
          <path d="M140 30 L 80 24 L 80 100 L 140 106 Z" />
          <path d="M80 24 L 80 100" strokeWidth="0.8" />
          <path d="M30 48 L 70 44 M 30 58 L 70 54 M 30 68 L 60 64" strokeWidth="0.6" />
          <path d="M90 44 L 130 48 M 90 54 L 130 58" strokeWidth="0.6" />
        </svg>
      </div>

      <div className="space-y-5">
        <h2 className="font-serif text-[44px] leading-[1.04] text-ink text-balance">
          Now, open the first issue of your own.
        </h2>
        <p className="font-serif italic text-[17px] leading-snug text-ink/65 text-balance max-w-sm mx-auto">
          {signedIn
            ? "A blank page is waiting. Give it a title and a first beat — readers take it from there."
            : "Sign in to start your first story. It takes a minute."}
        </p>
      </div>
    </div>
  );
}
