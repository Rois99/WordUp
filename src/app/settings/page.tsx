"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/lib/store";
import { Button } from "@/components/ui";
import { FontScaleControl } from "@/components/FontScale";
import type { ExamType } from "@/lib/types";
import { addDays, todayKey } from "@/lib/dates";

export default function SettingsPage() {
  return (
    <AppShell>
      <Settings />
    </AppShell>
  );
}

function Settings() {
  const app = useApp();
  const router = useRouter();
  const p = app.profile!;
  const [name, setName] = useState(p.displayName);
  const [examType, setExamType] = useState<ExamType>(p.examType);
  const [examDate, setExamDate] = useState(p.examDate ?? "");
  const [minutes, setMinutes] = useState(p.dailyMinutes);
  const [saved, setSaved] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const save = async () => {
    await app.updateProfile({ displayName: name.trim() || p.displayName, examType, examDate: examDate || null, dailyMinutes: minutes });
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <h1 className="text-2xl font-extrabold">הגדרות</h1>
      <section className="card space-y-4 p-5">
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">שם</span>
          <input value={name} onChange={(e) => setName(e.target.value)} className="h-11 w-full rounded-xl border-2 border-line px-3 outline-none focus:border-brand-400" />
        </label>
        <div>
          <span className="mb-1 block text-sm font-semibold">מבחן</span>
          <div className="grid grid-cols-3 gap-2">
            {([["psychometric", "פסיכומטרי"], ["amirnet", "אמירנט"], ["other", "אחר"]] as const).map(([v, l]) => (
              <button key={v} onClick={() => setExamType(v)} className={`rounded-xl border-2 py-2 font-semibold ${examType === v ? "border-brand-500 bg-brand-50 text-brand-600" : "border-line"}`}>{l}</button>
            ))}
          </div>
        </div>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">תאריך המבחן</span>
          <div className="flex gap-2">
            <input type="date" min={addDays(todayKey(), 1)} value={examDate} onChange={(e) => setExamDate(e.target.value)} className="h-11 flex-1 rounded-xl border-2 border-line px-3 outline-none focus:border-brand-400" />
            {examDate && <Button variant="ghost" size="sm" className="h-11" onClick={() => setExamDate("")}>ללא תאריך</Button>}
          </div>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">זמן לימוד יומי: {minutes} דקות</span>
          <input type="range" min={5} max={90} step={5} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className="w-full accent-brand-500" />
        </label>
        <Button onClick={save} className="w-full" variant={saved ? "success" : "primary"}>{saved ? "נשמר ✓" : "שמירה"}</Button>
      </section>

      <section className="card space-y-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="font-semibold">גודל טקסט</span>
          <FontScaleControl />
        </div>
        <label className="flex items-center justify-between">
          <span className="font-semibold">צלילים והגייה אוטומטית</span>
          <input type="checkbox" checked={p.soundOn} onChange={(e) => app.updateProfile({ soundOn: e.target.checked })} className="h-5 w-5 accent-brand-500" />
        </label>
      </section>

      <section className="card space-y-3 p-5">
        <div className="text-sm text-muted">מחובר/ת כ-<bdi lang="en" className="en">{p.username}</bdi></div>
        <div className="text-xs text-muted">אחסון: {app.repoKind === "supabase" ? "שרת (Supabase), מסונכרן בין מכשירים" : "מקומי בדפדפן"}</div>
        <Button variant="secondary" className="w-full" onClick={async () => { await app.signOut(); router.replace("/"); }}>התנתקות</Button>
        {!confirmReset ? (
          <Button variant="ghost" className="w-full text-rose-700" onClick={() => setConfirmReset(true)}>איפוס כל ההתקדמות</Button>
        ) : (
          <div className="rounded-2xl bg-rose-100 p-3 text-center">
            <p className="mb-2 text-sm font-semibold text-rose-700">בטוחים? כל ההתקדמות תימחק ותעשו שוב מבחן מיקום.</p>
            <div className="flex gap-2">
              <Button variant="danger" className="flex-1" onClick={async () => { await app.resetProgress(); await app.updateProfile({ onboarded: false, placementDone: false, levelEstimates: {} }); router.replace("/onboarding/"); }}>כן, לאפס</Button>
              <Button variant="secondary" className="flex-1" onClick={() => setConfirmReset(false)}>ביטול</Button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
