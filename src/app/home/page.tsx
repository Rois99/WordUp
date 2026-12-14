"use client";

import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/lib/store";
import { LinkButton, Ring } from "@/components/ui";
import { IconBolt, IconBrain, IconCalendar, IconCards, IconFlame, IconGame, IconList, IconTarget } from "@/components/icons";
import { counts } from "@/lib/plan";
import { dueWords } from "@/lib/session";
import { addDays, heDate, heDayName, todayKey } from "@/lib/dates";
import { TOTAL_WORDS } from "@/lib/words";

const TIPS = [
  "נסו להיזכר לפני שאתם הופכים כרטיסייה. המאמץ להיזכר הוא מה שמקבע את המילה בזיכרון.",
  "אסוציאציה שהמצאתם בעצמכם נזכרת טוב יותר. לחצו על העיפרון ליד האסוציאציה וכתבו אחת משלכם.",
  "15 דקות כל יום עדיפות על שעתיים פעם בשבוע. ככה עובדת חזרה מרווחת.",
  "תגידו את המילה בקול. שמיעה + ראייה + דיבור = יותר דרכים לשלוף אותה מהזיכרון.",
  "טעיתם? מצוין! מילה שטעיתם בה וקיבלתם עליה משוב נזכרת טוב יותר ממילה שניחשתם נכון.",
  "דמיינו את האסוציאציה כמו סצנה מסרט. כמה שיותר מוגזמת ומצחיקה, יותר קשה לשכוח.",
  "שינה אחרי לימוד עוזרת לקבע את הזיכרון. סבב קצר לפני השינה זה רעיון מעולה.",
];

export default function Home() {
  return (
    <AppShell>
      <Dashboard />
    </AppShell>
  );
}

