# 방수 매트 예약·배정 시스템 설계안 (웹 배포 + Android 제작)

## 1. 범위와 기본 결정

- 고객은 회원가입 없이 모바일 웹 또는 PC 웹에서 예약을 신청한다. 예약 조회 기능은 이번 범위에 포함하지 않는다.
- 관리자는 신청을 검토해 수락·거절하고, 수락한 예약에 직원을 배정한다.
- 직원은 자신에게 배정된 일정과 필요한 고객 정보를 확인하고 작업 상태를 갱신한다.
- 기존 `frontend`(Next.js)를 세 역할의 반응형 웹 UI로 확장한다. 기존 `backend`(Spring Boot)를 단일 API 서버로 확장하고 MySQL을 연결한다.
- 이번 목표는 고객·관리자·직원 **웹 서비스 배포**와 관리자·직원용 **Android 앱 제작 및 설치 테스트**다. Play Store 배포와 iOS 제작·배포는 보류한다.
- Android 앱은 **같은 모바일 웹 화면을 표시하는 얇은 앱 셸**로 시작한다. WebView가 HTTPS로 제공되는 운영 웹을 열고, 푸시 알림과 알림 클릭 이동만 네이티브에서 처리한다.
- 실제 앱 구현 전에는 모바일 웹으로 예약·승인·배정 흐름을 완성한다. 앱이 없어도 관리 업무가 가능해야 한다.

```mermaid
flowchart LR
  C[고객 웹 / 모바일 웹] --> W[Next.js 화면]
  A[관리자 웹 / 앱 WebView] --> W
  E[직원 웹 / 앱 WebView] --> W
  W -->|HTTPS /api| S[Spring Boot API]
  S --> DB[(MySQL)]
  S --> N[알림 발송 작업자]
  N --> P[FCM]
  P --> A
  P --> E
```

운영 환경에서는 `https://서비스도메인/`에 웹을, `https://서비스도메인/api/`에 API를 배치해 같은 출처의 쿠키를 사용한다. 앱 셸은 허용한 서비스 도메인만 내부 웹뷰에서 열고 외부 링크는 시스템 브라우저로 보낸다.

## 2. 화면과 권한

| 구분 | 주요 화면 | 허용 작업 |
| --- | --- | --- |
| 고객 (비회원) | 홍보/제품, 예약 신청 | 로그인 없이 예약 신청. 관리자·직원 화면과 예약 목록은 접근 불가 |
| 관리자 (`ADMIN`) | 신청 대기함, 예약 상세, 승인·거절, 직원 배정, 일정, 직원 관리 | 모든 예약 조회·처리, 직원 계정 생성·비활성화·배정 |
| 직원 (`STAFF`) | 내 일정, 배정 상세, 작업 상태 | 본인에게 배정된 예약만 조회·상태 변경 |

직원 정보와 주소는 로그인한 관리자만 생성·비활성화할 수 있다. 고객 계정과 공개 회원가입 기능은 만들지 않는다. 첫 관리자 계정은 운영자가 배포 시 안전하게 초기 생성한다. 현재 직원은 주소 코드로 일정만 조회하며 작업 상태 변경은 제공하지 않는다. 고객 예약 완료 화면에는 접수번호만 보여주고, 접수번호만으로 고객 개인정보를 조회하는 공개 API는 제공하지 않는다.

직원별 스케줄 주소는 관리자가 `/staff/preview/{직원코드}` 형식으로 생성·재발급·비활성화한다. 직원코드는 읽기 전용 일정 조회 권한을 부여하는 비밀값이다. 코드가 포함된 주소는 직원에게만 전달하며 유출 시 재발급한다. 서버는 활성 코드와 직원 상태를 확인한 뒤 해당 직원에게 배정된 일정만 반환한다.

관리자가 직원 주소를 생성하면 복사해서 해당 직원에게 전달한다. 직원은 주소에서 배정 일정, 완료 작업, 월간 캘린더, 고객 전화 연결을 확인한다. 현장 잡기와 작업 상태 변경은 별도 인증과 원자적 배정 처리를 설계한 후 연결한다.

## 3. 예약 상태와 업무 흐름

```mermaid
stateDiagram-v2
  [*] --> REQUESTED: 고객 신청
  REQUESTED --> REJECTED: 관리자 거절
  REQUESTED --> APPROVED: 관리자 수락
  APPROVED --> ASSIGNED: 직원 배정
  ASSIGNED --> IN_PROGRESS: 직원 작업 시작
  IN_PROGRESS --> COMPLETED: 직원 완료 보고
  REQUESTED --> CANCELLED: 관리자 취소
  APPROVED --> CANCELLED: 관리자 취소
  ASSIGNED --> CANCELLED: 관리자 취소 및 직원 통지
```

