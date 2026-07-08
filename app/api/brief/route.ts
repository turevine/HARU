import { NextRequest, NextResponse } from "next/server";
import { localBrief } from "@/lib/ai";
import { geminiEnabled, runBrief } from "@/lib/gemini";

/**
 * 아침(시계 밑) 한 줄 브리핑 (spec §3.1).
 * Gemini 있으면 시간대 톤으로 생성, 없거나 실패하면 로컬 조합. { text, engine } 반환.
 */
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => null);
  const ctx = {
    bucket: typeof b?.bucket === "string" ? b.bucket : "아침",
    todayStr: typeof b?.todayStr === "string" ? b.todayStr : "",
    current: typeof b?.current === "string" ? b.current : undefined,
    next: typeof b?.next === "string" ? b.next : undefined,
    mains: typeof b?.mains === "number" ? b.mains : 0,
    rainCities: Array.isArray(b?.rainCities) ? b.rainCities.filter((x: unknown) => typeof x === "string") : [],
  };

  if (geminiEnabled()) {
    try {
      const text = await runBrief(ctx);
      if (text) return NextResponse.json({ text, engine: "gemini" });
    } catch (err) {
      console.error("[haru] brief Gemini 실패, 로컬 폴백:", err);
    }
  }
  return NextResponse.json({ text: localBrief(ctx), engine: "rule" });
}
