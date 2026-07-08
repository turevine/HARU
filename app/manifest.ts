import type { MetadataRoute } from "next";

/** PWA 매니페스트 — macOS Safari "Dock에 추가"·Chrome "앱 설치" 시
 *  독립 창(주소창 없음) + 독 아이콘으로 네이티브 앱처럼 동작한다. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "하루 — 나의 대시보드",
    short_name: "하루",
    description: "날씨와 스케줄을 한 화면에서. 말로 정리하는 나만의 대시보드.",
    lang: "ko",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
