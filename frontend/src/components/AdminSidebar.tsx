import styles from "./AdminSidebar.module.css";
import AdminLogoutButton from "./AdminLogoutButton";
import Link from "next/link";

type Section = "work-list" | "calendar" | "settlements" | "staff-links";
const links: { id: Section; label: string; href: string }[] = [
  { id: "calendar", label: "캘린더", href: "/admin/calendar/preview" },
  { id: "work-list", label: "작업 리스트", href: "/admin/preview" },
  { id: "settlements", label: "정산하기", href: "/admin/settlements/preview" },
  { id: "staff-links", label: "직원 스케줄 주소", href: "/admin/staff-links/preview" },
];

function Icon({ id }: { id: Section }) {
  const props = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
  if (id === "calendar") return <svg {...props}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4M17 3v4M3 10h18M8 14h3v3H8z" /></svg>;
  if (id === "work-list") return <svg {...props}><path d="M9 6h12M9 12h12M9 18h12M3 6l1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17" /></svg>;
  if (id === "settlements") return <svg {...props}><rect x="3" y="6" width="18" height="15" rx="2" /><path d="M3 10h18M7 6V4h12" /><circle cx="16" cy="15.5" r="1.5" /></svg>;
  return <svg {...props}><circle cx="12" cy="8" r="3" /><path d="M5 21v-2a7 7 0 0 1 14 0v2M19 4h3M20.5 2.5v3" /></svg>;
}

export default function AdminSidebar({ active }: { active: Section }) {
  return <>
    <aside className={styles.sidebar}>
      <a href="/" className={styles.brand}>W·M <span>ADMIN</span></a>
      <nav aria-label="관리자 메뉴" className={styles.nav}>
        <p>관리자 워크스페이스</p>
        {links.map((link) => <Link key={link.id} href={link.href} className={active === link.id ? styles.active : styles.link} aria-current={active === link.id ? "page" : undefined}><Icon id={link.id} />{link.label}</Link>)}
      </nav>
      <div className={styles.footer}><strong>관리자 계정</strong><span>예약 및 직원 데이터</span><AdminLogoutButton className={styles.logout} /></div>
    </aside>
    <nav className={styles.bottomNav} aria-label="관리자 하단 메뉴">
      {links.filter((link) => link.id !== "staff-links").map((link) => <Link key={link.id} href={link.href} className={active === link.id ? styles.bottomActive : styles.bottomLink} aria-current={active === link.id ? "page" : undefined}><Icon id={link.id} /><span>{link.label}</span></Link>)}
    </nav>
    <AdminLogoutButton className={styles.mobileLogout} />
  </>;
}
