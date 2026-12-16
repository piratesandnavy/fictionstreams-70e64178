import { useEffect, useLayoutEffect, useRef } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";

import appCss from "../styles.css?url";
import { FsUiProvider } from "@/components/fs/FsUiContext";
import { AuthorSheet } from "@/components/fs/AuthorSheet";
import { WalletDrawer } from "@/components/fs/WalletDrawer";
import { StoreDialog } from "@/components/fs/StoreDialog";
import { SignInDialog } from "@/components/fs/SignInDialog";
import { ClaimHandleDialog } from "@/components/fs/ClaimHandleDialog";
import { KeymapOverlay } from "@/components/fs/KeymapOverlay";
import { GlobalShortcuts } from "@/components/fs/GlobalShortcuts";
import { LegalLinks } from "@/components/fs/LegalPage";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" },
      { title: "fictionstreams_" },
      { name: "apple-mobile-web-app-title", content: "fictionstreams" },
      {
        name: "description",
        content:
          "fictionstreams is collaborative micro-fiction — propose the next drop, stake on the best branches, and vote what becomes canon.",
      },
      { name: "author", content: "fictionstreams" },
      { property: "og:site_name", content: "fictionstreams" },
      { property: "og:title", content: "fictionstreams_" },
      {
        property: "og:description",
        content:
          "Stories grow one drop at a time. Propose the next 280 characters, stake on what should become canon, and read the branches the community chose.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "fictionstreams_" },
      {
        name: "twitter:description",
        content:
          "Stories grow one drop at a time. Propose the next 280 characters, stake on what should become canon, and read the branches the community chose.",
      },
      { name: "description", content: "collaborative micro-fiction: stories written by everyone, and watched by everyone." },
      { property: "og:description", content: "collaborative micro-fiction: stories written by everyone, and watched by everyone." },
      { name: "twitter:description", content: "collaborative micro-fiction: stories written by everyone, and watched by everyone." },
      { property: "og:image", content: "https://storage.googleapis.com/gpt-engineer-file-uploads/attachments/og-images/808e5717-0aea-454c-bd6f-66c72ec9bcec" },
      { name: "twitter:image", content: "https://storage.googleapis.com/gpt-engineer-file-uploads/attachments/og-images/808e5717-0aea-454c-bd6f-66c72ec9bcec" },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Newsreader:ital,opsz,wght@0,6..72,400..600;1,6..72,400..600&family=Inter:wght@400;500;600&family=Special+Elite&family=JetBrains+Mono:wght@800&display=swap",
      },
      {
        rel: "stylesheet",
        href: appCss,
      },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "fictionstreams",
          url: "https://fictionstreams.com",
          description:
            "Collaborative micro-fiction. Propose the next drop, stake on the best branches, and vote what becomes canon.",
          potentialAction: {
            "@type": "SearchAction",
            target: "https://fictionstreams.com/search?q={search_term_string}",
            "query-input": "required name=search_term_string",
          },
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "fictionstreams",
          url: "https://fictionstreams.com",
        }),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

/** Animate the stable shell, never remount the outlet or fade a page to blank. */
function RouteDissolve() {
  const pathname = useRouterState({ select: (st) => st.location.pathname });
  const shell = useRef<HTMLDivElement>(null);
  const previousPath = useRef(pathname);
  useLayoutEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animation = shell.current?.animate(
      [{ opacity: 0.98 }, { opacity: 1 }],
      { duration: 160, easing: "ease-out" },
    );
    return () => animation?.cancel();
  }, [pathname]);
  return (
    <div ref={shell} data-testid="route-shell">
      <Outlet />
    </div>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  // Surface OAuth errors that land back on the app via the URL hash (e.g.
  // ?error=access_denied&error_description=...). Otherwise the user just
  // arrives on `/` with no feedback.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const hash = window.location.hash;
    if (!hash || !hash.includes("error")) return;
    const params = new URLSearchParams(hash.replace(/^#/, ""));
    const err = params.get("error");
    const desc = params.get("error_description");
    if (err) {
      toast.error(desc ? decodeURIComponent(desc.replace(/\+/g, " ")) : err);
      // Strip the hash so the toast doesn't reappear on remount.
      const { pathname, search } = window.location;
      window.history.replaceState(null, "", pathname + search);
    }
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <FsUiProvider>
        <RouteDissolve />
        <footer className="border-t border-border bg-background px-5 py-5">
          <p className="mb-2.5 text-center text-xs">
            <Link to="/how-it-works" className="text-muted-foreground transition-colors hover:text-foreground">
              How it works
            </Link>
          </p>
          <LegalLinks />
        </footer>
        <AuthorSheet />
        <WalletDrawer />
        <StoreDialog />
      <Toaster position="top-center" />
        <SignInDialog />
        <ClaimHandleDialog />
        {/* IntroOverlay is temporarily hidden; keep its implementation for later. */}
        <KeymapOverlay />
        <GlobalShortcuts />
      </FsUiProvider>
    </QueryClientProvider>
  );
}
