"use client";

import { useEffect, useMemo, useState } from "react";
import styles from "./page.module.css";

type Job = { id: number; publicRef: string; customerName: string; phone: string; address: string;
  addressDetail: string | null; parkingAvailable: boolean; confirmedStart: string | null;
  status: string; services: string[] };
type Schedule = { name: string; position: string | null; jobs: Job[] };
type View = "scheduled" | "completed" | "calendar";
const dateOf = (value: string | null) => value?.slice(0, 10) ?? "";
const dateTime = (value: string | null) => value ? new Date(value).toLocaleString("ko-KR") : "일정 미정";
const status: Record<string, string> = { ASSIGNED: "일정 예약", IN_PROGRESS: "시공 중", COMPLETED: "처리 완료" };
const dayKey = (day: Date) => `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;

export default function StaffSchedule({ code }: { code: string }) {
  const [data, setData] = useState<Schedule | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<View>("scheduled");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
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
  const jobs = data?.jobs ?? [];
  const visible = jobs.filter((job) => view === "completed" ? job.status === "COMPLETED" : job.status !== "COMPLETED");
  const selected = visible.find((job) => job.id === selectedId) ?? visible[0];
  const days = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const start = new Date(first.getFullYear(), first.getMonth(), 1 - first.getDay());
    return Array.from({ length: 42 }, (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index));
  }, [month]);
  if (loading) return <main className={styles.messagePage}>직원 일정을 불러오는 중입니다.</main>;
  if (error || !data) return <main className={styles.messagePage}><div><h1>직원 일정을 열 수 없습니다</h1><p>{error || "직원 정보를 확인할 수 없습니다."}</p><a href="/">홈으로 돌아가기</a></div></main>;
  return <main className={styles.app}>
    <aside className={styles.sidebar}><a href="/" className={styles.brand}>W·M <small>STAFF</small></a><p>{data.name}<span>{data.position || "직원"}</span></p><nav aria-label="직원 메뉴"><button className={view === "scheduled" ? styles.active : ""} onClick={() => setView("scheduled")}>일정 예약</button><button className={view === "completed" ? styles.active : ""} onClick={() => setView("completed")}>처리 완료</button><button className={view === "calendar" ? styles.active : ""} onClick={() => setView("calendar")}>캘린더</button></nav></aside>
    <div className={styles.content}><header className={styles.header}><span>직원 워크스페이스</span><h1>{data.name}님의 작업 일정</h1><p>배정된 현장과 고객 연락처를 확인하세요.</p></header>
      {view === "calendar" ? <section className={styles.panel}><div className={styles.monthHead}><button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>‹</button><h2>{month.getFullYear()}년 {month.getMonth() + 1}월</h2><button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>›</button></div><div className={styles.calendar}>{["일","월","화","수","목","금","토"].map((day) => <strong key={day}>{day}</strong>)}{days.map((day) => { const count = jobs.filter((job) => dateOf(job.confirmedStart) === dayKey(day)).length; return <div className={day.getMonth() === month.getMonth() ? "" : styles.otherMonth} key={dayKey(day)}><span>{day.getDate()}</span>{count > 0 && <b>{count}건</b>}</div>; })}</div></section> : <div className={styles.columns}><section className={styles.panel}><h2>{view === "completed" ? "처리 완료" : "일정 예약"} <small>{visible.length}건</small></h2><div className={styles.jobList}>{visible.map((job) => <button key={job.id} className={selected?.id === job.id ? styles.selectedJob : ""} onClick={() => setSelectedId(job.id)}><time>{dateTime(job.confirmedStart)}</time><strong>{(job.services ?? []).join(", ") || "서비스 미지정"}</strong><span>{job.address}</span><small>{status[job.status] ?? job.status}</small></button>)}{visible.length === 0 && <p className={styles.empty}>{view === "completed" ? "완료된 작업이 없습니다." : "배정된 일정이 없습니다."}</p>}</div></section><section className={styles.panel}><h2>현장 정보</h2>{selected ? <div className={styles.detail}><p><b>일정</b>{dateTime(selected.confirmedStart)}</p><p><b>고객</b>{selected.customerName}</p><p><b>서비스</b>{(selected.services ?? []).join(", ") || "—"}</p><p><b>주소</b>{selected.address} {selected.addressDetail || ""}</p><p><b>주차</b>{selected.parkingAvailable ? "가능" : "불가"}</p><p><b>상태</b>{status[selected.status] ?? selected.status}</p><a href={`tel:${selected.phone.replace(/[^+\d]/g, "")}`}>고객에게 전화하기 · {selected.phone}</a></div> : <p className={styles.empty}>선택한 작업이 없습니다.</p>}</section></div>}
    </div>
    <nav className={styles.bottomNav} aria-label="직원 하단 메뉴"><button className={view === "scheduled" ? styles.active : ""} onClick={() => setView("scheduled")}>일정 예약</button><button className={view === "completed" ? styles.active : ""} onClick={() => setView("completed")}>처리 완료</button><button className={view === "calendar" ? styles.active : ""} onClick={() => setView("calendar")}>캘린더</button></nav>
  </main>;
}
