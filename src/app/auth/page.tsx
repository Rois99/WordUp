"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/store";
import { AuthError } from "@/lib/repo";
import { Button, Spinner } from "@/components/ui";
import { IconLogo } from "@/components/icons";
import { Footer } from "@/components/Footer";

/** Login only: accounts are created by the admin (see README → "ניהול משתמשים"). */
export default function AuthPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const app = useApp();
  const router = useRouter();

  useEffect(() => {
    if (app.ready && app.user) router.replace(app.profile?.onboarded ? "/home/" : "/onboarding/");
  }, [app.ready, app.user, app.profile, router]);

  if (!app.ready) return <Spinner />;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!username.trim() || !password) return setError("צריך למלא שם משתמש וסיסמה");
    setBusy(true);
    try {
      await app.signIn(username, password);
    } catch (err) {
      const msg = (err as { message?: string } | null)?.message;
      setError(err instanceof AuthError ? err.message : msg ? `משהו השתבש: ${msg}` : "משהו השתבש");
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
          <h1 className="mb-6 text-center text-2xl font-extrabold">כניסה</h1>
          <form onSubmit={submit} className="space-y-4">
            <Field label="שם משתמש" value={username} onChange={setUsername} dir="ltr" autoComplete="username" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
            <Field label="סיסמה" value={password} onChange={setPassword} type="password" dir="ltr" autoComplete="current-password" />
            {error && <p className="rounded-xl bg-rose-100 p-3 text-sm font-semibold text-rose-700">{error}</p>}
            <Button type="submit" size="lg" className="w-full" disabled={busy}>
              {busy ? "רגע..." : "נכנסים"}
            </Button>
          </form>
          <p className="mt-5 text-center text-sm text-muted">אין לך חשבון? הגישה ניתנת בהזמנה בלבד. פנו אלינו כדי לקבל שם משתמש.</p>
          <p className="mt-2 text-center text-xs text-muted">
            נשמרים רק שם המשתמש ונתוני הלמידה שלך, רק לצורך מתן השירות, ולא מועברים לאף אחד.{" "}
            <Link href="/terms/" className="font-semibold underline underline-offset-2">תנאים ופרטיות</Link>
          </p>
        </div>
        <Footer />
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
