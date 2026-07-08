"use client";

import { useEffect, useState } from "react";
import StepReplay from "./StepReplay";
import StepReport from "./StepReport";
import StepStats from "./StepStats";
import StepTomorrow from "./StepTomorrow";
import StepTriage from "./StepTriage";

const STEP_LABELS = ["돌아보기", "정리", "통계", "내일", "완료"];

/**
 * 하루 마무리 — 전체화면 5단계 브리핑 세리머니 (spec §6).
 * 언제나 열림(시간 제약 없음). 화이트 "일간 리포트" 톤.
 */
export default function NightBriefing({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  return (
    <div className="night" role="dialog" aria-modal="true" aria-label="하루 마무리 브리핑">
      <div className="night-inner">
        <div className="night-bar">
          <button className="night-back" onClick={onClose}>← 대시보드로</button>
          <div className="night-steps">
            {STEP_LABELS.map((lb, i) => (
              <div key={lb} className={`nstep${i === step ? " on" : i < step ? " done" : ""}`}>
                <span className="num">{i < step ? "✓" : i + 1}</span>
                <span className="lbl">{lb}</span>
              </div>
            ))}
          </div>
        </div>

        {step === 0 && <StepReplay onNext={(hasUndone) => setStep(hasUndone ? 1 : 2)} />}
        {step === 1 && <StepTriage onNext={() => setStep(2)} />}
        {step === 2 && <StepStats onNext={() => setStep(3)} />}
        {step === 3 && <StepTomorrow onNext={() => setStep(4)} />}
        {step === 4 && <StepReport onClose={onClose} />}
      </div>
    </div>
  );
}
