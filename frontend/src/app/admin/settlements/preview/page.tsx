"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminSidebar from "../../../../components/AdminSidebar";
import { adminApi, dateTime, won, type Page, type Settlement, type Staff } from "../../../../lib/admin-api";
import styles from "../../../../components/AdminData.module.css";

export default function SettlementsPage() {
  const [rows, setRows] = useState<Settlement[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [jobs, employees] = await Promise.allSettled([
        adminApi<Page<Settlement>>(`/settlements?page=${page}&size=20${filter ? `&staffId=${filter}` : ""}`),
        adminApi<Page<Staff>>("/staff?size=100"),
      ]);
      if (jobs.status === "fulfilled") { setRows(jobs.value.items ?? []); setTotalPages(jobs.value.totalPages ?? 0); }
      if (employees.status === "fulfilled") setStaff(employees.value.items ?? []);
      setError(jobs.status === "rejected" ? "정산 내역을 불러오지 못했습니다." : employees.status === "rejected" ? "직원 목록을 불러오지 못했습니다." : "");
    } finally { setLoading(false); }
  }, [filter, page]);
  useEffect(() => { void load(); }, [load]);
  async function settle(row: Settlement) {
    const input = window.prompt("정산 금액(원)을 입력해 주세요.");
    if (input === null) return;
    const amount = Number(input);
    if (!input.trim() || !Number.isFinite(amount) || amount < 0) { setError("정산 금액을 확인해 주세요."); return; }
    setBusy(true);
    try { await adminApi("/settlements", { method: "POST", body: JSON.stringify({ reservationId: row.reservationId, amount }) }); await load(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "정산하지 못했습니다."); }
    finally { setBusy(false); }
  }
  return <main className={styles.page}><AdminSidebar active="settlements" /><div className={styles.content}>
    <header className={styles.header}><div><h1>직원 정산 관리</h1><p>시공 완료된 작업을 직원별로 정산합니다.</p></div><Link href="/admin/preview">작업 목록 ↗</Link></header>
    {error && <p className={styles.error} role="alert">{error} <button onClick={() => void load()}>다시 시도</button></p>}
    <div className={styles.toolbar}><label>직원 선택 <select value={filter} onChange={(event) => { setFilter(event.target.value); setPage(0); }}><option value="">전체 직원</option>{staff.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label><button onClick={() => void load()}>새로고침</button></div>
    <section className={styles.panel}><div className={styles.scroll}><table className={styles.table}><thead><tr><th>예약 번호</th><th>고객</th><th>직원</th><th>작업 일정</th><th>정산 금액</th><th>상태</th></tr></thead><tbody>{rows.map((row) => <tr key={row.reservationId}><td>{row.publicRef}</td><td>{row.customerOrCompanyName}</td><td>{staff.find((person) => person.id === row.staffId)?.name ?? row.staffId}</td><td>{dateTime(row.confirmedStart)}</td><td>{won(row.amount)}</td><td>{row.settledAt ? `정산 완료 · ${dateTime(row.settledAt)}` : <button disabled={busy} onClick={() => void settle(row)}>정산하기</button>}</td></tr>)}</tbody></table></div>{loading ? <p className={styles.empty}>정산 내역을 불러오는 중입니다.</p> : !error && !rows.length && <p className={styles.empty}>정산할 완료 작업이 없습니다.</p>}</section>
    {totalPages > 1 && <div className={styles.pagination}><button disabled={page === 0} onClick={() => setPage(page - 1)}>이전</button><span>{page + 1} / {totalPages}</span><button disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)}>다음</button></div>}
  </div></main>;
}
