"use client";

import { useEffect, useState } from "react";
import { useApp } from "@/lib/store";
import { pickPractice } from "@/lib/pools";
import { shortHe, shuffle } from "@/lib/words";
import type { Word } from "@/lib/types";
import { useFx } from "../exercises";
import { Button } from "../ui";

type Tile = { key: string; wordId: number; text: string; lang: "en" | "he" };

/** Match English words with their meanings as fast as possible. */
export function MatchGame({ onExit }: { onExit: () => void }) {
  const [round, setRound] = useState(0);
  return <MatchRound key={round} onExit={onExit} onAgain={() => setRound((r) => r + 1)} />;
}

function MatchRound({ onExit, onAgain }: { onExit: () => void; onAgain: () => void }) {
  const app = useApp();
  const fx = useFx();
  const [words] = useState<Word[]>(() => pickPractice(app.progress, 6));
  const [tiles] = useState<Tile[]>(() =>
    shuffle(words.flatMap((w) => [{ key: `e${w.id}`, wordId: w.id, text: w.en, lang: "en" as const }, { key: `h${w.id}`, wordId: w.id, text: shortHe(w), lang: "he" as const }])),
  );
  const [sel, setSel] = useState<Tile | null>(null);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [bad, setBad] = useState<string[]>([]);
  const [misses, setMisses] = useState(0);
  const [start] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());

  const finished = matched.size === words.length;
  useEffect(() => {
    if (finished) return;
    const t = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(t);
  }, [finished]);
  useEffect(() => {
    if (finished) {
      fx.win();
      app.addXp(Math.max(10, 40 - misses * 5));
    }
  }, [finished]); // eslint-disable-line react-hooks/exhaustive-deps

  const click = (t: Tile) => {
    if (matched.has(t.wordId) || finished) return;
    if (!sel) return setSel(t);
    if (sel.key === t.key) return setSel(null);
    if (sel.lang === t.lang) return setSel(t);
    if (sel.wordId === t.wordId) {
      fx.correct();
      if (t.lang === "en") fx.say(t.text);
      else fx.say(sel.text);
      setMatched((m) => new Set(m).add(t.wordId));
    } else {
      fx.wrong();
      setMisses((m) => m + 1);
      setBad([sel.key, t.key]);
      setTimeout(() => setBad([]), 450);
    }
    setSel(null);
  };

  const secs = Math.max(0, now - start) / 1000;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onExit}>← משחקים</Button>
        <div className="flex gap-3 text-sm font-bold">
          <span className="rounded-full bg-white px-3 py-1">⏱ {secs.toFixed(1)}</span>
          <span className="rounded-full bg-white px-3 py-1 text-rose-700">✗ {misses}</span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {tiles.map((t) => {
          const isM = matched.has(t.wordId);
          const isSel = sel?.key === t.key;
          const isBad = bad.includes(t.key);
          return (
            <button
              key={t.key}
              lang={t.lang}
              aria-pressed={isSel}
              disabled={isM}
              onClick={() => click(t)}
              className={`flex min-h-20 items-center justify-center rounded-2xl border-2 p-3 text-center font-bold transition ${
                isM ? "scale-95 border-transparent bg-mint-100 text-mint-700 opacity-40" : isBad ? "animate-shake border-rose-500 bg-rose-100" : isSel ? "border-brand-500 bg-brand-50 text-brand-700" : "border-line bg-white hover:border-brand-200"
              } ${t.lang === "en" ? "en text-lg" : "text-[15px]"}`}
            >
              {t.text}
            </button>
          );
        })}
      </div>
      {finished && (
        <div className="card animate-pop mt-6 p-6 text-center">
          <div className="text-4xl">⚡</div>
          <h3 className="text-xl font-extrabold">{secs.toFixed(1)} שניות, {misses} טעויות</h3>
          <Button className="mt-4" onClick={onAgain}>עוד סיבוב</Button>
        </div>
      )}
    </div>
  );
}
