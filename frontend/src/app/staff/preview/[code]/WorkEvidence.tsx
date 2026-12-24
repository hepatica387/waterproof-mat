"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import styles from "./page.module.css";

export type StaffJob = { id: number; publicRef: string; customerName: string; phone: string; address: string;
  addressDetail: string | null; parkingAvailable: boolean; confirmedStart: string | null;
  status: string; services: string[]; completionMemo: string | null; photoIds: number[] };

export default function WorkEvidence({ job, code, onCompleted }: {
  job: StaffJob; code: string; onCompleted: (updated: StaffJob) => void;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [memo, setMemo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { setFiles([]); setMemo(""); setError(""); }, [job.id]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (files.length < 1 || files.length > 5) { setError("현장 사진을 1~5장 등록해 주세요."); return; }
    if (files.some((file) => !["image/jpeg", "image/png"].includes(file.type) || file.size > 5 * 1024 * 1024)) {
      setError("JPG·PNG 사진만 등록할 수 있으며, 사진당 최대 5MB입니다."); return;
    }
    setBusy(true); setError("");
    try {
      const csrf = await fetch("/api/auth/csrf", { credentials: "same-origin", cache: "no-store" });
      if (!csrf.ok) throw new Error("보안 토큰을 가져오지 못했습니다.");
      const { token }: { token: string } = await csrf.json();
      const body = new FormData();
      body.append("memo", memo.trim());
      files.forEach((file) => body.append("photos", file));
      const response = await fetch(`/api/staff/schedule/${encodeURIComponent(code)}/jobs/${job.id}/complete`, {
        method: "POST", credentials: "same-origin", headers: { "X-XSRF-TOKEN": token }, body,
      });
      if (!response.ok) throw new Error(response.status === 409 ? "이미 처리된 작업입니다. 화면을 새로고침해 주세요." : "작업 완료를 저장하지 못했습니다.");
      onCompleted(await response.json() as StaffJob);
      setFiles([]); setMemo("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "작업 완료를 저장하지 못했습니다.");
    } finally { setBusy(false); }
  }

  if (job.status === "COMPLETED") return <section className={styles.workEvidence}><h3>완료 자료</h3><p>{job.completionMemo || "작성된 메모가 없습니다."}</p><div className={styles.photoGrid}>{(job.photoIds ?? []).map((id) => <a key={id} href={`/api/staff/schedule/${encodeURIComponent(code)}/jobs/${job.id}/photos/${id}`} target="_blank" rel="noreferrer"><Image unoptimized src={`/api/staff/schedule/${encodeURIComponent(code)}/jobs/${job.id}/photos/${id}`} alt="현장 완료 사진" width={150} height={110} /></a>)}</div></section>;

  return <form className={styles.workEvidence} onSubmit={(event) => void submit(event)}><h3>작업 완료 등록</h3><label>현장 사진 <strong>1장 이상 필수</strong><input type="file" accept="image/jpeg,image/png" multiple onChange={(event) => setFiles(Array.from(event.target.files ?? []))} disabled={busy} /></label>{files.length > 0 && <p>{files.length}장 선택: {files.map((file) => file.name).join(", ")}</p>}<label>현장 메모 <small>선택, 500자 이내</small><textarea value={memo} onChange={(event) => setMemo(event.target.value)} maxLength={500} rows={4} placeholder="시공 내용이나 관리자에게 전달할 사항을 적어 주세요." disabled={busy} /></label>{error && <p className={styles.workError} role="alert">{error}</p>}<button type="submit" disabled={busy}>{busy ? "저장 중…" : "작업 완료"}</button></form>;
}
