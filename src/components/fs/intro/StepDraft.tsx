import { useEffect } from "react";

export type DraftFields = {
  title: string;
  tagline: string;
  beat: string;
};

export function StepDraft({
  draft,
  onChange,
  onValidityChange,
}: {
  draft: DraftFields;
  onChange: (next: DraftFields) => void;
  onValidityChange: (ok: boolean) => void;
}) {
  const titleOk = draft.title.trim().length >= 3 && draft.title.trim().length <= 80;
  const taglineOk = draft.tagline.trim().length >= 8 && draft.tagline.trim().length <= 160;
  const ready = titleOk && taglineOk;

  useEffect(() => {
    onValidityChange(ready);
  }, [ready, onValidityChange]);

  const set = (patch: Partial<DraftFields>) => onChange({ ...draft, ...patch });

  return (
    <div className="space-y-7 animate-in fade-in duration-300">
      <div className="flex items-baseline justify-between border-b border-ink pb-2">
        <span className="text-[10px] tracking-[0.3em] uppercase text-ink/55">No. 03 — The Draft</span>
        <span className="text-[10px] tracking-[0.2em] uppercase text-ink/35 italic">
          vol. 1, issue 1
        </span>
      </div>

      <h2 className="font-serif text-[40px] leading-[0.98] text-ink text-balance">
        Three lines, and a world begins.
      </h2>
      <p className="font-serif italic text-[15px] leading-snug text-ink/65">
        Fill these in. A cover will be drawn for you on the next page.
      </p>

      <div className="space-y-6 pt-2">
        <Field label="title" hint={`${draft.title.length}/80`}>
          <input
            value={draft.title}
            onChange={(e) => set({ title: e.target.value.slice(0, 80) })}
            placeholder="a working title"
            maxLength={80}
            className="w-full bg-transparent outline-none font-serif text-[28px] leading-tight text-ink placeholder:text-ink/25 placeholder:italic placeholder:text-[20px]"
          />
        </Field>

        <Field label="tagline" hint={`${draft.tagline.length}/160`}>
          <input
            value={draft.tagline}
            onChange={(e) => set({ tagline: e.target.value.slice(0, 160) })}
            placeholder="one sentence that makes a stranger curious"
            maxLength={160}
            className="w-full bg-transparent outline-none font-serif italic text-[17px] leading-snug text-ink/85 placeholder:text-ink/25"
          />
        </Field>

        <Field label="first beat" hint={`${draft.beat.length}/280 · optional`}>
          <textarea
            value={draft.beat}
            onChange={(e) => set({ beat: e.target.value.slice(0, 280) })}
            placeholder="set the scene. leave a hook for readers."
            maxLength={280}
            rows={3}
            className="w-full bg-transparent outline-none font-serif text-[15px] text-ink/85 placeholder:text-ink/25 placeholder:italic resize-none leading-relaxed"
          />
        </Field>
      </div>
    </div>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="border-b border-ink/25 focus-within:border-ink pb-1.5 transition-colors">
      <div className="flex items-baseline justify-between mb-1">
        <span className="text-[10px] tracking-[0.3em] uppercase text-ink/45">{label}</span>
        {hint && <span className="text-[9px] text-ink/35 tabular-nums italic">{hint}</span>}
      </div>
      {children}
    </div>
  );
}
