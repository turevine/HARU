import type { Metadata, Viewport } from "next";
import { Noto_Sans_KR, Noto_Serif_KR } from "next/font/google";
import "./globals.css";

// 제목·숫자 = 명조, 본문 = 고딕 (spec §8 타이포그래피)
const serif = Noto_Serif_KR({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-serif",
  display: "swap",
});
const sans = Noto_Sans_KR({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "하루 — 나의 대시보드",
  description:
    "날씨와 스케줄을 한 화면에서. 말로 정리하고, 밤에는 전체화면 브리핑으로 하루를 마무리하는 개인 대시보드.",
  // 홈화면/독에 추가 시 독립 앱처럼 (상단 브라우저 UI 최소화)
  appleWebApp: { capable: true, title: "하루", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false, // 폰에서 핀치 확대 방지
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // CSS 변수(--font-serif/--font-sans)를 next/font가 주는 실제 패밀리 문자열로 직접 주입.
  // .variable 클래스 방식은 dev에서 서버 렌더 클래스와 CSS 청크 해시가 어긋나
  // --font-sans가 비는 문제가 있어(본문 폰트 깨짐), @font-face와 항상 일치하는
  // style.fontFamily로 바인딩해 확실히 맞춘다.
  const fontVars = {
    "--font-serif": serif.style.fontFamily,
    "--font-sans": sans.style.fontFamily,
  } as React.CSSProperties;
  return (
    <html lang="ko" style={fontVars}>
      <body>{children}</body>
    </html>
  );
}
