"use client";

import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/lib/store";
import { bestStreak, counts } from "@/lib/plan";
import { WORDS, TOTAL_WORDS } from "@/lib/words";
import { addDays, heDayName, todayKey } from "@/lib/dates";
import { LEVEL_LABEL, ProgressBar, Ring } from "@/components/ui";
import { TIME } from "@/lib/srs";

export default function StatsPage() {
  return (
    <AppShell>
      <Stats />
    </AppShell>
  );
}

function Stats() {
  const app = useApp();
  const c = counts(app.progress);
  const mastered = c.known + c.review;
  const t = todayKey();
  const days = Array.from({ length: 14 }, (_, i) => addDays(t, i - 13));
  const byDay = new Map(app.activity.map((a) => [a.day, a]));
  const maxXp = Math.max(app.goalXp, ...days.map((d) => byDay.get(d)?.xp ?? 0));
  const totalAnswers = app.activity.reduce((s, a) => s + a.answers, 0);
  const totalCorrect = app.activity.reduce((s, a) => s + a.correct, 0);
  const totalXp = app.activity.reduce((s, a) => s + a.xp, 0);

  // Reviews forecast for the next 7 days
  const [nowTs] = useState(() => Date.now());
  const forecast = Array.from({ length: 7 }, (_, i) => {
    const end = new Date(nowTs);
    end.setHours(23, 59, 59, 999);
    const until = end.getTime() + i * TIME.DAY;
    const from = i === 0 ? 0 : until - TIME.DAY;
    let n = 0;
    for (const p of app.progress.values()) if (["learning", "review", "known"].includes(p.state) && p.due > from && p.due <= until) n++;
    return { day: addDays(t, i), n };
  });
  const maxF = Math.max(5, ...forecast.map((f) => f.n));

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">ההתקדמות שלי</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card flex items-center gap-4 p-5">
          <Ring value={(mastered + c.assumed) / TOTAL_WORDS} size={76} stroke={9} color="var(--color-mint-500)">
            <span className="text-sm font-bold">{Math.round(((mastered + c.assumed) / TOTAL_WORDS) * 100)}%</span>
          </Ring>
          <div>
            <div className="text-2xl font-extrabold">{mastered + c.assumed}</div>
            <div className="text-sm text-muted">מילים שאתם יודעים</div>
          </div>
        </div>
        <Kpi value={String(app.streak)} label="ימי רצף" sub={`שיא: ${bestStreak(app.activity)}`} />
        <Kpi value={totalAnswers ? `${Math.round((totalCorrect / totalAnswers) * 100)}%` : "–"} label="דיוק כללי" sub={`${totalAnswers} תשובות`} />
        <Kpi value={totalXp.toLocaleString("he-IL")} label="נקודות סה״כ" sub={`${app.activity.filter((a) => a.goalMet).length} ימים עם יעד`} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-4 font-bold">נקודות ב-14 הימים האחרונים</h2>
          <div className="relative flex h-40 items-end gap-1.5">
            <div className="absolute inset-x-0 border-t-2 border-dashed border-sun-400/60" style={{ bottom: `${(app.goalXp / maxXp) * 100}%` }} />
            {days.map((d) => {
              const a = byDay.get(d);
              return (
                <div key={d} className="flex flex-1 flex-col items-center gap-1">
                  <div className={`w-full rounded-t-lg ${a?.goalMet ? "bg-mint-500" : "bg-brand-200"}`} style={{ height: `${((a?.xp ?? 0) / maxXp) * 140}px` }} title={`${a?.xp ?? 0} נק׳`} />
                  <span className="text-[10px] text-muted">{heDayName(d)}</span>
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-muted">הקו המקווקו = היעד היומי ({app.goalXp} נק׳)</p>
        </section>

        <section className="card p-5">
          <h2 className="mb-4 font-bold">חזרות צפויות השבוע</h2>
          <div className="flex h-40 items-end gap-2">
            {forecast.map((f, i) => (
              <div key={f.day} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-xs font-bold text-muted">{f.n}</span>
                <div className="w-full rounded-t-lg bg-coral-400" style={{ height: `${(f.n / maxF) * 120}px` }} />
                <span className="text-[10px] text-muted">{i === 0 ? "היום" : heDayName(f.day)}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="card p-5">
        <h2 className="mb-4 font-bold">לפי רמת קושי</h2>
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((l) => {
            const ws = WORDS.filter((w) => w.level === l);
            const known = ws.filter((w) => ["known", "review", "assumed"].includes(app.progress.get(w.id)?.state ?? "")).length;
            return (
              <div key={l} className="flex items-center gap-3 text-sm">
                <span className="w-16 font-semibold">{LEVEL_LABEL[l]}</span>
                <ProgressBar value={known / ws.length} color="bg-mint-500" />
                <span className="w-20 text-left text-muted">{known}/{ws.length}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card p-5">
        <h2 className="mb-3 font-bold">מצב המילים</h2>
        <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-5">
          {[
            ["חדשות", c.fresh, "bg-paper"],
            ["כנראה יודעים", c.assumed, "bg-brand-50"],
            ["בלמידה", c.learning, "bg-sun-100"],
            ["בחזרות", c.review, "bg-brand-100"],
            ["שולטים", c.known, "bg-mint-100"],
          ].map(([l, n, bg]) => (
            <div key={l as string} className={`rounded-2xl p-3 ${bg}`}>
              <div className="text-2xl font-extrabold">{n}</div>
              <div className="text-xs text-muted">{l}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function Kpi({ value, label, sub }: { value: string; label: string; sub: string }) {
  return (
    <div className="card p-5">
      <div className="text-3xl font-extrabold">{value}</div>
      <div className="text-sm font-semibold">{label}</div>
      <div className="text-xs text-muted">{sub}</div>
    </div>
  );
}
