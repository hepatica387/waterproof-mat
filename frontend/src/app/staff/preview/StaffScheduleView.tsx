"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import styles from "./page.module.css";
import { readCompletions, saveCompletion, type CompletionMap } from "../../../lib/completion-preview";
import { readSettlements, type SettlementMap } from "../../../lib/settlement-preview";
import { claimSite, readSiteClaims, type SiteClaims, type StaffLink } from "../../../lib/staff-link-preview";

type JobStatus = "시공 완료" | "현장 시공중" | "방문 예정";
type Job = {
  id: string;
  date: string;
  time: string;
  title: string;
  summary: string;
  address: string;
  customer: string;
  phone: string;
  parking: string;
  status: JobStatus;
};

type PreviewPhoto = { id: string; name: string; url: string };

const jobs: Job[] = [
  {
    id: "WM-2401", date: "2026-12-04", time: "14:00", title: "에어컨 분해청소", summary: "2in1 세트 (스탠드+벽걸이)",
    address: "경기도 고양시 일산동구 식사동 위시티자이 104동", customer: "이지은", phone: "010-****-1234",
    parking: "가능", status: "시공 완료",
  },
  {
    id: "WM-2402", date: "2026-12-04", time: "16:30", title: "욕실/주방 나노코팅", summary: "욕실 2개소 + 주방 올인원 패키지",
    address: "서울시 마포구 아현동 마포래미안푸르지오 205동", customer: "정우성", phone: "010-****-5678",
    parking: "불가", status: "현장 시공중",
  },
  {
    id: "WM-2403", date: "2026-12-05", time: "18:00", title: "방수 매트 설치 상담", summary: "주거 공간 맞춤 매트 상담",
    address: "서울시 서대문구 북아현동 91번지", customer: "김하늘", phone: "010-****-9012",
    parking: "가능", status: "방문 예정",
  },
];

type View = "scheduled" | "completed" | "calendar";
const assignmentKey = "waterproof-mat:admin-assignments-preview:v1";
const availableSites = [
  { id: "DEMO-01", date: "2026-12-06", title: "방수 매트 설치 상담", summary: "주거 공간 방문 상담", address: "서울 마포구", time: "10:00" },
  { id: "DEMO-02", date: "2026-12-07", title: "방수 매트 현장 시공", summary: "현장 크기 확인 후 설치", address: "경기 고양시", time: "14:00" },
];

