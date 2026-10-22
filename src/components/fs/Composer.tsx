import { useState } from "react";
import { BEAT_TAGS, type Proposal } from "@/lib/mock-story";
import { useFsUi } from "./FsUiContext";

export function Composer({
  parentText,
  onSubmit,
  lockedBeat,
}: {
  parentText: string;
  onSubmit: (p: Proposal) => void;
  lockedBeat?: string;
}) {
  const [text, setText] = useState("");
  const [beat, setBeat] = useState(lockedBeat ?? BEAT_TAGS[0]);
  const [stake, setStake] = useState("10");
  const [tagOpen, setTagOpen] = useState(false);
  const { user, openSignIn } = useFsUi();

  const count = text.length;
  const max = 280;
  const counterClass =
    count >= max
      ? "text-destructive"
      : count >= 260
        ? "text-accent"
        : "text-foreground/30";

  const submit = () => {
    if (!text.trim()) return;
    if (!user) { openSignIn(); return; }
    onSubmit({
      id: `u-${Date.now()}`,
      text: text.trim(),
      author: user.handle,
      beat,
      votePct: 1,
    });
    setText("");
  };

  return (
    <div className="fixed bottom-4 inset-x-0 flex justify-center px-4 z-30 pointer-events-none">
      <div className="w-full max-w-[480px] bg-card rounded-2xl ring-1 ring-black/5 shadow-xl shadow-foreground/10 p-2 pointer-events-auto">
        <div className="px-3 py-2 border-b border-foreground/5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[10px] text-foreground/30 lowercase shrink-0">
              replying to:
            </span>
            <span className="text-[10px] text-foreground/60 truncate italic">
              {parentText}
            </span>
          </div>
          <span className={`text-[10px] font-mono shrink-0 ${counterClass}`}>
            {count}/{max}
          </span>
        </div>

        <div className="p-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, max))}
            placeholder={user ? "write the next beat..." : "sign in to write the next beat..."}
            rows={3}
            className="w-full bg-transparent border-none focus:ring-0 focus:outline-none text-sm font-serif p-2 resize-none placeholder:text-foreground/25 leading-snug"
          />
        </div>

        <div className="p-2 flex items-center justify-between bg-secondary/50 rounded-xl">
          <div className="relative">
            <button
              onClick={() => !lockedBeat && setTagOpen((v) => !v)}
              disabled={!!lockedBeat}
              className="px-2.5 py-1.5 rounded-lg hover:bg-foreground/5 text-[11px] font-medium text-foreground/60 lowercase disabled:opacity-60"
            >
              {beat}
            </button>
            {tagOpen && (
              <div className="absolute bottom-full mb-2 left-0 bg-card ring-1 ring-black/5 rounded-xl shadow-lg p-1 flex flex-col min-w-[140px]">
                {BEAT_TAGS.map((t) => (
                  <button
                    key={t}
                    onClick={() => { setBeat(t); setTagOpen(false); }}
                    className={`text-left px-3 py-1.5 rounded-md text-[11px] lowercase hover:bg-foreground/5 ${
                      t === beat ? "text-accent" : "text-foreground/70"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-card ring-1 ring-foreground/5">
              <span className="text-[10px] text-foreground/40 lowercase">stake</span>
              <input
                type="text"
                inputMode="numeric"
                value={stake}
                onChange={(e) => setStake(e.target.value.replace(/\D/g, "").slice(0, 4))}
                className="w-8 bg-transparent border-none p-0 text-[11px] font-medium focus:ring-0 focus:outline-none"
              />
              <span className="text-[10px] text-accent">★</span>
            </div>
            <button
              onClick={submit}
              disabled={!text.trim()}
              className="bg-foreground text-background px-4 py-2 rounded-lg text-[12px] font-medium lowercase hover:opacity-90 transition-opacity disabled:opacity-30"
            >
              {user ? "propose" : "sign in"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
