"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import styles from "./page.module.css";

type LoginResponse = { id: number; loginId: string; role: string };
const returnPathKey = "waterproof-mat:admin-return-path";

function destination() {
  const saved = window.sessionStorage.getItem(returnPathKey);
  window.sessionStorage.removeItem(returnPathKey);
  return saved && /^\/admin\/(preview|calendar\/preview|settlements\/preview|staff-links\/preview)$/.test(saved)
    ? saved : "/admin/preview";
}

export default function AdminLoginPage() {
  const router = useRouter();
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/me", { credentials: "same-origin", cache: "no-store" })
      .then(async (response) => {
        if (!active || !response.ok) return;
        const account: LoginResponse = await response.json();
        if (account.role === "ADMIN") router.replace(destination());
      })
      .catch(() => {});
    return () => { active = false; };
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!loginId.trim() || !password) { setError("관리자 ID와 비밀번호를 입력해 주세요."); return; }
    setBusy(true); setError("");
    try {
      const csrfResponse = await fetch("/api/auth/csrf", { credentials: "same-origin", cache: "no-store" });
      if (!csrfResponse.ok) throw new Error("server");
      const { token }: { token: string } = await csrfResponse.json();
      const response = await fetch("/api/auth/login", {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json", "X-XSRF-TOKEN": token },
        body: JSON.stringify({ loginId: loginId.trim(), password }),
      });
      if (response.status === 401) { setError("관리자 ID 또는 비밀번호가 맞지 않습니다."); return; }
      if (response.status === 403) { setError("보안 확인에 실패했습니다. 다시 시도해 주세요."); return; }
      if (!response.ok) throw new Error("server");
      const account: LoginResponse = await response.json();
      if (account.role !== "ADMIN") {
        const fresh = await fetch("/api/auth/csrf", { credentials: "same-origin", cache: "no-store" });
        if (fresh.ok) {
          const next: { token: string } = await fresh.json();
          await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin", headers: { "X-XSRF-TOKEN": next.token } });
        }
        setError("관리자 계정으로 로그인해 주세요.");
        return;
      }
      setPassword("");
      router.replace(destination());
    } catch { setError("서버에 연결할 수 없습니다. 백엔드 실행 상태를 확인해 주세요."); }
    finally { setBusy(false); }
  }

  return <main className={styles.page}>
    <section className={styles.story} aria-label="서비스 소개">
      <a href="/" className={styles.brand} aria-label="365홈케어 홈"><Image src="/365-homecare-logo.png" alt="365홈케어 Home Care" width={200} height={67} priority /></a>
      <div className={styles.storyBody}><span className={styles.eyebrow}>ADMIN WORKSPACE</span><h1>현장의 일정과<br />예약을 한곳에서.</h1><p>고객의 신청을 확인하고, 직원에게 작업을 배정하고, 완료된 시공을 정산하세요.</p><div className={styles.steps}><span>01 <b>예약 접수</b></span><span>02 <b>직원 배정</b></span><span>03 <b>시공·정산</b></span></div></div>
      <p className={styles.storyFoot}>365홈케어 파트너스 · 관리자 전용</p>
    </section>
    <section className={styles.loginSide} aria-labelledby="login-title"><div className={styles.card}>
      <span className={styles.mobileBrand}><Image src="/365-homecare-logo.png" alt="365홈케어 Home Care" width={170} height={57} /></span>
      <span className={styles.label}>관리자 로그인</span><h2 id="login-title">다시 오신 것을 환영합니다</h2><p className={styles.description}>관리자 계정으로 로그인해 업무를 이어가세요.</p>
      <form onSubmit={submit} noValidate><label htmlFor="admin-login-id">관리자 ID</label><input id="admin-login-id" name="loginId" type="text" autoComplete="username" required value={loginId} onChange={(event) => setLoginId(event.target.value)} placeholder="관리자 ID 입력" disabled={busy} />
        <label htmlFor="admin-password">비밀번호</label><div className={styles.passwordField}><input id="admin-password" name="password" type={visible ? "text" : "password"} autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="비밀번호 입력" disabled={busy} /><button type="button" onClick={() => setVisible((value) => !value)} aria-label={visible ? "비밀번호 숨기기" : "비밀번호 보기"}>{visible ? "숨기기" : "보기"}</button></div>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <button className={styles.submit} type="submit" disabled={busy}>{busy ? "확인 중…" : "로그인"}<span aria-hidden="true">→</span></button>
      </form><a href="/" className={styles.homeLink}>← 홈페이지로 돌아가기</a>
    </div></section>
  </main>;
}
