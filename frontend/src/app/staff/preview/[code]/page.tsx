"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { readStaffLinks, type StaffLink } from "../../../../lib/staff-link-preview";
import StaffScheduleView from "../StaffScheduleView";
import styles from "./page.module.css";

export default function EmployeeSchedulePage() {
  return <Suspense fallback={<main className={styles.messagePage}>직원 스케줄을 확인하고 있습니다.</main>}><EmployeeScheduleContent /></Suspense>;
}

function EmployeeScheduleContent() {
  const { code } = useParams<{ code: string }>();
  const [ready, setReady] = useState(false);
  const [staffLink, setStaffLink] = useState<StaffLink | null>(null);

  useEffect(() => {
    const refresh = () => {
      setStaffLink(readStaffLinks().find((link) => link.code === code && link.active) ?? null);
      setReady(true);
    };
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => { window.removeEventListener("storage", refresh); window.removeEventListener("focus", refresh); };
  }, [code]);

  if (!ready) return <main className={styles.messagePage}>직원 스케줄을 확인하고 있습니다.</main>;
  if (!staffLink) return <main className={styles.messagePage}><div><h1>직원 주소를 확인할 수 없습니다</h1><p>이 브라우저에서 생성되지 않았거나 비활성화·재발급된 직원코드입니다. 현재는 화면 미리보기이므로 다른 기기에서 주소를 열 수 없습니다.</p><a href="/">홈으로 돌아가기</a></div></main>;
  return <StaffScheduleView staffLink={staffLink} />;
}
