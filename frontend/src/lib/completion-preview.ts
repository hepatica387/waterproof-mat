export type CompletionRecord = { completedAt: string };
export type CompletionMap = Record<string, CompletionRecord>;

const key = "waterproof-mat:staff-completion-preview:v1";

export function readCompletions(): CompletionMap {
  if (typeof window === "undefined") return {};
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(key) ?? "{}");
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(
      Object.entries(value).filter((entry): entry is [string, CompletionRecord] =>
        !!entry[1] && typeof entry[1] === "object" && "completedAt" in entry[1] && typeof entry[1].completedAt === "string"),
    );
  } catch {
    return {};
  }
}

export function saveCompletion(jobId: string): CompletionMap {
  const updated = { ...readCompletions(), [jobId]: { completedAt: new Date().toISOString() } };
  window.localStorage.setItem(key, JSON.stringify(updated));
  return updated;
}
