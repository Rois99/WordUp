"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/lib/store";
import { Button, Spinner } from "@/components/ui";
import { IconLogo } from "@/components/icons";

function AuthForm() {
  const params = useSearchParams();
  const [mode, setMode] = useState<"signup" | "login">(params.get("mode") === "login" ? "login" : "signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const app = useApp();
  const router = useRouter();

  useEffect(() => {
    if (app.ready && app.user) router.replace(app.profile?.onboarded ? "/home/" : "/onboarding/");
  }, [app.ready, app.user, app.profile, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (mode === "login") {
      if (!email.trim() || !password) return setError("צריך למלא אימייל וסיסמה");
    } else {
      if (!/^\S+@\S+\.\S+$/.test(email)) return setError("כתובת אימייל לא תקינה");
      if (password.length < 6) return setError("הסיסמה צריכה להכיל לפחות 6 תווים");
    }
    if (mode === "signup" && !name.trim()) return setError("איך קוראים לך?");
    setBusy(true);
    try {
      if (mode === "signup") await app.signUp(email, password, name.trim());
      else await app.signIn(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "משהו השתבש");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2">
          <IconLogo size={44} />
          <span className="text-2xl font-extrabold">WordUp</span>
        </Link>
        <div className="card p-6 md:p-8">
          <div className="mb-6 grid grid-cols-2 rounded-2xl bg-paper p-1">
            {(["signup", "login"] as const).map((m) => (
              <button key={m} onClick={() => { setMode(m); setError(""); }} className={`rounded-xl py-2.5 font-semibold transition ${mode === m ? "bg-white text-brand-600 shadow-sm" : "text-muted"}`}>
                {m === "signup" ? "הרשמה" : "התחברות"}
              </button>
            ))}
          </div>
          <form onSubmit={submit} className="space-y-4">
            {mode === "signup" && (
              <Field label="שם" value={name} onChange={setName} placeholder="איך לקרוא לך?" autoComplete="name" />
            )}
            <Field label={mode === "login" ? "אימייל או שם משתמש" : "אימייל"} value={email} onChange={setEmail} type={mode === "login" ? "text" : "email"} dir="ltr" placeholder="you@example.com" autoComplete={mode === "login" ? "username" : "email"} autoCapitalize="off" />
            <Field label="סיסמה" value={password} onChange={setPassword} type="password" dir="ltr" placeholder="לפחות 6 תווים" autoComplete={mode === "signup" ? "new-password" : "current-password"} />
            {error && <p className="rounded-xl bg-rose-100 p-3 text-sm font-semibold text-rose-500">{error}</p>}
            <Button type="submit" size="lg" className="w-full" disabled={busy}>
              {busy ? "רגע..." : mode === "signup" ? "יוצרים חשבון" : "נכנסים"}
            </Button>
          </form>
          {app.repoKind === "local" && (
            <p className="mt-4 text-center text-xs text-muted">מצב מקומי: החשבון נשמר בדפדפן הזה בלבד עד לחיבור השרת.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, ...rest }: { label: string; value: string; onChange: (v: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value">) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      <input {...rest} value={value} onChange={(e) => onChange(e.target.value)} className="h-12 w-full rounded-xl border-2 border-line bg-white px-4 outline-none transition focus:border-brand-400" />
    </label>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <AuthForm />
    </Suspense>
  );
}
