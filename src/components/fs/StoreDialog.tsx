import { Crown, Star } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useWallet } from "@/lib/use-wallet";
import { CHECKOUT_ENABLED, PRO_PLAN, STAR_PACKAGES, formatPrice } from "@/lib/store-catalog";
import { useFsUi } from "./FsUiContext";
import { LegalLinks } from "./LegalPage";

export function StoreDialog() {
  const { storeOpen, closeStore } = useFsUi();
  const wallet = useWallet();
  const [notice, setNotice] = useState(false);
  const buy = () => { if (!CHECKOUT_ENABLED) setNotice(true); };
  return (
    <Dialog open={storeOpen} onOpenChange={(o) => !o && closeStore()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl">Get Stars & Pro</DialogTitle>
          <DialogDescription>Balance: <span className="tabular-nums text-foreground">{wallet.isLoading ? "—" : wallet.balance.toLocaleString()} ★</span> · Stars unlock visuals, favorites and bets.</DialogDescription>
        </DialogHeader>

        <section className="rounded-xl border border-primary/40 bg-primary/5 p-4">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-2 font-serif text-lg"><Crown className="size-4 shrink-0 text-primary" />{PRO_PLAN.name}</p>
              <ul className="mt-2 space-y-1 text-sm text-muted-foreground">{PRO_PLAN.perks.map((p) => <li key={p}>· {p}</li>)}</ul>
            </div>
            <p className="shrink-0 text-right"><span className="font-serif text-2xl tabular-nums">{formatPrice(PRO_PLAN.priceCents)}</span><span className="block text-xs text-muted-foreground">per {PRO_PLAN.interval}</span></p>
          </div>
          <Button className="mt-4 w-full" onClick={buy}>Go Pro</Button>
          <p className="mt-2 text-xs text-muted-foreground">Viewing access lasts while subscribed. Making new panels and videos still costs stars.</p>
        </section>

        <ul className="grid grid-cols-2 gap-3">
          {STAR_PACKAGES.map((pkg) => (
            <li key={pkg.id}>
              <button type="button" onClick={buy} className="flex h-full w-full flex-col items-start rounded-xl border border-border p-3 text-left transition-colors hover:border-primary">
                <span className="min-h-4 text-[10px] uppercase tracking-wide text-primary">{pkg.badge ?? ""}</span>
                <span className="mt-1 flex items-center gap-1 font-serif text-2xl tabular-nums"><Star className="size-4 shrink-0 fill-current" />{pkg.stars.toLocaleString()}</span>
                <span className="text-xs text-muted-foreground">{pkg.name}</span>
                <span className="mt-3 text-sm font-medium tabular-nums">{formatPrice(pkg.priceCents)}</span>
              </button>
            </li>
          ))}
        </ul>
        {notice && <p role="status" className="rounded-lg bg-muted p-3 text-center text-sm">Checkout opens soon. Purchases are not available yet.</p>}
        <p className="text-center text-xs text-muted-foreground">Rewarded-ad visual passes are not available yet. Reading and free votes stay free.</p>
        <p className="text-center text-xs leading-relaxed text-muted-foreground">Stars cannot be redeemed for cash. Optional bets can lose the entire stake. Mandatory refund rights still apply. Checkout is unavailable; no subscription starts here. Any future Pro purchase must disclose renewal and cancellation before payment.</p>
        <LegalLinks onNavigate={closeStore} />
      </DialogContent>
    </Dialog>
  );
}
