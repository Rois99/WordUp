"use client";

import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { MatchGame } from "@/components/games/MatchGame";
import { SprintGame } from "@/components/games/SprintGame";
import { BuilderGame } from "@/components/games/BuilderGame";

const GAMES = [
  { id: "match", emoji: "🔗", title: "התאמות", text: "חברו כל מילה לפירוש שלה, נגד השעון.", color: "from-brand-500 to-brand-400" },
  { id: "sprint", emoji: "⚡", title: "ספרינט 60", text: "נכון או לא? כמה שיותר תשובות בדקה.", color: "from-coral-500 to-coral-400" },
  { id: "builder", emoji: "🧩", title: "בונים מילה", text: "מסדרים אותיות למילה הנכונה. מעולה לאיות.", color: "from-mint-600 to-mint-500" },
] as const;

export default function GamesPage() {
  const [game, setGame] = useState<string | null>(null);
  return (
    <AppShell>
      {game === "match" ? (
        <MatchGame onExit={() => setGame(null)} />
      ) : game === "sprint" ? (
        <SprintGame onExit={() => setGame(null)} />
      ) : game === "builder" ? (
        <BuilderGame onExit={() => setGame(null)} />
      ) : (
        <div className="space-y-5">
          <div>
            <h1 className="text-2xl font-extrabold">משחקים</h1>
            <p className="text-muted">המשחקים משתמשים במילים שכבר למדתם, כדי לחזק אותן בדרך כיפית.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {GAMES.map((g) => (
              <button key={g.id} onClick={() => setGame(g.id)} className={`group relative overflow-hidden rounded-3xl bg-gradient-to-br p-6 text-right text-white shadow-lg transition hover:-translate-y-1 ${g.color}`}>
                <div className="absolute -left-6 -top-6 text-8xl opacity-20 transition group-hover:scale-110">{g.emoji}</div>
                <div className="text-4xl">{g.emoji}</div>
                <h2 className="mt-3 text-xl font-extrabold">{g.title}</h2>
                <p className="mt-1 text-sm text-white/85">{g.text}</p>
              </button>
            ))}
          </div>
        </div>
      )}
    </AppShell>
  );
}
