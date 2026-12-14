import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppProvider } from "@/lib/store";
import { FontScaleInit } from "@/components/FontScale";

export const metadata: Metadata = {
  title: "WordUp · אוצר מילים לפסיכומטרי ואמירנט",
  description: "לומדים 1,692 מילים באנגלית בקלילות: אסוציאציות, כרטיסיות, בחנים, משחקים ותוכנית אישית עד המבחן.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#6c55f5",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="he" dir="rtl">
      <body className="min-h-dvh font-sans antialiased">
        <FontScaleInit />
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
