"use client";

import { useEffect, useState, type FormEvent } from "react";
import { generateStaffCode, readSiteClaims, readStaffLinks, saveStaffLinks, type SiteClaims, type StaffLink } from "../../../../lib/staff-link-preview";
import AdminSidebar from "../../../../components/AdminSidebar";
import styles from "./page.module.css";

const sampleSites = ["DEMO-01", "DEMO-02"];

export default function StaffLinksPreview() {
  const [links, setLinks] = useState<StaffLink[]>([]);
  const [claims, setClaims] = useState<SiteClaims>({});
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const refresh = () => { setLinks(readStaffLinks()); setClaims(readSiteClaims()); };
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => { window.removeEventListener("storage", refresh); window.removeEventListener("focus", refresh); };
  }, []);

  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = name.trim();
    const cleanRole = role.trim();
    if (!cleanName || !cleanRole) return;
    const next: StaffLink = { id: crypto.randomUUID(), name: cleanName, role: cleanRole, code: generateStaffCode(links), active: true, createdAt: new Date().toISOString() };
    const updated = [...links, next];
    saveStaffLinks(updated);
    setLinks(updated);
    setName(""); setRole("");
    setMessage(`${cleanName} 직원의 미리보기 주소를 생성했습니다. 다른 기기에서는 열리지 않습니다.`);
  }

  function updateLink(id: string, action: "regenerate" | "deactivate" | "activate") {
    const updated = links.map((link) => link.id === id ? {
      ...link, code: action === "regenerate" ? generateStaffCode(links) : link.code,
      active: action === "deactivate" ? false : true,
    } : link);
    saveStaffLinks(updated);
    setLinks(updated);
    setMessage(action === "regenerate" ? "새 미리보기 주소를 발급했습니다. 기존 주소는 더 이상 유효하지 않습니다." : action === "deactivate" ? "주소를 비활성화했습니다." : "주소를 다시 활성화했습니다.");
  }

  async function copyLink(link: StaffLink) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/staff/preview/${link.code}`);
      setMessage("미리보기 주소를 복사했습니다. 이 주소는 같은 브라우저의 예시 데이터에서만 작동합니다.");
    } catch {
      setMessage("주소 복사에 실패했습니다. 아래 주소를 직접 선택해 복사해 주세요.");
    }
  }

  return <main className={styles.page}>
    <AdminSidebar active="staff-links" />
    <div className={styles.main}><header className={styles.header}><span>STAFF ACCESS / PREVIEW</span><h1>직원 스케줄 주소 관리</h1><p>직원별 주소를 만들고, 전달 전 주소 상태와 현장 배정을 확인합니다.</p></header>
      <div className={styles.warning}><strong>미리보기 기능</strong><p>현재 관리자 로그인·DB가 없어 주소는 이 브라우저에만 저장됩니다. 다른 기기에 전달해도 직원 정보를 불러올 수 없습니다. 실제 서비스에서는 직원 로그인과 서버 권한 검사가 필요합니다.</p></div>
      <div className={styles.layout}><section className={styles.createPanel}><span className={styles.label}>CREATE STAFF LINK</span><h2>직원 주소 만들기</h2><form onSubmit={create}><label htmlFor="staff-name">직원 이름</label><input id="staff-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={40} required placeholder="예: 김민수" /><label htmlFor="staff-role">직책 / 팀</label><input id="staff-role" value={role} onChange={(event) => setRole(event.target.value)} maxLength={40} required placeholder="예: 시공 팀장" /><button type="submit">직원 주소 생성</button></form><p>실제 직원 계정 생성과 주소 발급은 관리자 API 연결 후 제공됩니다.</p></section>
        <section className={styles.listPanel}><div className={styles.listHead}><div><span className={styles.label}>STAFF LINKS</span><h2>생성된 직원 주소 <small>{links.length}명</small></h2></div><span>예시 현장 {sampleSites.length}건</span></div>{links.length ? <div className={styles.list}>{links.map((link) => { const claimed = Object.values(claims).filter((claim) => claim.staffId === link.id).length; return <article className={styles.staffCard} key={link.id}><div className={styles.staffTop}><div className={styles.avatar}>{link.name.slice(0, 1)}</div><div><h3>{link.name}</h3><p>{link.role} · 직원코드 {link.code} · 잡은 현장 {claimed}건</p></div><span className={link.active ? styles.activeBadge : styles.inactiveBadge}>{link.active ? "사용 중" : "비활성"}</span></div><label htmlFor={`link-${link.id}`}>직원 스케줄 주소</label><input id={`link-${link.id}`} readOnly value={`/staff/preview/${link.code}`} onFocus={(event) => event.target.select()} /><div className={styles.actions}><a href={`/staff/preview/${link.code}`} target="_blank" rel="noreferrer">화면 열기 ↗</a><button type="button" onClick={() => copyLink(link)} disabled={!link.active}>주소 복사</button><button type="button" onClick={() => updateLink(link.id, "regenerate")}>재발급</button><button type="button" onClick={() => updateLink(link.id, link.active ? "deactivate" : "activate")}>{link.active ? "비활성화" : "다시 활성화"}</button></div></article>; })}</div> : <div className={styles.empty}>아직 생성된 직원 주소가 없습니다.</div>}</section></div>{message && <p className={styles.message} role="status">{message}</p>}
    </div>
  </main>;
}
