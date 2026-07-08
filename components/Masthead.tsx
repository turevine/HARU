"use client";

import AccountName from "@/components/AccountName";
import BriefLine from "@/components/BriefLine";
import SignOutButton from "@/components/SignOutButton";
import YearProgress from "@/components/YearProgress";
import { koreanFullDate, toDateStr } from "@/lib/dates";
import { useNow } from "@/lib/hooks";
import { clockParts } from "@/lib/time";
import type { CityWeatherResult } from "@/lib/types";

export default function Masthead({
  weather,
  onOpenNight,
}: {
  weather: CityWeatherResult[];
  onOpenNight: () => void;
}) {
  const now = useNow(10_000);
  const { ap, text } = clockParts(now);

  return (
    <header className="brief reveal">
      <div className="brief-top">
        <div>
          <p className="eyebrow">{koreanFullDate(toDateStr(now))}</p>
          <div className="clock">
            <span className="ap">{ap}</span>
            {text}
          </div>
        </div>
        <div className="tools">
          <button className="report-btn" onClick={onOpenNight}>🌙 하루 마무리</button>
          <YearProgress compact />
          <div className="account-row">
            <AccountName />
            <SignOutButton />
          </div>
        </div>
      </div>
      <div className="brief-ai">
        <span className="orb" aria-hidden />
        <BriefLine now={now} weather={weather} />
      </div>
    </header>
  );
}
