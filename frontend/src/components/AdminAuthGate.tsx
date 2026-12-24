"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import styles from "./AdminAuthGate.module.css";

type AccessState = "checking" | "ready" | "error" | "forbidden";

export default function AdminAuthGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<AccessState>("checking");
  const initialCheckStarted = useRef(false);

  const check = useCallback(async () => {
    setState("checking");
    try {
      const response = await fetch("/api/me", { credentials: "same-origin", cache: "no-store" });
      if (response.status === 401) {
        window.sessionStorage.setItem("waterproof-mat:admin-return-path", window.location.pathname);
        router.replace("/admin/login");
        return;
      }
      if (!response.ok) { setState("error"); return; }
      const account: { role?: string } = await response.json();
      setState(account.role === "ADMIN" ? "ready" : "forbidden");
    } catch { setState("error"); }
  }, [router]);

  useEffect(() => {
    if (initialCheckStarted.current) return;
    initialCheckStarted.current = true;
    void check();
  }, [check]);

  if (state === "ready") return <>{children}</>;
  return <main className={styles.screen}>
    <div className={styles.card}>
      <span className={styles.brand}><Image src="/365-homecare-logo.png" alt="365홈케어 Home Care" width={170} height={57} /></span>
      {state === "checking" ? <><h1>관리자 권한 확인 중</h1><p>로그인 상태를 확인하고 있습니다.</p></>
        : state === "forbidden" ? <><h1>관리자 계정이 필요합니다</h1><p>현재 계정으로는 관리자 화면을 열 수 없습니다.</p><a href="/">홈으로 돌아가기</a></>
        : <><h1>서버에 연결할 수 없습니다</h1><p>백엔드 실행 상태를 확인한 뒤 다시 시도해 주세요.</p><button type="button" onClick={() => void check()}>다시 시도</button></>}
    </div>
  </main>;
}
