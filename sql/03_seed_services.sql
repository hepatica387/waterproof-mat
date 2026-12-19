-- 고객 예약 폼에서 선택할 서비스입니다.
-- 실행: mysql --default-character-set=utf8mb4 -u <관리자계정> -p waterproof_mat < sql/03_seed_services.sql
-- 이미 존재하는 서비스명은 유지합니다.
SET NAMES utf8mb4;
INSERT IGNORE INTO services (name, active, sort_order) VALUES
  ('공간 맞춤 상담', TRUE, 10),
  ('방수 매트 공급', TRUE, 20),
  ('설치 및 관리 안내', TRUE, 30);
