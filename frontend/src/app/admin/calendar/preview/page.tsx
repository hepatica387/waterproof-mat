"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AdminSidebar from "../../../../components/AdminSidebar";
import { adminApi, statusLabel, type Dashboard, type Reservation, type Staff } from "../../../../lib/admin-api";
import styles from "./page.module.css";

const dayLabel = new Intl.DateTimeFormat("ko-KR", { weekday: "short" });
const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const staffColors = ["#2479d2", "#e08a2d", "#23a67a", "#ad65c7", "#dc687b", "#658fba"];

export default function AdminCalendarPage() {
  return <Suspense fallback={<main>캘린더를 불러오는 중입니다.</main>}><CalendarContent /></Suspense>;
}

function CalendarContent() {
  const [weekStart, setWeekStart] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
  });
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(() => dateKey(new Date()));
  const [view, setView] = useState<"week" | "month">("week");
  const [staffId, setStaffId] = useState("");
  const [rows, setRows] = useState<Reservation[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [waiting, setWaiting] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const days = useMemo(() => Array.from({ length: 7 }, (_, index) =>
    new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + index)), [weekStart]);
  const monthStart = new Date(month.getFullYear(), month.getMonth(), 1 - month.getDay());
  const monthDays = useMemo(() => Array.from({ length: 42 }, (_, index) =>
    new Date(monthStart.getFullYear(), monthStart.getMonth(), monthStart.getDate() + index)), [month]);
  const rangeStart = view === "week" ? days[0] : monthDays[0];
  const rangeEnd = view === "week"
    ? new Date(days[6].getFullYear(), days[6].getMonth(), days[6].getDate() + 1)
    : new Date(monthDays[41].getFullYear(), monthDays[41].getMonth(), monthDays[41].getDate() + 1);
  const startKey = dateKey(rangeStart);
  const endKey = dateKey(rangeEnd);

  const load = useCallback(async () => {
    setLoading(true);
    const [jobs, employees, summary] = await Promise.allSettled([
      adminApi<Reservation[]>(`/reservations/calendar?start=${startKey}T00:00:00&end=${endKey}T00:00:00`),
      adminApi<{ items: Staff[] }>("/staff?size=100"),
      adminApi<Dashboard>("/reservations/dashboard"),
    ]);
    if (jobs.status === "fulfilled") setRows(jobs.value ?? []);
    if (employees.status === "fulfilled") setStaff(employees.value.items ?? []);
    if (summary.status === "fulfilled") setWaiting(summary.value.assignmentWaiting);
    setError(jobs.status === "rejected" ? "일정을 불러오지 못했습니다." : employees.status === "rejected" ? "직원 정보를 불러오지 못했습니다." : "");
    setLoading(false);
  }, [startKey, endKey]);
  useEffect(() => { void load(); }, [load]);

  const shown = rows.filter((item) => item.assignedStaffId && (!staffId || String(item.assignedStaffId) === staffId));
  const selectedJobs = shown.filter((item) => item.confirmedStart?.startsWith(selectedDate))
    .sort((a, b) => (a.confirmedStart ?? "").localeCompare(b.confirmedStart ?? ""));
  const staffName = (id: number | null) => staff.find((person) => person.id === id)?.name ?? "직원";
  const colorOf = (id: number | null) => staffColors[Math.max(0, staff.findIndex((person) => person.id === id)) % staffColors.length];
  const serviceOf = (item: Reservation) => (item.services ?? []).join(", ") || "서비스 미지정";
  const timeOf = (item: Reservation) => item.confirmedStart?.slice(11, 16) ?? "시간 미정";
  const range = `${days[0].getFullYear()}년 ${days[0].getMonth() + 1}월 ${days[0].getDate()}일 – ${days[6].getMonth() + 1}월 ${days[6].getDate()}일`;

  function move(direction: number) {
    if (view === "week") setWeekStart(new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + direction * 7));
    else setMonth(new Date(month.getFullYear(), month.getMonth() + direction, 1));
  }
  function today() {
    const now = new Date();
    setWeekStart(new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay()));
    setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDate(dateKey(now));
  }

  return <main className={styles.page}><AdminSidebar active="calendar" /><div className={styles.main}>
    <header className={styles.header}><div><span>OPERATIONS / CALENDAR</span><h1>직원 작업 캘린더</h1><p>직원별 배정 일정과 현장 정보를 한눈에 확인합니다.</p></div><Link href="/admin/preview">작업 리스트에서 배정하기 ↗</Link></header>
    {error && <div className={styles.notice} role="alert">{error} <button type="button" onClick={() => void load()}>다시 시도</button></div>}
    <section className={styles.toolbar} aria-label="캘린더 설정"><div className={styles.periodControls}><div className={styles.weekControls}><button type="button" onClick={() => move(-1)} aria-label={view === "week" ? "이전 주" : "이전 달"}>‹</button><strong>{view === "week" ? range : `${month.getFullYear()}년 ${month.getMonth() + 1}월`}</strong><button type="button" onClick={() => move(1)} aria-label={view === "week" ? "다음 주" : "다음 달"}>›</button><button type="button" onClick={today}>오늘</button></div><div className={styles.viewToggle} aria-label="캘린더 보기 방식"><button type="button" className={view === "week" ? styles.viewActive : ""} aria-pressed={view === "week"} onClick={() => setView("week")}>주간</button><button type="button" className={view === "month" ? styles.viewActive : ""} aria-pressed={view === "month"} onClick={() => setView("month")}>월간</button></div></div><label>직원 선택 <select value={staffId} onChange={(event) => setStaffId(event.target.value)}><option value="">전체 직원</option>{staff.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label></section>
    <div className={styles.summary}><span>표시된 {view === "week" ? "주간" : "월간"} 일정 <strong>{loading ? "—" : shown.filter((item) => item.confirmedStart && (view === "week" || item.confirmedStart.slice(0, 7) === dateKey(month).slice(0, 7))).length}건</strong></span><span>배정 대기 <strong>{waiting ?? "—"}건</strong></span><Link href="/admin/preview">예약 및 배정 관리 →</Link></div>
    {view === "week" ? <section className={styles.calendar} aria-label="직원 주간 작업 일정">{days.map((day) => { const jobs = shown.filter((item) => item.confirmedStart?.startsWith(dateKey(day))).sort((a, b) => (a.confirmedStart ?? "").localeCompare(b.confirmedStart ?? "")); return <article key={dateKey(day)} className={styles.day}><div className={styles.dayHead}><span>{dayLabel.format(day)}</span><strong>{day.getDate()}</strong><small>{loading ? "—" : jobs.length}건</small></div><div className={styles.dayBody}>{loading ? <p className={styles.empty}>불러오는 중</p> : jobs.length ? jobs.map((item) => <div className={styles.job} key={item.id}><div className={styles.jobTop}><time>{timeOf(item)}</time><span>{statusLabel[item.status] ?? item.status}</span></div><strong>{serviceOf(item)}</strong><p>{item.customerOrCompanyName} · {staffName(item.assignedStaffId)}</p><small>{item.address}</small></div>) : <p className={styles.empty}>배정된 일정 없음</p>}</div></article>; })}</section> : <div className={styles.monthLayout}><div className={styles.monthLeft}><section className={styles.monthCalendar} aria-label="직원 월간 작업 일정"><div className={styles.weekdays}>{["일", "월", "화", "수", "목", "금", "토"].map((name) => <span key={name}>{name}</span>)}</div><div className={styles.monthGrid}>{monthDays.map((day) => { const key = dateKey(day); const jobs = shown.filter((item) => item.confirmedStart?.startsWith(key)); return <button type="button" key={key} className={`${styles.dateCell} ${day.getMonth() !== month.getMonth() ? styles.otherMonth : ""} ${selectedDate === key ? styles.selectedDate : ""}`} onClick={() => setSelectedDate(key)} aria-label={`${key}, 작업 ${jobs.length}건`} aria-pressed={selectedDate === key}><span>{day.getDate()}</span><span className={styles.dots}>{jobs.map((item) => <i key={item.id} style={{ backgroundColor: colorOf(item.assignedStaffId) }} title={`${staffName(item.assignedStaffId)}: ${serviceOf(item)}`} />)}</span></button>; })}</div></section><div className={styles.legend}>{staff.filter((person) => !staffId || String(person.id) === staffId).map((person) => <span key={person.id}><i style={{ backgroundColor: colorOf(person.id) }} />{person.name}</span>)}</div></div><section className={styles.selectedPanel} aria-live="polite"><h2>{selectedDate.replaceAll("-", ". ")} 작업 일정 <small>{selectedJobs.length}건</small></h2>{selectedJobs.length ? <div className={styles.selectedJobs}>{selectedJobs.map((item) => <article key={item.id}><time>{timeOf(item)}</time><strong>{staffName(item.assignedStaffId)}</strong><span>{serviceOf(item)}</span><p>{item.address}</p></article>)}</div> : <p>{loading ? "일정을 불러오는 중입니다." : "이 날짜에 배정된 작업이 없습니다."}</p>}</section></div>}
  </div></main>;
}
