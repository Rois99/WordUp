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

/**
 * Safety net: if the page is still on the loading spinner after 15s (a script error,
 * a broken saved session, a blocked request), show what went wrong and a button that
 * clears this site's saved login and reloads, instead of spinning forever.
 */
const BOOT_GUARD = `(function(){
  var errs=[];
  function add(m){ if(errs.length<4) errs.push(String(m||"").slice(0,300)); }
  window.addEventListener("error",function(e){ add(e.message||(e.target&&e.target.src)||"error"); },true);
  window.addEventListener("unhandledrejection",function(e){ var r=e.reason; add(r&&(r.message||r)); });
  setTimeout(function(){
    if(!document.querySelector("[data-boot-spinner]")) return;
    var d=document.createElement("div");
    d.setAttribute("role","alert");
    d.style.cssText="position:fixed;inset:auto 12px 12px 12px;z-index:9999;background:#fff;border:2px solid #c42f49;border-radius:16px;padding:14px;font:14px/1.5 system-ui,sans-serif;direction:rtl;color:#1d1a33;box-shadow:0 8px 30px rgba(0,0,0,.15)";
    d.innerHTML="<b>הטעינה נתקעה.</b><div style='margin:6px 0;color:#555;direction:ltr;text-align:left;word-break:break-word;font-size:12px'></div>";
    d.children[1].textContent=(errs.join(" | ")||"no error captured")+" | "+navigator.userAgent;
    var b=document.createElement("button");
    b.textContent="ניקוי ונסיון חוזר";
    b.style.cssText="margin-top:4px;background:#6c55f5;color:#fff;border:0;border-radius:10px;padding:8px 14px;font-weight:700";
    b.onclick=function(){ try{ Object.keys(localStorage).forEach(function(k){ if(k.indexOf("sb-")===0) localStorage.removeItem(k); }); }catch(_){} location.replace("/auth/"); };
    d.appendChild(b); document.body.appendChild(d);
  },15000);
})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="he" dir="rtl">
      <body className="min-h-dvh font-sans antialiased">
        <script dangerouslySetInnerHTML={{ __html: BOOT_GUARD }} />
        <FontScaleInit />
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