예약 신청 화면의 필수 항목은 **성함/업체명, 연락처, 주소, 이메일, 서비스 선택(복수 선택 가능), 주차 여부, 개인정보처리방침 동의**다. 문의 내용은 선택이다. 개인정보처리방침은 전문을 볼 수 있는 `약관 보기` 링크와 필수 동의 체크박스를 둔다. 동의하지 않으면 제출할 수 없다. 서비스 선택지는 관리자가 정한 서비스 목록에서 1개 이상 선택한다. 주차 여부는 `가능/불가` 중 하나를 반드시 고른다. 희망 날짜·시간은 현재 요구사항에 없으므로 예약 폼의 필수 항목으로 넣지 않는다. 관리자가 신청을 수락할 때 **확정 일정**을 입력한다. 수락과 배정은 별도 이벤트로 기록한다. 승인만 하고 직원이 없는 예약은 관리자 화면의 `배정 대기` 목록에 남는다. 배정 또는 일정 변경 시 기존 담당 직원과 새 담당 직원에게 알림을 보낸다.

| 예약 폼 순서 | 입력 방식 | 검증 |
| --- | --- | --- |
| 성함/업체명 | 한 줄 텍스트 | 필수, 공백만 입력 불가 |
| 연락처 | 전화번호 | 필수, 형식 검증 |
| 주소 | 주소 검색 또는 직접 입력 | 필수. 상세 주소가 필요하면 별도 입력 |
| 이메일 | 이메일 | 필수, 형식 검증 |
| 서비스 선택 | 체크박스 목록 | 필수, 1개 이상. 서버에서 활성 서비스인지 재검증 |
| 주차 여부 | `가능` / `불가` 라디오 버튼 | 필수 |
| 문의 내용 | 여러 줄 텍스트 | 선택, 길이 제한 |
| 개인정보처리방침 | `약관 보기` + 동의 체크박스 | 동의 필수, 동의한 약관 버전과 시각 기록 |
| 예약하기 | 제출 버튼 | 중복 제출 방지, 성공 시 접수번호와 접수 완료 안내 |

브라우저 검증만 믿지 않고 API에서 같은 규칙을 다시 검사한다. 예약 신청 API에는 요청 속도 제한과 봇 남용 방지 수단을 둔다.

모든 상태 변경은 서버에서 현재 상태와 권한을 확인한 뒤 트랜잭션으로 처리한다. 동일 예약에 대한 동시 승인·배정은 `version` 낙관적 잠금으로 충돌을 감지한다. 알림 발송이 실패해도 예약 상태는 유지하고 재시도한다.

## 4. 데이터 모델

MySQL 8 최초 생성 스크립트와 실행 순서는 [`sql/README.md`](../sql/README.md)에 정리한다. 실제 테이블 정의는 `sql/01_create_tables.sql`을 기준으로 하며, JPA는 스키마를 자동 변경하지 않고 검증만 한다.

| 테이블 | 주요 필드 |
| --- | --- |
| `users` | `id`, `login_id`, `password_hash`, `role`, `status`, `created_at`, `last_login_at` |
| `staff_profiles` | `user_id`, `name`, `phone`, `team` (`users.status`로 계정 활성 상태 관리) |
| `staff_schedule_links` | `id`, `staff_user_id`, `employee_code` (유일), `active`, `created_by_admin_id`, `created_at`, `revoked_at` |
| `auth_sessions` | `id`, `user_id`, `token_hash`, `expires_at`, `revoked_at` |
| `reservations` | `id`, `public_ref`, `customer_or_company_name`, `contact_phone`, `contact_email`, `address`, `parking_available`, `inquiry`, `confirmed_start`, `quoted_amount`, `status`, `assigned_staff_id`, `privacy_policy_version`, `privacy_consented_at`, `version`, `created_at`, `updated_at` |
| `services` | `id`, `name`, `active`, `sort_order` (예약 폼의 서비스 선택지) |
| `reservation_services` | `reservation_id`, `service_id`, `service_name_snapshot` (한 예약의 복수 서비스) |
| `reservation_events` | `id`, `reservation_id`, `actor_user_id`, `actor_type`, `event_type`, `from_status`, `to_status`, `created_at`, `memo` |
| `reservation_photos` | `id`, `reservation_id`, `uploaded_by_staff_id`, `storage_key`, `original_filename`, `content_type`, `byte_size` |
| `device_tokens` | `id`, `user_id`, `platform`, `push_token`, `last_seen_at`, `revoked_at` |
| `notification_outbox` | `id`, `event_id`, `recipient_user_id`, `type`, `payload`, `status`, `attempt_count`, `next_attempt_at` |
| `settlements` | `id`, `reservation_id`, `staff_user_id`, `amount`, `settled_at`, `settled_by_admin_id`, `created_at` (직원별 정산 완료 기록) |

