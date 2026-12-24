"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AdminSidebar from "../../../../components/AdminSidebar";
import { adminApi, statusLabel, won, type Dashboard, type Reservation, type Staff } from "../../../../lib/admin-api";
import styles from "./page.module.css";

const dayLabel = new Intl.DateTimeFormat("ko-KR", { weekday: "short" });
const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const staffColors = ["#0068b0", "#18a8e0", "#082850", "#669bc4", "#0080b8", "#9bcce5"];

export default function AdminCalendarPage() {
  return <Suspense fallback={<main>캘린더를 불러오는 중입니다.</main>}><CalendarContent /></Suspense>;
}

function CalendarContent() {
  const [weekStart, setWeekStart] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
  });
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [view, setView] = useState<"week" | "month">("week");
  const [staffId, setStaffId] = useState("");
  const [rows, setRows] = useState<Reservation[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [waiting, setWaiting] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openDate, setOpenDate] = useState<string | null>(null);
  const [openJobId, setOpenJobId] = useState<number | null>(null);
  const [todayKey, setTodayKey] = useState(() => dateKey(new Date()));
  useEffect(() => {
    const timer = window.setInterval(() => setTodayKey(dateKey(new Date())), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const days = useMemo(() => Array.from({ length: 7 }, (_, index) =>
    new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + index)), [weekStart]);
  const monthDays = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const start = new Date(first.getFullYear(), first.getMonth(), first.getDate() - first.getDay());
    return Array.from({ length: 42 }, (_, index) =>
      new Date(start.getFullYear(), start.getMonth(), start.getDate() + index));
  }, [month]);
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

  useEffect(() => {
    if (!openDate) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenDate(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => { document.body.style.overflow = previous; window.removeEventListener("keydown", closeOnEscape); };
  }, [openDate]);

  const shown = rows.filter((item) => item.assignedStaffId && (!staffId || String(item.assignedStaffId) === staffId));
  const jobsOn = (date: string) => shown.filter((item) => item.confirmedStart?.startsWith(date))
    .sort((a, b) => (a.confirmedStart ?? "").localeCompare(b.confirmedStart ?? ""));
  const modalJobs = openDate ? jobsOn(openDate) : [];
  const selectedJob = modalJobs.find((item) => item.id === openJobId) ?? modalJobs[0];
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
  }
  function openSchedule(date: string, jobId: number | null = null) {
    setOpenDate(date);
    setOpenJobId(jobId);
  }

  return <main className={styles.page}><AdminSidebar active="calendar" /><div className={styles.main}>
    <header className={styles.header}><div><span>OPERATIONS / CALENDAR</span><h1>직원 작업 캘린더</h1><p>직원별 배정 일정과 현장 정보를 한눈에 확인합니다.</p></div><Link href="/admin/preview">작업 리스트에서 배정하기 ↗</Link></header>
    {error && <div className={styles.notice} role="alert">{error} <button type="button" onClick={() => void load()}>다시 시도</button></div>}
    <section className={styles.toolbar} aria-label="캘린더 설정"><div className={styles.periodControls}><div className={styles.weekControls}><button type="button" onClick={() => move(-1)} aria-label={view === "week" ? "이전 주" : "이전 달"}>‹</button><strong>{view === "week" ? range : `${month.getFullYear()}년 ${month.getMonth() + 1}월`}</strong><button type="button" onClick={() => move(1)} aria-label={view === "week" ? "다음 주" : "다음 달"}>›</button><button type="button" onClick={today}>오늘</button></div><div className={styles.viewToggle} aria-label="캘린더 보기 방식"><button type="button" className={view === "week" ? styles.viewActive : ""} aria-pressed={view === "week"} onClick={() => setView("week")}>주간</button><button type="button" className={view === "month" ? styles.viewActive : ""} aria-pressed={view === "month"} onClick={() => setView("month")}>월간</button></div></div><label>직원 선택 <select value={staffId} onChange={(event) => setStaffId(event.target.value)}><option value="">전체 직원</option>{staff.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label></section>
    <div className={styles.summary}><span>표시된 {view === "week" ? "주간" : "월간"} 일정 <strong>{loading ? "—" : shown.filter((item) => item.confirmedStart && (view === "week" || item.confirmedStart.slice(0, 7) === dateKey(month).slice(0, 7))).length}건</strong></span><span>배정 대기 <strong>{waiting ?? "—"}건</strong></span><Link href="/admin/preview">예약 및 배정 관리 →</Link></div>
    {view === "week" ? <section className={styles.calendar} aria-label="직원 주간 작업 일정">{days.map((day) => { const key = dateKey(day); const jobs = jobsOn(key); return <article key={key} className={`${styles.day} ${key === todayKey ? styles.todayDay : ""}`}><div className={styles.dayHead}><span>{dayLabel.format(day)}</span><strong>{day.getDate()}</strong>{key === todayKey && <em>오늘</em>}<small>{loading ? "—" : jobs.length}건</small></div><div className={styles.dayBody}>{loading ? <p className={styles.empty}>불러오는 중</p> : jobs.length ? jobs.map((item) => <button type="button" className={styles.job} key={item.id} onClick={() => openSchedule(key, item.id)} aria-label={`${key} ${timeOf(item)} ${serviceOf(item)} 상세 보기`}><div className={styles.jobTop}><time>{timeOf(item)}</time><span>{statusLabel[item.status] ?? item.status}</span></div><strong>{serviceOf(item)}</strong><p>{item.customerOrCompanyName} · {staffName(item.assignedStaffId)}</p><small>{item.address}</small></button>) : <p className={styles.empty}>배정된 일정 없음</p>}</div></article>; })}</section> : <div className={styles.monthView}><section className={styles.monthCalendar} aria-label="직원 월간 작업 일정"><div className={styles.weekdays}>{["일", "월", "화", "수", "목", "금", "토"].map((name) => <span key={name}>{name}</span>)}</div><div className={styles.monthGrid}>{monthDays.map((day) => { const key = dateKey(day); const jobs = jobsOn(key); return <button type="button" key={key} className={`${styles.dateCell} ${day.getMonth() !== month.getMonth() ? styles.otherMonth : ""} ${key === todayKey ? styles.todayCell : ""}`} onClick={() => openSchedule(key)} aria-label={`${key}, 작업 ${jobs.length}건, 상세 보기`}><span>{day.getDate()}</span><span className={styles.dots}>{jobs.map((item) => <i key={item.id} style={{ backgroundColor: colorOf(item.assignedStaffId) }} title={`${staffName(item.assignedStaffId)}: ${serviceOf(item)}`} />)}</span></button>; })}</div></section><div className={styles.legend}>{staff.filter((person) => !staffId || String(person.id) === staffId).map((person) => <span key={person.id}><i style={{ backgroundColor: colorOf(person.id) }} />{person.name}</span>)}</div></div>}
  </div>
    {openDate && <div className={styles.modalBackdrop} onMouseDown={() => setOpenDate(null)}><section className={styles.modal} role="dialog" aria-modal="true" aria-label={`${openDate} 작업 상세`} onMouseDown={(event) => event.stopPropagation()}><div className={styles.modalHead}><div><small>작업 일정</small><h2>{openDate.replaceAll("-", ". ")} <span>{modalJobs.length}건</span></h2></div><button type="button" autoFocus aria-label="닫기" onClick={() => setOpenDate(null)}>×</button></div>{modalJobs.length ? <div className={styles.modalBody}><div className={styles.modalList}>{modalJobs.map((item) => <button type="button" key={item.id} className={selectedJob?.id === item.id ? styles.modalSelected : ""} onClick={() => setOpenJobId(item.id)}><time>{timeOf(item)}</time><strong>{serviceOf(item)}</strong><span>{staffName(item.assignedStaffId)} · {item.customerOrCompanyName}</span></button>)}</div>{selectedJob && <div className={styles.modalDetail}><h3>{serviceOf(selectedJob)}</h3><dl><div><dt>작업 시간</dt><dd>{openDate} {timeOf(selectedJob)}</dd></div><div><dt>담당 직원</dt><dd>{staffName(selectedJob.assignedStaffId)}</dd></div><div><dt>고객</dt><dd>{selectedJob.customerOrCompanyName}</dd></div><div><dt>연락처</dt><dd><a href={`tel:${selectedJob.contactPhone.replace(/[^+\d]/g, "")}`}>{selectedJob.contactPhone}</a></dd></div><div><dt>현장 주소</dt><dd>{selectedJob.address}</dd></div><div><dt>진행 상태</dt><dd>{statusLabel[selectedJob.status] ?? selectedJob.status}</dd></div><div><dt>견적 금액</dt><dd>{won(selectedJob.quotedAmount)}</dd></div></dl></div>}</div> : <p className={styles.modalEmpty}>{loading ? "일정을 불러오는 중입니다." : "이 날짜에 배정된 작업이 없습니다."}</p>}</section></div>}
  </main>;
}
