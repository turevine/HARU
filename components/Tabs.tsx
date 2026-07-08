"use client";

export type View = "today" | "week" | "month" | "inbox";

const TABS: { key: View; label: string }[] = [
  { key: "today", label: "오늘" },
  { key: "week", label: "이번 주" },
  { key: "month", label: "이번 달" },
  { key: "inbox", label: "보관함" },
];

export default function Tabs({ tab, onChange }: { tab: View; onChange: (v: View) => void }) {
  return (
    <nav className="tabs reveal" aria-label="보기 전환">
      {TABS.map((t) => (
        <button
          key={t.key}
          className={`tab${tab === t.key ? " is-active" : ""}`}
          onClick={() => onChange(t.key)}
          aria-current={tab === t.key ? "page" : undefined}
        >
          {t.label}
        </button>
      ))}
    </nav>
  );
}
