"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import NavigationIcon from "../../../../components/NavigationIcon";
import navStyles from "../../../../components/AdminSidebar.module.css";
import WorkEvidence, { type StaffJob } from "./WorkEvidence";
import styles from "./page.module.css";

type Job = StaffJob;
type Schedule = { name: string; position: string | null; jobs: StaffJob[] };
type View = "scheduled" | "completed" | "calendar";
const dateOf = (value: string | null) => value?.slice(0, 10) ?? "";
const dateTime = (value: string | null) => value ? value.replace("T", " ").slice(0, 16) : "일정 미정";
const status: Record<string, string> = { ASSIGNED: "배정 완료", IN_PROGRESS: "시공 중", COMPLETED: "처리 완료" };
const statusColor: Record<string, string> = { ASSIGNED: "#0068b0", IN_PROGRESS: "#18a8e0", COMPLETED: "#082850" };
const dayKey = (day: Date) => `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
const weekday = new Intl.DateTimeFormat("ko-KR", { weekday: "short" });

export default function StaffSchedule({ code }: { code: string }) {
  const [data, setData] = useState<Schedule | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<View>("scheduled");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [calendarView, setCalendarView] = useState<"week" | "month">("week");
  const [weekStart, setWeekStart] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
  });
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [openDate, setOpenDate] = useState<string | null>(null);
  const [openJobId, setOpenJobId] = useState<number | null>(null);
  const [todayKey, setTodayKey] = useState(() => dayKey(new Date()));
  useEffect(() => {
    const timer = window.setInterval(() => setTodayKey(dayKey(new Date())), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    fetch(`/api/staff/schedule/${encodeURIComponent(code)}`, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(response.status === 404 ? "사용할 수 없는 직원 주소입니다." : "일정을 불러오지 못했습니다.");
        const result: Schedule = await response.json();
        if (active) { setData(result); setSelectedId(result.jobs[0]?.id ?? null); }
      })
      .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : "일정을 불러오지 못했습니다."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [code]);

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

  const jobs = data?.jobs ?? [];
  const visible = jobs.filter((job) => view === "completed" ? job.status === "COMPLETED" : job.status !== "COMPLETED");
  const selected = visible.find((job) => job.id === selectedId) ?? visible[0];
  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, index) =>
    new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + index)), [weekStart]);
  const monthDays = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const start = new Date(first.getFullYear(), first.getMonth(), first.getDate() - first.getDay());
    return Array.from({ length: 42 }, (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index));
  }, [month]);
  const jobsOn = (date: string) => jobs.filter((job) => dateOf(job.confirmedStart) === date)
    .sort((a, b) => (a.confirmedStart ?? "").localeCompare(b.confirmedStart ?? ""));
  const modalJobs = openDate ? jobsOn(openDate) : [];
  const modalJob = modalJobs.find((job) => job.id === openJobId) ?? modalJobs[0];
  const serviceOf = (job: Job) => (job.services ?? []).join(", ") || "서비스 미지정";
  const range = `${weekDays[0].getFullYear()}년 ${weekDays[0].getMonth() + 1}월 ${weekDays[0].getDate()}일 – ${weekDays[6].getMonth() + 1}월 ${weekDays[6].getDate()}일`;

  function move(direction: number) {
    if (calendarView === "week") setWeekStart(new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + direction * 7));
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
  function completed(updated: Job) {
    setData((current) => current ? { ...current, jobs: current.jobs.map((job) => job.id === updated.id ? updated : job) } : current);
    setSelectedId(updated.id);
    setView("completed");
  }

  if (loading) return <main className={styles.messagePage}>직원 일정을 불러오는 중입니다.</main>;
  if (error || !data) return <main className={styles.messagePage}><div><h1>직원 일정을 열 수 없습니다</h1><p>{error || "직원 정보를 확인할 수 없습니다."}</p><a href="/">홈으로 돌아가기</a></div></main>;

  return <main className={styles.app}>
    <aside className={styles.sidebar}><a href="/" className={styles.brand} aria-label="365홈케어 홈"><Image src="/365-homecare-logo.png" alt="365홈케어 Home Care" width={172} height={57} /><small>STAFF</small></a><p>{data.name}<span>{data.position || "직원"}</span></p><nav aria-label="직원 메뉴"><button className={view === "scheduled" ? styles.active : ""} onClick={() => setView("scheduled")}>작업 현황</button><button className={view === "completed" ? styles.active : ""} onClick={() => setView("completed")}>처리 완료</button><button className={view === "calendar" ? styles.active : ""} onClick={() => setView("calendar")}>캘린더</button></nav></aside>
    <div className={styles.content}><header className={styles.header}><span>직원 워크스페이스</span><h1>{data.name}님의 작업 일정</h1><p>배정된 현장과 고객 연락처를 확인하세요.</p></header>
      {view === "calendar" ? <div className={styles.calendarView}>
        <section className={styles.calendarToolbar} aria-label="캘린더 설정"><div className={styles.calendarPeriod}><button type="button" onClick={() => move(-1)} aria-label={calendarView === "week" ? "이전 주" : "이전 달"}>‹</button><strong>{calendarView === "week" ? range : `${month.getFullYear()}년 ${month.getMonth() + 1}월`}</strong><button type="button" onClick={() => move(1)} aria-label={calendarView === "week" ? "다음 주" : "다음 달"}>›</button><button type="button" onClick={today}>오늘</button></div><div className={styles.calendarToggle}><button type="button" className={calendarView === "week" ? styles.calendarActive : ""} aria-pressed={calendarView === "week"} onClick={() => setCalendarView("week")}>주간</button><button type="button" className={calendarView === "month" ? styles.calendarActive : ""} aria-pressed={calendarView === "month"} onClick={() => setCalendarView("month")}>월간</button></div></section>
        <div className={styles.calendarSummary}>표시된 {calendarView === "week" ? "주간" : "월간"} 일정 <strong>{jobs.filter((job) => job.confirmedStart && (calendarView === "week" ? weekDays.some((day) => dateOf(job.confirmedStart) === dayKey(day)) : dateOf(job.confirmedStart).slice(0, 7) === dayKey(month).slice(0, 7))).length}건</strong></div>
        {calendarView === "week" ? <section className={styles.weekGrid} aria-label="주간 작업 일정">{weekDays.map((day) => { const key = dayKey(day); const dayJobs = jobsOn(key); return <article key={key} className={`${styles.weekDay} ${key === todayKey ? styles.todayDay : ""}`}><div className={styles.weekDayHead}><span>{weekday.format(day)}</span><strong>{day.getDate()}</strong>{key === todayKey && <em>오늘</em>}<small>{dayJobs.length}건</small></div><div className={styles.weekDayBody}>{dayJobs.length ? dayJobs.map((job) => <button type="button" key={job.id} className={styles.calendarJob} onClick={() => openSchedule(key, job.id)}><time>{dateTime(job.confirmedStart).slice(11)}</time><strong>{serviceOf(job)}</strong><span>{job.customerName}</span><small>{status[job.status] ?? job.status}</small></button>) : <p>배정된 일정 없음</p>}</div></article>; })}</section> : <><section className={styles.monthCalendar} aria-label="월간 작업 일정"><div className={styles.weekdays}>{["일", "월", "화", "수", "목", "금", "토"].map((name) => <span key={name}>{name}</span>)}</div><div className={styles.monthGrid}>{monthDays.map((day) => { const key = dayKey(day); const dayJobs = jobsOn(key); return <button type="button" key={key} className={`${styles.dateCell} ${day.getMonth() !== month.getMonth() ? styles.otherMonth : ""} ${key === todayKey ? styles.todayCell : ""}`} onClick={() => openSchedule(key)} aria-label={`${key}, 작업 ${dayJobs.length}건, 상세 보기`}><span>{day.getDate()}</span><span className={styles.dots}>{dayJobs.map((job) => <i key={job.id} style={{ backgroundColor: statusColor[job.status] ?? "#0068b0" }} title={serviceOf(job)} />)}</span></button>; })}</div></section><div className={styles.legend}><span><i style={{ backgroundColor: statusColor.ASSIGNED }} />배정 완료</span><span><i style={{ backgroundColor: statusColor.IN_PROGRESS }} />시공 중</span><span><i style={{ backgroundColor: statusColor.COMPLETED }} />처리 완료</span></div></>}
      </div> : <div className={styles.columns}><section className={styles.panel}><h2>{view === "completed" ? "처리 완료" : "작업 현황"} <small>{visible.length}건</small></h2><div className={styles.jobList}>{visible.map((job) => <button key={job.id} className={selected?.id === job.id ? styles.selectedJob : ""} onClick={() => setSelectedId(job.id)}><time>{dateTime(job.confirmedStart)}</time><strong>{serviceOf(job)}</strong><span>{job.address}</span><small>{status[job.status] ?? job.status}</small></button>)}{visible.length === 0 && <p className={styles.empty}>{view === "completed" ? "완료된 작업이 없습니다." : "배정된 일정이 없습니다."}</p>}</div></section><section className={styles.panel}><h2>현장 정보</h2>{selected ? <div className={styles.detail}><p><b>일정</b>{dateTime(selected.confirmedStart)}</p><p><b>고객</b>{selected.customerName}</p><p><b>서비스</b>{serviceOf(selected)}</p><p><b>주소</b>{selected.address} {selected.addressDetail || ""}</p><p><b>주차</b>{selected.parkingAvailable ? "가능" : "불가"}</p><p><b>상태</b>{status[selected.status] ?? selected.status}</p><a href={`tel:${selected.phone.replace(/[^+\d]/g, "")}`}>고객에게 전화하기 · {selected.phone}</a><WorkEvidence job={selected} code={code} onCompleted={completed} /></div> : <p className={styles.empty}>선택한 작업이 없습니다.</p>}</section></div>}
    </div>
    <nav className={`${navStyles.bottomNav} ${styles.staffBottomNav}`} aria-label="직원 하단 메뉴"><button type="button" className={view === "calendar" ? navStyles.bottomActive : navStyles.bottomLink} aria-current={view === "calendar" ? "page" : undefined} onClick={() => setView("calendar")}><NavigationIcon name="calendar" /><span>캘린더</span></button><button type="button" className={view === "scheduled" ? navStyles.bottomActive : navStyles.bottomLink} aria-current={view === "scheduled" ? "page" : undefined} onClick={() => setView("scheduled")}><NavigationIcon name="work-list" /><span>작업 현황</span></button><button type="button" className={view === "completed" ? navStyles.bottomActive : navStyles.bottomLink} aria-current={view === "completed" ? "page" : undefined} onClick={() => setView("completed")}><NavigationIcon name="completed" /><span>처리 완료</span></button></nav>
    {openDate && <div className={styles.modalBackdrop} onMouseDown={() => setOpenDate(null)}><section className={styles.modal} role="dialog" aria-modal="true" aria-label={`${openDate} 작업 상세`} onMouseDown={(event) => event.stopPropagation()}><div className={styles.modalHead}><div><small>내 작업 일정</small><h2>{openDate.replaceAll("-", ". ")} <span>{modalJobs.length}건</span></h2></div><button type="button" autoFocus aria-label="닫기" onClick={() => setOpenDate(null)}>×</button></div>{modalJobs.length ? <div className={styles.modalBody}><div className={styles.modalList}>{modalJobs.map((job) => <button type="button" key={job.id} className={modalJob?.id === job.id ? styles.modalSelected : ""} onClick={() => setOpenJobId(job.id)}><time>{dateTime(job.confirmedStart).slice(11)}</time><strong>{serviceOf(job)}</strong><span>{job.customerName}</span></button>)}</div>{modalJob && <div className={styles.modalDetail}><h3>{serviceOf(modalJob)}</h3><dl><div><dt>작업 시간</dt><dd>{dateTime(modalJob.confirmedStart)}</dd></div><div><dt>고객</dt><dd>{modalJob.customerName}</dd></div><div><dt>현장 주소</dt><dd>{modalJob.address} {modalJob.addressDetail || ""}</dd></div><div><dt>주차</dt><dd>{modalJob.parkingAvailable ? "가능" : "불가"}</dd></div><div><dt>진행 상태</dt><dd>{status[modalJob.status] ?? modalJob.status}</dd></div></dl><a href={`tel:${modalJob.phone.replace(/[^+\d]/g, "")}`}>고객에게 전화하기 · {modalJob.phone}</a></div>}</div> : <p className={styles.modalEmpty}>이 날짜에 배정된 작업이 없습니다.</p>}</section></div>}
  </main>;
}
