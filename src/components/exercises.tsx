"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type SyntheticEvent } from "react";
import type { Rating, Word } from "@/lib/types";
import { WORD_BY_ID, distractors, shortHe, shuffle } from "@/lib/words";
import { sfx, speak } from "@/lib/sound";
import { useApp } from "@/lib/store";
import { Button, LEVEL_COLOR, LEVEL_LABEL, Pill } from "./ui";
import { IconBulb, IconCheck, IconPencil, IconThumbDown, IconThumbUp, IconSpeaker, IconX } from "./icons";

export function useFx() {
  const { profile } = useApp();
  const on = profile?.soundOn ?? true;
  return useMemo(
    () => ({
      correct: () => on && sfx.correct(),
      wrong: () => on && sfx.wrong(),
      win: () => on && sfx.win(),
      say: (t: string) => on && speak(t),
    }),
    [on],
  );
}

export function SpeakButton({ text, className = "" }: { text: string; className?: string }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        speak(text);
      }}
      className={`grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600 transition hover:bg-brand-100 active:scale-95 ${className}`}
      aria-label="השמע הגייה"
    >
      <IconSpeaker size={20} />
    </button>
  );
}

/** The association / mnemonic, with the option to write your own (generation effect). */
export function Mnemonic({ word, compact = false }: { word: Word; compact?: boolean }) {
  const app = useApp();
  const p = app.progress.get(word.id);
  const custom = p?.customMnemonic;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(custom ?? "");
  const text = custom || word.mnemonic;

  if (editing) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-sun-400 bg-sun-100/60 p-3 text-right" onClick={(e) => e.stopPropagation()}>
        <label className="mb-1 block text-xs font-bold text-sun-700">האסוציאציה שלי (מה שאתם ממציאים נזכר הכי טוב!)</label>
        <textarea
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={2}
          className="w-full resize-none rounded-xl border border-sun-400/40 bg-white p-2 text-sm outline-none focus:border-sun-500"
          placeholder={`למשל: ${word.en} נשמע כמו...`}
        />
        <div className="mt-2 flex gap-2">
          <Button size="sm" variant="sun" onClick={() => { app.updateWord(word.id, { customMnemonic: draft.trim() || undefined }); if (draft.trim() && !custom) app.addXp(5); setEditing(false); }}>שמירה</Button>
          <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>ביטול</Button>
        </div>
      </div>
    );
  }

  if (!text) {
    return (
      <button onClick={(e) => { e.stopPropagation(); setEditing(true); }} className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line p-3 text-sm font-semibold text-muted hover:border-sun-400">
        <IconPencil size={16} /> כתבו אסוציאציה משלכם
      </button>
    );
  }

  return (
    <div className={`group relative rounded-2xl bg-sun-100/70 text-right ${compact ? "p-2.5" : "p-3.5"}`}>
      <div className="flex items-start gap-2">
        <span className="mt-0.5 text-sun-700"><IconBulb size={compact ? 18 : 20} /></span>
        <p className={`flex-1 leading-relaxed text-ink ${compact ? "text-sm" : "text-[15px]"}`}>
          {renderMnemonic(text)}
          {custom && <span className="mr-1 text-xs font-bold text-sun-700">(שלי)</span>}
        </p>
        <button onClick={(e) => { e.stopPropagation(); setDraft(custom ?? ""); setEditing(true); }} className="text-sun-700/80 hover:text-sun-700" aria-label="ערוך אסוציאציה" title="כתבו אסוציאציה משלכם">
          <IconPencil size={16} />
        </button>
      </div>
      {!custom && word.mnemonic && <VoteBar word={word} />}
    </div>
  );
}

