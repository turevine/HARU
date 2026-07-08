"use client";

import InboxList from "@/components/InboxList";

/** 레일용 보관함 — 폴더 그룹 + 하위 항목 펼쳐보기 (spec §3.7) */
export default function InboxMini() {
  return <InboxList compact />;
}
