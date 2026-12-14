"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useApp } from "@/lib/store";
import { wordPool } from "@/lib/pools";
import { distractors, shortHe, shuffle } from "@/lib/words";
import type { Word } from "@/lib/types";
import { useFx } from "../exercises";
import { Button } from "../ui";

const DURATION = 60;

/** 60-second true/false sprint: is this the right meaning? */
export function SprintGame({ onExit }: { onExit: () => void }) {
  const app = useApp();
  const fx = useFx();
  const pool = useRef<Word[]>([]);
  const [phase, setPhase] = useState<"ready" | "play" | "over">("ready");
  const [card, setCard] = useState<{ word: Word; shown: string; truth: boolean } | null>(null);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [left, setLeft] = useState(DURATION);
  const [flash, setFlash] = useState<"ok" | "bad" | null>(null);
  const [mistakes, setMistakes] = useState<Word[]>([]);
  const [best, setBest] = useState(0);

  const nextCard = useCallback(() => {
    if (!pool.current.length) pool.current = shuffle(wordPool(app.progress, "learned"));
    const word = pool.current.pop()!;
    const truth = Math.random() < 0.5;
    const shown = truth ? shortHe(word) : shortHe(distractors(word, 1)[0]);
    setCard({ word, shown, truth });
  }, [app.progress]);

  const begin = () => {
    pool.current = [];
    setScore(0);
    setCombo(0);
    setMistakes([]);
    setLeft(DURATION);
    nextCard();
    setPhase("play");
  };

  const scoreRef = useRef(0);
  useEffect(() => {
    scoreRef.current = score;
  }, [score]);
  useEffect(() => {
    if (phase !== "play") return;
    const startedAt = Date.now();
    const t = setInterval(() => {
      const l = DURATION - Math.floor((Date.now() - startedAt) / 1000);
      setLeft(l);
      if (l <= 0) {
        clearInterval(t);
        setPhase("over");
        fx.win();
        app.addXp(Math.min(80, Math.round(scoreRef.current / 2)));
        setBest((b) => Math.max(b, scoreRef.current));
      }
    }, 250);
    return () => clearInterval(t);
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const answer = useCallback(
    (yes: boolean) => {
      if (phase !== "play" || !card) return;
      if (yes === card.truth) {
        fx.correct();
        setScore((s) => s + 10 * (1 + Math.floor(combo / 5)));
        setCombo((c) => c + 1);
        setFlash("ok");
      } else {
        fx.wrong();
        setCombo(0);
        setFlash("bad");
        setMistakes((m) => (m.some((w) => w.id === card.word.id) ? m : [...m, card.word]));
      }
      setTimeout(() => setFlash(null), 200);
      nextCard();
    },
    [phase, card, combo, fx, nextCard],
  );

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") answer(true);
      if (e.key === "ArrowRight") answer(false);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [answer]);

  return (
    <div className="mx-auto max-w-md">
      <Button variant="ghost" size="sm" onClick={onExit} className="mb-4">← משחקים</Button>
      {phase === "ready" && (
        <div className="card p-8 text-center">
          <div className="text-5xl">⚡</div>
          <h2 className="mt-2 text-2xl font-extrabold">ספרינט 60 שניות</h2>
          <p className="mt-2 text-muted">מופיעה מילה ופירוש. נכון או לא? כמה שיותר מהר. כל 5 ברצף מכפילים את הניקוד!</p>
          <Button size="lg" className="mt-6 w-full" onClick={begin}>Go!</Button>
        </div>
      )}
      {phase === "play" && card && (
        <div>
          <div className="mb-3 flex items-center justify-between font-bold">
            <span className={`rounded-full px-3 py-1 ${left <= 10 ? "bg-rose-100 text-rose-700" : "bg-white"}`}>⏱ {left}</span>
            <span className="rounded-full bg-sun-100 px-3 py-1 text-sun-700">x{1 + Math.floor(combo / 5)} · {score}</span>
          </div>
          <div className={`card p-8 text-center transition ${flash === "ok" ? "ring-4 ring-mint-500" : flash === "bad" ? "ring-4 ring-rose-500" : ""}`}>
            <div lang="en" className="en text-4xl font-extrabold">{card.word.en}</div>
            <div className="my-4 text-muted">=</div>
            <div className="text-2xl font-bold text-brand-700">{card.shown}</div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Button size="lg" variant="danger" onClick={() => answer(false)}>✗ לא נכון</Button>
            <Button size="lg" variant="success" onClick={() => answer(true)}>✓ נכון</Button>
          </div>
        </div>
      )}
      {phase === "over" && (
        <div className="card animate-pop p-8 text-center">
          <div className="text-5xl">🏁</div>
          <h2 className="mt-2 text-3xl font-extrabold">{score} נקודות</h2>
          <p className="text-muted">שיא בסשן: {Math.max(best, score)}</p>
          {mistakes.length > 0 && (
            <div className="mt-4 space-y-1 text-right text-sm">
              <div className="font-bold">טעיתם ב:</div>
              {mistakes.slice(0, 8).map((w) => (
                <div key={w.id} className="flex justify-between rounded-lg bg-paper px-3 py-1.5"><span lang="en" className="en font-bold">{w.en}</span><span className="text-muted">{shortHe(w)}</span></div>
              ))}
            </div>
          )}
          <Button size="lg" className="mt-6 w-full" onClick={begin}>עוד פעם</Button>
        </div>
      )}
    </div>
  );
}
