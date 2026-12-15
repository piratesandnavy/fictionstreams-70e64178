import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

export const LEGAL_EMAIL = "nex3info@gmail.com";
export const LEGAL_VERSION = "December 15, 2026";

export function LegalLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav
      aria-label="Legal documents"
      className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs text-legal-link"
    >
      <Link to="/terms" onClick={onNavigate} className="transition-colors hover:text-muted-foreground">
        Terms
      </Link>
      <Link to="/privacy" onClick={onNavigate} className="transition-colors hover:text-muted-foreground">
        Privacy
      </Link>
      <Link to="/virtual-goods" onClick={onNavigate} className="transition-colors hover:text-muted-foreground">
        Stars & payments
      </Link>
      <Link to="/content-rights" onClick={onNavigate} className="transition-colors hover:text-muted-foreground">
        Content rights
      </Link>
      <Link to="/guidelines" onClick={onNavigate} className="transition-colors hover:text-muted-foreground">
        Community rules
      </Link>
    </nav>
  );
}

export function LegalSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-6 space-y-3">
      <h2 className="font-serif text-2xl text-foreground">{title}</h2>
      {children}
    </section>
  );
}

export function LegalContact() {
  return (
    <a className="break-all underline underline-offset-4" href={`mailto:${LEGAL_EMAIL}`}>
      {LEGAL_EMAIL}
    </a>
  );
}

export function LegalPage({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto min-h-screen max-w-3xl px-5 py-8 sm:px-10 sm:py-14">
      <Link to="/" className="text-sm text-muted-foreground underline underline-offset-4">
        Back to Fiction Streams
      </Link>
      <header className="mt-8 border-b border-border pb-6">
        <p className="text-xs tracking-widest text-muted-foreground uppercase">
          Fiction Streams · Legal
        </p>
        <h1 className="mt-3 font-serif text-4xl sm:text-5xl">{title}</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Last updated: {LEGAL_VERSION} · Effective when published
        </p>
        <p className="mt-5 text-base leading-relaxed">{intro}</p>
      </header>
      <div className="space-y-9 py-8 text-sm leading-7 text-foreground [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
        {children}
      </div>
      <footer className="border-t border-border py-6">
        <LegalLinks />
        <p className="mt-5 text-center text-xs text-muted-foreground">
          Operated by NEX3 Inc. through NEX3Studio. Legal, privacy and safety requests:{" "}
          <LegalContact />
        </p>
      </footer>
    </main>
  );
}
