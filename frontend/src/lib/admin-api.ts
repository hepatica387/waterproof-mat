export type Page<T> = { items: T[]; page: number; totalItems: number; totalPages: number };
export type Reservation = { id: number; publicRef: string; customerOrCompanyName: string; contactPhone: string; address: string; confirmedStart: string | null; quotedAmount: number | null; status: string; assignedStaffId: number | null; services: string[]; version: number; createdAt: string };
export type Staff = { id: number; status: string; name: string; phone: string | null; position: string | null; employeeCode: string | null; linkActive: boolean };
export type Settlement = { reservationId: number; publicRef: string; customerOrCompanyName: string; staffId: number; confirmedStart: string; amount: number | null; settledAt: string | null; completionMemo: string | null; photoIds: number[] };
export type Dashboard = { totalReservations: number; requested: number; assignmentWaiting: number; completed: number; activeQuotedAmount: number };

export async function adminApi<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body) headers.set("Content-Type", "application/json");
  if (init?.method && init.method !== "GET") {
    const response = await fetch("/api/auth/csrf", { credentials: "same-origin", cache: "no-store" });
    if (!response.ok) throw new Error("보안 토큰을 가져올 수 없습니다.");
    const { token }: { token: string } = await response.json();
    headers.set("X-XSRF-TOKEN", token);
  }
  const response = await fetch(`/api/admin${path}`, { ...init, headers, credentials: "same-origin", cache: "no-store" });
  if (!response.ok) throw new Error(response.status === 409 ? "상태가 변경되었습니다. 새로고침 후 다시 시도해 주세요." : `요청에 실패했습니다. (${response.status})`);
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const won = (amount: number | null | undefined) => amount == null ? "—" : `${new Intl.NumberFormat("ko-KR").format(amount)}원`;
export const dateTime = (value: string | null | undefined) => value ? new Date(value).toLocaleString("ko-KR") : "미정";
export const statusLabel: Record<string, string> = { REQUESTED: "예약 신청", APPROVED: "배정 대기", ASSIGNED: "배정 완료", IN_PROGRESS: "시공 중", COMPLETED: "시공 완료", REJECTED: "거절", CANCELLED: "취소" };
