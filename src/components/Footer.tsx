import Link from "next/link";

/** Independence disclaimer + legal/accessibility links, shown on every page. */
export function Footer({ className = "" }: { className?: string }) {
  return (
    <footer className={`px-4 py-6 text-center text-xs leading-relaxed text-muted ${className}`}>
      <p className="mx-auto max-w-2xl">
        WordUp הוא אתר עצמאי לתרגול אוצר מילים באנגלית. האתר אינו קשור למרכז הארצי לבחינות ולהערכה (מאל&quot;ו) ואינו מטעמו, ואינו מבטיח ציון כלשהו במבחן.
      </p>
      <nav className="mt-2 flex justify-center gap-4 font-semibold" aria-label="קישורים משפטיים">
        <Link href="/about/" className="underline underline-offset-2 hover:text-ink">אודות</Link>
        <Link href="/terms/" className="underline underline-offset-2 hover:text-ink">תנאים ופרטיות</Link>
        <Link href="/accessibility/" className="underline underline-offset-2 hover:text-ink">הצהרת נגישות</Link>
      </nav>
    </footer>
  );
}
