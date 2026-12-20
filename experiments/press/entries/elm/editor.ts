import { useEffect, useRef, useState, type RefObject } from "react";
import type { Draft, Editor } from "./types";

const storageKey = "elm:poster:1";
const initial: Draft = {
  title: "Ηχώ",
  venue: "Τεχνόπολη",
  art: 0,
  palette: 0,
  intensity: 5,
  flyers: false,
};

// Lone surrogates and control characters would make a standalone XML file invalid.
export function validText(value: unknown): value is string {
  return typeof value === "string" && value.length <= 36 && value.trim() !== "" &&
    !/[\u0000-\u0008\u000A-\u001F\uD800-\uDFFF\uFFFE\uFFFF]/u.test(value);
}

function readDraft(): Draft {
  const raw = localStorage.getItem(storageKey);
  if (!raw || raw.length > 1024) return initial;
  const value = JSON.parse(raw);
  if (!value || typeof value !== "object") return initial;
  const { title, venue, art, palette, intensity, flyers } = value;
  if (!validText(title) || !validText(venue) || ![0, 1, 2].includes(art) ||
      ![0, 1, 2].includes(palette) || typeof flyers !== "boolean" ||
      !Number.isInteger(intensity) || intensity < 1 || intensity > 9) return initial;
  return { title, venue, art, palette, intensity, flyers };
}

type Timeline = { entries: Draft[]; index: number };
const start: Timeline = { entries: [initial], index: 0 };
const keys = Object.keys(initial) as (keyof Draft)[];

function same(a: Draft, b: Draft) {
  return keys.every(key => a[key] === b[key]);
}

function saveSvg(svg: SVGSVGElement, flyers: boolean) {
  // Let the serializer declare the SVG namespace once, even after a client render.
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.removeAttribute("xmlns");
  const content = new XMLSerializer().serializeToString(copy);
  const blob = new Blob([content], { type: "image/svg+xml" });
  const link = document.createElement("a");
  link.download = flyers ? "kyma-flyers.svg" : "kyma.svg";
  link.href = URL.createObjectURL(blob);
  try {
    document.body.append(link);
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
}

export function useEditor(svgRef: RefObject<SVGSVGElement | null>): Editor {
  const [timeline, setTimeline] = useState<Timeline | null>(null);
  const [notice, setNotice] = useState("");
  const storageFailed = useRef(false);
  const { entries, index } = timeline ?? start;
  const draft = entries[index];
  const canDownload = validText(draft.title) && validText(draft.venue);

  // Hydrate the same print as the server before reading the private draft.
  useEffect(() => {
    let restored = initial;
    try {
      restored = readDraft();
    } catch {
      // The store can be inaccessible or the saved JSON incomplete.
    }
    setTimeline(current => current ?? { entries: [restored], index: 0 });
  }, []);

  useEffect(() => {
    if (!timeline || !canDownload) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(draft));
      storageFailed.current = false;
    } catch {
      if (!storageFailed.current) {
        setNotice("Η αυτόματη αποθήκευση απέτυχε. Κατέβασε την αφίσα πριν φύγεις.");
        storageFailed.current = true;
      }
    }
  }, [timeline, draft, canDownload]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function change(patch: Partial<Draft>) {
    setTimeline(current => {
      const { entries, index } = current ?? start;
      const next = { ...entries[index], ...patch };
      if (same(next, entries[index])) return current;
      const past = entries.slice(Math.max(0, index - 127), index + 1);
      return { entries: [...past, next], index: past.length };
    });
  }

  function move(step: number) {
    setTimeline(current => {
      if (!current) return current;
      const target = current.index + step;
      if (target < 0 || target >= current.entries.length) return current;
      return { entries: current.entries, index: target };
    });
  }

  function download() {
    if (!svgRef.current || !canDownload) return;
    try {
      saveSvg(svgRef.current, draft.flyers);
    } catch {
      setNotice("Η λήψη απέτυχε. Δοκίμασε ξανά.");
    }
  }

  return {
    draft,
    change,
    undo: () => move(-1),
    redo: () => move(1),
    reset: () => change(initial),
    download,
    canUndo: index > 0,
    canRedo: index + 1 < entries.length,
    canReset: !same(draft, initial),
    canDownload,
    notice,
  };
}
