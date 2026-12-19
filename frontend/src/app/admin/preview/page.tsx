"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import AdminSidebar from "../../../components/AdminSidebar";
import { adminApi, won, type Dashboard, type Page, type Reservation, type Staff } from "../../../lib/admin-api";
import styles from "./page.module.css";

type Stage = "all" | "waiting" | "progress" | "completed";
type ReservationDetail = { reservation: Reservation & { contactEmail: string; addressDetail: string | null; parkingAvailable: boolean; inquiry: string | null } };
const filters: { value: Stage; label: string }[] = [
  { value: "all", label: "전체" },
  { value: "waiting", label: "배정대기" },
  { value: "progress", label: "진행중" },
  { value: "completed", label: "완료" },
];
const statusText: Record<string, string> = {
  REQUESTED: "예약접수 (배정대기)", APPROVED: "기사배정 대기",
  ASSIGNED: "기사배정 완료", IN_PROGRESS: "현장 시공중",
  COMPLETED: "시공 완료", REJECTED: "예약 거절", CANCELLED: "예약 취소",
};
const statusClass: Record<string, string> = {
  REQUESTED: "requested", APPROVED: "waiting", ASSIGNED: "assigned",
  IN_PROGRESS: "progress", COMPLETED: "completed", REJECTED: "closed", CANCELLED: "closed",
};
const formatDate = (value: string | null) => value ? value.replace("T", " ").slice(0, 16) : "일정 미정";
const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export default function AdminWorkList() {
  const [summary, setSummary] = useState<Dashboard | null>(null);
  const [rows, setRows] = useState<Reservation[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [draftStaff, setDraftStaff] = useState<Record<number, number>>({});
  const [stage, setStage] = useState<Stage>("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState<ReservationDetail | null>(null);
  const [detailError, setDetailError] = useState("");
  const [detailLoading, setDetailLoading] = useState(false);
  const [scheduling, setScheduling] = useState<Reservation | null>(null);
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("09:00");
  const [quotedAmountInput, setQuotedAmountInput] = useState("");
  const lastLoad = useRef("");

  const load = useCallback(async () => {
    setLoading(true);
    const query = new URLSearchParams({ page: String(page), size: "20" });
    if (stage !== "all") query.set("stage", stage);
    if (search) query.set("q", search);
    const [reservations, employees, dashboard] = await Promise.allSettled([
      adminApi<Page<Reservation>>(`/reservations?${query}`),
      adminApi<Page<Staff>>("/staff?size=100"),
      adminApi<Dashboard>("/reservations/dashboard"),
    ]);
    if (reservations.status === "fulfilled") {
      setRows(reservations.value.items ?? []);
      setTotalPages(reservations.value.totalPages ?? 0);
    }
    if (employees.status === "fulfilled") setStaff(employees.value.items ?? []);
    if (dashboard.status === "fulfilled") setSummary(dashboard.value);
    setError(reservations.status === "rejected" ? "예약 목록을 불러오지 못했습니다."
      : employees.status === "rejected" ? "직원 목록을 불러오지 못했습니다."
      : dashboard.status === "rejected" ? "예약 요약을 불러오지 못했습니다." : "");
    setLoading(false);
  }, [page, stage, search]);

  useEffect(() => {
    const key = `${page}|${stage}|${search}`;
    if (lastLoad.current === key) return;
    lastLoad.current = key;
    void load();
  }, [load, page, stage, search]);
  useEffect(() => {
    const timer = window.setTimeout(() => { setPage(0); setSearch(searchInput.trim()); }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!detail && !detailLoading && !detailError) return;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setDetail(null); setDetailError(""); setDetailLoading(false); }
    };
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [detail, detailLoading, detailError]);

  async function openDetail(id: number) {
    setDetail(null);
    setDetailError("");
    setDetailLoading(true);
    try { setDetail(await adminApi<ReservationDetail>(`/reservations/${id}`)); }
    catch { setDetailError("예약 상세 정보를 불러오지 못했습니다."); }
    finally { setDetailLoading(false); }
  }

  async function process(row: Reservation) {
    const staffId = draftStaff[row.id] ?? row.assignedStaffId;
    if (row.status === "REQUESTED") {
      setScheduling(row);
      setSelectedDate("");
      setSelectedTime("09:00");
      setQuotedAmountInput("");
      setCalendarMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
      return;
    }
    setError("");
    setBusyId(row.id);
    try {
      if (staffId && (row.status === "APPROVED" || row.status === "ASSIGNED")) {
        await adminApi(`/reservations/${row.id}/assignment`, {
          method: "PUT", body: JSON.stringify({ version: row.version, staffId }),
        });
      }
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "예약을 처리하지 못했습니다.");
    } finally { setBusyId(null); }
  }

  async function confirmSchedule() {
    if (!scheduling || !selectedDate) return;
    const staffId = draftStaff[scheduling.id] ?? scheduling.assignedStaffId;
    const quotedAmount = quotedAmountInput.trim() === "" ? null : Number(quotedAmountInput);
    if (quotedAmount !== null && (!Number.isFinite(quotedAmount) || quotedAmount < 0)) {
      setError("견적 금액을 확인해 주세요."); return;
    }
    setError("");
    setBusyId(scheduling.id);
    try {
      const approved = await adminApi<Reservation>(`/reservations/${scheduling.id}/approve`, {
        method: "POST", body: JSON.stringify({ version: scheduling.version, confirmedStart: `${selectedDate}T${selectedTime}:00`, quotedAmount }),
      });
      if (staffId) await adminApi(`/reservations/${scheduling.id}/assignment`, {
        method: "PUT", body: JSON.stringify({ version: approved.version, staffId }),
      });
      setScheduling(null);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "예약을 배정하지 못했습니다.");
    } finally { setBusyId(null); }
  }

  const firstDay = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1).getDay();
  const daysInMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate();

  return <main className={styles.page}><AdminSidebar active="work-list" /><div className={styles.content}>
    <section className={styles.metrics} aria-label="예약 현황">
      <div><span>총 예약 접수 건수</span><strong>{summary?.totalReservations ?? "—"}건</strong></div>
      <div><span>기사 배정 대기</span><strong>{summary?.assignmentWaiting ?? "—"}건</strong></div>
      <div><span>시공 완료 건수</span><strong>{summary?.completed ?? "—"}건</strong></div>
      <div><span>누적 예약 견적액</span><strong>{won(summary?.activeQuotedAmount)}</strong></div>
    </section>
    <section className={styles.panel}>
      <div className={styles.panelHead}><div><h1>통합 예약 및 기사 배정 관리</h1><p>배정 대기 중인 예약을 선택하여 전문 엔지니어를 즉시 배정할 수 있습니다.</p></div><div className={styles.controls}><div className={styles.filters} aria-label="예약 상태 필터">{filters.map((filter) => <button key={filter.value} type="button" className={stage === filter.value ? styles.selectedFilter : ""} aria-pressed={stage === filter.value} onClick={() => { setStage(filter.value); setPage(0); }}>{filter.label}</button>)}</div><label className={styles.search}><span aria-hidden="true">⌕</span><input aria-label="고객명, 서비스, 주소 검색" placeholder="고객명, 서비스, 주소 검색" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} /></label></div></div>
      {error && <div className={styles.error} role="alert">{error}<button type="button" onClick={() => void load()}>다시 시도</button></div>}
      <div className={styles.tableWrap}><table><colgroup><col className={styles.refColumn} /><col className={styles.customerColumn} /><col className={styles.serviceColumn} /><col className={styles.amountColumn} /><col className={styles.statusColumn} /><col className={styles.staffColumn} /></colgroup><thead><tr><th>예약번호 / 일시</th><th>고객 정보</th><th>시공 서비스 및 옵션</th><th>견적금액</th><th>진행상태</th><th>담당 기사 배정</th></tr></thead><tbody>{rows.map((row) => {
        const staffId = draftStaff[row.id] ?? row.assignedStaffId ?? 0;
        const assignable = row.status === "REQUESTED" || row.status === "APPROVED" || row.status === "ASSIGNED";
        return <tr key={row.id}><td><button type="button" className={styles.detailTrigger} onClick={() => void openDetail(row.id)}><strong>{row.publicRef}</strong><small>예약 정보 보기</small></button></td><td><strong>{row.customerOrCompanyName}</strong><small>{formatDate(row.confirmedStart ?? row.createdAt)}</small></td><td><strong className={styles.serviceName}>{row.services?.[0] ?? "서비스 미지정"}</strong>{(row.services?.length ?? 0) > 1 && <small>외 {row.services.length - 1}건</small>}</td><td><b>{won(row.quotedAmount)}</b></td><td><span className={`${styles.status} ${styles[statusClass[row.status] ?? "closed"]}`}><i />{statusText[row.status] ?? row.status}</span></td><td><div className={styles.assignment}>{assignable ? <><select aria-label={`${row.publicRef} 담당 직원`} value={staffId} disabled={busyId === row.id || staff.length === 0} onChange={(event) => setDraftStaff((current) => ({ ...current, [row.id]: Number(event.target.value) }))}><option value={0}>직원 선택</option>{staff.filter((person) => person.status === "ACTIVE").map((person) => <option value={person.id} key={person.id}>{person.name} {person.position ? `(${person.position})` : ""}</option>)}</select><button type="button" className={row.status === "REQUESTED" ? styles.primaryAction : ""} disabled={busyId !== null || (row.status !== "REQUESTED" && (!staffId || staffId === row.assignedStaffId))} onClick={() => void process(row)}>{busyId === row.id ? "처리 중…" : row.status === "REQUESTED" ? staffId ? "즉시 배정" : "예약 수락" : row.assignedStaffId ? "재배정" : "배정"}</button></> : <span className={styles.assignedName}>{staff.find((person) => person.id === row.assignedStaffId)?.name ?? "—"}</span>}</div></td></tr>;
      })}</tbody></table>{loading && <p className={styles.empty}>예약 목록을 불러오는 중입니다.</p>}{!loading && !error && rows.length === 0 && <p className={styles.empty}>해당하는 예약이 없습니다.</p>}</div>
    </section>
    {totalPages > 1 && <div className={styles.pagination}><button disabled={page === 0} onClick={() => setPage(page - 1)}>이전</button><span>{page + 1} / {totalPages}</span><button disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)}>다음</button></div>}
    {scheduling && <div className={styles.calendarBackdrop} onMouseDown={() => busyId === null && setScheduling(null)}><section className={styles.calendarDialog} role="dialog" aria-modal="true" aria-label="작업 날짜 선택" onMouseDown={(event) => event.stopPropagation()}><div className={styles.calendarDialogHead}><div><small>{scheduling.publicRef} · {scheduling.customerOrCompanyName}</small><h2>작업 날짜 선택</h2></div><button type="button" aria-label="닫기" onClick={() => setScheduling(null)} disabled={busyId !== null}>×</button></div><p className={styles.calendarHelp}>{staff.find((person) => person.id === (draftStaff[scheduling.id] ?? scheduling.assignedStaffId))?.name ?? "담당 직원 미선택"}의 작업 일정에 표시할 날짜와 시간을 선택하세요.</p><div className={styles.monthNav}><button type="button" aria-label="이전 달" onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1))}>‹</button><strong>{calendarMonth.getFullYear()}년 {calendarMonth.getMonth() + 1}월</strong><button type="button" aria-label="다음 달" onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1))}>›</button></div><div className={styles.calendarGrid}>{["일", "월", "화", "수", "목", "금", "토"].map((day) => <span className={styles.weekday} key={day}>{day}</span>)}{Array.from({ length: firstDay }, (_, index) => <span key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const date = dateKey(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), index + 1)); return <button key={date} type="button" className={selectedDate === date ? styles.selectedDay : ""} aria-pressed={selectedDate === date} onClick={() => setSelectedDate(date)}>{index + 1}</button>; })}</div><div className={styles.scheduleFields}><label>선택 날짜<input type="text" value={selectedDate || "날짜를 선택하세요"} readOnly /></label><label>작업 시작 시간<input type="time" value={selectedTime} onChange={(event) => setSelectedTime(event.target.value)} /></label><label>견적 금액 (선택)<input type="number" min="0" step="1" value={quotedAmountInput} onChange={(event) => setQuotedAmountInput(event.target.value)} placeholder="미정" /></label></div>{error && <p className={styles.scheduleError} role="alert">{error}</p>}<div className={styles.scheduleActions}><button type="button" onClick={() => setScheduling(null)} disabled={busyId !== null}>취소</button><button type="button" onClick={() => void confirmSchedule()} disabled={!selectedDate || !selectedTime || busyId !== null}>{busyId !== null ? "배정 중…" : (draftStaff[scheduling.id] ?? scheduling.assignedStaffId) ? "선택 날짜에 배정" : "예약 수락"}</button></div></section></div>}
    {(detail || detailLoading || detailError) && <div className={styles.backdrop} onMouseDown={() => { setDetail(null); setDetailError(""); setDetailLoading(false); }}><section className={styles.detailPanel} role="dialog" aria-modal="true" aria-label="예약 상세 정보" onMouseDown={(event) => event.stopPropagation()}><div className={styles.detailHead}><div><small>예약 상세 정보</small><h2>{detail?.reservation.publicRef ?? "예약 정보"}</h2></div><button type="button" onClick={() => { setDetail(null); setDetailError(""); setDetailLoading(false); }} aria-label="닫기">×</button></div>{detailLoading && <p>불러오는 중입니다.</p>}{detailError && <p role="alert">{detailError}</p>}{detail && <dl className={styles.detailGrid}><div><dt>성함 / 업체명</dt><dd>{detail.reservation.customerOrCompanyName}</dd></div><div><dt>연락처</dt><dd><a href={`tel:${detail.reservation.contactPhone}`}>{detail.reservation.contactPhone}</a></dd></div><div><dt>이메일</dt><dd>{detail.reservation.contactEmail}</dd></div><div><dt>주소</dt><dd>{detail.reservation.address} {detail.reservation.addressDetail}</dd></div><div><dt>예약 접수</dt><dd>{formatDate(detail.reservation.createdAt)}</dd></div><div><dt>확정 일정</dt><dd>{formatDate(detail.reservation.confirmedStart)}</dd></div><div><dt>신청 서비스</dt><dd>{detail.reservation.services.length ? detail.reservation.services.join(", ") : "—"}</dd></div><div><dt>주차 여부</dt><dd>{detail.reservation.parkingAvailable ? "가능" : "불가"}</dd></div><div><dt>문의 내용</dt><dd>{detail.reservation.inquiry || "—"}</dd></div><div><dt>견적 금액</dt><dd>{won(detail.reservation.quotedAmount)}</dd></div><div><dt>진행 상태</dt><dd>{statusText[detail.reservation.status] ?? detail.reservation.status}</dd></div><div><dt>담당 직원</dt><dd>{staff.find((person) => person.id === detail.reservation.assignedStaffId)?.name ?? "미배정"}</dd></div></dl>}</section></div>}
  </div></main>;
}
