import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Search, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export function CoauthorSearch({ selected, ownHandle, disabled, onSelect, onSignIn, signedIn }: {
  selected: string[];
  ownHandle: string | undefined;
  disabled: boolean;
  signedIn: boolean;
  onSelect: (handle: string) => void;
  onSignIn: () => void;
}) {
  const [text, setText] = useState("");
  const [term, setTerm] = useState("");
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => {
      setTerm(text.trim().replace(/^@/, "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32));
      setActive(0);
    }, 250);
    return () => clearTimeout(timer);
  }, [text]);
  const results = useQuery({
    queryKey: ["coauthor-search", term],
    enabled: signedIn && focused && term.length > 0 && !disabled,
    queryFn: async () => {
      // Only public claimed handles are searched; private profile fields never leave the database.
      const { data, error } = await supabase.from("profiles").select("handle")
        .not("handle", "is", null).ilike("handle", `@${term.replace(/_/g, "\\_")}%`).order("handle").limit(8);
      if (error) throw error;
      return (data ?? []).flatMap((p) => p.handle ? [p.handle] : []);
    },
    staleTime: 30_000,
    retry: false,
  });
  const handles = (results.data ?? []).filter((h) => h !== ownHandle && !selected.includes(h));
  const choose = (handle: string) => { onSelect(handle); setText(""); setTerm(""); setActive(0); };
  const open = focused && text.trim().length > 0 && !disabled;
  return (
    <div className="relative">
      <div className="flex items-center gap-2 rounded-lg border border-border px-3 py-2.5 focus-within:ring-1 focus-within:ring-ring">
        <Search className="size-4 shrink-0 text-muted-foreground" />
        <input
          role="combobox" aria-label="Search co-authors" aria-autocomplete="list"
          aria-expanded={open} aria-controls="coauthor-results"
          aria-activedescendant={open && handles[active] ? `coauthor-option-${active}` : undefined}
          value={text} disabled={disabled} maxLength={33}
          placeholder={disabled ? "10 invitations selected" : "Search @username"}
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          onChange={(e) => setText(e.target.value)} onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setFocused(false);
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((n) => Math.min(n + 1, Math.max(0, handles.length - 1))); }
            if (e.key === "ArrowUp") { e.preventDefault(); setActive((n) => Math.max(0, n - 1)); }
            const handle = handles[active];
            if (e.key === "Enter" && handle) { e.preventDefault(); choose(handle); }
          }}
        />
        {results.isFetching && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
      </div>
      {open && (
        <div id="coauthor-results" role="listbox" aria-label="Matching users" className="absolute inset-x-0 top-full z-20 mt-1 max-h-56 overflow-y-auto rounded-lg border border-border bg-popover p-1 shadow-md">
          {!signedIn ? <Button variant="ghost" className="w-full" onMouseDown={(e) => e.preventDefault()} onClick={onSignIn}>Sign in to find co-authors</Button>
            : results.isError ? <p role="status" className="px-3 py-2 text-sm text-muted-foreground">Couldn’t search users. Try again.</p>
            : results.isFetching || term !== text.trim().replace(/^@/, "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32) ? <p role="status" className="px-3 py-2 text-sm text-muted-foreground">Searching…</p>
            : handles.length ? handles.map((handle, index) => (
              <Button key={handle} id={`coauthor-option-${index}`} role="option" aria-selected={active === index}
                variant="ghost" className={`h-10 w-full justify-between ${active === index ? "bg-accent text-accent-foreground" : ""}`}
                onMouseDown={(e) => e.preventDefault()} onClick={() => choose(handle)}>
                <span className="truncate">{handle}</span><Plus className="size-4 shrink-0" />
              </Button>
            )) : <p role="status" className="px-3 py-2 text-sm text-muted-foreground">No matching users</p>}
        </div>
      )}
    </div>
  );
}