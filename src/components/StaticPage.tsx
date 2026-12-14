import Link from "next/link";
import type { ReactNode } from "react";
import { IconLogo } from "./icons";
import { Footer } from "./Footer";

/** Simple public page layout (about, accessibility statement). */
export function StaticPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <a href="#main" className="skip-link">דילוג לתוכן הראשי</a>
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-5">
        <Link href="/" className="flex items-center gap-2">
          <IconLogo size={34} />
          <span className="text-lg font-extrabold">WordUp</span>
        </Link>
        <Link href="/home/" className="text-sm font-semibold text-brand-600 underline">חזרה לאתר</Link>
      </header>
      <main id="main" className="mx-auto max-w-3xl px-5 pb-6">
        <article className="card space-y-4 p-6 leading-relaxed md:p-8 [&_h2]:mt-6 [&_h2]:text-lg [&_h2]:font-bold [&_li]:mr-5 [&_li]:list-disc">
          <h1 className="text-2xl font-extrabold">{title}</h1>
          {children}
        </article>
      </main>
      <Footer />
    </div>
  );
}
