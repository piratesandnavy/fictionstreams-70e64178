# Sign-in note on staking stars when not signed in

## Problem

In `src/components/fs/StakePopover.tsx`, when a guest opens the stake popover the QUICK amount buttons and the custom "stake" button are all disabled by the `q > balance` / `Number(custom) > balance` checks (guest balance is 0), so taps do nothing and the user gets no explanation. `submit()` already routes to `openSignIn()` when `!user`, but it's unreachable because the buttons are disabled.

## Change

Single edit in `src/components/fs/StakePopover.tsx`:

When `!user`, replace the popover body (the QUICK grid + custom input/stake row) with a small sign-in note + button. The trigger pill stays as-is (already enabled). Example shape:

```tsx
<PopoverContent ...>
  {!user ? (
    <div className="space-y-2">
      <p className="text-[11px] text-foreground/60 lowercase leading-snug">
        sign in to stake stars on this beat.
      </p>
      <button
        onClick={() => { openSignIn(); setOpen(false); }}
        className="w-full text-[11px] lowercase px-2 py-1.5 rounded-md bg-foreground text-background hover:opacity-90"
      >
        sign in to stake
      </button>
    </div>
  ) : (
    /* existing balance row + QUICK grid + custom input */
  )}
</PopoverContent>
```

No prop, route, or caller change. `PendingProposal` and other places keep working unchanged.

## Out of scope

- Wallet, balance logic, submit flow for signed-in users.
- Disabled styling of the trigger pill (only `disabled` prop controls it; that's caller-driven for closed rounds, untouched).
