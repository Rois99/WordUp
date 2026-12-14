"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/store";
import type { ExamType } from "@/lib/types";
import { Button, ProgressBar, Spinner } from "@/components/ui";
import { IconLogo, IconCheck, IconX } from "@/components/icons";
import { PLACEMENT_QUESTIONS, answerPlacement, applyPlacement, estimateLevels, estimatedKnownWords, nextPlacementWord, startPlacement, type PlacementState } from "@/lib/placement";
import { distractors, shortHe, shuffle, TOTAL_WORDS } from "@/lib/words";
import { buildPlan } from "@/lib/plan";
import { heDate, todayKey, addDays } from "@/lib/dates";
import { useFx } from "@/components/exercises";

type Step = "exam" | "time" | "placement-intro" | "placement" | "result";

const MINUTES = [
  { v: 10, label: "10 דק׳", sub: "קליל" },
  { v: 20, label: "20 דק׳", sub: "רגיל" },
  { v: 30, label: "30 דק׳", sub: "רציני" },
  { v: 45, label: "45+ דק׳", sub: "אינטנסיבי" },
];

export default function Onboarding() {
  const app = useApp();
  const router = useRouter();
  const [step, setStep] = useState<Step>("exam");
  const [examType, setExamType] = useState<ExamType>("psychometric");
  const [examDate, setExamDate] = useState<string>("");
  const [noDate, setNoDate] = useState(false);
  const [minutes, setMinutes] = useState(20);
  const [pl, setPl] = useState<PlacementState>(() => startPlacement());

  useEffect(() => {
    if (!app.ready) return;
    if (!app.user) router.replace("/auth/");
    else if (app.profile?.onboarded) router.replace("/home/");
  }, [app.ready, app.user, app.profile, router]);

  if (!app.ready || !app.user || !app.profile) return <Spinner />;

  const stepIndex = ["exam", "time", "placement-intro", "placement", "result"].indexOf(step);

  async function finishPlacement(state: PlacementState) {
    const est = estimateLevels(state.answers);
    await app.setProgressBulk(applyPlacement(state.answers, est));
    await app.updateProfile({ examType, examDate: noDate || !examDate ? null : examDate, dailyMinutes: minutes, levelEstimates: est, placementDone: true });
    setStep("result");
  }

  /** "Start from zero": no estimates, nothing marked as known, straight to the home page. */
  async function skipPlacement() {
    const zero = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    await app.updateProfile({ examType, examDate: noDate || !examDate ? null : examDate, dailyMinutes: minutes, levelEstimates: zero, placementDone: true, onboarded: true });
    router.replace("/home/");
  }

  return (
    <div className="min-h-dvh px-4 py-6">
      <div className="mx-auto max-w-xl">
        <div className="mb-6 flex items-center gap-3">
          <IconLogo size={34} />
          <ProgressBar value={(stepIndex + 1) / 5} />
        </div>

        {step === "exam" && (
          <div className="card animate-rise p-6 md:p-8">
            <h1 className="text-2xl font-extrabold">היי {app.profile.displayName}! לאיזה מבחן מתכוננים?</h1>
            <div className="mt-5 grid grid-cols-3 gap-2">
              {([["psychometric", "פסיכומטרי"], ["amirnet", "אמירנט"], ["other", "אחר"]] as const).map(([v, l]) => (
                <button key={v} onClick={() => setExamType(v)} className={`rounded-2xl border-2 py-4 font-bold transition ${examType === v ? "border-brand-500 bg-brand-50 text-brand-600" : "border-line hover:border-brand-200"}`}>
                  {l}
                </button>
              ))}
            </div>
            <h2 className="mt-7 font-bold">מתי המבחן?</h2>
            <p className="text-sm text-muted">לפי התאריך נבנה לכם תוכנית יומית שמספיקה לכל המילים, עם זמן לחזרה בסוף.</p>
            <input type="date" min={addDays(todayKey(), 1)} value={examDate} disabled={noDate} onChange={(e) => setExamDate(e.target.value)} className="mt-3 h-12 w-full rounded-xl border-2 border-line px-4 outline-none focus:border-brand-400 disabled:opacity-40" />
            <label className="mt-3 flex items-center gap-2 text-sm">
              <input type="checkbox" checked={noDate} onChange={(e) => setNoDate(e.target.checked)} className="h-4 w-4 accent-brand-500" />
              עוד אין לי תאריך
            </label>
            <Button size="lg" className="mt-7 w-full" disabled={!noDate && !examDate} onClick={() => setStep("time")}>
              המשך
            </Button>
          </div>
        )}

        {step === "time" && (
          <div className="card animate-rise p-6 md:p-8">
            <h1 className="text-2xl font-extrabold">כמה זמן ביום בא לך להשקיע?</h1>
            <p className="mt-1 text-muted">עדיף מעט כל יום מאשר הרבה פעם בשבוע. התמדה מנצחת.</p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              {MINUTES.map((m) => (
                <button key={m.v} onClick={() => setMinutes(m.v)} className={`rounded-2xl border-2 p-4 text-right transition ${minutes === m.v ? "border-brand-500 bg-brand-50" : "border-line hover:border-brand-200"}`}>
                  <div className="text-xl font-extrabold">{m.label}</div>
                  <div className="text-sm text-muted">{m.sub}</div>
                </button>
              ))}
            </div>
            <div className="mt-7 flex gap-2">
              <Button variant="secondary" onClick={() => setStep("exam")}>חזרה</Button>
              <Button size="lg" className="flex-1" onClick={() => setStep("placement-intro")}>המשך</Button>
            </div>
          </div>
        )}

        {step === "placement-intro" && (
          <div className="card animate-rise p-6 text-center md:p-8">
            <div className="mx-auto mb-4 grid h-20 w-20 place-items-center rounded-3xl bg-brand-50 text-4xl">🎯</div>
            <h1 className="text-2xl font-extrabold">מבחן מיקום קצר</h1>
            <p className="mx-auto mt-2 max-w-sm leading-relaxed text-muted">
              {PLACEMENT_QUESTIONS} שאלות, בערך 3 דקות. השאלות מתאימות את עצמן לרמה שלך, וככה נדע מאיפה להתחיל ולא נבזבז זמן על מילים שאתם כבר יודעים.
            </p>
            <p className="mt-3 text-sm font-semibold text-brand-600">לא יודעים? פשוט לוחצים &quot;לא יודע/ת&quot;. אל תנחשו, ככה התוצאה תהיה מדויקת.</p>
            <Button size="lg" className="mt-7 w-full" onClick={() => setStep("placement")}>יאללה, מתחילים</Button>
            <button className="mt-3 text-sm text-muted underline" onClick={skipPlacement}>
              דלג. אני מתחיל/ה מאפס
            </button>
          </div>
        )}

        {step === "placement" && (
          <PlacementQuestion
            key={pl.answers.length}
            state={pl}
            onAnswer={(w, correct, skipped) => {
              const next = answerPlacement(pl, w, correct, skipped);
              setPl(next);
              if (next.answers.length >= PLACEMENT_QUESTIONS) finishPlacement(next);
            }}
          />
        )}

        {step === "result" && <PlacementResult onDone={() => app.updateProfile({ onboarded: true }).then(() => router.replace("/home/"))} />}
      </div>
    </div>
  );
}