export default function StaffScheduleView({ staffLink }: { staffLink?: StaffLink }) {
  const employeeName = staffLink?.name ?? "김민수";
  const employeeRole = staffLink?.role ?? "팀장";
  const [view, setView] = useState<View>("scheduled");
  const [calendarMonth, setCalendarMonth] = useState(0);
  const [calendarDate, setCalendarDate] = useState("2026-12-04");
  const [selectedId, setSelectedId] = useState(jobs[1].id);
  const [completions, setCompletions] = useState<CompletionMap>({});
  const [settlements, setSettlements] = useState<SettlementMap>({});
  const [assignmentOverrides, setAssignmentOverrides] = useState<Record<string, string>>({});
  const [claims, setClaims] = useState<SiteClaims>({});
  const [claimMessage, setClaimMessage] = useState("");
  const [photosByJob, setPhotosByJob] = useState<Record<string, PreviewPhoto[]>>({});
  const [photoMessage, setPhotoMessage] = useState("");
  const createdUrls = useRef<string[]>([]);
  useEffect(() => () => createdUrls.current.forEach((url) => URL.revokeObjectURL(url)), []);
  useEffect(() => {
    const refresh = () => {
      setCompletions(readCompletions());
      setSettlements(readSettlements());
      setClaims(readSiteClaims());
      try {
        const value: unknown = JSON.parse(window.localStorage.getItem(assignmentKey) ?? "{}");
        setAssignmentOverrides(value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, string> : {});
      } catch { setAssignmentOverrides({}); }
    };
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => { window.removeEventListener("storage", refresh); window.removeEventListener("focus", refresh); };
  }, []);
  const myJobs = staffLink ? jobs.filter((job) => (assignmentOverrides[job.id] ?? "김민수") === employeeName) : jobs;
  const claimedJobs: Job[] = staffLink ? availableSites.filter((site) => claims[site.id]?.staffId === staffLink.id).map((site) => ({
    id: site.id, date: site.date, time: site.time, title: site.title, summary: site.summary, address: site.address,
    customer: "예시 고객", phone: "—", parking: "확인 필요", status: "방문 예정",
  })) : [];
  const assignedJobs = [...myJobs, ...claimedJobs];
  const settledJobs = assignedJobs.filter((job) => !!settlements[job.id]);
  const settledTotal = settledJobs.reduce((sum, job) => sum + settlements[job.id].amount, 0);
  const pendingSettlementCount = assignedJobs.filter((job) => (completions[job.id] || job.status === "시공 완료") && !settlements[job.id]).length;
  const statusOf = (job: Job): JobStatus => completions[job.id] ? "시공 완료" : job.status;
  const visibleJobs = assignedJobs.filter((job) => view === "completed" ? statusOf(job) === "시공 완료" : statusOf(job) !== "시공 완료");
  const selectedJob = visibleJobs.find((job) => job.id === selectedId) ?? visibleJobs[0];
  const selectedPhotos = selectedJob ? photosByJob[selectedJob.id] ?? [] : [];
  const month = new Date(2026, 11 + calendarMonth, 1);
  const monthStart = new Date(month.getFullYear(), month.getMonth(), 1 - month.getDay());
  const monthDays = Array.from({ length: 42 }, (_, index) => new Date(monthStart.getFullYear(), monthStart.getMonth(), monthStart.getDate() + index));
  const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const calendarJobs = assignedJobs.filter((job) => job.date === calendarDate).sort((a, b) => a.time.localeCompare(b.time));
  const callablePhone = selectedJob && /^0\d{8,10}$/.test(selectedJob.phone.replaceAll(/[^\d]/g, "")) ? selectedJob.phone.replaceAll(/[^\d]/g, "") : null;

  function addPhotos(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    const available = Math.max(0, 5 - selectedPhotos.length);
    const accepted = files.filter((file) => file.type.startsWith("image/") && file.size <= 10 * 1024 * 1024).slice(0, available);
    const next = accepted.map((file) => {
      const url = URL.createObjectURL(file);
      createdUrls.current.push(url);
      return { id: crypto.randomUUID(), name: file.name, url };
    });
    if (next.length && selectedJob) setPhotosByJob((current) => ({ ...current, [selectedJob.id]: [...(current[selectedJob.id] ?? []), ...next] }));
    setPhotoMessage(accepted.length < files.length ? "이미지 파일만 등록할 수 있으며, 파일당 10MB·현장당 5장까지 미리 볼 수 있습니다." : "선택한 사진은 이 화면에서만 보이며 저장되지 않습니다.");
    event.target.value = "";
  }

  function removePhoto(photo: PreviewPhoto) {
    if (!selectedJob) return;
    URL.revokeObjectURL(photo.url);
    createdUrls.current = createdUrls.current.filter((url) => url !== photo.url);
    setPhotosByJob((current) => ({ ...current, [selectedJob.id]: (current[selectedJob.id] ?? []).filter((item) => item.id !== photo.id) }));
  }

  function completeSelectedJob() {
    if (!selectedJob || statusOf(selectedJob) !== "현장 시공중") return;
    setCompletions(saveCompletion(selectedJob.id));
  }

  function pickSite(siteId: string) {
    if (!staffLink) return;
    const updated = claimSite(siteId, staffLink.id);
    if (!updated) {
      setClaims(readSiteClaims());
      setClaimMessage("이미 다른 직원이 잡은 예시 현장입니다.");
      return;
    }
    setClaims(updated);
    setSelectedId(siteId);
    setClaimMessage("예시 현장을 잡았습니다. 내 작업 목록에 추가됐습니다.");
  }

  return (
    <main className={styles.app}>
      <aside className={styles.sidebar}>
        <a href="/" className={styles.brand}><span className={styles.brandIcon}>↗</span><span><strong>365홈케어 파트너스</strong><small>현장에서 답을 만듭니다</small></span></a>
        <div className={styles.sideSection}>
          <span className={styles.sideLabel}>WORKSPACE</span>
          <button type="button" className={view === "scheduled" ? styles.sideActive : styles.sideMuted} onClick={() => setView("scheduled")}>▦ 일정 예약 <b>{assignedJobs.filter((job) => statusOf(job) !== "시공 완료").length}</b></button>
          <button type="button" className={view === "completed" ? styles.sideActive : styles.sideMuted} onClick={() => setView("completed")}>✓ 처리 완료 <b>{assignedJobs.filter((job) => statusOf(job) === "시공 완료").length}</b></button>
          <button type="button" className={view === "calendar" ? styles.sideActive : styles.sideMuted} onClick={() => setView("calendar")}>▦ 내 캘린더</button>
        </div>
        <div className={styles.sideBottom}><span className={styles.avatar}>{employeeName.slice(0, 1)}</span><div><strong>{employeeName} {employeeRole}</strong><small>{staffLink?.code ?? "직원 화면 미리보기"}</small></div></div>
      </aside>

      <div className={styles.main}>
        <header className={styles.topbar}><div><span className={styles.breadcrumb}>직원 워크스페이스 / 스케줄 {staffLink ? `/ ${staffLink.code}` : ""}</span><h1>{employeeName}님의 시공 스케줄</h1></div><div className={styles.topActions}><span className={styles.previewBadge}>예시 데이터 · 실제 계정 미연결</span><span className={styles.online}>● 출근중 (배정가능)</span></div></header>

        <div className={styles.content}>
          <section className={styles.summary} aria-label="오늘 작업 요약"><div className={styles.greeting}><span>직원코드 {staffLink?.code ?? "미리보기"}</span><h2>안녕하세요, {employeeName}님</h2><p>배정된 작업과 현장 정보를 확인해 보세요.</p></div><div className={styles.metric}><small>배정된 작업</small><strong>{assignedJobs.length}<span>건</span></strong><p>현재 직원의 예시 일정</p></div><div className={styles.metric}><small>정산 예정</small><strong>{pendingSettlementCount}<span>건</span></strong><p>금액은 관리자 확정 후 표시</p></div><div className={styles.metric}><small>정산 완료 수익</small><strong className={styles.money}>{new Intl.NumberFormat("ko-KR").format(settledTotal)}<span>원</span></strong><p>관리자 정산 완료 {settledJobs.length}건 반영</p></div></section>
          {view === "calendar" ? <section className={styles.myCalendar} aria-label="본인 작업 캘린더"><div className={styles.calendarHeader}><div><span>MY CALENDAR</span><h2>내 작업예약</h2></div><div><button type="button" onClick={() => setCalendarMonth((value) => value - 1)} aria-label="이전 달">‹</button><strong>{month.getFullYear()}년 {month.getMonth() + 1}월</strong><button type="button" onClick={() => setCalendarMonth((value) => value + 1)} aria-label="다음 달">›</button></div></div><div className={styles.calendarWeekdays}>{["일", "월", "화", "수", "목", "금", "토"].map((label) => <span key={label}>{label}</span>)}</div><div className={styles.calendarGrid}>{monthDays.map((date) => { const key = dateKey(date); const count = assignedJobs.filter((job) => job.date === key).length; return <button type="button" key={key} className={`${styles.calendarDay} ${date.getMonth() !== month.getMonth() ? styles.otherMonth : ""} ${calendarDate === key ? styles.selectedDay : ""}`} onClick={() => setCalendarDate(key)} aria-label={`${key}, 작업 ${count}건`} aria-pressed={calendarDate === key}><span>{date.getDate()}</span>{count > 0 && <i>{count}건</i>}</button>; })}</div><div className={styles.calendarDetails}><h3>{calendarDate.replaceAll("-", ". ")} 작업 일정</h3>{calendarJobs.length ? calendarJobs.map((job) => <button key={job.id} type="button" onClick={() => { setView(statusOf(job) === "시공 완료" ? "completed" : "scheduled"); setSelectedId(job.id); }}><time>{job.time}</time><strong>{job.title}</strong><span>{job.address}</span></button>) : <p>이 날짜에 배정된 작업이 없습니다.</p>}</div></section> : <div className={styles.workspace}>
            <section className={styles.schedule} aria-labelledby="schedule-title"><div className={styles.sectionTitle}><div><span>MY ASSIGNMENTS</span><h2 id="schedule-title">{view === "completed" ? "처리 완료" : "일정 예약"} <small>({visibleJobs.length})</small></h2></div></div><div className={styles.jobList}>{visibleJobs.map((job) => <button key={job.id} type="button" className={`${styles.jobCard} ${selectedJob?.id === job.id ? styles.selectedCard : ""}`} onClick={() => setSelectedId(job.id)} aria-pressed={selectedJob?.id === job.id}><div className={styles.cardTop}><time>{job.date} · {job.time}</time><span className={statusOf(job) === "시공 완료" ? styles.done : statusOf(job) === "현장 시공중" ? styles.inProgress : styles.upcoming}>{statusOf(job)}</span></div><h3>{job.title}</h3><p>{job.summary}</p><div className={styles.cardAddress}><span>⌖</span>{job.address}</div><div className={styles.cardBottom}><span>고객: {job.customer} 님</span><span>현장 확인하기 ↗</span></div></button>)}{visibleJobs.length === 0 && <div className={styles.emptySchedule}>현재 배정된 예시 작업이 없습니다.</div>}</div></section>

            {selectedJob ? <section className={styles.detail} aria-labelledby="detail-title"><div className={styles.detailHead}><div><span>ASSIGNMENT DETAILS</span><h2 id="detail-title">현장 정보</h2></div><span className={styles.detailId}>{selectedJob.id}</span></div><div className={styles.detailTitle}><span className={styles.detailTime}>{selectedJob.date} · {selectedJob.time}</span><h3>{selectedJob.title}</h3><p>{selectedJob.summary}</p></div><dl><div><dt>진행 상태</dt><dd>{statusOf(selectedJob)}</dd></div><div><dt>고객명</dt><dd>{selectedJob.customer} 님</dd></div><div><dt>연락처</dt><dd className={styles.phoneField}><span>{selectedJob.phone}</span>{callablePhone ? <a href={`tel:${callablePhone}`} aria-label={`${selectedJob.customer} 고객에게 전화하기`}>☎ 전화 연결</a> : <span className={styles.phoneUnavailable}>번호 확인 후 전화 가능</span>}</dd></div><div><dt>현장 주소</dt><dd>{selectedJob.address}</dd></div><div><dt>주차 여부</dt><dd>{selectedJob.parking}</dd></div></dl><div className={styles.photos}><div className={styles.photoHeading}><div><strong>현장 사진</strong><small>{selectedPhotos.length} / 5장</small></div><label className={styles.photoButton} htmlFor="site-photos">+ 사진 등록</label><input id="site-photos" className={styles.photoInput} type="file" accept="image/*" multiple onChange={addPhotos} disabled={selectedPhotos.length >= 5} /></div>{selectedPhotos.length ? <div className={styles.photoGrid}>{selectedPhotos.map((photo) => <div className={styles.photoCard} key={photo.id}><img src={photo.url} alt={`선택한 현장 사진: ${photo.name}`} /><button type="button" onClick={() => removePhoto(photo)} aria-label={`${photo.name} 제거`}>×</button></div>)}</div> : <div className={styles.emptyPhotos}>등록된 현장 사진이 없습니다.</div>}<p className={styles.photoHint} role="status">{photoMessage || "이미지 파일을 선택해 미리 볼 수 있습니다. 현재 서버에는 저장되지 않습니다."}</p></div><div className={styles.completionArea}>{statusOf(selectedJob) === "현장 시공중" ? <button type="button" className={styles.completeButton} onClick={completeSelectedJob}>작업 완료</button> : <span className={styles.completionInfo}>{statusOf(selectedJob) === "시공 완료" ? "완료된 작업입니다." : "현장 시공중인 작업만 완료 처리할 수 있습니다."}</span>}<a href="/admin/preview">관리자 확인 화면 보기 ↗</a></div><p className={styles.detailFoot}>완료 상태는 이 브라우저의 미리보기 데이터에만 저장됩니다. 실제 직원·관리자 공유에는 예약 API 연결이 필요합니다.</p></section> : <section className={styles.detail}><h2>현장 정보</h2><p className={styles.detailFoot}>배정된 작업이 없습니다. 아래의 배정 가능한 예시 현장을 확인해 주세요.</p></section>}
          </div>}
          {view === "scheduled" && staffLink && <section className={styles.availableSites}><div className={styles.sectionTitle}><div><span>AVAILABLE SITES</span><h2>현장 잡기</h2></div></div><div className={styles.availableGrid}>{availableSites.map((site) => { const claim = claims[site.id]; const mine = claim?.staffId === staffLink.id; return <article key={site.id} className={styles.availableCard}><div><span>{site.id} · {site.time}</span><b>{mine ? "내 현장" : claim ? "배정 완료" : "배정 가능"}</b></div><h3>{site.title}</h3><p>{site.summary} · {site.address}</p><button type="button" disabled={!!claim} onClick={() => pickSite(site.id)}>{mine ? "현장 선택 완료" : claim ? "선택 불가" : "현장 잡기 ↗"}</button></article>; })}</div>{claimMessage && <p className={styles.claimMessage} role="status">{claimMessage}</p>}</section>}
        </div>
      </div>
    </main>
  );
}
