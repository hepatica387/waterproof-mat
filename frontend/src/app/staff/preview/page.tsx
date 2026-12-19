import styles from "./page.module.css";
export default function StaffPage() {
  return <main className={styles.app} style={{ display: "grid", placeItems: "center", padding: 24 }}><section><h1>직원 일정</h1><p>직원 일정 API 연결 후 작업 내역을 확인할 수 있습니다.</p><a href="/">홈으로 돌아가기</a></section></main>;
}