/** Thumbs up/down on the built-in mnemonic, with an optional comment on thumbs down. */
function VoteBar({ word }: { word: Word }) {
  const app = useApp();
  const current = app.votes.get(word.id);
  // A vote on an older version of the mnemonic does not count for the current one.
  const vote = current && current.mnemonic === word.mnemonic ? current.vote : null;
  const [asking, setAsking] = useState(false);
  const [comment, setComment] = useState(current?.comment ?? "");
  const [thanks, setThanks] = useState(false);
  const stop = (e: SyntheticEvent) => e.stopPropagation();

  const send = (v: 1 | -1 | null, c?: string) => {
    app.voteMnemonic(word.id, word.mnemonic, v, c).catch(() => {});
    setThanks(v !== null);
  };

  return (
    <div className="mt-2 border-t border-sun-400/30 pt-2" onClick={stop} onKeyDown={stop}>
      <div className="flex items-center gap-2 text-xs text-muted">
        <span>{thanks && !asking ? "תודה על הדירוג!" : "האסוציאציה עוזרת לזכור?"}</span>
        <div className="mr-auto flex gap-1">
          <button
            type="button"
            aria-pressed={vote === 1}
            aria-label="האסוציאציה טובה"
            onClick={() => { setAsking(false); send(vote === 1 ? null : 1); }}
            className={`rounded-lg p-1.5 transition hover:bg-mint-100 ${vote === 1 ? "bg-mint-100 text-mint-700" : "text-muted"}`}
          >
            <IconThumbUp size={18} filled={vote === 1} />
          </button>
          <button
            type="button"
            aria-pressed={vote === -1}
            aria-label="האסוציאציה לא טובה"
            onClick={() => {
              if (vote === -1) { setAsking(false); send(null); return; }
              send(-1, comment);
              setAsking(true);
            }}
            className={`rounded-lg p-1.5 transition hover:bg-rose-100 ${vote === -1 ? "bg-rose-100 text-rose-700" : "text-muted"}`}
          >
            <IconThumbDown size={18} filled={vote === -1} />
          </button>
        </div>
      </div>
      {asking && (
        <form
          className="mt-2 flex gap-2"
          onSubmit={(e) => { e.preventDefault(); send(-1, comment); setAsking(false); }}
        >
          <label className="sr-only" htmlFor={`vote-c-${word.id}`}>מה לא עובד באסוציאציה?</label>
          <input
            id={`vote-c-${word.id}`}
            autoFocus
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={300}
            placeholder="מה לא עובד? יש לך רעיון יותר טוב? (לא חובה)"
            className="min-w-0 flex-1 rounded-lg border border-line bg-white px-2 py-1.5 text-sm outline-none focus:border-brand-400"
          />
          <Button size="sm" variant="sun" type="submit">שליחה</Button>
        </form>
      )}
    </div>
  );
}

/** **bold** support and LTR isolation for latin fragments in mnemonics. */
function renderMnemonic(t: string) {
  const parts = t.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    const bold = part.startsWith("**") && part.endsWith("**");
    const inner = bold ? part.slice(2, -2) : part;
    const segs = inner.split(/([A-Za-z][A-Za-z' -]*[A-Za-z]|[A-Za-z])/g).map((s, j) =>
      /^[A-Za-z]/.test(s) ? <bdi key={j} lang="en" className="en font-semibold">{s}</bdi> : <span key={j}>{s}</span>,
    );
    return bold ? <strong key={i} className="font-bold text-brand-700">{segs}</strong> : <span key={i}>{segs}</span>;
  });
}

function Family({ word }: { word: Word }) {
  if (!word.family.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-sm">
      <span className="text-xs font-semibold text-muted">משפחת המילה:</span>
      {word.family.slice(0, 5).map((id) => {
        const f = WORD_BY_ID.get(id)!;
        return (
          <span key={id} className="rounded-lg bg-paper px-2 py-0.5">
            <bdi lang="en" className="en font-semibold">{f.en}</bdi> <span className="text-muted">· {shortHe(f)}</span>
          </span>
        );
      })}
    </div>
  );
}

