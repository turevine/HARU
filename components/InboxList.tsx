"use client";

import { useState } from "react";
import { FOLDERS } from "@/lib/ai";
import { useHaru } from "@/lib/store";
import type { InboxItem } from "@/lib/types";

/**
 * 보관함 폴더 그룹 + 펼침 하위 체크리스트 (spec §3.7).
 * 오늘 레일(compact)과 보관함 탭에서 공유. 활성(미완료) 항목만 렌더한다.
 */
export default function InboxList({ compact = false }: { compact?: boolean }) {
  const inbox = useHaru((s) => s.inbox);
  const toggleSub = useHaru((s) => s.toggleSub);
  const removeInboxItem = useHaru((s) => s.removeInboxItem);
  const [open, setOpen] = useState<Set<string>>(new Set());

  const active = inbox.filter((i) => !i.done);
  const groups = FOLDERS
    .map((f) => ({ f, items: active.filter((i) => i.folder === f.key) }))
    .filter((g) => g.items.length > 0);

  const toggleOpen = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  if (groups.length === 0) return <span className="muted">보관함이 비었어요 🎉</span>;

  return (
    <div className={`ib-full${compact ? " compact" : ""}`}>
      {groups.map((g) => (
        <div key={g.f.key} className="ib-group">
          <h4>{g.f.ic} {g.f.name} <span className="cnt">{g.items.length}</span></h4>
          {g.items.map((item) => {
            const hasSub = item.sub.length > 0;
            const isOpen = open.has(item.id);
            const doneCnt = item.sub.filter((s) => s.done).length;
            return (
              <div key={item.id} className={`ib-item${isOpen ? " open" : ""}`}>
                <div
                  className={`ib-head${hasSub ? " clickable" : ""}`}
                  aria-expanded={hasSub ? isOpen : undefined}
                  onClick={hasSub ? () => toggleOpen(item.id) : undefined}
                >
                  <span className="mk" />
                  <span className="ttl">{item.title}</span>
                  <span className="car">
                    {hasSub ? (
                      <>
                        <span className="subn">{doneCnt}/{item.sub.length}</span>
                        <span className="caret">▸</span>
                      </>
                    ) : (
                      <button
                        className="ib-done"
                        onClick={(e) => { e.stopPropagation(); removeInboxItem(item.id); }}
                      >완료</button>
                    )}
                  </span>
                </div>
                {hasSub && (
                  <div className="ib-sub">
                    {item.sub.map((s) => (
                      <div key={s.id} className={`subrow${s.done ? " done" : ""}`}>
                        <button
                          className="subck"
                          aria-label={`${s.title} 완료`}
                          onClick={(e) => { e.stopPropagation(); toggleSub(item.id, s.id); }}
                        >✓</button>
                        <span>{s.title}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
