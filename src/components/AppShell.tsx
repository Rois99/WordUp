"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useApp } from "@/lib/store";
import { Spinner } from "./ui";
import { Footer } from "./Footer";
import { IconCards, IconChart, IconFlame, IconGame, IconHome, IconList, IconLogo, IconSettings, IconBolt } from "./icons";

const NAV = [
  { href: "/home/", label: "בית", icon: IconHome },
  { href: "/flashcards/", label: "כרטיסיות", icon: IconCards },
  { href: "/games/", label: "משחקים", icon: IconGame },
  { href: "/words/", label: "מילים", icon: IconList },
  { href: "/stats/", label: "התקדמות", icon: IconChart },
];

/** Guards the page (must be logged in + onboarded) and renders the app chrome. */
export function AppShell({ children, bare = false }: { children: ReactNode; bare?: boolean }) {
  const app = useApp();
  const router = useRouter();
  const path = usePathname();

  useEffect(() => {
    if (!app.ready) return;
    if (!app.user) router.replace("/auth/");
    else if (!app.profile?.onboarded) router.replace("/onboarding/");
  }, [app.ready, app.user, app.profile, router]);

  if (!app.ready || !app.user || !app.profile?.onboarded) return <Spinner />;
  if (bare) return <>{children}</>;

  const goalPct = Math.min(1, app.today.xp / app.goalXp);

  return (
    <div className="min-h-dvh md:flex">
      <a href="#main" className="skip-link">דילוג לתוכן הראשי</a>
      {/* Desktop side nav */}
      <aside aria-label="ניווט ראשי" className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-1 border-l border-line bg-white p-4 md:flex">
        <Link href="/home/" className="mb-6 flex items-center gap-2 px-2">
          <IconLogo size={36} />
          <span className="text-xl font-extrabold tracking-tight">WordUp</span>
        </Link>
        {NAV.map((n) => {
          const active = path?.startsWith(n.href);
          return (
            <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 font-semibold transition ${active ? "bg-brand-50 text-brand-600" : "text-muted hover:bg-paper"}`}>
              <n.icon size={22} /> {n.label}
            </Link>
          );
        })}
        <Link href="/settings/" className={`mt-auto flex items-center gap-3 rounded-xl px-3 py-2.5 font-semibold ${path?.startsWith("/settings") ? "bg-brand-50 text-brand-600" : "text-muted hover:bg-paper"}`}>
          <IconSettings size={22} /> הגדרות
        </Link>
      </aside>

      <div className="flex min-h-dvh flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-line bg-white/85 px-4 py-2.5 backdrop-blur md:px-8">
          <Link href="/home/" className="flex items-center gap-2 md:hidden">
            <IconLogo size={30} />
            <span className="text-lg font-extrabold">WordUp</span>
          </Link>
          <div className="hidden text-sm text-muted md:block">היי {app.profile.displayName || ""} 👋</div>
          <div className="flex items-center gap-2">
            <span title="רצף ימים" className={`flex items-center gap-1 rounded-full px-3 py-1 text-sm font-bold ${app.streak > 0 ? "bg-coral-100 text-coral-700" : "bg-paper text-muted"}`}>
              <IconFlame size={18} /> {app.streak}
            </span>
            <span title="נקודות היום מול היעד" className="flex items-center gap-1 rounded-full bg-sun-100 px-3 py-1 text-sm font-bold text-sun-700">
              <IconBolt size={16} />
              <bdi dir="ltr">
                {app.today.xp}
                <span className="font-medium text-sun-700/80">/{app.goalXp}</span>
              </bdi>
            </span>
            <Link href="/settings/" className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-brand-600 md:hidden" aria-label="הגדרות">
              <IconSettings size={18} />
            </Link>
          </div>
        </header>
        <div className="h-1 bg-brand-50">
          <div className="h-full bg-gradient-to-l from-sun-400 to-coral-400 transition-all" style={{ width: `${goalPct * 100}%` }} />
        </div>

        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-4 pt-5 md:px-8">{children}</main>
        <Footer className="pb-28 md:pb-8" />

        {/* Mobile bottom nav */}
        <nav aria-label="ניווט ראשי" className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white md:hidden">
          <div className="mx-auto flex max-w-md justify-between px-2">
            {NAV.map((n) => {
              const active = path?.startsWith(n.href);
              return (
                <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined} className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${active ? "text-brand-600" : "text-muted"}`}>
                  <n.icon size={22} />
                  {n.label}
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
