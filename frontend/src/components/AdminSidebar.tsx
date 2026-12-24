import styles from "./AdminSidebar.module.css";
import AdminLogoutButton from "./AdminLogoutButton";
import Link from "next/link";
import Image from "next/image";
import NavigationIcon from "./NavigationIcon";

type Section = "work-list" | "calendar" | "settlements" | "staff-links";
const links: { id: Section; label: string; href: string }[] = [
  { id: "calendar", label: "캘린더", href: "/admin/calendar/preview" },
  { id: "work-list", label: "작업 리스트", href: "/admin/preview" },
  { id: "settlements", label: "정산하기", href: "/admin/settlements/preview" },
  { id: "staff-links", label: "직원 스케줄 주소", href: "/admin/staff-links/preview" },
];

export default function AdminSidebar({ active }: { active: Section }) {
  return <>
    <aside className={styles.sidebar}>
      <a href="/" className={styles.brand} aria-label="365홈케어 홈"><Image src="/365-homecare-logo.png" alt="365홈케어 Home Care" width={172} height={57} /><span>ADMIN</span></a>
      <nav aria-label="관리자 메뉴" className={styles.nav}>
        <p>관리자 워크스페이스</p>
        {links.map((link) => <Link key={link.id} href={link.href} className={active === link.id ? styles.active : styles.link} aria-current={active === link.id ? "page" : undefined}><NavigationIcon name={link.id} />{link.label}</Link>)}
      </nav>
      <div className={styles.footer}><strong>관리자 계정</strong><span>예약 및 직원 데이터</span><AdminLogoutButton className={styles.logout} /></div>
    </aside>
    <nav className={styles.bottomNav} aria-label="관리자 하단 메뉴">
      {links.map((link) => <Link key={link.id} href={link.href} className={active === link.id ? styles.bottomActive : styles.bottomLink} aria-current={active === link.id ? "page" : undefined} aria-label={link.label}><NavigationIcon name={link.id} /><span>{link.id === "staff-links" ? "직원 주소" : link.label}</span></Link>)}
    </nav>
    <AdminLogoutButton className={styles.mobileLogout} />
  </>;
}
