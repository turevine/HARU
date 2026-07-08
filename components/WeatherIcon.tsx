import type { IconKind } from "@/lib/types";

/** 날씨 아이콘 — 문서형 디자인에 맞춘 절제된 선/면 SVG */
export default function WeatherIcon({ kind }: { kind: IconKind }) {
  switch (kind) {
    case "sun":
      return (
        <svg className="wx-ico" viewBox="0 0 24 24" fill="none" stroke="#b5843a" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <circle cx="12" cy="12" r="4.2" fill="#b5843a" stroke="none" />
          <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.5 4.5l1.4 1.4M18 18l1.4 1.4M19.5 4.5l-1.4 1.4M6 18l-1.4 1.4" />
        </svg>
      );
    case "partly":
      return (
        <svg className="wx-ico" viewBox="0 0 24 24" fill="none" aria-hidden>
          <circle cx="8" cy="8" r="3.3" fill="#b5843a" />
          <path d="M9 16h8a3.4 3.4 0 0 0 .4-6.78A4.7 4.7 0 0 0 8.9 8 3.3 3.3 0 0 0 9 16z" fill="#9aa3ad" />
        </svg>
      );
    case "cloud":
      return (
        <svg className="wx-ico" viewBox="0 0 24 24" fill="#9aa3ad" aria-hidden>
          <path d="M7 18h10a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 6.7 9.2 3.8 3.8 0 0 0 7 18z" />
        </svg>
      );
    case "rain":
      return (
        <svg className="wx-ico" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M7 15h10a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 6.7 6.2 3.8 3.8 0 0 0 7 15z" fill="#8AA9C7" />
          <path d="M8 18l-1 2M12 18l-1 2M16 18l-1 2" stroke="#5C7C9E" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "snow":
      return (
        <svg className="wx-ico" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M7 14h10a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 6.7 5.2 3.8 3.8 0 0 0 7 14z" fill="#9aa3ad" />
          <circle cx="8" cy="18" r="1.2" fill="#5C7C9E" />
          <circle cx="12" cy="20" r="1.2" fill="#5C7C9E" />
          <circle cx="16" cy="18" r="1.2" fill="#5C7C9E" />
        </svg>
      );
    case "storm":
      return (
        <svg className="wx-ico" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M7 13h10a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 6.7 4.2 3.8 3.8 0 0 0 7 13z" fill="#8AA9C7" />
          <path d="M13 13l-3 5h3l-2 4" stroke="#b5843a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "fog":
      return (
        <svg className="wx-ico" viewBox="0 0 24 24" fill="none" stroke="#9aa3ad" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <path d="M4 10h16M6 14h12M8 18h8" />
        </svg>
      );
  }
}
