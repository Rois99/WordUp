"use client";

import { useEffect, useState } from "react";

const KEY = "wordup:fontScale";
const STEPS = [1, 1.125, 1.25, 1.4];

export function applyStoredFontScale() {
  if (typeof window === "undefined") return;
  const v = Number(localStorage.getItem(KEY) || "1");
  document.documentElement.style.fontSize = `${(STEPS.includes(v) ? v : 1) * 100}%`;
}

/** Text size control (accessibility). Scales the whole UI, since sizes are in rem. */
export function FontScaleControl() {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const v = Number(localStorage.getItem(KEY) || "1");
    setScale(STEPS.includes(v) ? v : 1); // eslint-disable-line react-hooks/set-state-in-effect
  }, []);
  const set = (v: number) => {
    setScale(v);
    localStorage.setItem(KEY, String(v));
    applyStoredFontScale();
  };
  return (
    <div role="group" aria-label="גודל טקסט" className="flex gap-1.5">
      {STEPS.map((s, i) => (
        <button
          key={s}
          onClick={() => set(s)}
          aria-pressed={scale === s}
          aria-label={`גודל טקסט ${i + 1} מתוך ${STEPS.length}`}
          className={`grid h-10 min-w-10 place-items-center rounded-xl border-2 px-2 font-bold ${scale === s ? "border-brand-500 bg-brand-50 text-brand-700" : "border-line bg-white"}`}
          style={{ fontSize: `${0.8 + i * 0.15}rem` }}
        >
          א
        </button>
      ))}
    </div>
  );
}

/** Applies the saved text size on load. */
export function FontScaleInit() {
  useEffect(() => {
    applyStoredFontScale();
  }, []);
  return null;
}
