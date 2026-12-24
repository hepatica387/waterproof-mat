"use client";

import { useEffect, useState, type FormEvent } from "react";
import styles from "./reserve.module.css";
import Image from "next/image";

const currentServices = [
  "공간 맞춤 상담",
  "방수 매트 공급",
  "설치 및 관리 안내",
];

export default function ReservePage() {
  const [serviceOptions, setServiceOptions] = useState<string[]>([]);
  const [serviceError, setServiceError] = useState("");
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [policyOpen, setPolicyOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/services", { cache: "no-store" })
      .then(async (response) => {
        if (response.status === 401 || response.status === 404) {
          if (active) setServiceOptions(currentServices);
          return;
        }
        if (!response.ok) throw new Error("서비스 목록을 불러오지 못했습니다.");
        const options: string[] = await response.json();
        if (active) {
          setServiceOptions(options);
          if (!options.length)
            setServiceError("현재 예약 가능한 서비스가 없습니다.");
        }
      })
      .catch(() => {
        if (active)
          setServiceError(
            "서비스 목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.",
          );
      });
    return () => {
      active = false;
    };
  }, []);

  function toggleService(service: string) {
    setSelectedServices((current) =>
      current.includes(service)
        ? current.filter((item) => item !== service)
        : [...current, service],
    );
    setNotice("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setReceipt("");
    if (selectedServices.length === 0) {
      setError("서비스를 한 개 이상 선택해 주세요.");
      document.getElementById("service-options")?.focus();
      return;
    }
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(true);
    try {
      const csrf = await fetch("/api/auth/csrf", {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!csrf.ok) throw new Error("서버에 연결할 수 없습니다.");
      const { token }: { token: string } = await csrf.json();
      const response = await fetch("/api/reservations", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", "X-XSRF-TOKEN": token },
        body: JSON.stringify({
          customerName: String(values.get("customerName") ?? "").trim(),
          phone: String(values.get("phone") ?? "").trim(),
          email: String(values.get("email") ?? "").trim(),
          address: String(values.get("address") ?? "").trim(),
          services: selectedServices,
          parkingAvailable: values.get("parking") === "yes",
          inquiry: String(values.get("inquiry") ?? "").trim(),
          privacyConsent: values.get("privacyConsent") === "on",
        }),
      });
      if (!response.ok)
        throw new Error(
          response.status === 400
            ? "입력 내용을 확인해 주세요."
            : "예약을 접수하지 못했습니다. 다시 시도해 주세요.",
        );
      const result: { publicRef: string } = await response.json();
      setReceipt(result.publicRef);
      setNotice(
        "예약 신청이 접수됐습니다. 담당자가 내용을 확인한 뒤 연락드립니다.",
      );
      form.reset();
      setSelectedServices([]);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "예약을 접수하지 못했습니다.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <a href="/" className={styles.brand} aria-label="365홈케어 홈">
          <Image
            src="/365-homecare-logo.png"
            alt="365홈케어 Home Care"
            width={160}
            height={53}
            priority
          />
        </a>
        <a href="/" className={styles.home}>
          홈으로 돌아가기
        </a>
      </header>

      <div className={styles.content}>
        <div className={styles.heading}>
          <p>RESERVATION</p>
          <h1>예약 신청</h1>
          <span>
            필요한 내용을 입력해 주세요. <strong>*</strong> 표시는 필수
            항목입니다.
          </span>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.field}>
            <label htmlFor="customerName">
              성함/업체명 <strong>*</strong>
            </label>
            <input
              id="customerName"
              name="customerName"
              type="text"
              autoComplete="name"
              required
              maxLength={100}
              placeholder="성함 또는 업체명을 입력해 주세요"
            />
          </div>

          <div className={styles.twoColumns}>
            <div className={styles.field}>
              <label htmlFor="phone">
                연락처 <strong>*</strong>
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                required
                maxLength={30}
                placeholder="연락처를 입력해 주세요"
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="email">
                이메일 <strong>*</strong>
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                placeholder="이메일을 입력해 주세요"
              />
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="address">
              주소 <strong>*</strong>
            </label>
            <input
              id="address"
              name="address"
              type="text"
              autoComplete="street-address"
              required
              maxLength={255}
              placeholder="주소를 입력해 주세요"
            />
          </div>

          <fieldset
            className={styles.fieldset}
            id="service-options"
            tabIndex={-1}
          >
            <legend>
              서비스 선택 <strong>*</strong> <small>복수 선택 가능</small>
            </legend>
            <div className={styles.options}>
              {serviceOptions.map((service) => (
                <label className={styles.option} key={service}>
                  <input
                    type="checkbox"
                    name="services"
                    value={service}
                    checked={selectedServices.includes(service)}
                    onChange={() => toggleService(service)}
                  />
                  <span>{service}</span>
                </label>
              ))}
            </div>
            {serviceError && (
              <p className={styles.notice} role="alert">
                {serviceError}
              </p>
            )}
          </fieldset>

          <fieldset className={styles.fieldset}>
            <legend>
              주차 여부 <strong>*</strong>
            </legend>
            <div className={styles.options}>
              <label className={styles.option}>
                <input type="radio" name="parking" value="yes" required />
                <span>주차 가능</span>
              </label>
              <label className={styles.option}>
                <input type="radio" name="parking" value="no" required />
                <span>주차 불가</span>
              </label>
            </div>
          </fieldset>

          <div className={styles.field}>
            <label htmlFor="inquiry">
              문의 내용 <small>선택</small>
            </label>
            <textarea
              id="inquiry"
              name="inquiry"
              rows={6}
              maxLength={2000}
              placeholder="추가로 전달할 내용을 입력해 주세요"
            />
          </div>

          <div className={styles.privacy}>
            <div className={styles.privacyRow}>
              <label>
                <input type="checkbox" name="privacyConsent" required />
                <span>
                  예약을 위한 개인정보 수집·이용에 동의합니다.{" "}
                  <strong>*</strong>
                </span>
              </label>
              <button
                type="button"
                onClick={() => setPolicyOpen((open) => !open)}
                aria-expanded={policyOpen}
                aria-controls="privacy-policy"
              >
                수집·이용 안내 보기
              </button>
            </div>
            {policyOpen && (
              <div id="privacy-policy" className={styles.policyNotice}>
                <strong>예약 접수 개인정보 수집·이용 안내</strong>
                <p>이용 목적: 예약 접수, 일정 조율, 시공 상담 및 고객 연락</p>
                <p>
                  수집 항목: 성함/업체명, 연락처, 주소, 이메일, 선택한 서비스,
                  주차 여부, 문의 내용(입력한 경우)
                </p>
                <p>보유 기간: 예약 처리 완료 후 1년</p>
                <p>
                  동의를 거부할 수 있으나, 거부하면 예약 신청을 접수할 수
                  없습니다.
                </p>
              </div>
            )}
          </div>

          <button
            className={styles.submit}
            type="submit"
            disabled={busy || serviceOptions.length === 0}
          >
            {busy ? "접수 중…" : "예약하기"}
          </button>
          {error && (
            <p className={styles.notice} role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className={styles.notice} role="status">
              {notice} 접수번호: <strong>{receipt}</strong>
            </p>
          )}
        </form>
      </div>
    </main>
  );
}
