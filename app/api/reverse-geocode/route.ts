import { NextRequest, NextResponse } from "next/server";

/** 좌표 → 지명 역지오코딩 프록시. BigDataCloud reverse-geocode-client (무료·키 불필요·한글 지원).
 *  현재 위치 날씨 카드에 실제 지명을 표시하는 용도. */
export async function GET(req: NextRequest) {
  const lat = req.nextUrl.searchParams.get("lat");
  const lon = req.nextUrl.searchParams.get("lon");
  if (!lat || !lon) return NextResponse.json({ error: "lat/lon이 필요해요" }, { status: 400 });

  const url =
    `https://api.bigdatacloud.net/data/reverse-geocode-client` +
    `?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&localityLanguage=ko`;

  try {
    const res = await fetch(url, { next: { revalidate: 86400 } });
    if (!res.ok) throw new Error(`reverse-geocode ${res.status}`);
    const d = await res.json();
    // 구/시 단위가 가장 유용 — 있는 것 중 가장 구체적인 값을 고른다
    const name: string =
      d.locality || d.city || d.principalSubdivision || d.countryName || "";
    if (!name) return NextResponse.json({ error: "지명을 찾지 못했어요" }, { status: 404 });
    return NextResponse.json({ name });
  } catch {
    return NextResponse.json({ error: "역지오코딩 실패" }, { status: 502 });
  }
}
