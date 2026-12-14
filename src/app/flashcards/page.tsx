"use client";

import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/lib/store";
import { wordPool, type PoolKind } from "@/lib/pools";
import { shuffle } from "@/lib/words";
import type { Word, Rating } from "@/lib/types";
import { Flashcard } from "@/components/exercises";
import { Button, ProgressBar, LEVEL_LABEL } from "@/components/ui";
import { IconArrowRight } from "@/components/icons";

const DECKS: { kind: PoolKind; title: string; emoji: string }[] = [
  { kind: "due", title: "לחזרה היום", emoji: "⏰" },
  { kind: "learned", title: "המילים שלי", emoji: "📚" },
  { kind: "hard", title: "מילים קשות", emoji: "🧗" },
  { kind: "starred", title: "מסומנות בכוכב", emoji: "⭐" },
  { kind: "all", title: "כל המילים (אקראי)", emoji: "🎲" },
];

export default function FlashcardsPage() {
  return (
    <AppShell>
      <Flashcards />
    </AppShell>
  );
}

function Flashcards() {
  const app = useApp();
  const [deck, setDeck] = useState<Word[] | null>(null);
  const [reverse, setReverse] = useState(false);
  const [i, setI] = useState(0);
  const [tally, setTally] = useState({ know: 0, again: 0 });
  const [size, setSize] = useState(20);

  const start = (kind: PoolKind) => {
    setDeck(shuffle(wordPool(app.progress, kind)).slice(0, size));
    setI(0);
    setTally({ know: 0, again: 0 });
  };

  if (!deck) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold">כרטיסיות</h1>
          <p className="text-muted">מסתכלים על המילה, מנסים להיזכר, הופכים ומדרגים בכנות. הדירוג קובע מתי המילה תחזור.</p>
        </div>
        <div className="card flex flex-wrap items-center gap-4 p-4">
          <div className="flex rounded-xl bg-paper p-1">
            <button onClick={() => setReverse(false)} className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${!reverse ? "bg-white shadow-sm" : "text-muted"}`}>אנגלית ← עברית</button>
            <button onClick={() => setReverse(true)} className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${reverse ? "bg-white shadow-sm" : "text-muted"}`}>עברית ← אנגלית</button>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted">כמות:</span>
            {[10, 20, 40].map((n) => (
              <button key={n} onClick={() => setSize(n)} className={`rounded-lg px-3 py-1.5 font-semibold ${size === n ? "bg-brand-500 text-white" : "bg-paper"}`}>{n}</button>
            ))}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {DECKS.map((d) => {
            const n = wordPool(app.progress, d.kind).length;
            return (
              <button key={d.kind} disabled={n === 0} onClick={() => start(d.kind)} className="card flex items-center gap-4 p-5 text-right transition hover:-translate-y-0.5 disabled:opacity-40">
                <span className="text-3xl">{d.emoji}</span>
                <span className="flex-1">
                  <span className="block font-bold">{d.title}</span>
                  <span className="text-sm text-muted">{n} מילים</span>
                </span>
              </button>
            );
          })}
        </div>
        <div>
          <h2 className="mb-2 font-bold">לפי רמה</h2>
          <div className="flex flex-wrap gap-2">
            {[1, 2, 3, 4, 5].map((l) => (
              <Button key={l} variant="secondary" size="sm" onClick={() => start(`level-${l}`)}>{LEVEL_LABEL[l]}</Button>
            ))}
          </div>
        </div>
        <div>
          <h2 className="mb-2 font-bold">לפי אות</h2>
          <div lang="en" className="en flex flex-wrap gap-1.5">
            {"abcdefghijklmnopqrstuvwyz".split("").map((c) => (
              <button key={c} onClick={() => start(`letter-${c}`)} className="h-9 w-9 rounded-lg bg-white font-bold uppercase shadow-sm hover:bg-brand-50">{c}</button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (i >= deck.length) {
    return (
      <div className="card mx-auto max-w-md p-8 text-center">
        <div className="text-5xl">🃏</div>
        <h2 className="mt-2 text-2xl font-extrabold">סיימתם את החפיסה!</h2>
        <p className="mt-2 text-muted">ידעתם {tally.know} · לחזור על {tally.again}</p>
        <div className="mt-6 flex flex-col gap-2">
          <Button onClick={() => { setDeck(shuffle(deck)); setI(0); setTally({ know: 0, again: 0 }); }}>שוב את אותה חפיסה</Button>
          <Button variant="secondary" onClick={() => setDeck(null)}>בחירת חפיסה אחרת</Button>
        </div>
      </div>
    );
  }

  const rate = (r: Rating) => {
    app.grade(deck[i].id, r);
    setTally((t) => (r >= 3 ? { ...t, know: t.know + 1 } : { ...t, again: t.again + 1 }));
    if (r === 1) setDeck((d) => [...d!, d![i]]); // see it again at the end
    setI(i + 1);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={() => setDeck(null)} className="grid h-10 w-10 place-items-center rounded-full hover:bg-white" aria-label="חזרה"><IconArrowRight size={20} /></button>
        <ProgressBar value={i / deck.length} />
        <span className="text-sm font-semibold text-muted">{i + 1}/{deck.length}</span>
      </div>
      <Flashcard key={`${i}-${deck[i].id}`} word={deck[i]} reverse={reverse} onRate={rate} />
      <p className="text-center text-xs text-muted">מקלדת: רווח להפוך · 1-4 לדרג</p>
    </div>
  );
}
