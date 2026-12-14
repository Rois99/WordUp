"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/lib/store";
import { WORDS, WORD_BY_ID, shortHe } from "@/lib/words";
import type { Word, WordState } from "@/lib/types";
import { strength } from "@/lib/srs";
import { newProgress } from "@/lib/srs";
import { Button, LEVEL_COLOR, LEVEL_LABEL, Pill } from "@/components/ui";
import { Mnemonic, SpeakButton } from "@/components/exercises";
import { IconSearch, IconStar, IconX } from "@/components/icons";

const STATE_LABEL: Record<WordState, string> = { new: "חדשה", assumed: "כנראה יודע", learning: "בלמידה", review: "בחזרות", known: "שולט" };
const STATE_COLOR: Record<WordState, string> = {
  new: "bg-paper text-muted",
  assumed: "bg-brand-50 text-brand-600",
  learning: "bg-sun-100 text-sun-700",
  review: "bg-brand-50 text-brand-600",
  known: "bg-mint-100 text-mint-700",
};

export default function WordsPage() {
  return (
    <AppShell>
      <WordList />
    </AppShell>
  );
}

function WordList() {
  const app = useApp();
  const [q, setQ] = useState("");
  const dq = useDeferredValue(q);
  const [state, setState] = useState<WordState | "all" | "starred">("all");
  const [level, setLevel] = useState(0);
  const [open, setOpen] = useState<Word | null>(null);
  const [limit, setLimit] = useState(100);

  const list = useMemo(() => {
    const s = dq.trim().toLowerCase();
    return WORDS.filter((w) => {
      const p = app.progress.get(w.id);
      const st = p?.state ?? "new";
      if (state === "starred" ? !p?.starred : state !== "all" && st !== state) return false;
      if (level && w.level !== level) return false;
      if (!s) return true;
      return w.en.toLowerCase().includes(s) || w.he.includes(s);
    });
  }, [dq, state, level, app.progress]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">כל המילים</h1>
      <div className="card space-y-3 p-4">
        <div className="relative">
          <IconSearch size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="חיפוש באנגלית או בעברית..." className="h-11 w-full rounded-xl border-2 border-line bg-white pr-10 pl-3 outline-none focus:border-brand-400" />
        </div>
        <div className="flex flex-wrap gap-1.5 text-sm">
          {(["all", "new", "learning", "review", "known", "assumed", "starred"] as const).map((s) => (
            <button key={s} onClick={() => setState(s)} className={`rounded-full px-3 py-1 font-semibold ${state === s ? "bg-brand-500 text-white" : "bg-paper text-muted"}`}>
              {s === "all" ? "הכל" : s === "starred" ? "⭐ מסומנות" : STATE_LABEL[s]}
            </button>
          ))}
          <select value={level} onChange={(e) => setLevel(Number(e.target.value))} className="rounded-full bg-paper px-3 py-1 font-semibold text-muted outline-none">
            <option value={0}>כל הרמות</option>
            {[1, 2, 3, 4, 5].map((l) => <option key={l} value={l}>{LEVEL_LABEL[l]}</option>)}
          </select>
        </div>
      </div>
      <p className="text-sm text-muted">{list.length} מילים</p>
      <div className="card divide-y divide-line overflow-hidden">
        {list.slice(0, limit).map((w) => {
          const p = app.progress.get(w.id);
          const st = p?.state ?? "new";
          return (
            <button key={w.id} onClick={() => setOpen(w)} className="flex w-full items-center gap-3 px-4 py-3 text-right transition hover:bg-paper">
              <span lang="en" className="en w-36 shrink-0 truncate text-left font-bold sm:w-48">{w.en}</span>
              <span className="flex-1 truncate text-sm text-muted">{w.he}</span>
              {p?.starred && <IconStar size={14} filled className="text-sun-400" />}
              <span className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-paper sm:block">
                <span className="block h-full bg-mint-500" style={{ width: `${strength(p) * 100}%` }} />
              </span>
              <Pill className={STATE_COLOR[st]}>{STATE_LABEL[st]}</Pill>
            </button>
          );
        })}
      </div>
      {list.length > limit && (
        <div className="text-center">
          <Button variant="secondary" onClick={() => setLimit((l) => l + 200)}>הצג עוד</Button>
        </div>
      )}
      {open && <WordModal word={open} onClose={() => setOpen(null)} onOpen={setOpen} />}
    </div>
  );
}

function WordModal({ word, onClose, onOpen }: { word: Word; onClose: () => void; onOpen: (w: Word) => void }) {
  const app = useApp();
  const p = app.progress.get(word.id);
  const st = p?.state ?? "new";
  const [now] = useState(() => Date.now());
  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-ink/40 p-0 backdrop-blur-sm sm:place-items-center sm:p-4" onClick={onClose}>
      <div className="card animate-rise max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-b-none p-6 sm:rounded-b-[1.25rem]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <div className="flex gap-1.5">
            <Pill className={STATE_COLOR[st]}>{STATE_LABEL[st]}</Pill>
            <Pill className={LEVEL_COLOR[word.level]}>{LEVEL_LABEL[word.level]}</Pill>
          </div>
          <button onClick={onClose} className="text-muted" aria-label="סגירה"><IconX size={22} /></button>
        </div>
        <div className="mt-4 flex items-center justify-center gap-3">
          <h2 lang="en" className="en text-4xl font-extrabold">{word.en}</h2>
          <SpeakButton text={word.en} />
        </div>
        <p className="mt-2 text-center text-xl font-semibold text-brand-700">{word.he}</p>
        <div className="mt-5"><Mnemonic word={word} /></div>
        {word.family.length > 0 && (
          <div className="mt-4">
            <div className="mb-1.5 text-xs font-bold text-muted">משפחת המילה</div>
            <div className="flex flex-wrap gap-1.5">
              {word.family.map((id) => {
                const f = WORD_BY_ID.get(id)!;
                return <button key={id} onClick={() => onOpen(f)} className="rounded-lg bg-paper px-2.5 py-1 text-sm hover:bg-brand-50"><bdi lang="en" className="en font-bold">{f.en}</bdi> · {shortHe(f)}</button>;
              })}
            </div>
          </div>
        )}
        {p && p.reps > 0 && (
          <p className="mt-4 text-center text-xs text-muted">
            תרגלתם {p.reps} פעמים · {p.lapses} שכחות{p.due > now && st !== "assumed" ? ` · חזרה הבאה ${new Date(p.due).toLocaleDateString("he-IL")}` : ""}
          </p>
        )}
        <div className="mt-5 grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={() => app.updateWord(word.id, { starred: !p?.starred })}>
            <IconStar size={18} filled={p?.starred} className="text-sun-400" /> {p?.starred ? "הסר כוכב" : "סמן בכוכב"}
          </Button>
          {st === "known" || st === "assumed" ? (
            <Button variant="secondary" onClick={() => app.updateWord(word.id, { ...newProgress(word.id), starred: p?.starred, customMnemonic: p?.customMnemonic })}>ללמוד מחדש</Button>
          ) : (
            <Button variant="secondary" onClick={() => app.markAsKnown(word.id)}>אני יודע/ת אותה</Button>
          )}
        </div>
      </div>
    </div>
  );
}
