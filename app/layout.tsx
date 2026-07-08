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
  return (
    <html lang="ko" className={`${serif.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
