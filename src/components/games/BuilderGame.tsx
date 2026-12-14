"use client";

import { useEffect, useMemo, useState } from "react";
import { useApp } from "@/lib/store";
import { pickPractice } from "@/lib/pools";
import { shuffle } from "@/lib/words";
import { useFx, Mnemonic } from "../exercises";
import { Button } from "../ui";

/** Build the English word from scrambled letters (spelling + recall). */
export function BuilderGame({ onExit }: { onExit: () => void }) {
  const app = useApp();
  const fx = useFx();
  const [round, setRound] = useState(0);
  const words = useMemo(() => pickPractice(app.progress, 40).filter((w) => /^[a-z]+$/i.test(w.en) && w.en.length <= 11).slice(0, 8), [round]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const word = words[i];
  const letters = useMemo(() => (word ? shuffle(word.en.toLowerCase().split("").map((c, k) => ({ c, k }))) : []), [word]);
  const [picked, setPicked] = useState<number[]>([]);
  const [status, setStatus] = useState<"play" | "ok" | "bad">("play");
  const [score, setScore] = useState(0);

  useEffect(() => {
    setPicked([]);
    setStatus("play");
  }, [i, round]);

  if (!word) {
    return (
      <div className="card mx-auto max-w-md p-8 text-center">
        <div className="text-5xl">🧩</div>
        <h2 className="mt-2 text-2xl font-extrabold">{score}/{words.length} מילים נבנו נכון</h2>
        <div className="mt-6 flex flex-col gap-2">
          <Button onClick={() => { setRound((r) => r + 1); setI(0); setScore(0); }}>עוד סיבוב</Button>
          <Button variant="secondary" onClick={onExit}>חזרה למשחקים</Button>
        </div>
      </div>
    );
  }

  const built = picked.map((k) => letters.find((l) => l.k === k)!.c).join("");
  const pick = (k: number) => {
    if (status !== "play") return;
    const next = [...picked, k];
    setPicked(next);
    const s = next.map((x) => letters.find((l) => l.k === x)!.c).join("");
    if (s.length === word.en.length) {
      if (s === word.en.toLowerCase()) {
        setStatus("ok");
        fx.correct();
        fx.say(word.en);
        setScore((x) => x + 1);
        app.addXp(8);
      } else {
        setStatus("bad");
        fx.wrong();
      }
    }
  };

  return (
    <div className="mx-auto max-w-lg">
      <div className="mb-4 flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onExit}>← משחקים</Button>
        <span className="text-sm font-bold text-muted">{i + 1}/{words.length}</span>
      </div>
      <div className="card p-6 text-center">
        <div className="text-sm font-semibold text-muted">בנו את המילה באנגלית</div>
        <h2 className="my-3 text-2xl font-bold">{word.he}</h2>
        <div dir="ltr" className="my-5 flex min-h-14 flex-wrap justify-center gap-1.5">
          {word.en.split("").map((_, k) => (
            <span key={k} className={`grid h-12 w-10 place-items-center rounded-xl border-b-4 text-2xl font-extrabold uppercase ${status === "ok" ? "border-mint-500 bg-mint-100 text-mint-600" : status === "bad" ? "border-rose-500 bg-rose-100 text-rose-500" : "border-brand-200 bg-brand-50"}`}>
              {built[k] ?? ""}
            </span>
          ))}
        </div>
        <div dir="ltr" className="flex flex-wrap justify-center gap-2">
          {letters.map((l) => (
            <button key={l.k} disabled={picked.includes(l.k)} onClick={() => pick(l.k)} className="h-12 w-12 rounded-xl bg-white text-xl font-bold uppercase shadow-[0_3px_0_0_var(--color-line)] ring-1 ring-line transition active:translate-y-0.5 disabled:opacity-20">
              {l.c}
            </button>
          ))}
        </div>
        {status === "play" && picked.length > 0 && (
          <button className="mt-4 text-sm text-muted underline" onClick={() => setPicked(picked.slice(0, -1))}>מחיקת אות</button>
        )}
        {status !== "play" && (
          <div className="animate-rise mt-5 space-y-3">
            {status === "bad" && <div className="en text-xl font-extrabold text-brand-700">{word.en}</div>}
            <Mnemonic word={word} compact />
            <div className="flex gap-2">
              {status === "bad" && <Button variant="secondary" onClick={() => { setPicked([]); setStatus("play"); }}>נסו שוב</Button>}
              <Button className="flex-1" onClick={() => setI(i + 1)}>הבא</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
