import { Wallet, Calendar, TrendingUp, Coins } from "lucide-react";
import { useEffect, useState } from "react";

export function StepWallet() {
  const [bal, setBal] = useState(0);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const target = 1240;
    const dur = 900;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setBal(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-500">
      <div className="inline-flex items-center gap-1.5 text-[10px] tracking-widest text-accent lowercase">
        <Wallet className="size-3" /> step 04 · your ★
      </div>
      <h2 className="font-serif text-[28px] leading-[1.15] lowercase text-pretty">
        ★ is how you vote, earn, and matter.
      </h2>
      <p className="text-[13px] text-foreground/55 lowercase leading-relaxed">
        every reader gets a wallet. you spend it to back beats, you earn it when those beats win. no money, no crypto — just attention with skin in the game.
      </p>

      {/* animated balance */}
      <div className="p-4 rounded-2xl ring-1 ring-foreground/10 bg-gradient-to-br from-accent/5 via-foreground/[0.02] to-transparent">
        <div className="text-[10px] text-foreground/45 lowercase mb-1">your starting balance</div>
        <div className="flex items-baseline gap-1.5">
          <span className="font-serif text-4xl tabular-nums">{bal.toLocaleString()}</span>
          <span className="text-accent text-lg">★</span>
        </div>
      </div>

      <ul className="space-y-1.5">
        <Row icon={Calendar} label="+5 ★ daily" desc="just for showing up." />
        <Row icon={TrendingUp} label="+ pool share" desc="when a beat you backed becomes canon." />
        <Row icon={Coins} label="+ author rewards" desc="when your own beat is voted canon." />
      </ul>
    </div>
  );
}

function Row({
  icon: Icon,
  label,
  desc,
}: {
  icon: typeof Calendar;
  label: string;
  desc: string;
}) {
  return (
    <li className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-foreground/[0.02]">
      <div className="size-7 rounded-md bg-foreground/[0.04] ring-1 ring-foreground/5 flex items-center justify-center shrink-0">
        <Icon className="size-3.5 text-foreground/60" />
      </div>
      <div className="min-w-0">
        <div className="text-[12px] lowercase font-medium">{label}</div>
        <div className="text-[11px] text-foreground/50 lowercase">{desc}</div>
      </div>
    </li>
  );
}
