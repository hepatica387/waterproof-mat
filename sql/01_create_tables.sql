-- MySQL 8.0.16+ / 최초 1회 실행하는 JPA용 테이블 정의
-- 실행: mysql -u <관리자계정> -p waterproof_mat < sql/01_create_tables.sql
-- PK는 JPA GenerationType.IDENTITY에 맞춘 BIGINT AUTO_INCREMENT입니다.
-- DATETIME(6)은 애플리케이션에서 UTC로 기록합니다.

-- 관리자와 직원의 로그인 계정입니다. 고객 계정은 만들지 않습니다.
CREATE TABLE users (
  id BIGINT NOT NULL AUTO_INCREMENT,
  login_id VARCHAR(120) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(16) NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE',
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  last_login_at DATETIME(6) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_login_id (login_id),
  CONSTRAINT ck_users_role CHECK (role IN ('ADMIN', 'STAFF')),
  CONSTRAINT ck_users_status CHECK (status IN ('ACTIVE', 'DISABLED'))
) ENGINE=InnoDB;

-- 직원 이름, 연락처, 소속을 계정과 1:1로 보관합니다.
CREATE TABLE staff_profiles (
  user_id BIGINT NOT NULL,
  name VARCHAR(80) NOT NULL,
  phone VARCHAR(30) NULL,
  team VARCHAR(80) NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (user_id),
  CONSTRAINT fk_staff_profiles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 직원별 스케줄 주소 코드입니다. 코드는 로그인 토큰이 아니며 재발급 시 같은 행을 갱신합니다.
CREATE TABLE staff_schedule_links (
  id BIGINT NOT NULL AUTO_INCREMENT,
  staff_user_id BIGINT NOT NULL,
  employee_code VARCHAR(40) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by_admin_id BIGINT NOT NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  revoked_at DATETIME(6) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_staff_schedule_links_staff (staff_user_id),
  UNIQUE KEY uq_staff_schedule_links_code (employee_code),
  KEY ix_staff_schedule_links_admin (created_by_admin_id),
  CONSTRAINT fk_staff_links_staff FOREIGN KEY (staff_user_id) REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT fk_staff_links_admin FOREIGN KEY (created_by_admin_id) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 서버 세션입니다. 쿠키의 원문 토큰 대신 SHA-256 해시만 저장합니다.
CREATE TABLE auth_sessions (
  id BIGINT NOT NULL AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  token_hash BINARY(32) NOT NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  last_seen_at DATETIME(6) NULL,
  expires_at DATETIME(6) NOT NULL,
  revoked_at DATETIME(6) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_auth_sessions_token_hash (token_hash),
  KEY ix_auth_sessions_user_expires (user_id, expires_at),
  CONSTRAINT fk_auth_sessions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 고객 예약 폼의 서비스 선택지입니다.
CREATE TABLE services (
  id BIGINT NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INT NOT NULL DEFAULT 0,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_services_name (name),
  KEY ix_services_active_sort (active, sort_order)
) ENGINE=InnoDB;

-- 비회원 고객의 신청, 확정 일정, 배정 및 개인정보 동의 기록입니다.
CREATE TABLE reservations (
  id BIGINT NOT NULL AUTO_INCREMENT,
  public_ref VARCHAR(32) NOT NULL,
  customer_or_company_name VARCHAR(120) NOT NULL,
  contact_phone VARCHAR(30) NOT NULL,
  contact_email VARCHAR(254) NOT NULL,
  address VARCHAR(255) NOT NULL,
  address_detail VARCHAR(255) NULL,
  parking_available BOOLEAN NOT NULL,
  inquiry TEXT NULL,
  confirmed_start DATETIME(6) NULL,
  quoted_amount DECIMAL(13,2) NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'REQUESTED',
  assigned_staff_id BIGINT NULL,
  privacy_policy_version VARCHAR(40) NOT NULL,
  privacy_consented_at DATETIME(6) NOT NULL,
  version BIGINT NOT NULL DEFAULT 0,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_reservations_public_ref (public_ref),
  KEY ix_reservations_status_created (status, created_at),
  KEY ix_reservations_start (confirmed_start),
  KEY ix_reservations_staff_start (assigned_staff_id, confirmed_start),
  CONSTRAINT ck_reservations_status CHECK (status IN ('REQUESTED', 'APPROVED', 'REJECTED', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
  CONSTRAINT ck_reservations_amount CHECK (quoted_amount IS NULL OR quoted_amount >= 0),
  CONSTRAINT fk_reservations_staff FOREIGN KEY (assigned_staff_id) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 한 예약의 복수 서비스를 연결하고 신청 당시 서비스명을 보존합니다.
CREATE TABLE reservation_services (
  reservation_id BIGINT NOT NULL,
  service_id BIGINT NOT NULL,
  service_name_snapshot VARCHAR(120) NOT NULL,
  PRIMARY KEY (reservation_id, service_id),
  KEY ix_reservation_services_service (service_id),
  CONSTRAINT fk_reservation_services_reservation FOREIGN KEY (reservation_id) REFERENCES reservations (id) ON DELETE RESTRICT,
  CONSTRAINT fk_reservation_services_service FOREIGN KEY (service_id) REFERENCES services (id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 승인, 거절, 배정, 상태 변경의 감사 이력입니다. 비회원 신청은 actor_user_id가 비어 있습니다.
CREATE TABLE reservation_events (
  id BIGINT NOT NULL AUTO_INCREMENT,
  reservation_id BIGINT NOT NULL,
  actor_user_id BIGINT NULL,
  actor_type VARCHAR(16) NOT NULL,
  event_type VARCHAR(32) NOT NULL,
  from_status VARCHAR(20) NULL,
  to_status VARCHAR(20) NULL,
  memo VARCHAR(500) NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY ix_reservation_events_reservation_created (reservation_id, created_at),
  KEY ix_reservation_events_actor (actor_user_id),
  CONSTRAINT ck_reservation_events_actor_type CHECK (actor_type IN ('CUSTOMER', 'ADMIN', 'STAFF', 'SYSTEM')),
  CONSTRAINT fk_reservation_events_reservation FOREIGN KEY (reservation_id) REFERENCES reservations (id) ON DELETE RESTRICT,
  CONSTRAINT fk_reservation_events_actor FOREIGN KEY (actor_user_id) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 직원의 현장 사진 메타데이터입니다. 실제 파일은 별도 저장소에 둡니다.
CREATE TABLE reservation_photos (
  id BIGINT NOT NULL AUTO_INCREMENT,
  reservation_id BIGINT NOT NULL,
  uploaded_by_staff_id BIGINT NOT NULL,
  storage_key VARCHAR(255) NOT NULL,
  original_filename VARCHAR(255) NOT NULL,
  content_type VARCHAR(100) NOT NULL,
  byte_size BIGINT NOT NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_reservation_photos_storage_key (storage_key),
  KEY ix_reservation_photos_reservation (reservation_id, created_at),
  KEY ix_reservation_photos_staff (uploaded_by_staff_id),
  CONSTRAINT ck_reservation_photos_size CHECK (byte_size > 0),
  CONSTRAINT fk_reservation_photos_reservation FOREIGN KEY (reservation_id) REFERENCES reservations (id) ON DELETE RESTRICT,
  CONSTRAINT fk_reservation_photos_staff FOREIGN KEY (uploaded_by_staff_id) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 완료된 작업의 직원별 정산 기록입니다. 한 예약은 한 번만 정산합니다.
CREATE TABLE settlements (
  id BIGINT NOT NULL AUTO_INCREMENT,
  reservation_id BIGINT NOT NULL,
  staff_user_id BIGINT NOT NULL,
  amount DECIMAL(13,2) NOT NULL,
  settled_at DATETIME(6) NOT NULL,
  settled_by_admin_id BIGINT NOT NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_settlements_reservation (reservation_id),
  KEY ix_settlements_staff_settled (staff_user_id, settled_at),
  KEY ix_settlements_admin (settled_by_admin_id),
  CONSTRAINT ck_settlements_amount CHECK (amount >= 0),
  CONSTRAINT fk_settlements_reservation FOREIGN KEY (reservation_id) REFERENCES reservations (id) ON DELETE RESTRICT,
  CONSTRAINT fk_settlements_staff FOREIGN KEY (staff_user_id) REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT fk_settlements_admin FOREIGN KEY (settled_by_admin_id) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Android 앱의 푸시 발송 대상입니다. 푸시 토큰은 로그인 세션 토큰과 다릅니다.
CREATE TABLE device_tokens (
  id BIGINT NOT NULL AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  platform VARCHAR(16) NOT NULL,
  push_token VARCHAR(512) NOT NULL,
  last_seen_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  revoked_at DATETIME(6) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_device_tokens_push_token (push_token),
  KEY ix_device_tokens_user (user_id, revoked_at),
  CONSTRAINT ck_device_tokens_platform CHECK (platform IN ('ANDROID')),
  CONSTRAINT fk_device_tokens_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 예약 이벤트에 따른 알림을 재시도 가능한 큐에 기록합니다.
CREATE TABLE notification_outbox (
  id BIGINT NOT NULL AUTO_INCREMENT,
  event_id BIGINT NOT NULL,
  recipient_user_id BIGINT NOT NULL,
  type VARCHAR(40) NOT NULL,
  payload JSON NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'PENDING',
  attempt_count INT NOT NULL DEFAULT 0,
  next_attempt_at DATETIME(6) NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  sent_at DATETIME(6) NULL,
  PRIMARY KEY (id),
  KEY ix_notification_outbox_retry (status, next_attempt_at),
  KEY ix_notification_outbox_event (event_id),
  KEY ix_notification_outbox_recipient (recipient_user_id),
  CONSTRAINT ck_notification_outbox_status CHECK (status IN ('PENDING', 'SENDING', 'SENT', 'FAILED')),
  CONSTRAINT ck_notification_outbox_attempts CHECK (attempt_count >= 0),
  CONSTRAINT fk_notification_outbox_event FOREIGN KEY (event_id) REFERENCES reservation_events (id) ON DELETE RESTRICT,
  CONSTRAINT fk_notification_outbox_recipient FOREIGN KEY (recipient_user_id) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB;
