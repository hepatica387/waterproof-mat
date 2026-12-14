export type SettlementRecord = { amount: number; settledAt: string };
export type SettlementMap = Record<string, SettlementRecord>;

const key = "waterproof-mat:settlement-preview:v1";

export function readSettlements(): SettlementMap {
  if (typeof window === "undefined") return {};
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(key) ?? "{}");
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(
      Object.entries(value).filter((entry): entry is [string, SettlementRecord] =>
        !!entry[1] && typeof entry[1] === "object" && "amount" in entry[1] && "settledAt" in entry[1]
        && typeof entry[1].amount === "number" && typeof entry[1].settledAt === "string"),
    );
  } catch {
    return {};
  }
}

export function saveSettlement(jobId: string, amount: number): SettlementMap {
  const updated = { ...readSettlements(), [jobId]: { amount, settledAt: new Date().toISOString() } };
  window.localStorage.setItem(key, JSON.stringify(updated));
  return updated;
}
