# 데이터베이스 스키마

MySQL 8.0.16 이상을 기준으로 합니다. 파일은 최초 설치 순서대로 실행합니다.

| 파일 | 내용 |
| --- | --- |
| `00_create_database.sql` | `waterproof_mat` 데이터베이스 생성, UTF-8 문자셋 설정 |
| `01_create_tables.sql` | 예약, 직원, 인증, 정산, 사진, 알림 테이블과 관계·인덱스 생성 |
| `02_add_staff_position.sql` | 직원 프로필에 직급 칼럼 추가 |
| `03_seed_services.sql` | 고객 예약 폼의 서비스 선택지 등록 |

프로젝트 루트에서 MySQL 명령줄에 접속한 뒤 실행합니다. 암호는 명령줄 인수에 적지 않습니다.

```text
mysql --default-character-set=utf8mb4 -u <관리자계정> -p
mysql> SOURCE sql/00_create_database.sql;
mysql> USE waterproof_mat;
mysql> SOURCE sql/01_create_tables.sql;
mysql> SOURCE sql/02_add_staff_position.sql;
mysql> SOURCE sql/03_seed_services.sql;
mysql> SHOW TABLES;
```

`SOURCE`의 경로는 MySQL 클라이언트를 시작한 디렉터리를 기준으로 합니다. `01_create_tables.sql`은 최초 설치용이며 다시 실행하면 이미 존재하는 테이블 오류가 납니다. 이후 변경은 별도 번호의 SQL 파일로 추가합니다.

## 핵심 관계

- `users`는 관리자와 직원 계정입니다. 고객은 비회원이므로 예약의 고객 정보는 `reservations`에 저장합니다.
- `staff_profiles`와 `staff_schedule_links`는 직원 계정과 각각 1:1입니다. 직급은 `staff_profiles.position`에 저장합니다. `employee_code`가 포함된 주소는 해당 직원의 일정 조회 권한을 가지므로 직원에게만 전달합니다.
- `reservations`는 확정 일정과 담당 직원 한 명을 가집니다. 서비스 복수 선택은 `reservation_services`로 연결합니다.
- `reservation_events`는 상태 변경 이력, `reservation_photos`는 현장 사진의 파일 위치만 기록합니다.
- `settlements`의 행이 없는 완료 예약은 정산 대기입니다. 행이 생기면 정산 완료이며 `reservation_id` 유일 제약으로 중복 정산을 막습니다.
- `auth_sessions`에는 로그인 쿠키 토큰의 해시만 보관합니다. `device_tokens`는 Android 알림용으로 별개입니다.

금액은 `DECIMAL(13,2)`, 시간은 `DATETIME(6)`을 사용합니다. 애플리케이션은 시간을 UTC로 기록하고 한국 시간 표시 시 변환합니다. JPA 엔티티에는 테이블·컬럼명과 `BIGINT` 자동 증가 ID를 명시하고, 운영 환경의 `ddl-auto`는 `validate`를 사용합니다. 역할, 상태 전이, 직원코드 소유권, 완료 후 정산 여부는 API 트랜잭션에서 검사해야 합니다. 최초 관리자 계정과 서비스 목록은 별도의 안전한 초기화 절차로 입력합니다.
