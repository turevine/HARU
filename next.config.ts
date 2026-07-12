import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        // PWA 시작 URL(HTML 문서)은 캐시하지 않는다. 사파리/독립 실행 웹앱은
        // must-revalidate여도 옛 HTML 스냅샷을 재검증 없이 재사용하는 버그가 있어,
        // 배포해도 옛 청크 해시를 계속 가리켜 화면이 갱신되지 않는다. no-store로
        // 실행할 때마다 새 HTML → 최신 해시 청크를 받게 해 배포가 즉시 반영되게 한다.
        // (JS/이미지 등 /_next/static/* 는 그대로 immutable 장기 캐시 — 성능 영향 없음)
        source: "/",
        headers: [{ key: "Cache-Control", value: "no-store, must-revalidate" }],
      },
    ];
  },
};

export default nextConfig;
