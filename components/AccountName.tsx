"use client";

import { useEffect, useRef, useState } from "react";
import { useHaru } from "@/lib/store";

/**
 * 로그인한 계정 표시 + 이름 변경 (로그아웃 옆).
 * 표시 이름이 없으면 이메일 아이디(@ 앞)로 대체 표시하고, 전체 이메일은 툴팁으로 보여준다.
 * 클릭하면 인라인 입력으로 바뀌고 Enter/포커스아웃에 저장, Esc로 취소.
 */
export default function AccountName() {
  const email = useHaru((s) => s.email);
  const displayName = useHaru((s) => s.displayName);
  const setDisplayName = useHaru((s) => s.setDisplayName);

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  // 로그인 안 됐으면(이메일 없음) 아무것도 안 보임 → 로컬 모드에서 안전
  if (!email) return null;

  const emailId = email.split("@")[0];
  const label = displayName || emailId;

  function startEdit() {
    setDraft(displayName);
    setEditing(true);
  }

  function commit() {
    if (draft.trim() !== displayName) setDisplayName(draft);
    setEditing(false);
  }

  if (editing) {
    return (
      <input
        ref={inputRef}
        className="acct-input"
        value={draft}
        maxLength={20}
        placeholder={emailId}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
          else if (e.key === "Escape") setEditing(false);
        }}
      />
    );
  }

  return (
    <button
      className="acct-name"
      onClick={startEdit}
      title={`${email} · 클릭해서 이름 변경`}
    >
      {label}
      <span className="acct-edit" aria-hidden>✎</span>
    </button>
  );
}
