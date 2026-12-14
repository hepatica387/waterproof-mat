"use client";

import { useEffect, useMemo, useState } from "react";
import { readCompletions, type CompletionMap } from "../../../lib/completion-preview";
import AdminSidebar from "../../../components/AdminSidebar";
import { assignmentKey, engineers, readAssignmentOverrides, reservations, type Reservation, type ReservationStatus as Status } from "../../../lib/admin-demo-data";
import styles from "./page.module.css";

type Filter = "전체" | "배정대기" | "진행중" | "완료";
const money = (amount: number) => `${new Intl.NumberFormat("ko-KR").format(amount)}원`;

export default function AdminPreview() {
  const [completions, setCompletions] = useState<CompletionMap>({});
  const [assignments, setAssignments] = useState<Record<string, string>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState<Filter>("전체");
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const refresh = () => {
      setCompletions(readCompletions());
      setAssignments(readAssignmentOverrides());
    };
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => { window.removeEventListener("storage", refresh); window.removeEventListener("focus", refresh); };
  }, []);

  function statusOf(item: Reservation): Status {
    if (completions[item.id]) return "시공 완료";
    if (assignments[item.id] && item.initialStatus === "예약접수 (배정대기)") return "기사배정 완료";
    return item.initialStatus;
  }
  const filtered = useMemo(() => reservations.filter((item) => {
    const status = completions[item.id] ? "시공 완료" : assignments[item.id] && item.initialStatus === "예약접수 (배정대기)" ? "기사배정 완료" : item.initialStatus;
    const matchesFilter = filter === "전체" || filter === "배정대기" && status === "예약접수 (배정대기)" || filter === "진행중" && (status === "기사배정 완료" || status === "현장 시공중") || filter === "완료" && status === "시공 완료";
    const text = `${item.customer} ${item.service} ${item.address} ${item.id}`.toLowerCase();
    return matchesFilter && text.includes(query.trim().toLowerCase());
  }), [assignments, completions, filter, query]);
  const completedCount = reservations.filter((item) => statusOf(item) === "시공 완료").length;
  const waitingCount = reservations.filter((item) => statusOf(item) === "예약접수 (배정대기)").length;
  const total = reservations.reduce((sum, item) => sum + item.amount, 0);
  const revenue = [
    { label: "에어컨 분해청소", amount: 170000, color: "#2368de" },
    { label: "욕실/주방 나노코팅", amount: 460000, color: "#19b69e" },
    { label: "욕실 힐링 환풍기 교체", amount: 480000, color: "#2368de" },
    { label: "층간소음매트 맞춤시공", amount: 1190000, color: "#19b69e" },
  ];

  function assign(item: Reservation) {
    const staff = drafts[item.id] ?? assignments[item.id] ?? item.staff;
    if (!staff) { setMessage("배정할 직원을 먼저 선택해 주세요."); return; }
    const updated = { ...assignments, [item.id]: staff };
    window.localStorage.setItem(assignmentKey, JSON.stringify(updated));
    setAssignments(updated);
    setMessage(`${item.id} 예약을 ${staff} 직원에게 배정한 미리보기입니다. 실제 직원 화면에는 공유되지 않습니다.`);
  }

  return <main className={styles.page}>
    <AdminSidebar active="work-list" />
    <div className={styles.content}><header className={styles.header}><div><span>OPERATIONS / WORK LIST</span><h1>통합 예약 및 기사 배정 관리</h1><p>예약 접수부터 시공 완료까지 현황을 확인합니다.</p></div><div className={styles.headerActions}><a href="/admin/staff-links/preview">직원 주소 관리 ↗</a><a href="/staff/preview">직원 화면 보기 ↗</a></div></header><div className={styles.notice}>참고 화면의 예시 데이터입니다. 배정과 완료 상태는 이 브라우저에만 저장되며 실제 예약·직원 계정과 연결되지 않았습니다.</div>
      <section className={styles.metrics} aria-label="예약 현황 요약"><div><span>총 예약 접수 건수</span><strong>{reservations.length}<small>건</small></strong><p>+2건 오늘 신규 · 예시</p></div><div><span>기사 배정 대기</span><strong className={styles.orange}>{waitingCount}<small>건</small></strong><p>즉시 배정 필요</p></div><div><span>시공 완료 건수</span><strong className={styles.green}>{completedCount}<small>건</small></strong><p>고객 만족도 99.2% · 예시</p></div><div><span>누적 예약 매출액</span><strong className={styles.blue}>{money(total)}</strong><p>예약 견적 합계 · 예시</p></div></section>
      <section className={styles.panel}><div className={styles.panelHead}><div><h2>통합 예약 및 기사 배정 관리</h2><p>배정 대기 중인 예약을 선택해 전문 엔지니어를 배정할 수 있습니다.</p></div><div className={styles.controls}><div className={styles.filters}>{(["전체", "배정대기", "진행중", "완료"] as Filter[]).map((item) => <button type="button" key={item} className={filter === item ? styles.selectedFilter : ""} onClick={() => setFilter(item)}>{item}</button>)}</div><input aria-label="고객명, 서비스, 주소 검색" placeholder="고객명, 서비스, 주소 검색" value={query} onChange={(event) => setQuery(event.target.value)} /></div></div><div className={styles.tableWrap}><table><thead><tr><th>예약번호 / 일시</th><th>고객 정보</th><th>시공 서비스 및 옵션</th><th>견적금액</th><th>진행상태</th><th>담당 기사 배정</th></tr></thead><tbody>{filtered.map((item) => { const status = statusOf(item); const currentStaff = assignments[item.id] ?? item.staff; return <tr key={item.id}><td><strong>{item.id}</strong><small>{item.date} · {item.time}</small></td><td><strong>{item.customer} <span>{item.phone}</span></strong><small>{item.address}</small></td><td><strong className={styles.serviceName}>{item.service}</strong><small>{item.detail}</small></td><td><strong>{money(item.amount)}</strong></td><td><span className={`${styles.status} ${status === "시공 완료" ? styles.done : status === "예약접수 (배정대기)" ? styles.pending : status === "현장 시공중" ? styles.progress : styles.assigned}`}>● {status}</span></td><td><div className={styles.assignment}><select aria-label={`${item.id} 담당 기사`} value={drafts[item.id] ?? currentStaff} onChange={(event) => setDrafts((old) => ({ ...old, [item.id]: event.target.value }))}><option value="">기사 선택</option>{engineers.map((engineer) => <option key={engineer.name} value={engineer.name}>{engineer.name} ({engineer.role})</option>)}</select><button type="button" onClick={() => assign(item)}>{status === "예약접수 (배정대기)" ? "즉시 배정" : "재배정"}</button></div></td></tr>; })}</tbody></table>{filtered.length === 0 && <p className={styles.empty}>조건에 맞는 예약이 없습니다.</p>}</div></section>
      {message && <p className={styles.message} role="status">{message}</p>}
      <div className={styles.bottomGrid}><section className={styles.panel}><div className={styles.lowerHead}><h2>4대 시공 서비스별 매출 비중</h2><small>표시된 예시 예약 합산 기준</small></div><div className={styles.revenue}>{revenue.map((item) => <div key={item.label}><div><span>{item.label}</span><strong>{money(item.amount)} <small>({Math.round(item.amount / total * 100)}%)</small></strong></div><div className={styles.bar}><span style={{ width: `${item.amount / total * 100}%`, backgroundColor: item.color }} /></div></div>)}</div></section><section className={styles.panel}><div className={styles.lowerHead}><h2>직영 엔지니어 배정 현황</h2><small>가용 인력 3명 / 총 4명</small></div><div className={styles.engineers}>{engineers.map((engineer) => <div key={engineer.name}><div><strong>{engineer.name} {engineer.role === "에어컨/환풍기" ? "팀장" : "기사"}</strong><span className={engineer.available ? styles.available : styles.unavailable}>●</span></div><p>{engineer.role}</p><small>★ {engineer.rating} · 누적 {engineer.reviews}</small><b>오늘 배정<br /><strong>{reservations.filter((item) => (assignments[item.id] ?? item.staff) === engineer.name).length}건</strong></b></div>)}</div></section></div>
    </div>
  </main>;
}
