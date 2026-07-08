"use client";

import InboxList from "@/components/InboxList";

/** 보관함 탭 — 활성 폴더 그룹 + 하위 체크리스트 (spec §3.7). 완료는 삭제 처리(완료함 폐지 — 회고는 브리핑에서). */
export default function InboxView() {
  return (
    <div className="card">
      <div className="card-head">
        <h2>📥 보관함</h2>
        <span className="chip-ai">AI가 폴더로 자동 정리 · 눌러서 펼치기</span>
      </div>

      <InboxList />
    </div>
  );
}
