"use client";

import { useState } from "react";
import InboxList from "@/components/InboxList";
import { FOLDERS } from "@/lib/ai";
import { useHaru } from "@/lib/store";
import type { FolderKey } from "@/lib/types";

/** 보관함 항목 직접 추가 — 제목 + 폴더(자동/수동 선택). */
function AddInboxRow() {
  const addInboxItem = useHaru((s) => s.addInboxItem);
  const [title, setTitle] = useState("");
  // "" = AI 자동 분류에 맡김, 그 외 = 직접 고른 폴더
  const [folder, setFolder] = useState<"" | FolderKey>("");

  const submit = () => {
    const t = title.trim();
    if (!t) return;
    addInboxItem(t, folder || undefined);
    setTitle("");
  };

  return (
    <div className="addrow">
      <input
        className="addrow-title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) submit(); }}
        placeholder="보관함에 직접 추가…"
        aria-label="보관함 항목 제목"
      />
      <select
        className="addrow-folder"
        value={folder}
        onChange={(e) => setFolder(e.target.value as "" | FolderKey)}
        aria-label="폴더"
      >
        <option value="">자동 분류</option>
        {FOLDERS.filter((f) => f.key !== "etc").map((f) => (
          <option key={f.key} value={f.key}>{f.ic} {f.name}</option>
        ))}
        <option value="etc">🗂 기타</option>
      </select>
      <button className="addrow-go" onClick={submit} disabled={!title.trim()} aria-label="추가">＋</button>
    </div>
  );
}

/** 보관함 탭 — 활성 폴더 그룹 + 하위 체크리스트 (spec §3.7). 항목 추가·삭제·일정 배치·비우기 모두 직접 가능. */
export default function InboxView() {
  const count = useHaru((s) => s.inbox.filter((i) => !i.done).length);
  const clearInbox = useHaru((s) => s.clearInbox);
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <div className="card">
      <div className="card-head">
        <h2>📥 보관함</h2>
        {count > 0 && (
          confirmClear ? (
            <button className="ib-clear danger" onClick={() => { clearInbox(); setConfirmClear(false); }}>정말 비우기</button>
          ) : (
            <button className="ib-clear" onClick={() => setConfirmClear(true)}>비우기</button>
          )
        )}
      </div>

      <AddInboxRow />
      <InboxList />
    </div>
  );
}
