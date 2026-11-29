import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useWallet } from "@/lib/use-wallet";
import { useFsUi } from "./FsUiContext";
import { cn } from "@/lib/utils";
import { DEFAULT_PROPOSAL_STAKE } from "@/lib/proposal-stake";

const QUICK = [5, 10, 25, 50, 100];

export function StakePopover({
  onStake,
  disabled,
  label = "vote",
}: {
  onStake: (amount: number) => void;
  disabled?: boolean;
  label?: string;
}) {
  const { user, openSignIn } = useFsUi();
  const { balance } = useWallet();
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState("");
  const [selected, setSelected] = useState<number>(DEFAULT_PROPOSAL_STAKE);

  const amount = custom ? Number(custom) : selected;

  const reset = () => {
    setCustom("");
    setSelected(DEFAULT_PROPOSAL_STAKE);
  };

  const submit = (value: number) => {
    if (!user) { openSignIn(); setOpen(false); return; }
    if (value <= 0 || value > balance) return;
    onStake(value);
    setOpen(false);
    reset();
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <PopoverTrigger asChild>
        <button
          disabled={disabled}
          aria-label={`${label} on this branch`}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium lowercase transition-all active:scale-95",
            "bg-accent text-accent-foreground shadow-sm ring-1 ring-accent hover:opacity-90",
            disabled && "opacity-40 cursor-not-allowed",
          )}
        >
          {label}
          <span className="text-[10px] opacity-80">★</span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={6}
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="w-[240px] p-3 bg-background border-foreground/10 rounded-xl"
      >
        {!user ? (
          <div className="space-y-2">
            <p className="text-[11px] text-foreground/60 lowercase leading-snug">
              sign in to stake stars on this drop.
            </p>
            <button
              onClick={() => { openSignIn(); setOpen(false); }}
              className="w-full text-[11px] lowercase px-2 py-1.5 rounded-md bg-foreground text-background hover:opacity-90 transition-opacity"
            >
              sign in to stake
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] text-foreground/40 lowercase">stake stars</span>
              <span className="text-[10px] text-foreground/45 lowercase tabular-nums">
                {balance.toLocaleString()} ★
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1" role="group" aria-label="stake amount">
              {QUICK.map((q) => {
                const active = !custom && selected === q;
                return (
                  <button
                    key={q}
                    onClick={() => { setCustom(""); setSelected(q); }}
                    disabled={q > balance}
                    aria-pressed={active}
                    className={cn(
                      "px-1 py-1.5 rounded-md text-[11px] tabular-nums ring-1 transition-colors disabled:opacity-30",
                      active
                        ? "ring-accent/50 bg-accent/15 text-foreground"
                        : "ring-foreground/10 hover:ring-accent/40 hover:bg-accent/5",
                    )}
                  >
                    {q}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2 mt-2 pt-2 border-t border-foreground/5">
              <input
                type="text"
                inputMode="numeric"
                value={custom}
                onChange={(e) => setCustom(e.target.value.replace(/\D/g, "").slice(0, 4))}
                placeholder={`custom (default ${DEFAULT_PROPOSAL_STAKE})`}
                aria-label="custom stake amount"
                className="flex-1 min-w-0 bg-transparent text-[12px] py-1 px-2 ring-1 ring-foreground/10 rounded-md focus:outline-none focus:ring-foreground/30 tabular-nums placeholder:text-foreground/25"
              />
              <button
                onClick={() => submit(amount)}
                disabled={amount <= 0 || amount > balance}
                className="text-[11px] lowercase px-2 py-1 rounded-md bg-foreground text-background disabled:opacity-30 tabular-nums"
              >
                stake {amount} ★
              </button>
            </div>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}