/** Teaching card for a new word. */
export function IntroCard({ word, onNext, onKnown }: { word: Word; onNext: () => void; onKnown?: () => void }) {
  const fx = useFx();
  useEffect(() => {
    fx.say(word.en);
  }, [word.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useKey((k) => k === "Enter" && onNext());
  return (
    <div className="card animate-rise mx-auto w-full max-w-xl p-6">
      <div className="mb-3 flex items-center justify-between">
        <Pill className="bg-brand-500 text-white">מילה חדשה ✨</Pill>
        <Pill className={LEVEL_COLOR[word.level]}>{LEVEL_LABEL[word.level]}</Pill>
      </div>
      <div className="flex items-center justify-center gap-3 py-4">
        <h2 lang="en" className="en text-4xl font-extrabold tracking-tight text-ink md:text-5xl">{word.en}</h2>
        <SpeakButton text={word.en} />
      </div>
      <p className="mb-5 text-center text-xl font-semibold text-brand-700">{word.he}</p>
      <Mnemonic word={word} />
      <div className="mt-4">
        <Family word={word} />
      </div>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
        {onKnown ? (
          <Button variant="ghost" onClick={onKnown}>
            אני כבר מכיר/ה אותה
          </Button>
        ) : <span />}
        <Button size="lg" onClick={onNext} className="sm:min-w-40">
          הבנתי, הלאה
        </Button>
      </div>
    </div>
  );
}

function useKey(handler: (key: string) => void) {
  const ref = useRef(handler);
  useEffect(() => {
    ref.current = handler;
  });
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "TEXTAREA") return;
      if ((e.target as HTMLElement)?.tagName === "INPUT" && e.key !== "Enter") return;
      ref.current(e.key);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);
}

export interface AnswerResult {
  correct: boolean;
  rating: Rating;
}

