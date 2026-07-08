"use client";

import { toDateStr, yearProgress } from "@/lib/dates";

/**
 * 올해 진행률 바 — 지난 비율(%)과 남은 일수.
 * compact: 마스트헤드(하루 마무리 버튼 밑)용 소형. 기본: 목표 카드용.
 */
export default function YearProgress({ compact = false }: { compact?: boolean }) {
  const { pct, daysLeft, year } = yearProgress(toDateStr(new Date()));
  return (
    <div className={`yp${compact ? " yp-compact" : ""}`}>
      <div className="yp-top">
        <span className="yp-lead">{compact ? `${year} 진행` : "올해 진행"}</span>
        <span className="yp-nums"><b>{pct}%</b> · {daysLeft}일 남음</span>
      </div>
      <div className="yp-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`올해 ${pct}% 지남`}>
        <div className="yp-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
