// Scroll engine for keynote-style pages: writes each scene's scroll progress to a CSS variable
// so layout, motion and easing stay in CSS and React never re-renders per frame.
import { useEffect, type RefObject } from "react";

export type SceneMode = "pin" | "exit" | "enter";

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** 0..1 progress of a scene: "pin" over its pinned scroll length, "exit" as it leaves the top, "enter" as it rises into view. */
export function sceneProgress(mode: SceneMode, top: number, height: number, viewport: number) {
  if (mode === "pin") return clamp01(-top / Math.max(1, height - viewport));
  if (mode === "exit") return clamp01(-top / Math.max(1, height * 0.8));
  return clamp01((viewport - top) / Math.max(1, viewport * 0.9));
}

/** The slice of a scene's progress between two marks, as 0..1. */
export function slice(p: number, from: number, to: number) {
  return clamp01((p - from) / (to - from));
}

export function formatCount(value: number, k: number, format: string | undefined) {
  if (format === "clock") {
    const left = Math.round(value * (1 - k));
    return `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
  }
  const n = Math.round(value * k).toLocaleString("en-US");
  return format === "plus" ? `+${n}` : n;
}

type Bound = { el: HTMLElement; from: number; to: number };
type Scene = {
  el: HTMLElement;
  mode: SceneMode;
  cur: number;
  typed: (Bound & { text: string })[];
  counts: (Bound & { value: number; format: string | undefined })[];
};

function bound(el: HTMLElement): Bound {
  return { el, from: Number(el.dataset["from"] ?? 0), to: Number(el.dataset["to"] ?? 1) };
}

/**
 * Drives every [data-scene] under root: sets --p, types [data-typed] text and counts [data-count] numbers.
 * Visitors who prefer reduced motion keep the finished frames the CSS shows by default.
 */
export function useScrollScenes(root: RefObject<HTMLElement | null>, onActive: (index: number) => void) {
  useEffect(() => {
    const host = root.current;
    if (!host || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const scenes: Scene[] = Array.from(host.querySelectorAll<HTMLElement>("[data-scene]")).map((el) => ({
      el,
      mode: (el.dataset["scene"] ?? "pin") as SceneMode,
      cur: -1,
      typed: Array.from(el.querySelectorAll<HTMLElement>("[data-typed]")).map((t) => ({ ...bound(t), text: t.dataset["typed"] ?? "" })),
      counts: Array.from(el.querySelectorAll<HTMLElement>("[data-count]")).map((c) => ({
        ...bound(c),
        value: Number(c.dataset["count"] ?? 0),
        format: c.dataset["format"],
      })),
    }));

    let frame = 0;
    let active = -1;

    function paint(scene: Scene) {
      scene.el.style.setProperty("--p", scene.cur.toFixed(4));
      for (const t of scene.typed) {
        const k = slice(scene.cur, t.from, t.to);
        const shown = t.text.slice(0, Math.round(k * t.text.length));
        if (t.el.textContent !== shown) t.el.textContent = shown;
        t.el.toggleAttribute("data-typing", k > 0 && k < 1);
      }
      for (const c of scene.counts) {
        const label = formatCount(c.value, slice(scene.cur, c.from, c.to), c.format);
        if (c.el.textContent !== label) c.el.textContent = label;
      }
    }

    function tick() {
      frame = 0;
      const vh = window.innerHeight;
      let moving = false;
      let nearest = 0;
      scenes.forEach((scene, i) => {
        const rect = scene.el.getBoundingClientRect();
        if (rect.top <= vh / 2) nearest = i;
        const target = sceneProgress(scene.mode, rect.top, rect.height, vh);
        // The first frame lands on the target; later frames ease toward it for a glide.
        const next = scene.cur < 0 || Math.abs(target - scene.cur) < 0.0008 ? target : scene.cur + (target - scene.cur) * 0.22;
        if (next !== scene.cur) {
          scene.cur = next;
          paint(scene);
        }
        if (next !== target) moving = true;
      });
      const max = document.documentElement.scrollHeight - vh;
      host?.style.setProperty("--page", clamp01(window.scrollY / Math.max(1, max)).toFixed(4));
      if (nearest !== active) {
        active = nearest;
        onActive(nearest);
      }
      if (moving) request();
    }
    function request() {
      if (!frame) frame = requestAnimationFrame(tick);
    }

    request();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
    };
  }, [root, onActive]);
}