`reservations`의 고객 정보는 업무상 필요한 최소 항목만 저장한다. 개인정보처리방침은 고객에게 보여준 버전과 동의 시각을 기록한다. 직원 API 응답에는 배정 업무에 필요한 연락처·주소만 제공하고 관리자 내부 메모는 제외한다. 현재 최초 스키마는 `sql` 폴더의 번호순 SQL로 관리하고, API 구현 시 Flyway 마이그레이션 도입을 검토한다. 예약 날짜·직원·상태에 인덱스를 둔다.

## 5. 인증과 권한 토큰

MVP는 별도 JWT를 브라우저 저장소에 보관하는 방식보다 **서버가 발급·폐기하는 불투명 세션 토큰**을 권장한다. 관리자·직원이 로그인하면 서버가 세션을 만들고 `Secure`, `HttpOnly`, `SameSite=Lax` 쿠키를 발급한다. 쿠키 값은 JavaScript에서 읽지 않으며 서버에는 토큰 원문 대신 해시를 저장한다. 상태 변경 요청에는 CSRF 방어를 적용한다. 로그아웃, 계정 비활성화, 비밀번호 변경 시 해당 세션을 폐기한다. 장시간 유지가 필요하면 짧은 유휴 시간 제한과 명시적인 재인증 정책을 정한다.

`ADMIN`, `STAFF` 권한은 로그인 응답의 UI 표시뿐 아니라 **모든 API 호출에서 서버가 재검증**한다. 직원 예약 조회는 `assigned_staff_id == 현재 사용자` 조건을 SQL/서비스 계층에서 강제한다. 앱의 푸시 토큰은 인증 토큰이 아니며, 로그인한 사용자에게 등록하고 로그아웃 시 연결을 해제한다.

## 6. API 초안

| 메서드/경로 | 권한 | 기능 |
| --- | --- | --- |
| `GET /api/services` | 공개 | 예약 가능한 서비스 선택지 조회 |
| `POST /api/reservations` | 공개 | 필수 입력·서비스 1개 이상·개인정보 동의 검증 후 예약 접수 |
| `POST /api/auth/login`, `POST /api/auth/logout` | 공개/로그인 | 관리자·직원 세션 생성·폐기 |
| `GET /api/me` | 로그인 | 사용자 역할·정보 |
| `GET /api/admin/reservations` | 관리자 | 상태·날짜별 목록 |
| `GET /api/admin/reservations/dashboard`, `GET /api/admin/reservations/calendar` | 관리자 | 대시보드 집계·기간별 확정 일정 |
| `POST /api/admin/reservations/{id}/approve` | 관리자 | 확정 일정 입력 후 수락 |
| `POST /api/admin/reservations/{id}/reject` | 관리자 | 거절 사유 저장 |
| `PUT /api/admin/reservations/{id}/assignment` | 관리자 | 직원 배정·변경 |
| `PUT /api/admin/reservations/{id}/schedule`, `POST /api/admin/reservations/{id}/cancel` | 관리자 | 확정 일정 변경·취소 |
| `GET /api/admin/staff`, `POST /api/admin/staff` | 관리자 | 직원 조회·등록 |
| `PATCH /api/admin/staff/{id}/status` | 관리자 | 직원 계정 활성화·비활성화 |
| `POST /api/admin/staff/{id}/schedule-link` | 관리자 | 직원별 주소 생성·재발급 |
| `DELETE /api/admin/staff/{id}/schedule-link` | 관리자 | 주소 비활성화 |
| `GET /api/staff/assignments` | 직원 | 내 배정 목록 |
| `GET /api/staff/schedule/{code}` | 해당 직원 | 직원코드의 소유자를 검사한 뒤 해당 직원 일정 반환 |
| `POST /api/staff/available-sites/{id}/claim` | 직원 | 미배정 현장을 본인에게 원자적으로 배정 |
| `PATCH /api/staff/assignments/{id}/status` | 담당 직원 | 작업 시작·완료 |
| `POST /api/devices`, `DELETE /api/devices/{id}` | 로그인 | 푸시 토큰 등록·해제 |
| `GET /api/admin/settlements` | 관리자 | 직원별 시공 완료 작업과 정산 상태 조회 |
| `POST /api/admin/settlements` | 관리자 | 완료 작업의 정산 금액·처리자·처리 시각 기록 |

