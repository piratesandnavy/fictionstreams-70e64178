import { Crown, Star } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { confirmCheckoutFn, createCheckoutFn, openBillingPortalFn, syncProFn } from "@/lib/billing.functions";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useWallet } from "@/lib/use-wallet";
import { PRO_PLAN, STAR_PACKAGES, formatPrice } from "@/lib/store-catalog";
import { useFsUi } from "./FsUiContext";
import { LegalLinks } from "./LegalPage";

export function StoreDialog() {
  const { storeOpen, closeStore, user, openSignIn } = useFsUi();
  const wallet = useWallet();
  const qc = useQueryClient();
  const createCheckout = useServerFn(createCheckoutFn);
  const confirmCheckout = useServerFn(confirmCheckoutFn);
  const syncPro = useServerFn(syncProFn);
  const openPortal = useServerFn(openBillingPortalFn);
  const [isPro, setIsPro] = useState(false);
  const confirmed = useRef(false);

  const refreshAll = () => { void qc.invalidateQueries(); };

  // Returning from Stripe: credit stars / activate Pro server-side, then clean the URL.
  useEffect(() => {
    if (!user || confirmed.current) return;
    const params = new URLSearchParams(window.location.search);
    const status = params.get("checkout");
    if (!status) return;
    confirmed.current = true;
    const sessionId = params.get("session_id");
    params.delete("checkout"); params.delete("session_id");
    const q = params.toString();
    window.history.replaceState(window.history.state, "", window.location.pathname + (q ? `?${q}` : "") + window.location.hash);
    if (status === "cancel" || !sessionId) { toast("Checkout canceled. No charge was made."); return; }
    confirmCheckout({ data: { sessionId } })
      .then((r) => {
        if (r.kind === "pro") { setIsPro(r.isPro); toast.success(r.isPro ? "Welcome to Pro!" : "Pro is activating — check back in a moment."); }
        else if (r.stars > 0) toast.success(`${r.stars.toLocaleString()} ★ added to your wallet`);
        else toast("This purchase is already in your wallet.");
        refreshAll();
      })
      .catch(() => toast.error("We couldn't confirm that purchase yet. Reopen the store in a moment."));
  }, [user]);

  // Keep Pro status in sync with Stripe whenever the store opens.
  useEffect(() => {
    if (!storeOpen || !user) return;
    syncPro().then((r) => { setIsPro(r.isPro); }).catch(() => {});
  }, [storeOpen, user]);

  const checkout = useMutation({
    mutationFn: (item: "stars_100" | "stars_300" | "stars_750" | "stars_2000" | "pro_monthly") => createCheckout({ data: { item } }),
    onSuccess: ({ url }) => { window.open(url, "_blank", "noopener"); },
    onError: () => toast.error("Checkout couldn't open. Please try again."),
  });
  const portal = useMutation({
    mutationFn: () => openPortal(),
    onSuccess: ({ url }) => { window.open(url, "_blank", "noopener"); },
    onError: () => toast.error("Couldn't open subscription settings."),
  });
  const buy = (item: Parameters<typeof checkout.mutate>[0]) => {
    if (!user) { closeStore(); openSignIn(); return; }
    checkout.mutate(item);
  };
  return (
    <Dialog open={storeOpen} onOpenChange={(o) => !o && closeStore()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl">Get Stars & Pro</DialogTitle>
          <DialogDescription>Balance: <span className="tabular-nums text-foreground">{wallet.isLoading ? "—" : wallet.balance.toLocaleString()} ★</span> · Stars unlock visuals, favorites and bets.</DialogDescription>
        </DialogHeader>

        <section className="rounded-xl border border-primary/40 bg-primary/5 p-4">
          <div className="grid gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-2 font-serif text-4xl leading-none sm:text-5xl"><Crown className="size-7 shrink-0 text-primary" />{PRO_PLAN.name}</p>
              <ul className="mt-4 space-y-1.5 text-sm text-foreground/80">{PRO_PLAN.perks.map((p) => <li key={p} className="flex gap-2"><Star className="mt-0.5 size-3.5 shrink-0 fill-current text-primary" />{p}</li>)}</ul>
            </div>
                      </div>
          {isPro ? (
            <Button className="mt-4 w-full" variant="outline" disabled={portal.isPending} onClick={() => portal.mutate()}>You're Pro · Manage subscription</Button>
          ) : (
            <Button className="mt-5 h-12 w-full text-base" disabled={checkout.isPending} onClick={() => buy("pro_monthly")}>{checkout.isPending && checkout.variables === "pro_monthly" ? "Opening checkout…" : `Go Pro · ${formatPrice(PRO_PLAN.priceCents)} / ${PRO_PLAN.interval}`}</Button>
          )}
          <p className="mt-2 text-xs text-muted-foreground">Viewing access lasts while subscribed. Making new panels and videos still costs stars.</p>
        </section>

        <ul className="grid grid-cols-2 gap-3">
          {STAR_PACKAGES.map((pkg) => (
            <li key={pkg.id}>
              <button type="button" disabled={checkout.isPending} onClick={() => buy(pkg.id)} className="flex h-full w-full flex-col items-start rounded-xl border border-border p-3 text-left transition-colors hover:border-primary">
                <span className="min-h-4 text-[11px] font-semibold uppercase tracking-wide text-primary">{pkg.badge ?? ""}</span>
                <span className="mt-1 flex items-center gap-1.5 font-serif text-4xl leading-none tabular-nums"><Star className="size-6 shrink-0 fill-primary text-primary" />{pkg.stars.toLocaleString()}</span>
                <span className="mt-1 text-xs text-muted-foreground">stars</span>
                <span className="mt-2 text-base font-semibold text-foreground">{pkg.name}</span>
                <span className="mt-3 text-sm font-medium tabular-nums">{formatPrice(pkg.priceCents)}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="text-center text-xs text-muted-foreground">Reading, writing branches and voting always stay free.</p>
        <p className="text-center text-xs leading-relaxed text-muted-foreground">Stars cannot be redeemed for cash. Optional bets can lose the entire stake. Mandatory refund rights still apply. Payments are processed securely by Stripe. Pro renews monthly at {formatPrice(PRO_PLAN.priceCents)} until canceled; cancel anytime from Manage subscription, and access lasts until the end of the paid period.</p>
        <LegalLinks onNavigate={closeStore} />
      </DialogContent>
    </Dialog>
  );
}
