import styles from "./page.module.css";

import Image from "next/image";
import ReservationFeed from "./ReservationFeed";

const services = [
  [
    "01",
    "공간 맞춤 상담",
    "사용 환경과 필요한 크기를 살펴보고 적합한 제품을 제안합니다.",
    "↗",
  ],
  [
    "02",
    "방수 매트 공급",
    "주거 공간부터 상업 공간까지 목적에 맞는 방수 매트를 제공합니다.",
    "▦",
  ],
  [
    "03",
    "설치 및 관리 안내",
    "설치 방법과 사용 중 필요한 관리 사항을 함께 확인합니다.",
    "✳",
  ],
];
export default function Home() {
  return (
    <main>
      <header className={styles.header}>
        <div className={styles.container}>
          <a className={styles.brand} href="#top" aria-label="365홈케어 홈">
            <Image
              src="/365-homecare-logo.png"
              alt="365홈케어 Home Care"
              width={172}
              height={57}
              priority
            />
          </a>
          <nav>
            <a href="#about">회사 소개</a>
            <a href="#services">서비스</a>
            <a href="#products">제품 안내</a>
            <a href="#reservations">예약 현황</a>
          </nav>
          <a className={styles.navCta} href="/reserve">
            예약 신청 ↗
          </a>
        </div>
      </header>
      <section className={styles.hero} id="top">
        <div className={styles.container}>
          <div className={styles.heroText}>
            <span className={styles.kicker}>FOR EVERY SPACE, EVERY DAY</span>
            <h1>
              방수 매트로
              <br />
              <em>더 편안한 공간.</em>
            </h1>
            <p>
              생활 공간에 어울리는 방수 매트를 살펴보세요. 제품 선택부터 설치와
              관리 안내까지, 공간에 필요한 서비스를 함께 제공합니다.
            </p>
            <div className={styles.actions}>
              <a className={styles.primary} href="#products">
                제품 살펴보기 ↗
              </a>
              <a href="#services">서비스 알아보기 →</a>
            </div>
            <div className={styles.heroFoot}>
              01 / 03 <span /> SPACE SOLUTION
            </div>
          </div>
          <div
            className={styles.heroImage}
            role="img"
            aria-label="방수 매트가 놓인 거실 콘셉트 이미지"
          >
            <div>
              <small>WATERPROOF MAT</small>
              <strong>
                방수 매트 사용 모습
                <br />
                콘셉트 이미지
              </strong>
            </div>
          </div>
        </div>
      </section>
      <div className={styles.ribbon} aria-hidden="true">
        <div>
          <span>WATERPROOF MAT</span>
          <i>✳</i>
          <span>MADE FOR EVERYDAY SPACES</span>
          <i>✳</i>
          <span>WATERPROOF MAT</span>
          <i>✳</i>
          <span>MADE FOR EVERYDAY SPACES</span>
          <i>✳</i>
        </div>
      </div>
      <section className={styles.about} id="about">
        <div className={styles.container}>
          <span className={styles.label}>ABOUT US</span>
          <div className={styles.aboutGrid}>
            <h2>
              공간을 이해하면
              <br />
              <em>해답이 보입니다.</em>
            </h2>
            <div>
              <p>
                우리는 다양한 생활 공간에서 필요한 제품과 서비스를 고민합니다.
                방수 매트를 중심으로 상담부터 제품 선택, 설치 안내까지 이어지는
                경험을 제공합니다.
              </p>
              <a href="#contact">회사 및 제휴 문의 ↗</a>
            </div>
          </div>
        </div>
      </section>
      <section className={styles.services} id="services">
        <div className={styles.container}>
          <div className={styles.sectionHead}>
            <div>
              <span className={styles.label}>OUR SERVICES</span>
              <h2>
                제품을 고르는 순간부터
                <br />
                <em>사용하는 순간까지</em>
              </h2>
            </div>
            <p>
              공간의 조건에 맞는 선택을 돕고,
              <br />
              편안하게 사용할 수 있도록 함께합니다.
            </p>
          </div>
          <div className={styles.serviceGrid}>
            {services.map(([number, title, description, icon]) => (
              <article key={number} className={styles.serviceCard}>
                <div>
                  <small>{number} / SERVICE</small>
                  <span>{icon}</span>
                </div>
                <h3>{title}</h3>
                <p>{description}</p>
                <a href="#contact">자세히 문의하기 ↗</a>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className={styles.products} id="products">
        <div className={styles.container}>
          <div className={styles.sectionHead}>
            <div>
              <span className={styles.label}>OUR PRODUCT</span>
              <h2>
                생활에 자연스럽게 스며드는
                <br />
                <em>방수 매트</em>
              </h2>
            </div>
            <p>
              필요한 곳에 놓고, 편하게 사용하세요.
              <br />
              공간에 맞는 선택을 도와드립니다.
            </p>
          </div>
          <div className={styles.productGrid}>
            <div
              className={styles.productImage}
              role="img"
              aria-label="방수 매트 표면과 물방울을 보여주는 콘셉트 이미지"
            >
              <span>방수 매트 표면 디테일 · 콘셉트 이미지</span>
            </div>
            <div className={styles.productInfo}>
              <small>WATERPROOF MAT / 001</small>
              <h3>
                매일 쓰는 공간에
                <br />한 겹의 안심을.
              </h3>
              <p>
                물기와 생활 오염이 걱정되는 공간에 방수 매트를 더해보세요. 집과
                업무 공간의 사용 목적에 맞춰 제품을 안내합니다.
              </p>
              <div className={styles.features}>
                <div>
                  <span>01</span>
                  <b>방수 소재</b>
                  <small>물기가 닿는 공간을 고려한 선택</small>
                </div>
                <div>
                  <span>02</span>
                  <b>다양한 공간</b>
                  <small>생활 및 업무 공간에 맞는 활용</small>
                </div>
                <div>
                  <span>03</span>
                  <b>간편한 관리</b>
                  <small>일상에서 관리하기 쉬운 구성</small>
                </div>
              </div>
              <a className={styles.darkButton} href="#contact">
                제품 문의하기 ↗
              </a>
            </div>
          </div>
        </div>
      </section>
      <section className={styles.spaces} id="spaces">
        <div className={styles.container}>
          <div className={styles.sectionHead}>
            <div>
              <span className={styles.label}>SPACES & MOMENTS</span>
              <h2>
                매트가 필요한 순간을
                <br />
                <em>떠올려 보세요.</em>
              </h2>
            </div>
            <p>
              집 안의 작은 자리부터 자주 오가는 공간까지,
              <br />
              사용 환경에 맞는 제품을 함께 고릅니다.
            </p>
          </div>
          <div className={styles.spaceGrid}>
            <article className={styles.spaceMain}>
              <div
                className={styles.spacePhoto}
                role="img"
                aria-label="주방에 놓인 방수 매트 콘셉트 이미지"
              />
              <div className={styles.spaceCaption}>
                <span>01 / KITCHEN</span>
                <h3>
                  물기가 닿기 쉬운
                  <br />
                  주방 앞 공간
                </h3>
                <p>일상 동선에 자연스럽게 놓이는 매트를 살펴보세요.</p>
              </div>
            </article>
            <div className={styles.spaceSide}>
              <article>
                <span>02 / LIVING</span>
                <h3>
                  오래 머무는
                  <br />
                  생활 공간
                </h3>
                <p>공간 분위기와 사용 목적을 함께 고려합니다.</p>
                <span className={styles.spaceArrow}>↗</span>
              </article>
              <article>
                <span>03 / WORK</span>
                <h3>
                  여러 사람이 쓰는
                  <br />
                  업무 공간
                </h3>
                <p>필요한 수량과 설치 환경을 함께 확인합니다.</p>
                <span className={styles.spaceArrow}>↗</span>
              </article>
            </div>
          </div>
          <p className={styles.conceptNote}>
            이미지는 제품 활용을 보여주는 콘셉트 이미지입니다.
          </p>
        </div>
      </section>
      <section className={styles.reservations} id="reservations">
        <div className={`${styles.container} ${styles.reservationGrid}`}>
          <div>
            <span className={styles.label}>RESERVATION</span>
            <h2>
              필요한 시공을
              <br />
              <em>예약해 주세요.</em>
            </h2>
            <p>
              신청 내용을 보내주시면 담당자가 확인합니다. 최근 예약 현황도
              이곳에서 확인할 수 있습니다.
            </p>
            <a className={styles.lightButton} href="/reserve">
              예약 신청하기 ↗
            </a>
          </div>
          <ReservationFeed />
        </div>
      </section>
      <section className={styles.contact} id="contact">
        <div className={styles.container}>
          <span className={styles.label}>LET&apos;S TALK</span>
          <h2>
            당신의 공간에 필요한 선택,
            <br />
            <em>함께 찾아보겠습니다.</em>
          </h2>
          <p>제품 구매, 설치 상담, 기업 제휴에 대해 문의해 주세요.</p>
          <span className={styles.primary}>문의 채널 준비 중</span>
          <small>연락처와 문의 채널은 운영 정보 확정 후 연결해 주세요.</small>
        </div>
      </section>
      <footer className={styles.footer}>
        <div className={styles.container}>
          <a className={styles.brand} href="#top" aria-label="365홈케어 홈">
            <Image
              src="/365-homecare-logo.png"
              alt="365홈케어 Home Care"
              width={150}
              height={50}
            />
          </a>
          <span>공간을 위한 제품과 서비스</span>
          <span>© 2026 365홈케어</span>
        </div>
      </footer>
    </main>
  );
}