function PlacementQuestion({ state, onAnswer }: { state: PlacementState; onAnswer: (w: ReturnType<typeof nextPlacementWord>, correct: boolean, skipped: boolean) => void }) {
  // Keyed by question number in the parent, so the word is picked once per question.
  const [word] = useState(() => nextPlacementWord(state));
  const [options] = useState(() => shuffle([word, ...distractors(word, 3)]));
  const [picked, setPicked] = useState<number | null>(null);
  const fx = useFx();

  const choose = (id: number | null) => {
    if (picked !== null) return;
    setPicked(id ?? -1);
    const correct = id === word.id;
    if (correct) fx.correct();
    setTimeout(() => onAnswer(word, correct, id === null), correct ? 450 : 700);
  };

  return (
    <div className="card animate-rise p-6 md:p-8" key={word.id}>
      <div className="mb-1 flex justify-between text-sm text-muted">
        <span>שאלה {state.answers.length + 1} מתוך {PLACEMENT_QUESTIONS}</span>
        <span>{"●".repeat(state.level)}{"○".repeat(5 - state.level)}</span>
      </div>
      <h2 lang="en" className="en py-6 text-center text-4xl font-extrabold">{word.en}</h2>
      <div className="grid gap-2.5">
        {options.map((o) => (
          <button key={o.id} onClick={() => choose(o.id)} className={`flex min-h-14 items-center justify-between rounded-2xl border-2 px-4 text-right font-semibold transition ${picked === null ? "border-line hover:border-brand-200 hover:bg-brand-50" : o.id === word.id ? "border-mint-500 bg-mint-100 text-mint-700" : picked === o.id ? "border-rose-500 bg-rose-100 text-rose-700" : "border-line opacity-50"}`}>
            {shortHe(o)}
            {picked !== null && o.id === word.id && <IconCheck size={20} />}
            {picked === o.id && o.id !== word.id && <IconX size={20} />}
          </button>
        ))}
        <button onClick={() => choose(null)} className="mt-1 h-12 rounded-2xl font-semibold text-muted hover:bg-paper">
          לא יודע/ת 🤷
        </button>
      </div>
    </div>
  );
}

