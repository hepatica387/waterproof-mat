"use client";

import { useEffect, useMemo, useState } from "react";
import AdminSidebar from "../../../../components/AdminSidebar";
import { engineers, readAssignmentOverrides, reservations } from "../../../../lib/admin-demo-data";
import { readCompletions, type CompletionMap } from "../../../../lib/completion-preview";
import styles from "./page.module.css";

const firstWeek = new Date(2026, 11, 1);
const dayLabel = new Intl.DateTimeFormat("ko-KR", { weekday: "short" });
const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const staffColors = ["#2479d2", "#e08a2d", "#23a67a", "#ad65c7"];

export default function AdminCalendarPreview() {
  const [weekOffset, setWeekOffset] = useState(0);
  const [view, setView] = useState<"week" | "month">("week");
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedDate, setSelectedDate] = useState("2026-12-04");
  const [staff, setStaff] = useState("전체 직원");
  const [assignments, setAssignments] = useState<Record<string, string>>({});
  const [completions, setCompletions] = useState<CompletionMap>({});

  useEffect(() => {
    const refresh = () => { setAssignments(readAssignmentOverrides()); setCompletions(readCompletions()); };
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => { window.removeEventListener("storage", refresh); window.removeEventListener("focus", refresh); };
  }, []);

  const days = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const date = new Date(firstWeek);
    date.setDate(firstWeek.getDate() + weekOffset * 7 + index);
    return date;
  }), [weekOffset]);
  const scheduled = reservations.filter((item) => {
    const assignee = assignments[item.id] ?? item.staff;
    return assignee && (staff === "전체 직원" || assignee === staff);
  });
  const waiting = reservations.filter((item) => !(assignments[item.id] ?? item.staff)).length;
  const range = `${days[0].getFullYear()}년 ${days[0].getMonth() + 1}월 ${days[0].getDate()}일 – ${days[6].getMonth() + 1}월 ${days[6].getDate()}일`;
  const month = new Date(2026, 11 + monthOffset, 1);
  const monthStart = new Date(month.getFullYear(), month.getMonth(), 1 - month.getDay());
  const monthDays = Array.from({ length: 42 }, (_, index) => new Date(monthStart.getFullYear(), monthStart.getMonth(), monthStart.getDate() + index));
  const visibleDates = view === "week" ? days.map(dateKey) : monthDays.filter((day) => day.getMonth() === month.getMonth()).map(dateKey);
  const selectedJobs = scheduled.filter((item) => item.date === selectedDate).sort((a, b) => a.time.localeCompare(b.time));

  return <main className={styles.page}>
    <AdminSidebar active="calendar" />
    <div className={styles.main}>
      <header className={styles.header}><div><span>OPERATIONS / CALENDAR</span><h1>직원 작업 캘린더</h1><p>직원별 배정 일정과 현장 정보를 한눈에 확인합니다.</p></div><a href="/admin/preview">작업 리스트에서 배정하기 ↗</a></header>
      <div className={styles.notice}>예시 예약 데이터와 이 브라우저에 저장된 배정 상태를 표시합니다. 실제 직원 일정과는 연결되지 않았습니다.</div>
      <section className={styles.toolbar} aria-label="캘린더 설정"><div className={styles.periodControls}><div className={styles.weekControls}><button type="button" onClick={() => view === "week" ? setWeekOffset((value) => value - 1) : setMonthOffset((value) => value - 1)} aria-label={view === "week" ? "이전 주" : "이전 달"}>‹</button><strong>{view === "week" ? range : `${month.getFullYear()}년 ${month.getMonth() + 1}월`}</strong><button type="button" onClick={() => view === "week" ? setWeekOffset((value) => value + 1) : setMonthOffset((value) => value + 1)} aria-label={view === "week" ? "다음 주" : "다음 달"}>›</button><button type="button" onClick={() => { setWeekOffset(0); setMonthOffset(0); setSelectedDate("2026-12-04"); }}>예시 일정</button></div><div className={styles.viewToggle} aria-label="캘린더 보기 방식"><button type="button" className={view === "week" ? styles.viewActive : ""} aria-pressed={view === "week"} onClick={() => setView("week")}>주간</button><button type="button" className={view === "month" ? styles.viewActive : ""} aria-pressed={view === "month"} onClick={() => setView("month")}>월간</button></div></div><label>직원 선택 <select value={staff} onChange={(event) => setStaff(event.target.value)}><option>전체 직원</option>{engineers.map((engineer) => <option key={engineer.name}>{engineer.name}</option>)}</select></label></section>
      <div className={styles.summary}><span>표시된 {view === "week" ? "주간" : "월간"} 일정 <strong>{scheduled.filter((item) => visibleDates.includes(item.date)).length}건</strong></span><span>배정 대기 <strong>{waiting}건</strong></span><a href="/admin/preview">예약 및 배정 관리 →</a></div>
      {view === "week" ? <section className={styles.calendar} aria-label="직원 주간 작업 일정">{days.map((day) => { const jobs = scheduled.filter((item) => item.date === dateKey(day)).sort((a, b) => a.time.localeCompare(b.time)); return <article key={dateKey(day)} className={styles.day}><div className={styles.dayHead}><span>{dayLabel.format(day)}</span><strong>{day.getDate()}</strong><small>{jobs.length}건</small></div><div className={styles.dayBody}>{jobs.length ? jobs.map((item) => <div className={styles.job} key={item.id}><div className={styles.jobTop}><time>{item.time}</time><span>{completions[item.id] || item.initialStatus === "시공 완료" ? "시공 완료" : item.initialStatus === "현장 시공중" ? "시공중" : "배정 완료"}</span></div><strong>{item.service}</strong><p>{item.customer} · {assignments[item.id] ?? item.staff}</p><small>{item.address}</small></div>) : <p className={styles.empty}>배정된 일정 없음</p>}</div></article>; })}</section> : <div className={styles.monthLayout}><div className={styles.monthLeft}><section className={styles.monthCalendar} aria-label="직원 월간 작업 일정"><div className={styles.weekdays}>{["일", "월", "화", "수", "목", "금", "토"].map((name) => <span key={name}>{name}</span>)}</div><div className={styles.monthGrid}>{monthDays.map((day) => { const key = dateKey(day); const jobs = scheduled.filter((item) => item.date === key); return <button type="button" key={key} className={`${styles.dateCell} ${day.getMonth() !== month.getMonth() ? styles.otherMonth : ""} ${selectedDate === key ? styles.selectedDate : ""}`} onClick={() => setSelectedDate(key)} aria-label={`${key}, 작업 ${jobs.length}건`} aria-pressed={selectedDate === key}><span>{day.getDate()}</span><span className={styles.dots}>{jobs.map((item) => { const assignee = assignments[item.id] ?? item.staff; const index = engineers.findIndex((engineer) => engineer.name === assignee); return <i key={item.id} style={{ backgroundColor: staffColors[index] ?? "#768c80" }} title={`${assignee}: ${item.service}`} />; })}</span></button>; })}</div></section><div className={styles.legend}>{engineers.filter((engineer) => staff === "전체 직원" || engineer.name === staff).map((engineer) => <span key={engineer.name}><i style={{ backgroundColor: staffColors[engineers.indexOf(engineer)] }} />{engineer.name}</span>)}</div></div><section className={styles.selectedPanel} aria-live="polite"><h2>{selectedDate.replaceAll("-", ". ")} 작업 일정 <small>{selectedJobs.length}건</small></h2>{selectedJobs.length ? <div className={styles.selectedJobs}>{selectedJobs.map((item) => <article key={item.id}><time>{item.time}</time><strong>{assignments[item.id] ?? item.staff}</strong><span>{item.service}</span><p>{item.address}</p></article>)}</div> : <p>이 날짜에 배정된 작업이 없습니다.</p>}</section></div>}
    </div>
  </main>;
}