목록 API에는 페이지네이션을 적용하고, 상태 변경 요청에는 예약 `version` 또는 `If-Match` 값을 넣어 중복 처리와 동시 변경을 감지한다. 공개 예약 신청에는 입력 검증과 요청 속도 제한을 둔다.

정산은 작업 상태와 별도로 관리한다. `COMPLETED` 작업만 정산 대상이고 관리자만 금액을 확정할 수 있다. 동일 예약·직원 조합의 중복 정산은 DB 제약으로 막는다. 정산 완료 표시는 실제 송금 성공과 동일하게 취급하지 않으며, 실제 지급 연동 여부가 정해지면 지급 상태를 별도 필드로 분리한다. 현재 `/admin/settlements/preview`는 이 흐름을 확인하는 브라우저 내 미리보기다.

## 7. Android WebView 앱 구성

1. 모바일 웹에서 관리자·직원 화면을 먼저 완성한다. 로그인, 일정, 승인/배정, 오프라인·오류 화면을 작은 화면에서 검증한다.
2. Android 앱은 WebView로 운영 HTTPS URL을 연다. WebView 쿠키 저장소를 유지해 웹 로그인 세션을 재사용한다. Android 뒤로가기, 파일 선택, 외부 링크, 네트워크 오류 화면을 앱에서 처리한다.
3. 로그인 후 네이티브 앱이 푸시 토큰을 받아 웹 세션에 연결된 `/api/devices`로 등록한다. 푸시에는 고객 이름·주소 대신 예약 ID와 사건 종류만 담는다. 사용자가 알림을 누르면 앱이 해당 예약 URL을 연다.
4. 외부 URL은 웹뷰에서 차단하거나 시스템 브라우저로 열고, JavaScript와 네이티브 사이 메시지 통로는 푸시 토큰 등록·딥 링크처럼 필요한 기능만 허용한다. 브리지 호출의 출처를 검증한다.
5. 앱 재실행·세션 만료·네트워크 끊김·푸시 거부·로그아웃·기기 분실을 Android 실제 기기에서 확인한다. 테스트용 서명 APK를 만들어 제한된 기기에 직접 설치한다.

이번 단계에서는 앱스토어 심사나 공개 배포를 목표로 하지 않는다. 앱 셸은 Android Studio/Kotlin의 WebView로 작게 구현하는 방안을 우선한다. 현재 Next.js 앱은 서버 기능을 전제로 하므로 정적 파일을 앱에 단순 복사하는 방식 대신 배포된 웹 URL을 연다. 앱을 설치하지 않은 관리자·직원도 모바일 브라우저에서 동일한 업무를 처리할 수 있다.

## 8. 단계별 구현

1. **업무 규칙 확정:** 서비스 선택지, 승인/배정 기준, 취소 규칙, 알림 대상·채널, 개인정보처리방침 전문과 보관 기간.
2. **DB와 API:** 마이그레이션, 인증·권한, 예약 상태 전이, 직원 배정, 감사 이력, 충돌 처리.
3. **세 화면:** 고객 비회원 예약 신청, 관리자 대기함·배정, 직원 내 일정. 홈페이지 예약 현황에는 최근 예약의 마스킹한 고객명과 서비스·예약일·확정 일정을 표시한다. 10건 미만이면 예시 항목으로 빈자리를 채운다.
4. **알림:** 이벤트 기반 발송과 재시도, 앱 푸시 토큰 관리.
5. **웹 배포:** HTTPS 도메인, Next.js와 API 운영 서버, MySQL 백업, 접근 로그, 세션 만료 및 개인정보 삭제 정책을 점검한다.
6. **Android 제작:** WebView 앱과 FCM을 연결해 실제 기기에서 테스트하고, 테스트용 서명 APK를 만든다. Play Store 배포는 별도 단계로 남긴다.

## 구현 전에 정할 사항

- 예약 폼의 실제 서비스 선택지와 서비스별 담당 업무
- 개인정보처리방침 전문, 동의 문구, 고객 정보 보관 기간
- 고객에게 예약 접수 확인을 이메일로 보낼지
- 한 예약에 직원 한 명만 배정할지, 여러 명의 팀을 배정할지
- 직원이 완료 처리만 하는지, 사진·작업 보고서도 업로드하는지
- Android 앱을 테스트할 내부 기기 수와 설치·업데이트 전달 방식
