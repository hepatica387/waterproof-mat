-- 직원 생성 화면의 직급을 저장합니다.
-- 실행: mysql -u <관리자계정> -p waterproof_mat < sql/02_add_staff_position.sql
-- 기존 직원의 직급은 NULL로 두고, 새 직원은 API에서 필수 입력으로 받습니다.
ALTER TABLE staff_profiles
  ADD COLUMN position VARCHAR(80) NULL AFTER team;
