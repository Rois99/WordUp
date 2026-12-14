"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/store";
import { LinkButton, Spinner } from "@/components/ui";
import { IconLogo, IconBulb, IconBrain, IconCalendar, IconGame } from "@/components/icons";
import { TOTAL_WORDS, WORDS } from "@/lib/words";
import { Footer } from "@/components/Footer";

const FEATURES = [
  { icon: IconBulb, title: "אסוציאציה לכל מילה", text: "משפט מצחיק בעברית שנשמע כמו המילה ומחבר אותה לפירוש. ככה היא נתקעת בראש." },
  { icon: IconBrain, title: "חזרה מרווחת חכמה", text: "המערכת יודעת מה אתם יודעים ומה עומד להישכח, ומחזירה כל מילה בדיוק בזמן." },
  { icon: IconCalendar, title: "תוכנית עד המבחן", text: "מזינים תאריך מבחן ומקבלים יעד יומי אישי, עם רצף ימים שעוזר להתמיד." },
  { icon: IconGame, title: "בחנים ומשחקים", text: "כרטיסיות, התאמות, ספרינט 60 שניות, איות ועוד. לומדים בלי לשים לב." },
];

export default function Landing() {
  const app = useApp();
  const router = useRouter();
  useEffect(() => {
    if (app.ready && app.user) router.replace(app.profile?.onboarded ? "/home/" : "/onboarding/");
  }, [app.ready, app.user, app.profile, router]);
  // Show the landing page right away; only logged-in users get a spinner while redirecting.
  if (app.ready && app.user) return <Spinner />;

  const sample = WORDS.find((w) => w.en === "abdomen") ?? WORDS[0];

  return (
    <div className="min-h-dvh overflow-hidden">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <div className="flex items-center gap-2">
          <IconLogo size={38} />
          <span className="text-xl font-extrabold">WordUp</span>
        </div>
        <LinkButton href="/auth/" variant="secondary" size="sm">
          התחברות
        </LinkButton>
      </header>

      <main id="main"><section className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-6 md:grid-cols-2 md:pt-14">
        <div className="pointer-events-none absolute -left-40 -top-20 h-96 w-96 rounded-full bg-brand-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-coral-100 blur-3xl" />
        <div className="relative">
          <span className="mb-4 inline-block rounded-full bg-white px-3 py-1 text-sm font-semibold text-brand-600 shadow-sm">פסיכומטרי · אמירנט</span>
          <h1 className="text-4xl font-extrabold leading-[1.15] md:text-6xl">
            {TOTAL_WORDS.toLocaleString("he-IL")} מילים.
            <br />
            <span className="bg-gradient-to-l from-brand-500 to-coral-500 bg-clip-text text-transparent">בלי לשנן כמו רובוט.</span>
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted">
            WordUp בודק מה אתם כבר יודעים, בונה לכם תוכנית יומית עד יום המבחן, ומלמד כל מילה עם אסוציאציה שקשה לשכוח.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <LinkButton href="/auth/" size="lg">
              כניסה למערכת
            </LinkButton>
          </div>
          <p className="mt-3 text-sm text-muted">הגישה בהזמנה בלבד.</p>
        </div>

        <div className="relative mx-auto w-full max-w-sm">
          <div className="card absolute -right-6 top-8 h-full w-full rotate-6 opacity-60" />
          <div className="card absolute -left-4 top-4 h-full w-full -rotate-3 opacity-80" />
          <div className="card relative p-7">
            <div className="mb-4 flex justify-between text-xs font-bold">
              <span className="rounded-full bg-brand-500 px-2.5 py-1 text-white">מילה חדשה ✨</span>
              <span className="rounded-full bg-sun-100 px-2.5 py-1 text-sun-700">🔥 12 ימים ברצף</span>
            </div>
            <h3 lang="en" className="en text-center text-5xl font-extrabold">{sample.en}</h3>
            <p className="mt-3 text-center text-xl font-semibold text-brand-700">{sample.he}</p>
            <div className="mt-5 rounded-2xl bg-sun-100/70 p-4 text-[15px] leading-relaxed">💡 {sample.mnemonic || "אבא דומם על הבטן: אבא שוכב דומם על הספה ומחזיק את הבטן אחרי ארוחת שישי."}</div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-5 pb-20 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((f) => (
          <div key={f.title} className="card p-5">
            <div className="mb-3 grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600">
              <f.icon size={22} />
            </div>
            <h3 className="mb-1 font-bold">{f.title}</h3>
            <p className="text-sm leading-relaxed text-muted">{f.text}</p>
          </div>
        ))}
      </section></main>
      <Footer />
    </div>
  );
}
