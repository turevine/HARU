import { NextRequest, NextResponse } from "next/server";
import { reportText, statText } from "@/lib/ai";
import { geminiEnabled, runNightSummary } from "@/lib/gemini";

/**
 * 밤 브리핑 총평 (spec §6 STEP3/STEP5).
 * kind: "stats" | "report". Gemini 있으면 생성, 없으면 로컬 문구. { text, engine } 반환.
 */
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => null);
  const kind: "stats" | "report" = b?.kind === "report" ? "report" : "stats";
  const done = typeof b?.done === "number" ? b.done : 0;
  const changed = typeof b?.changed === "number" ? b.changed : 0;
  const moved = typeof b?.moved === "number" ? b.moved : undefined;
  const tomorrowCount = typeof b?.tomorrowCount === "number" ? b.tomorrowCount : undefined;

  if (geminiEnabled()) {
    try {
      const text = await runNightSummary({ kind, done, changed, moved, tomorrowCount });
      if (text) return NextResponse.json({ text, engine: "gemini" });
    } catch (err) {
      console.error("[haru] night-summary Gemini 실패, 로컬 폴백:", err);
    }
  }
  const text = kind === "report" ? reportText(done, changed) : statText(done, changed);
  return NextResponse.json({ text, engine: "rule" });
}
