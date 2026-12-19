-- MySQL 8.0.16+ / 방수 매트 예약 시스템 데이터베이스 생성
-- 실행: mysql -u <관리자계정> -p < sql/00_create_database.sql
-- utf8mb4는 한글과 이모지를 저장하고, 0900_ai_ci는 대소문자 구분 없는 검색에 사용합니다.
CREATE DATABASE IF NOT EXISTS waterproof_mat
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;
