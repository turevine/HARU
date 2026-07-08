import { NextRequest, NextResponse } from "next/server";
import { KO_CITY_ALIAS, koCityKey } from "@/lib/koCities";

type GeoHit = { name: string; latitude: number; longitude: number };

/** Open-Meteo 지오코딩 1건 검색 (language=ko → 한글 라벨로 반환) */
async function search(name: string): Promise<GeoHit | null> {
  const url =
    `https://geocoding-api.open-meteo.com/v1/search` +
    `?name=${encodeURIComponent(name)}&count=1&language=ko`;
  const res = await fetch(url, { next: { revalidate: 86400 } });
  if (!res.ok) return null;
  const raw = await res.json();
  return raw.results?.[0] ?? null;
}

/** Open-Meteo 지오코딩 프록시 — 도시명 → 좌표 (spec §4).
 * Open-Meteo는 검색 색인이 로마자라 '여주'·'서울' 등 한글이 안 잡힌다.
 * 한글 검색이 비면 로마자 별칭(lib/koCities)으로 재검색한다. */
export async function GET(req: NextRequest) {
  const name = req.nextUrl.searchParams.get("name")?.trim();
  if (!name) return NextResponse.json({ error: "name이 필요해요" }, { status: 400 });

  // 1) 입력 그대로 검색 (수원·부천 등은 한글로 바로 잡힘)
  let hit = await search(name);

  // 2) 실패 시 로마자 별칭으로 재검색 (여주 → Yeoju → 한글 라벨 '여주시')
  if (!hit) {
    const alias = KO_CITY_ALIAS[koCityKey(name)];
    if (alias) hit = await search(alias);
  }

  if (!hit) return NextResponse.json({ error: "도시를 찾지 못했어요" }, { status: 404 });
  return NextResponse.json({ name: hit.name, lat: hit.latitude, lon: hit.longitude });
}
