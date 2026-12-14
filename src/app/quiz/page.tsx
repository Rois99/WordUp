"use client";

import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/lib/store";
import { pickPractice } from "@/lib/pools";
import type { Word } from "@/lib/types";
import { MultipleChoice, TypeAnswer, useFx, type AnswerResult } from "@/components/exercises";
import { Button, LinkButton, ProgressBar } from "@/components/ui";
import { IconArrowRight } from "@/components/icons";

type Q = { word: Word; kind: "en-he" | "he-en" | "type" };

function makeQuiz(words: Word[]): Q[] {
  return words.map((w, i) => ({ word: w, kind: i % 3 === 0 ? "en-he" : i % 3 === 1 ? "he-en" : w.en.length <= 14 && !/[()/]/.test(w.en) ? "type" : "he-en" }));
}

export default function QuizPage() {
  return (
    <AppShell>
      <Quiz />
    </AppShell>
  );
}

function Quiz() {
  const app = useApp();
  const fx = useFx();
  const [qs, setQs] = useState<Q[]>(() => makeQuiz(pickPractice(app.progress, 10)));
  const [i, setI] = useState(0);
  const [wrong, setWrong] = useState<Word[]>([]);

  const answer = (q: Q, r: AnswerResult) => {
    const p = app.progress.get(q.word.id);
    if (p && p.state !== "new") app.grade(q.word.id, r.rating);
    else app.addXp(r.correct ? 5 : 1);
    if (!r.correct) setWrong((w) => [...w, q.word]);
    if (i + 1 >= qs.length) fx.win();
    setI(i + 1);
  };

  if (i >= qs.length) {
    const score = qs.length - wrong.length;
    return (
      <div className="card animate-pop mx-auto max-w-md p-8 text-center">
        <div className="text-5xl">{score >= 9 ? "🏆" : score >= 7 ? "🎯" : "💪"}</div>
        <h2 className="mt-2 text-3xl font-extrabold">{score}/{qs.length}</h2>
        <p className="text-muted">{score >= 9 ? "כמעט מושלם!" : score >= 7 ? "יפה מאוד!" : "יש על מה לעבוד, וזה בדיוק בשביל זה."}</p>
        {wrong.length > 0 && (
          <div className="mt-5 space-y-1.5 text-right">
            <div className="text-sm font-bold">לחזור על:</div>
            {wrong.map((w) => (
              <div key={w.id} className="flex justify-between rounded-xl bg-paper px-3 py-2 text-sm">
                <span lang="en" className="en font-bold">{w.en}</span>
                <span className="text-muted">{w.he}</span>
              </div>
            ))}
          </div>
        )}
        <div className="mt-6 flex flex-col gap-2">
          <Button onClick={() => { setQs(makeQuiz(pickPractice(app.progress, 10))); setI(0); setWrong([]); }}>בוחן חדש</Button>
          {wrong.length > 0 && <Button variant="secondary" onClick={() => { setQs(makeQuiz(wrong)); setI(0); setWrong([]); }}>בוחן רק על הטעויות</Button>}
          <LinkButton href="/home/" variant="ghost">לבית</LinkButton>
        </div>
      </div>
    );
  }

  const q = qs[i];
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <LinkButton href="/home/" variant="ghost" size="sm" className="!px-2"><IconArrowRight size={20} /></LinkButton>
        <ProgressBar value={i / qs.length} />
        <span className="text-sm font-semibold text-muted">{i + 1}/{qs.length}</span>
      </div>
      <div key={i}>
        {q.kind === "type" ? (
          <TypeAnswer word={q.word} onDone={(r) => answer(q, r)} />
        ) : (
          <MultipleChoice word={q.word} direction={q.kind} onDone={(r) => answer(q, r)} />
        )}
      </div>
    </div>
  );
}