function Dashboard() {
  const app = useApp();
  const plan = app.plan!;
  const c = counts(app.progress);
  const due = dueWords(app.progress).length;
  const newToday = Math.max(0, plan.newPerDay - app.today.newLearned);
  const checks = Math.min(10, c.assumed);
  const goalPct = Math.min(1, app.today.xp / app.goalXp);
  const learned = c.known + c.review;
  const tip = TIPS[new Date().getDate() % TIPS.length];
  const t = todayKey();
  const week = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6));
  const met = new Set(app.activity.filter((a) => a.goalMet).map((a) => a.day));
  const sessionEmpty = due === 0 && newToday === 0 && checks === 0;

  return (
    <div className="space-y-5">
      {/* Today */}
      <section className="card relative overflow-hidden p-6 md:p-8">
        <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-brand-100/60 blur-2xl" />
        <div className="relative flex flex-col items-center gap-6 md:flex-row md:items-center">
          <Ring value={goalPct} size={140} stroke={14} color={goalPct >= 1 ? "var(--color-mint-500)" : "var(--color-brand-500)"}>
            <div>
              <div className="text-3xl font-extrabold">{Math.round(goalPct * 100)}%</div>
              <div className="text-xs text-muted">מהיעד היומי</div>
            </div>
          </Ring>
          <div className="flex-1 text-center md:text-right">
            <h1 className="text-2xl font-extrabold md:text-3xl">
              {goalPct >= 1 ? "היעד היומי הושלם! 🎉" : app.today.xp > 0 ? "ממשיכים מאיפה שעצרנו 💪" : `${greeting()}, ${app.profile!.displayName}!`}
            </h1>
            <p className="mt-1 text-muted">{goalPct >= 1 ? "אפשר להמשיך לתרגל, כל מילה נוספת היא בונוס." : "האימון של היום מוכן:"}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2 md:justify-start">
              <Stat n={newToday} label="מילים חדשות" className="bg-brand-50 text-brand-700" />
              <Stat n={due} label="לחזרה" className="bg-coral-100 text-coral-700" />
              {checks > 0 && <Stat n={checks} label="בדיקות מהירות" className="bg-mint-100 text-mint-700" />}
            </div>
          </div>
          <div className="w-full md:w-auto">
            <LinkButton href="/learn/" size="lg" className="w-full md:w-52">
              {sessionEmpty ? "תרגול חופשי" : app.today.answers > 0 ? "המשך אימון" : "התחל אימון"}
            </LinkButton>
            <p className="mt-2 text-center text-xs text-muted">≈ {plan.minutesPerDay} דקות</p>
          </div>
        </div>
      </section>

      <div className="grid gap-5 md:grid-cols-3">
        {/* Exam countdown */}
        <section className="card p-5">
          <div className="mb-3 flex items-center gap-2 font-bold"><IconCalendar size={20} className="text-brand-500" /> המבחן</div>
          {app.profile!.examDate ? (
            <>
              <div className="text-4xl font-extrabold">{Math.max(0, plan.daysLeft ?? 0)} <span className="text-lg font-semibold text-muted">ימים</span></div>
              <p className="mt-1 text-sm text-muted">{heDate(app.profile!.examDate)}</p>
              <p className={`mt-3 rounded-xl px-3 py-2 text-sm font-semibold ${plan.onTrack ? "bg-mint-100 text-mint-700" : "bg-coral-100 text-coral-700"}`}>
                {plan.phase === "review" ? "שלב החזרות: מחדדים את מה שלמדתם" : plan.phase === "done" ? "כל המילים נלמדו! נשאר רק לחזור" : plan.onTrack ? `בקצב הזה מסיימים עד ${heDate(plan.finishDay)}` : "הקצב צפוף. כדאי להגדיל זמן יומי"}
              </p>
            </>
          ) : (
            <>
              <p className="text-sm text-muted">אין תאריך מבחן. עם תאריך נבנה לכם קצב מדויק.</p>
              <LinkButton href="/settings/" variant="secondary" size="sm" className="mt-3">הוספת תאריך</LinkButton>
            </>
          )}
        </section>

        {/* Progress */}
        <section className="card p-5">
          <div className="mb-3 flex items-center gap-2 font-bold"><IconTarget size={20} className="text-brand-500" /> ההתקדמות שלך</div>
          <div className="text-4xl font-extrabold">{learned + c.assumed}<span className="text-lg font-semibold text-muted"> / {TOTAL_WORDS}</span></div>
          <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-brand-50">
            <div className="bg-mint-500" style={{ width: `${(c.known / TOTAL_WORDS) * 100}%` }} />
            <div className="bg-brand-500" style={{ width: `${(c.review / TOTAL_WORDS) * 100}%` }} />
            <div className="bg-sun-400" style={{ width: `${(c.learning / TOTAL_WORDS) * 100}%` }} />
            <div className="bg-brand-200" style={{ width: `${(c.assumed / TOTAL_WORDS) * 100}%` }} />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-1 text-xs text-muted">
            <Legend color="bg-mint-500" label={`שולטים: ${c.known}`} />
            <Legend color="bg-brand-500" label={`בחזרות: ${c.review}`} />
            <Legend color="bg-sun-400" label={`בלמידה: ${c.learning}`} />
            <Legend color="bg-brand-200" label={`כנראה יודעים: ${c.assumed}`} />
          </div>
        </section>

        {/* Streak */}
        <section className="card p-5">
          <div className="mb-3 flex items-center gap-2 font-bold"><IconFlame size={20} className="text-coral-700" /> רצף</div>
          <div className="text-4xl font-extrabold">{app.streak} <span className="text-lg font-semibold text-muted">ימים</span></div>
          <div className="mt-4 flex justify-between">
            {week.map((d) => (
              <div key={d} className="flex flex-col items-center gap-1">
                <div className={`grid h-8 w-8 place-items-center rounded-full text-sm ${met.has(d) ? "bg-coral-500 text-white" : d === t ? "border-2 border-dashed border-coral-400 text-coral-400" : "bg-paper text-muted"}`}>
                  {met.has(d) ? <IconFlame size={16} /> : ""}
                </div>
                <span className="text-[11px] text-muted">{heDayName(d)}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">משלימים את היעד היומי כדי לשמור על הרצף.</p>
        </section>
      </div>

      {/* Modes */}
      <section>
        <h2 className="mb-3 text-lg font-bold">עוד דרכים ללמוד</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Mode href="/flashcards/" icon={<IconCards size={26} />} title="כרטיסיות" text="הפכו, היזכרו, דרגו" color="bg-brand-50 text-brand-600" />
          <Mode href="/quiz/" icon={<IconBrain size={26} />} title="בוחן מהיר" text="10 שאלות מעורבות" color="bg-mint-100 text-mint-700" />
          <Mode href="/games/" icon={<IconGame size={26} />} title="משחקים" text="התאמות, ספרינט, איות" color="bg-coral-100 text-coral-700" />
          <Mode href="/words/" icon={<IconList size={26} />} title="כל המילים" text="חיפוש וסינון" color="bg-sun-100 text-sun-700" />
        </div>
      </section>

      <section className="card flex items-start gap-3 p-5">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sun-100 text-sun-700"><IconBolt size={20} /></div>
        <div>
          <div className="font-bold">טיפ ללמידה</div>
          <p className="text-sm leading-relaxed text-muted">{tip}</p>
        </div>
      </section>

      {app.repoKind === "local" && (
        <p className="text-center text-xs text-muted">מצב מקומי: ההתקדמות נשמרת בדפדפן הזה. אחרי חיבור השרת היא תסונכרן בין מכשירים.</p>
      )}
    </div>
  );
}

function Stat({ n, label, className }: { n: number; label: string; className: string }) {
  return (
    <span className={`rounded-xl px-3 py-1.5 text-sm font-semibold ${className}`}>
      <b className="text-base">{n}</b> {label}
    </span>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`h-2.5 w-2.5 rounded-full ${color}`} /> {label}
    </span>
  );
}

function Mode({ href, icon, title, text, color }: { href: string; icon: React.ReactNode; title: string; text: string; color: string }) {
  return (
    <Link href={href} className="card group p-4 transition hover:-translate-y-0.5">
      <div className={`mb-3 grid h-12 w-12 place-items-center rounded-2xl ${color}`}>{icon}</div>
      <div className="font-bold">{title}</div>
      <div className="text-sm text-muted">{text}</div>
    </Link>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? "לילה טוב" : h < 12 ? "בוקר טוב" : h < 17 ? "צהריים טובים" : h < 21 ? "ערב טוב" : "לילה טוב";
}
