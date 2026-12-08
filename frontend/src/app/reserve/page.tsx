"use client";

import { useState, type FormEvent } from "react";
import styles from "./reserve.module.css";

const serviceOptions = ["공간 맞춤 상담", "방수 매트 공급", "설치 및 관리 안내"];

export default function ReservePage() {
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [policyOpen, setPolicyOpen] = useState(false);
  const [notice, setNotice] = useState("");

  function toggleService(service: string) {
    setSelectedServices((current) =>
      current.includes(service)
        ? current.filter((item) => item !== service)
        : [...current, service],
    );
    setNotice("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (selectedServices.length === 0) {
      setNotice("서비스를 한 개 이상 선택해 주세요.");
      document.getElementById("service-options")?.focus();
      return;
    }
    setNotice("현재 예약 화면만 준비되어 있습니다. 입력 내용은 전송되거나 저장되지 않았습니다.");
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <a href="/" className={styles.brand}>W·M <span>WATERPROOF MAT</span></a>
        <a href="/" className={styles.home}>홈으로 돌아가기</a>
      </header>

      <div className={styles.content}>
        <div className={styles.heading}>
          <p>RESERVATION</p>
          <h1>예약 신청</h1>
          <span>필요한 내용을 입력해 주세요. <strong>*</strong> 표시는 필수 항목입니다.</span>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.field}>
            <label htmlFor="customerName">성함/업체명 <strong>*</strong></label>
            <input id="customerName" name="customerName" type="text" autoComplete="name" required maxLength={100} placeholder="성함 또는 업체명을 입력해 주세요" />
          </div>

          <div className={styles.twoColumns}>
            <div className={styles.field}>
              <label htmlFor="phone">연락처 <strong>*</strong></label>
              <input id="phone" name="phone" type="tel" autoComplete="tel" required maxLength={30} placeholder="연락처를 입력해 주세요" />
            </div>
            <div className={styles.field}>
              <label htmlFor="email">이메일 <strong>*</strong></label>
              <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} placeholder="이메일을 입력해 주세요" />
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="address">주소 <strong>*</strong></label>
            <input id="address" name="address" type="text" autoComplete="street-address" required maxLength={255} placeholder="주소를 입력해 주세요" />
          </div>

          <fieldset className={styles.fieldset} id="service-options" tabIndex={-1}>
            <legend>서비스 선택 <strong>*</strong> <small>복수 선택 가능</small></legend>
            <div className={styles.options}>
              {serviceOptions.map((service) => (
                <label className={styles.option} key={service}>
                  <input type="checkbox" name="services" value={service} checked={selectedServices.includes(service)} onChange={() => toggleService(service)} />
                  <span>{service}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className={styles.fieldset}>
            <legend>주차 여부 <strong>*</strong></legend>
            <div className={styles.options}>
              <label className={styles.option}><input type="radio" name="parking" value="yes" required /><span>주차 가능</span></label>
              <label className={styles.option}><input type="radio" name="parking" value="no" required /><span>주차 불가</span></label>
            </div>
          </fieldset>

          <div className={styles.field}>
            <label htmlFor="inquiry">문의 내용 <small>선택</small></label>
            <textarea id="inquiry" name="inquiry" rows={6} maxLength={2000} placeholder="추가로 전달할 내용을 입력해 주세요" />
          </div>

          <div className={styles.privacy}>
            <div className={styles.privacyRow}>
              <label><input type="checkbox" name="privacyConsent" required /><span>개인정보처리방침에 동의합니다. <strong>*</strong></span></label>
              <button type="button" onClick={() => setPolicyOpen((open) => !open)} aria-expanded={policyOpen} aria-controls="privacy-policy">약관 보기</button>
            </div>
            {policyOpen && <div id="privacy-policy" className={styles.policyNotice}>개인정보처리방침 전문이 아직 등록되지 않았습니다. 실제 예약 접수 기능을 연결하기 전에 방침을 게시해야 합니다.</div>}
          </div>

          <button className={styles.submit} type="submit">예약하기</button>
          {notice && <p className={styles.notice} role="status">{notice}</p>}
          <p className={styles.preview}>화면 시안입니다. 현재 예약 신청 내용은 전송되지 않습니다.</p>
        </form>
      </div>
    </main>
  );
}
