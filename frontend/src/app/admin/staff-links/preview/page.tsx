"use client";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import AdminSidebar from "../../../../components/AdminSidebar";
import { adminApi, type Page, type Staff } from "../../../../lib/admin-api";
import styles from "../../../../components/AdminData.module.css";

export default function StaffManagementPage() {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const initialLoadStarted = useRef(false);
  const load = useCallback(async () => {
    setLoading(true);
    try { const result = await adminApi<Page<Staff>>("/staff?size=100"); setStaff(result.items ?? []); setError(""); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "직원 목록을 가져오지 못했습니다."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    if (initialLoadStarted.current) return;
    initialLoadStarted.current = true;
    void load();
  }, [load]);
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true); setMessage("");
    try {
      await adminApi("/staff", { method: "POST", body: JSON.stringify(Object.fromEntries(data.entries())) });
      form.reset(); await load(); setMessage("직원 주소를 생성하고 DB에 저장했습니다.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "직원을 생성하지 못했습니다."); }
    finally { setBusy(false); }
  }
  async function change(id: number, path: string, method: string, body?: object) {
    setBusy(true); setMessage("");
    try { await adminApi(`/staff/${id}${path}`, { method, body: body ? JSON.stringify(body) : undefined }); await load(); setMessage("변경 사항을 저장했습니다."); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "변경하지 못했습니다."); }
    finally { setBusy(false); }
  }
  async function copyAddress(code: string) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/staff/preview/${code}`);
      setError("");
      setMessage("직원 주소를 복사했습니다.");
    } catch {
      setError("주소를 복사하지 못했습니다. 주소를 길게 눌러 직접 복사해 주세요.");
    }
  }
  return <main className={styles.page}><AdminSidebar active="staff-links" /><div className={styles.content}>
    <header className={styles.header}><div><h1>직원 스케줄 주소</h1><p>직원 정보를 입력하면 개인별 주소가 생성됩니다.</p></div></header>
    {error && <p className={styles.error} role="alert">{error} <button onClick={() => void load()}>다시 시도</button></p>}
    {message && <p role="status">{message}</p>}
    <section className={styles.panel}><h2>직원 주소 생성</h2><form className={styles.form} onSubmit={create}><label>이름<input name="name" required maxLength={80} /></label><label>연락처<input name="phone" type="tel" required maxLength={30} /></label><label>직급<input name="position" required maxLength={80} /></label><button type="submit" disabled={busy}>직원 주소 생성</button></form></section>
    <section className={styles.panel}><h2>직원 목록</h2><div className={styles.cards}>{staff.map((person) => <article className={styles.card} key={person.id}><h3>{person.name}</h3><p>{person.position || "직급 미등록"} · {person.status === "ACTIVE" ? "활성" : "비활성"}</p><p>연락처: {person.phone || "미등록"}</p><p>스케줄 주소: {person.linkActive && person.employeeCode ? <a href={`/staff/preview/${person.employeeCode}`}>{`/staff/preview/${person.employeeCode}`}</a> : "미발급"}</p><div className={styles.toolbar}>{person.linkActive && person.employeeCode && <button type="button" onClick={() => void copyAddress(person.employeeCode!)}>주소 복사</button>}<button type="button" disabled={busy || person.status !== "ACTIVE"} onClick={() => void change(person.id, "/schedule-link", "POST")}>{person.linkActive ? "주소 재발급" : "주소 발급"}</button>{person.linkActive && <button type="button" disabled={busy} onClick={() => void change(person.id, "/schedule-link", "DELETE")}>주소 폐기</button>}<button type="button" disabled={busy} onClick={() => void change(person.id, "/status", "PATCH", { status: person.status === "ACTIVE" ? "DISABLED" : "ACTIVE" })}>{person.status === "ACTIVE" ? "계정 비활성화" : "계정 활성화"}</button></div></article>)}</div>{loading ? <p className={styles.empty}>직원 목록을 불러오는 중입니다.</p> : !error && !staff.length && <p className={styles.empty}>등록된 직원이 없습니다. 위에서 직원 주소를 생성해 주세요.</p>}</section>
  </div></main>;
}
