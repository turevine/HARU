"use client";

import { useHaru } from "@/lib/store";

/** 올해의 목표 카드 — 날씨 옆(30%)에 항상 노출. 진행률은 상단 마스트헤드에 있음 */
export default function GoalCard() {
  const yearGoal = useHaru((s) => s.yearGoal);
  const steps = useHaru((s) => s.yearGoalSteps);
  return (
    <div className="goal-card reveal">
      <p className="eyebrow">올해의 목표</p>
      <p className="goal-text">{yearGoal}</p>
      {steps.length > 0 && (
        <ul className="goal-steps">
          {steps.map((s, i) => (
            <li key={i} className="goal-step"><span className="gs-mk" />{s}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
