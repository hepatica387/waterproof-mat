"use client";

import { useEffect, useMemo, useState } from "react";
import styles from "./page.module.css";

type ActivityItem = {
  customerName: string;
  service: string;
  createdAt: string;
  confirmedStart: string | null;
};
type FeedRow = {
  name: string;
  service: string;
  booked: string;
  scheduled: string;
};

const examples = [
  ["권**", "시스템 에어컨 청소", 18],
  ["오**", "나노 코팅", 12],
  ["박**", "스탠드 에어컨 청소", 21],
  ["장**", "나노 코팅", 24],
  ["조**", "대리석 크랙 보수", 9],
  ["서**", "벽걸이 에어컨 청소", 16],
  ["이**", "방수 매트 시공", 14],
  ["김**", "욕실 청소", 19],
  ["최**", "욕실 환풍기 교체", 22],
  ["정**", "주방 나노 코팅", 27],
] as const;

function localDate(dayOffset: number, today: Date) {
  const day = new Date(today);
  day.setDate(day.getDate() + dayOffset);
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
}

export default function ReservationFeed() {
  const [items, setItems] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [today, setToday] = useState<Date | null>(null);

  useEffect(() => setToday(new Date()), []);

  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const response = await fetch("/api/reservations/activity", {
          cache: "no-store",
        });
        if (!response.ok) throw new Error("activity unavailable");
        const data: ActivityItem[] = await response.json();
        if (active) {
          setItems(data.slice(0, 10));
          setError(false);
        }
      } catch {
        if (active) setError(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    void refresh();
    const timer = window.setInterval(() => void refresh(), 30_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const rows = useMemo<FeedRow[]>(() => {
    if (!today) return [];
    const real = items.map((item) => ({
      name: item.customerName,
      service: item.service,
      booked: item.createdAt.slice(0, 10),
      scheduled: item.confirmedStart?.slice(0, 10) ?? "일정 조율 중",
    }));
    const samples = examples
      .slice(0, 10 - real.length)
      .map(([name, service, daysAhead], index) => ({
        name,
        service,
        booked: localDate(index < 5 ? -1 : -2, today),
        scheduled: localDate(daysAhead, today),
      }));
    return [...real, ...samples];
  }, [items, today]);

  const renderRows = (prefix: string) =>
    rows.map((row, index) => (
      <div className={styles.bookingRow} key={`${prefix}-${index}`}>
        <span>{row.booked}</span>
        <span className={styles.bookingName}>{row.name}</span>
        <span title={row.service}>{row.service}</span>
        <span>{row.scheduled}</span>
      </div>
    ));

  return (
    <div className={styles.bookingPanel} aria-label="예약 현황">
      <div className={styles.panelTitle}>
        <strong>예약 현황</strong>
        <a href="/reserve">
          예약하기 <span aria-hidden="true">›</span>
        </a>
      </div>
      <div className={styles.bookingHeading}>
        <span>예약일</span>
        <span>고객명</span>
        <span>서비스종류</span>
        <span>서비스날짜</span>
      </div>
      <div className={styles.scrollWindow}>
        {loading || !today ? (
          <p className={styles.feedMessage}>예약 현황을 불러오는 중입니다.</p>
        ) : (
          <div className={styles.scrollTrack}>
            <div className={styles.bookingGroup}>{renderRows("first")}</div>
            <div className={styles.bookingGroup} aria-hidden="true">
              {renderRows("repeat")}
            </div>
          </div>
        )}
      </div>
      <div className={styles.panelFoot}>
        <span>
          {error
            ? "예시 예약 표시 · 연결 확인 중"
            : items.length < 10
              ? "일부 예시 예약 포함"
              : "실제 예약 현황"}
        </span>
      </div>
    </div>
  );
}
