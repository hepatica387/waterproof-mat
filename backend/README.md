# 관리자 API

Spring Boot 4 / JPA / MySQL 8 기반입니다. 테이블은 프로젝트 루트의 [`sql/README.md`](../sql/README.md)에 있는 SQL을 먼저 실행합니다. JPA는 `ddl-auto=validate`로 스키마만 검사합니다.

## 실행 환경

로컬에서는 `backend/.env`에 아래 변수를 `KEY=VALUE` 형식으로 적고, `backend` 폴더에서 `./mvnw spring-boot:run`으로 실행합니다. Spring Boot가 `.env`를 읽도록 설정했으며 파일은 Git에서 제외됩니다. 배포 환경에서는 서버 환경 변수나 비밀값 관리 기능을 사용합니다. 비밀번호를 `application.properties`나 Git에 넣지 않습니다. [Spring Boot의 외부 설정 파일 가져오기](https://docs.spring.io/spring-boot/reference/features/external-config.html) 기능을 사용합니다.

| 변수 | 용도 |
| --- | --- |
| `SPRING_DATASOURCE_URL` | 기본값 `jdbc:mysql://127.0.0.1:3306/waterproof_mat?serverTimezone=UTC` |
| `SPRING_DATASOURCE_USERNAME` | DB 접속 계정 |
| `SPRING_DATASOURCE_PASSWORD` | DB 접속 비밀번호 |
| `APP_BOOTSTRAP_ADMIN_LOGIN` | 최초 관리자 로그인 ID. 관리자 계정이 없을 때만 사용 |
| `APP_BOOTSTRAP_ADMIN_PASSWORD` | 최초 관리자 비밀번호. 12자 이상, 최초 생성 후 환경 변수에서 제거 |
| `APP_AUTH_SECURE_COOKIE` | 기본 `true`. 로컬 HTTP 개발 환경에서만 `false` |

첫 관리자 계정은 서버 시작 시 한 번 생성됩니다. 기존 관리자 계정이 있으면 환경 변수로 다시 만들지 않습니다. 직원은 관리자 API에서 이름·연락처·직급으로 생성합니다. 서버는 스케줄 주소 코드와 내부 계정 식별값을 만들지만 직원 로그인 자격 증명은 발급하지 않습니다. 직원 주소 코드를 가진 사람은 해당 직원의 일정과 고객 연락처를 조회할 수 있으므로 주소를 직원에게만 전달하고 유출되면 관리자 화면에서 재발급하세요.

## 인증

1. `GET /api/auth/csrf`에서 `token`과 `XSRF-TOKEN` 쿠키를 받습니다.
2. `POST /api/auth/login`에 `{ "loginId": "...", "password": "..." }`를 보낼 때 `X-XSRF-TOKEN` 헤더에 받은 토큰을 넣습니다.
3. 로그인 후 `GET /api/auth/csrf`를 다시 호출해 새 CSRF 토큰을 받습니다. `WM_SESSION` 쿠키를 함께 보내고, `POST`, `PUT`, `PATCH`, `DELETE` 요청에는 새 토큰을 `X-XSRF-TOKEN` 헤더로 넣습니다.
4. `GET /api/me`로 현재 계정을 확인하고, 새 CSRF 토큰을 붙인 `POST /api/auth/logout`으로 세션을 폐기합니다.

세션 원문은 서버 DB에 저장하지 않고 SHA-256 해시만 보관합니다. 쿠키는 `HttpOnly`, `SameSite=Lax`, 기본 `Secure`입니다. 관리자 API는 `ADMIN` 역할만 접근할 수 있습니다.

## 관리자 엔드포인트

| 메서드 | 경로 | 주요 입력·기능 |
| --- | --- | --- |
| `GET` | `/api/admin/reservations?status=&staffId=&page=0&size=20` | 예약 목록, 상태·직원 필터 |
| `GET` | `/api/admin/reservations/dashboard` | 예약·배정 대기·완료 건수와 견적 합계 |
| `GET` | `/api/admin/reservations/calendar?start=2026-12-01T00:00:00&end=2027-01-01T00:00:00` | 최대 45일 범위의 확정 일정 |
| `GET` | `/api/admin/reservations/{id}` | 예약 상세와 상태 변경 이력 |
| `POST` | `/api/admin/reservations/{id}/approve` | `version`, `confirmedStart`, 선택 `quotedAmount`로 신청 승인 |
| `POST` | `/api/admin/reservations/{id}/reject` | `version`, `reason`으로 신청 거절 |
| `PUT` | `/api/admin/reservations/{id}/assignment` | `version`, `staffId`로 직원 배정·재배정 |
| `PUT` | `/api/admin/reservations/{id}/schedule` | `version`, `confirmedStart`로 확정 일정 변경 |
| `POST` | `/api/admin/reservations/{id}/cancel` | `version`, `reason`으로 예약 취소 |
| `GET` | `/api/admin/staff?page=0&size=20` | 직원 계정과 주소 목록 |
| `POST` | `/api/admin/staff` | `name`, `phone`, `position`으로 직원과 스케줄 주소를 함께 생성. 서버가 직원을 위한 내부 식별값과 직원코드를 발급 |
| `PATCH` | `/api/admin/staff/{id}/status` | `status`: `ACTIVE` 또는 `DISABLED` |
| `POST` | `/api/admin/staff/{id}/schedule-link` | 직원 코드 생성·재발급, `/staff/preview/{code}` 반환 |
| `DELETE` | `/api/admin/staff/{id}/schedule-link` | 직원 주소 비활성화 |
| `GET` | `/api/admin/settlements?staffId=&page=0&size=20` | 완료 작업과 정산 금액 조회 |
| `POST` | `/api/reservations` | 비회원 고객 예약 접수. CSRF 토큰과 개인정보 수집·이용 동의 필요 |
| `GET` | `/api/reservations/activity` | 최근 예약 10건의 마스킹 고객명·서비스·예약일·확정 일정 조회 |
| `GET` | `/api/services` | 현재 예약 가능한 서비스 선택지 조회 |
| `GET` | `/api/staff/schedule/{code}` | 활성 직원코드로 해당 직원의 배정·완료 일정 조회 |
| `POST` | `/api/admin/settlements` | `reservationId`, `amount`로 완료 작업 정산 |

목록 응답은 `items`, `page`, `size`, `totalItems`, `totalPages` 구조입니다. 예약 변경 요청의 `version`은 조회 응답에 있는 값을 사용합니다. 다른 관리자가 먼저 변경했다면 `409 Conflict`를 반환합니다. 정산은 완료된 예약에만 가능하며 동일 예약의 중복 정산도 `409`로 막습니다.

고객 예약 폼은 실제 DB에 접수되며 관리자 작업 목록과 연결됩니다. 관리자가 예약을 수락해 일정을 확정한 다음 직원에게 배정하면, 해당 직원 주소의 일정에 표시됩니다. 직원의 작업 상태 변경 API는 아직 연결되지 않았습니다.
## 직원 작업 완료 자료

직원은 `POST /api/staff/schedule/{code}/jobs/{jobId}/complete`에 `multipart/form-data`로 `photos`(JPG 또는 PNG, 1~5장, 장당 최대 5MB)와 선택 항목 `memo`(최대 500자)를 보냅니다. 본인에게 배정된 작업만 완료할 수 있습니다. 완료되면 관리자 `GET /api/admin/settlements`의 정산 대기 목록에 나타납니다.

현장 사진은 기본적으로 백엔드 실행 위치의 `./data/photos`에 저장됩니다. 배포 환경에서는 `APP_PHOTOS_STORAGE_PATH`로 영구 저장 경로를 지정하세요. 사진 메타데이터는 기존 `reservation_photos` 테이블에 저장됩니다.
