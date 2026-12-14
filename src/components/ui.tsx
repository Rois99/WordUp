"use client";

import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "success" | "danger" | "sun";

const variants: Record<Variant, string> = {
  primary: "bg-brand-500 text-white shadow-[0_4px_0_0_var(--color-brand-700)] hover:bg-brand-600 active:translate-y-[3px] active:shadow-[0_1px_0_0_var(--color-brand-700)]",
  secondary: "bg-white text-ink border-2 border-line shadow-[0_3px_0_0_var(--color-line)] hover:border-brand-200 active:translate-y-[2px] active:shadow-none",
  ghost: "bg-transparent text-brand-600 hover:bg-brand-50",
  success: "bg-mint-500 text-white shadow-[0_4px_0_0_var(--color-mint-600)] active:translate-y-[3px] active:shadow-none",
  danger: "bg-rose-500 text-white shadow-[0_4px_0_0_#c02a43] active:translate-y-[3px] active:shadow-none",
  sun: "bg-sun-400 text-ink shadow-[0_4px_0_0_var(--color-sun-500)] active:translate-y-[3px] active:shadow-none",
};

export function Button({
  variant = "primary",
  className = "",
  size = "md",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" | "lg" }) {
  const sz = size === "lg" ? "h-14 px-7 text-lg" : size === "sm" ? "h-9 px-4 text-sm" : "h-12 px-5 text-base";
  return (
    <button
      {...props}
      className={`inline-flex select-none items-center justify-center gap-2 rounded-2xl font-semibold transition-all disabled:pointer-events-none disabled:opacity-50 ${sz} ${variants[variant]} ${className}`}
    />
  );
}

export function LinkButton({ href, variant = "primary", className = "", size = "md", children }: { href: string; variant?: Variant; className?: string; size?: "sm" | "md" | "lg"; children: ReactNode }) {
  const sz = size === "lg" ? "h-14 px-7 text-lg" : size === "sm" ? "h-9 px-4 text-sm" : "h-12 px-5 text-base";
  return (
    <Link href={href} className={`inline-flex select-none items-center justify-center gap-2 rounded-2xl font-semibold transition-all ${sz} ${variants[variant]} ${className}`}>
      {children}
    </Link>
  );
}

export function ProgressBar({ value, className = "", color = "bg-brand-500" }: { value: number; className?: string; color?: string }) {
  return (
    <div className={`h-3 w-full overflow-hidden rounded-full bg-brand-50 ${className}`}>
      <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${Math.max(0, Math.min(100, value * 100))}%` }} />
    </div>
  );
}

export function Ring({ value, size = 120, stroke = 12, color = "var(--color-brand-500)", track = "var(--color-brand-50)", children }: { value: number; size?: number; stroke?: number; color?: string; track?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v)} style={{ transition: "stroke-dashoffset .6s ease" }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

export function Pill({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${className}`}>{children}</span>;
}

export function Spinner() {
  return (
    <div className="grid min-h-dvh place-items-center" data-boot-spinner="" role="status" aria-label="טוען">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-100 border-t-brand-500" />
    </div>
  );
}

export const LEVEL_LABEL: Record<number, string> = { 1: "בסיסי", 2: "קל", 3: "בינוני", 4: "מתקדם", 5: "קשה" };
export const LEVEL_COLOR: Record<number, string> = {
  1: "bg-mint-100 text-mint-700",
  2: "bg-brand-50 text-brand-600",
  3: "bg-sun-100 text-sun-700",
  4: "bg-coral-100 text-coral-700",
  5: "bg-rose-100 text-rose-700",
};