/** Multiple choice: en->he (recognition) or he->en (harder). */
export function MultipleChoice({
  word,
  direction,
  onDone,
  label,
  autoAdvance = true,
}: {
  word: Word;
  direction: "en-he" | "he-en";
  onDone: (r: AnswerResult) => void;
  label?: string;
  autoAdvance?: boolean;
}) {
  const fx = useFx();
  const options = useMemo(() => shuffle([word, ...distractors(word, 3)]), [word]);
  const [picked, setPicked] = useState<number | null>(null);
  // Parents render each question with a fresh `key`, so state starts clean per word.
  const [start] = useState(() => Date.now());
  const result = useRef<AnswerResult | null>(null);

  useEffect(() => {
    if (direction === "en-he") fx.say(word.en);
  }, [word.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const choose = useCallback(
    (id: number) => {
      if (picked !== null) return;
      setPicked(id);
      const correct = id === word.id;
      const fast = Date.now() - start < 6000;
      const rating: Rating = correct ? (fast ? 3 : 2) : 1;
      result.current = { correct, rating };
      if (correct) {
        fx.correct();
        if (direction === "he-en") fx.say(word.en);
        if (autoAdvance) setTimeout(() => onDone(result.current!), 750);
      } else fx.wrong();
    },
    [picked, word, fx, onDone, autoAdvance, direction, start],
  );

  useKey((k) => {
    const n = Number(k);
    if (n >= 1 && n <= 4 && picked === null) choose(options[n - 1].id);
    if (k === "Enter" && picked !== null && result.current) onDone(result.current);
  });

  const wrong = picked !== null && picked !== word.id;

  return (
    <div className={`card mx-auto w-full max-w-xl p-6 ${wrong ? "animate-shake" : "animate-rise"}`}>
      <div className="mb-2 text-center text-sm font-semibold text-muted">{label ?? (direction === "en-he" ? "מה הפירוש?" : "איך אומרים באנגלית?")}</div>
      <div className="flex items-center justify-center gap-3 py-3">
        {direction === "en-he" ? (
          <>
            <h2 lang="en" className="en text-4xl font-extrabold">{word.en}</h2>
            <SpeakButton text={word.en} />
          </>
        ) : (
          <h2 className="text-center text-2xl font-bold leading-snug md:text-3xl">{word.he}</h2>
        )}
      </div>
      <div className="mt-4 grid gap-2.5">
        {options.map((o, i) => {
          const isRight = o.id === word.id;
          const state = picked === null ? "idle" : isRight ? "right" : picked === o.id ? "wrong" : "dim";
          return (
            <button
              key={o.id}
              onClick={() => choose(o.id)}
              className={`flex min-h-14 items-center gap-3 rounded-2xl border-2 px-4 py-3 text-right font-semibold transition ${
                state === "idle"
                  ? "border-line bg-white hover:border-brand-200 hover:bg-brand-50 active:scale-[.99]"
                  : state === "right"
                    ? "animate-pop border-mint-500 bg-mint-100 text-mint-700"
                    : state === "wrong"
                      ? "border-rose-500 bg-rose-100 text-rose-700"
                      : "border-line bg-white opacity-50"
              }`}
            >
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-paper text-xs text-muted">{i + 1}</span>
              <span lang={direction === "he-en" ? "en" : undefined} className={`flex-1 ${direction === "he-en" ? "en text-left text-lg" : ""}`}>{direction === "en-he" ? shortHe(o) : o.en}</span>
              {state === "right" && <IconCheck size={20} />}
              {state === "wrong" && <IconX size={20} />}
            </button>
          );
        })}
      </div>
      {picked !== null && (!autoAdvance || wrong) && (
        <Feedback word={word} correct={!wrong} onContinue={() => onDone(result.current!)} />
      )}
    </div>
  );
}

function Feedback({ word, correct, onContinue }: { word: Word; correct: boolean; onContinue: () => void }) {
  return (
    <div className="animate-rise mt-5 space-y-3">
      {!correct && (
        <div className="rounded-2xl bg-rose-100/60 p-3 text-center">
          <span lang="en" className="en text-lg font-bold">{word.en}</span> <span className="text-muted">=</span>{" "}
          <span className="font-semibold">{word.he}</span>
        </div>
      )}
      <Mnemonic word={word} compact />
      <Button className="w-full" variant={correct ? "success" : "primary"} onClick={onContinue} autoFocus>
        המשך
      </Button>
    </div>
  );
}

function lev(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z ]/g, "").replace(/\s+/g, " ").trim();

/** Type the English word (active recall + spelling). */
export function TypeAnswer({ word, onDone }: { word: Word; onDone: (r: AnswerResult) => void }) {
  const fx = useFx();
  const [value, setValue] = useState("");
  const [hints, setHints] = useState(0);
  const [result, setResult] = useState<null | { correct: boolean; typo: boolean; rating: Rating }>(null);
  const [start] = useState(() => Date.now());
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, [word.id]);

  const target = word.en.split("/")[0].replace(/\(.*?\)/g, "").trim();
  const hint = target
    .split("")
    .map((c, i) => (c === " " ? "  " : i < hints ? c : "_"))
    .join(" ");

  const submit = () => {
    if (result) return onDone({ correct: result.correct, rating: result.rating });
    const a = norm(value);
    const t = norm(target);
    if (!a) return;
    const d = lev(a, t);
    const exact = d === 0;
    const typo = !exact && t.length >= 5 && d === 1;
    const correct = exact || typo;
    const fast = Date.now() - start < 9000;
    const rating: Rating = !correct ? 1 : hints > 0 || typo ? 2 : fast ? 4 : 3;
    setResult({ correct, typo, rating });
    if (correct) fx.correct();
    else fx.wrong();
    fx.say(word.en);
  };

  return (
    <div className={`card mx-auto w-full max-w-xl p-6 ${result && !result.correct ? "animate-shake" : "animate-rise"}`}>
      <div className="mb-2 text-center text-sm font-semibold text-muted">כתבו את המילה באנגלית</div>
      <h2 className="py-3 text-center text-2xl font-bold md:text-3xl">{word.he}</h2>
      <div lang="en" className="en mb-3 text-center font-mono text-lg tracking-widest text-muted">{hint}</div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <input
          ref={inputRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          disabled={!!result}
          dir="ltr"
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          className={`en h-14 w-full rounded-2xl border-2 px-4 text-center text-2xl font-bold outline-none transition ${
            result ? (result.correct ? "border-mint-500 bg-mint-100 text-mint-700" : "border-rose-500 bg-rose-100 text-rose-700") : "border-line focus:border-brand-400"
          }`}
          placeholder="type here..."
        />
        {!result ? (
          <div className="mt-3 flex gap-2">
            <Button type="button" variant="secondary" onClick={() => setHints((h) => Math.min(target.length - 1, h + 1))}>
              רמז
            </Button>
            <Button type="button" variant="ghost" onClick={() => { setValue(""); setResult({ correct: false, typo: false, rating: 1 }); fx.say(word.en); }}>
              לא יודע/ת
            </Button>
            <Button type="submit" className="flex-1">
              בדיקה
            </Button>
          </div>
        ) : (
          <div className="animate-rise mt-4 space-y-3">
            {(!result.correct || result.typo) && (
              <div className="rounded-2xl bg-paper p-3 text-center">
                {result.typo ? "כמעט! האיות הנכון: " : "התשובה: "}
                <span lang="en" className="en text-xl font-extrabold text-brand-700">{word.en}</span>
              </div>
            )}
            <Mnemonic word={word} compact />
            <Button type="submit" className="w-full" variant={result.correct ? "success" : "primary"} autoFocus>
              המשך
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}

/** Classic flashcard with self-rating. */
export function Flashcard({ word, reverse = false, onRate }: { word: Word; reverse?: boolean; onRate: (r: Rating) => void }) {
  const [flipped, setFlipped] = useState(false);
  const fx = useFx();
  useEffect(() => {
    if (!reverse) fx.say(word.en);
  }, [word.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useKey((k) => {
    if (k === " " || k === "Enter") setFlipped((f) => !f);
    if (flipped && ["1", "2", "3", "4"].includes(k)) onRate(Number(k) as Rating);
  });

  return (
    <div className="mx-auto w-full max-w-xl">
      <div
        className="flip h-[23rem] cursor-pointer select-none"
        role="button"
        tabIndex={0}
        aria-pressed={flipped}
        aria-label={flipped ? "הצד האחורי של הכרטיסייה. לחצו כדי להפוך חזרה" : "לחצו כדי להפוך את הכרטיסייה ולראות את הפירוש"}
        onClick={() => setFlipped((f) => !f)}
      >
        <div className={`flip-inner relative h-full w-full ${flipped ? "flipped" : ""}`}>
          <div className="flip-face card absolute inset-0 flex flex-col items-center justify-center gap-4 p-6">
            <Pill className={LEVEL_COLOR[word.level]}>{LEVEL_LABEL[word.level]}</Pill>
            {reverse ? (
              <h2 className="text-center text-3xl font-bold">{word.he}</h2>
            ) : (
              <div className="flex items-center gap-3">
                <h2 lang="en" className="en text-5xl font-extrabold">{word.en}</h2>
                <SpeakButton text={word.en} />
              </div>
            )}
            <p className="mt-6 text-sm text-muted">לחצו כדי להפוך · נסו להיזכר קודם!</p>
          </div>
          <div className="flip-face flip-back card absolute inset-0 flex flex-col justify-center-safe gap-4 overflow-y-auto p-6">
            <div className="flex items-center justify-center gap-3">
              <h2 lang="en" className="en text-3xl font-extrabold">{word.en}</h2>
              <SpeakButton text={word.en} />
            </div>
            <p className="text-center text-xl font-semibold text-brand-700">{word.he}</p>
            <Mnemonic word={word} compact />
          </div>
        </div>
      </div>
      <div className={`mt-4 grid grid-cols-4 gap-2 transition ${flipped ? "opacity-100" : "pointer-events-none opacity-0"}`}>
        <RateBtn label="שכחתי" sub="1" className="bg-rose-100 text-rose-700" onClick={() => onRate(1)} />
        <RateBtn label="קשה" sub="2" className="bg-coral-100 text-coral-700" onClick={() => onRate(2)} />
        <RateBtn label="ידעתי" sub="3" className="bg-mint-100 text-mint-700" onClick={() => onRate(3)} />
        <RateBtn label="קל!" sub="4" className="bg-brand-50 text-brand-600" onClick={() => onRate(4)} />
      </div>
    </div>
  );
}

function RateBtn({ label, sub, className, onClick }: { label: string; sub: string; className: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className={`flex h-16 flex-col items-center justify-center rounded-2xl font-bold transition active:scale-95 ${className}`}>
      {label}
      <span className="text-[10px] font-medium opacity-60">{sub}</span>
    </button>
  );
}
