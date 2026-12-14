export type ReservationStatus = "예약접수 (배정대기)" | "기사배정 완료" | "현장 시공중" | "시공 완료";
export type Reservation = {
  id: string; date: string; time: string; customer: string; phone: string; address: string;
  service: string; detail: string; amount: number; initialStatus: ReservationStatus; staff: string;
};

export const assignmentKey = "waterproof-mat:admin-assignments-preview:v1";

export const reservations: Reservation[] = [
  { id: "WM-2404", date: "2026-12-05", time: "13:00", customer: "강동현", phone: "0507-****-9900", address: "경기도 고양시 일산서구 대화동", service: "층간소음매트 맞춤시공", detail: "거실·복도·주방 / 기초 실측", amount: 1190000, initialStatus: "예약접수 (배정대기)", staff: "" },
  { id: "WM-2403", date: "2026-12-05", time: "10:00", customer: "한소희", phone: "0507-****-3322", address: "경기도 성남시 분당구 정자동", service: "욕실 힐링 환풍기 교체", detail: "욕실 1개소 / 교체 상담", amount: 480000, initialStatus: "기사배정 완료", staff: "김민수" },
  { id: "WM-2402", date: "2026-12-04", time: "16:30", customer: "정우성", phone: "0507-****-5432", address: "서울시 마포구 아현동", service: "욕실/주방 나노코팅", detail: "욕실 2개소 + 주방 올인원", amount: 460000, initialStatus: "현장 시공중", staff: "김민수" },
  { id: "WM-2401", date: "2026-12-04", time: "14:00", customer: "이지은", phone: "0507-****-5678", address: "경기도 고양시 일산동구 식사동", service: "에어컨 분해청소", detail: "2in1 세트 (스탠드+벽걸이)", amount: 170000, initialStatus: "시공 완료", staff: "김민수" },
];

export const engineers = [
  { name: "김민수", role: "에어컨/환풍기", rating: "4.9", reviews: "412건", available: true },
  { name: "박준영", role: "나노코팅 전문", rating: "4.9", reviews: "289건", available: true },
  { name: "이정훈", role: "홈청소·매트", rating: "5.0", reviews: "530건", available: true },
  { name: "최성호", role: "종합 홈케어", rating: "4.8", reviews: "195건", available: false },
];

export function readAssignmentOverrides(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(assignmentKey) ?? "{}");
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
  } catch { return {}; }
}
