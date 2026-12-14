"use client";

import { useEffect, useMemo, useState } from "react";
import { readCompletions, type CompletionMap } from "../../../../lib/completion-preview";
import { readSettlements, saveSettlement, type SettlementMap } from "../../../../lib/settlement-preview";
import AdminSidebar from "../../../../components/AdminSidebar";
import styles from "./page.module.css";

type SettlementJob = { id: string; staffId: string; title: string; customer: string; workDate: string; initiallyComplete: boolean };
const staff = [
  { id: "staff-kim", name: "김민수", role: "팀장" },
  { id: "staff-lee", name: "이서준", role: "시공 담당" },
];
const jobs: SettlementJob[] = [
  { id: "WM-2401", staffId: "staff-kim", title: "에어컨 분해청소", customer: "이지은", workDate: "2026.12.04", initiallyComplete: true },
  { id: "WM-2402", staffId: "staff-kim", title: "욕실/주방 나노코팅", customer: "정우성", workDate: "2026.12.04", initiallyComplete: false },
  { id: "WM-2403", staffId: "staff-kim", title: "방수 매트 설치 상담", customer: "김하늘", workDate: "2026.12.04", initiallyComplete: false },
  { id: "WM-2501", staffId: "staff-lee", title: "방수 매트 설치", customer: "박지현", workDate: "2026.12.03", initiallyComplete: true },
];
const money = (value: number) => new Intl.NumberFormat("ko-KR").format(value);

export default function SettlementPreview() {
  const [selectedStaff, setSelectedStaff] = useState(staff[0].id);
  const [completions, setCompletions] = useState<CompletionMap>({});
  const [settlements, setSettlements] = useState<SettlementMap>({});
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");

  useEffect(() => {
    const refresh = () => { setCompletions(readCompletions()); setSettlements(readSettlements()); };
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => { window.removeEventListener("storage", refresh); window.removeEventListener("focus", refresh); };
  }, []);

  const completedJobs = useMemo(() => jobs.filter((job) => job.initiallyComplete || !!completions[job.id]), [completions]);
  const currentJobs = completedJobs.filter((job) => job.staffId === selectedStaff);
  const currentStaff = staff.find((person) => person.id === selectedStaff) ?? staff[0];
  const settledTotal = currentJobs.reduce((sum, job) => sum + (settlements[job.id]?.amount ?? 0), 0);
  const pendingCount = currentJobs.filter((job) => !settlements[job.id]).length;

  function settle(job: SettlementJob) {
    if (!completedJobs.some((item) => item.id === job.id) || settlements[job.id]) return;
    const amount = Number(amounts[job.id]);
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      setMessage(`${job.id}: 정산 금액을 1원 이상의 정수로 입력해 주세요.`);
      return;
    }
    setSettlements(saveSettlement(job.id, amount));
    setMessage(`${job.id} 작업을 미리보기에서 정산 완료로 표시했습니다. 실제 지급은 이루어지지 않았습니다.`);
  }

  return <main className={styles.page}>
    <AdminSidebar active="settlements" />
    <div className={styles.main}><header className={styles.header}><div><span>OPERATIONS / SETTLEMENTS</span><h1>직원 정산 관리</h1><p>시공 완료된 작업을 직원별로 확인하고 금액을 기록합니다.</p></div><a href="/admin/preview">작업 현황 보기 ↗</a></header>
      <div className={styles.notice}>예시 데이터입니다. 정산 완료 표시는 현재 브라우저에만 저장됩니다. 실제 지급·DB 저장·직원별 권한은 연결되지 않았습니다.</div>
      <div className={styles.layout}><section className={styles.staffPanel} aria-label="직원 선택"><div className={styles.panelIntro}><span>STAFF</span><h2>직원별 정산</h2></div>{staff.map((person) => { const completed = completedJobs.filter((job) => job.staffId === person.id); const pending = completed.filter((job) => !settlements[job.id]).length; return <button type="button" key={person.id} className={`${styles.staffCard} ${selectedStaff === person.id ? styles.selected : ""}`} onClick={() => { setSelectedStaff(person.id); setMessage(""); }} aria-pressed={selectedStaff === person.id}><span className={styles.avatar}>{person.name.slice(0, 1)}</span><span><strong>{person.name}</strong><small>{person.role} · 완료 {completed.length}건</small></span><b>{pending ? `정산 대기 ${pending}` : "정산 완료"}</b></button>; })}</section>
        <section className={styles.settlementPanel} aria-labelledby="settlement-title"><div className={styles.panelHead}><div><span>SETTLEMENT DETAILS</span><h2 id="settlement-title">{currentStaff.name} {currentStaff.role}</h2></div><small>시공 완료 작업만 표시</small></div><div className={styles.metrics}><div><span>완료 작업</span><strong>{currentJobs.length}<small>건</small></strong></div><div><span>정산 대기</span><strong>{pendingCount}<small>건</small></strong></div><div><span>정산 완료 금액</span><strong>{money(settledTotal)}<small>원</small></strong></div></div>{currentJobs.length ? <div className={styles.jobList}>{currentJobs.map((job) => { const record = settlements[job.id]; return <article key={job.id} className={styles.job}><div className={styles.jobTop}><span>{job.id} · {job.workDate}</span><b className={record ? styles.done : styles.pending}>{record ? "정산 완료" : "정산 대기"}</b></div><h3>{job.title}</h3><p>고객: {job.customer} · 담당: {currentStaff.name}</p>{record ? <div className={styles.settled}><strong>{money(record.amount)}원</strong><span>완료 기록: {new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(record.settledAt))}</span></div> : <div className={styles.entry}><label htmlFor={`amount-${job.id}`}>정산 금액</label><div><input id={`amount-${job.id}`} type="number" min="1" step="1" inputMode="numeric" placeholder="금액 입력" value={amounts[job.id] ?? ""} onChange={(event) => setAmounts((current) => ({ ...current, [job.id]: event.target.value }))} /><span>원</span><button type="button" onClick={() => settle(job)}>정산 완료</button></div></div>}</article>; })}</div> : <div className={styles.empty}>시공 완료된 작업이 없습니다. 직원이 작업을 완료하면 이곳에 나타납니다.</div>}{message && <p className={styles.message} role="status">{message}</p>}</section></div>
    </div>
  </main>;
}
