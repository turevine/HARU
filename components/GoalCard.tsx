"use client";

import { useState } from "react";
import { useHaru } from "@/lib/store";

/** 올해의 목표 카드 — 날씨 옆(30%)에 항상 노출. 직접 편집 가능(예전엔 AI 전용). */
export default function GoalCard() {
  const yearGoal = useHaru((s) => s.yearGoal);
  const steps = useHaru((s) => s.yearGoalSteps);
  const setYearGoal = useHaru((s) => s.setYearGoal);
  const setYearGoalSteps = useHaru((s) => s.setYearGoalSteps);

  const [editing, setEditing] = useState(false);
  const [goalDraft, setGoalDraft] = useState("");
  const [stepDrafts, setStepDrafts] = useState<string[]>([]);

  const startEdit = () => {
    setGoalDraft(yearGoal);
    setStepDrafts(steps.length ? steps : [""]);
    setEditing(true);
  };
  const save = () => {
    setYearGoal(goalDraft.trim());
    setYearGoalSteps(stepDrafts.map((s) => s.trim()).filter(Boolean));
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="goal-card reveal">
        <p className="eyebrow">올해의 목표</p>
        <textarea
          className="goal-edit-text"
          value={goalDraft}
          onChange={(e) => setGoalDraft(e.target.value)}
          placeholder="올해 이루고 싶은 것"
          rows={2}
          aria-label="올해의 목표"
        />
        <div className="goal-edit-steps">
          {stepDrafts.map((s, i) => (
            <div key={i} className="goal-edit-step">
              <input
                value={s}
                onChange={(e) => setStepDrafts((prev) => prev.map((v, j) => (j === i ? e.target.value : v)))}
                placeholder={`단계 ${i + 1}`}
                aria-label={`단계 ${i + 1}`}
              />
              <button
                className="gs-del"
                onClick={() => setStepDrafts((prev) => prev.filter((_, j) => j !== i))}
                aria-label="단계 삭제"
              >✕</button>
            </div>
          ))}
          {stepDrafts.length < 8 && (
            <button className="gs-add" onClick={() => setStepDrafts((prev) => [...prev, ""])}>＋ 단계 추가</button>
          )}
        </div>
        <div className="goal-edit-actions">
          <button className="gs-save" onClick={save}>저장</button>
          <button className="gs-cancel" onClick={() => setEditing(false)}>취소</button>
        </div>
      </div>
    );
  }

  return (
    <div className="goal-card reveal">
      <div className="goal-head">
        <p className="eyebrow">올해의 목표</p>
        <button className="goal-edit-btn" onClick={startEdit} aria-label="목표 편집">✎</button>
      </div>
      <p className="goal-text">{yearGoal || <span className="muted">목표를 정해보세요 (✎)</span>}</p>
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