function PlacementResult({ onDone }: { onDone: () => void }) {
  const app = useApp();
  const est = app.profile!.levelEstimates;
  const known = estimatedKnownWords(est);
  const plan = buildPlan(app.profile!, app.progress);
  const fx = useFx();
  useEffect(() => { fx.win(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const labels = ["בסיסי", "קל", "בינוני", "מתקדם", "קשה"];
  return (
    <div className="card animate-pop p-6 md:p-8">
      <div className="text-center">
        <div className="text-5xl">🎉</div>
        <h1 className="mt-2 text-2xl font-extrabold">התוצאה שלך</h1>
        <p className="mt-1 text-muted">לפי המבחן, כנראה שאתם כבר מכירים בערך</p>
        <div className="my-2 text-5xl font-extrabold text-brand-600">{known.toLocaleString("he-IL")}</div>
        <p className="text-muted">מתוך {TOTAL_WORDS.toLocaleString("he-IL")} מילים</p>
      </div>
      <div className="mt-6 space-y-2">
        {[1, 2, 3, 4, 5].map((l) => (
          <div key={l} className="flex items-center gap-3 text-sm">
            <span className="w-14 font-semibold">{labels[l - 1]}</span>
            <ProgressBar value={est[l] ?? 0} color={l <= 2 ? "bg-mint-500" : l === 3 ? "bg-sun-400" : "bg-coral-500"} />
            <span className="w-10 text-left text-muted">{Math.round((est[l] ?? 0) * 100)}%</span>
          </div>
        ))}
      </div>
      <div className="mt-6 rounded-2xl bg-brand-50 p-4">
        <h3 className="font-bold text-brand-700">התוכנית שלך</h3>
        <ul className="mt-2 space-y-1 text-sm leading-relaxed">
          <li>• <b>{plan.newPerDay}</b> מילים חדשות ביום, ועוד חזרות על מילים קודמות</li>
          <li>• בערך <b>{plan.minutesPerDay}</b> דקות ביום</li>
          {plan.daysLeft !== null && plan.daysLeft > 0 && <li>• {plan.daysLeft} ימים עד המבחן. מסיימים את כל המילים עד {heDate(plan.finishDay)}</li>}
          {plan.reviewOnlyFrom && <li>• מ-{heDate(plan.reviewOnlyFrom)} רק חזרות, כדי להגיע למבחן חדים</li>}
          {!plan.onTrack && <li className="font-semibold text-coral-700">• שימו לב: הקצב דורש יותר זמן ממה שבחרתם. אפשר לשנות בהגדרות.</li>}
        </ul>
      </div>
      <Button size="lg" className="mt-6 w-full" onClick={onDone}>לדף הבית</Button>
    </div>
  );
}
