"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/lib/store";
import { buildSession, type Task } from "@/lib/session";
import { getWord } from "@/lib/words";
import { Button, LinkButton, ProgressBar } from "@/components/ui";
import { Flashcard, IntroCard, MultipleChoice, TypeAnswer, useFx, type AnswerResult } from "@/components/exercises";
import { IconX, IconFlame, IconBolt } from "@/components/icons";
import type { Rating } from "@/lib/types";

export default function LearnPage() {
  return (
    <AppShell bare>
      <Session />
    </AppShell>
  );
}

function Session() {
  const app = useApp();
  const router = useRouter();
  const [round, setRound] = useState(0);
  const initial = useMemo(() => {
    const plan = app.plan!;
    const quota = Math.max(0, plan.newPerDay - app.today.newLearned);
    let tasks = buildSession({ progress: app.progress, newQuota: round === 0 ? quota : 8, checkCap: 10 });
    if (tasks.length === 0) tasks = buildSession({ progress: app.progress, newQuota: 8, checkCap: 10 });
    return tasks;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);

  const [tasks, setTasks] = useState<Task[]>(initial);
  const [idx, setIdx] = useState(0);
  const [stats, setStats] = useState<SessionStats>(() => ({ correct: 0, answers: 0, xpStart: app.today.xp, newWords: new Set<number>() }));
  const [lastRound, setLastRound] = useState(round);
  if (lastRound !== round) {
    setLastRound(round);
    setTasks(initial);
    setIdx(0);
    setStats({ correct: 0, answers: 0, xpStart: app.today.xp, newWords: new Set() });
  }

  const task = tasks[idx];
  const done = idx >= tasks.length;

  const next = () => setIdx((i) => i + 1);
  const insertLater = (t: Task, gap = 4) =>
    setTasks((ts) => {
      const copy = [...ts];
      copy.splice(Math.min(copy.length, idx + 1 + gap), 0, t);
      return copy;
    });

  const onAnswer = (t: Task, r: AnswerResult | { correct: boolean; rating: Rating }) => {
    setStats((s) => ({ ...s, answers: s.answers + 1, correct: s.correct + (r.correct ? 1 : 0) }));
    if (t.graded) app.grade(t.wordId, r.rating);
    if (!r.correct) {
      if (t.kind === "check") insertLater({ kind: "intro", wordId: t.wordId, graded: false }, 1);
      insertLater({ kind: "mc-en-he", wordId: t.wordId, graded: false }, t.kind === "check" ? 3 : 4);
    }
    next();
  };

  if (done) {
    return <Summary stats={stats} onMore={() => setRound((r) => r + 1)} />;
  }

  const word = getWord(task.wordId);

  return (
    <div className="flex min-h-dvh flex-col">
      <div className="sticky top-0 z-10 flex items-center gap-3 bg-paper/90 px-4 py-3 backdrop-blur">
        <button onClick={() => router.push("/home/")} className="grid h-10 w-10 place-items-center rounded-full text-muted hover:bg-white" aria-label="יציאה">
          <IconX size={22} />
        </button>
        <ProgressBar value={idx / tasks.length} />
        <span className="flex items-center gap-1 text-sm font-bold text-sun-700"><IconBolt size={16} />{app.today.xp}</span>
      </div>
      <div className="flex flex-1 items-start justify-center px-4 pb-10 pt-4 md:items-center">
        <div className="w-full" key={`${idx}-${task.wordId}`}>
          {task.kind === "intro" && (
            <IntroCard
              word={word}
              onNext={() => { setStats((s) => ({ ...s, newWords: new Set(s.newWords).add(word.id) })); next(); }}
              onKnown={() => {
                app.markAsKnown(word.id);
                setTasks((ts) => ts.filter((t, i) => i <= idx || t.wordId !== word.id));
                next();
              }}
            />
          )}
          {task.kind === "mc-en-he" && <MultipleChoice word={word} direction="en-he" onDone={(r) => onAnswer(task, r)} label={task.graded ? undefined : "עוד פעם, הפעם תדעו 💪"} />}
          {task.kind === "mc-he-en" && <MultipleChoice word={word} direction="he-en" onDone={(r) => onAnswer(task, r)} />}
          {task.kind === "check" && <MultipleChoice word={word} direction="en-he" onDone={(r) => onAnswer(task, r)} label="בדיקה מהירה: כנראה שאתם יודעים את זו" />}
          {task.kind === "type" && <TypeAnswer word={word} onDone={(r) => onAnswer(task, r)} />}
          {task.kind === "flash" && <Flashcard word={word} onRate={(rating) => onAnswer(task, { correct: rating >= 2, rating })} />}
        </div>
      </div>
    </div>
  );
}

interface SessionStats {
  correct: number;
  answers: number;
  xpStart: number;
  newWords: Set<number>;
}

function Summary({ stats, onMore }: { stats: SessionStats; onMore: () => void }) {
  const app = useApp();
  const fx = useFx();
  useEffect(() => {
    fx.win();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const acc = stats.answers ? Math.round((stats.correct / stats.answers) * 100) : 100;
  const goalMet = app.today.xp >= app.goalXp;
  return (
    <div className="grid min-h-dvh place-items-center px-4">
      <div className="card animate-pop w-full max-w-md p-8 text-center">
        <div className="text-6xl">{goalMet ? "🏆" : "⭐"}</div>
        <h1 className="mt-3 text-2xl font-extrabold">{goalMet ? "היעד היומי הושלם!" : "סבב הושלם!"}</h1>
        <p className="mt-1 text-muted">{acc >= 85 ? "מדהים, הזיכרון שלכם בכושר." : acc >= 60 ? "עבודה טובה! הטעויות של היום הן הזיכרון של מחר." : "כל טעות כאן היא מילה שתזכרו במבחן. ממשיכים!"}</p>
        <div className="my-6 grid grid-cols-3 gap-2">
          <Box label="דיוק" value={`${acc}%`} />
          <Box label="מילים חדשות" value={String(stats.newWords.size)} />
          <Box label="נקודות" value={`+${app.today.xp - stats.xpStart}`} />
        </div>
        <div className="mb-6 flex items-center justify-center gap-2 rounded-2xl bg-coral-100 py-3 font-bold text-coral-700">
          <IconFlame size={20} /> רצף: {app.streak} ימים
        </div>
        <div className="flex flex-col gap-2">
          <Button size="lg" onClick={onMore}>עוד סבב</Button>
          <LinkButton href="/home/" variant="secondary">חזרה לבית</LinkButton>
        </div>
      </div>
    </div>
  );
}

function Box({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-paper p-3">
      <div className="text-2xl font-extrabold">{value}</div>
      <div className="text-xs text-muted">{label}</div>
    </div>
  );
}
