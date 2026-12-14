export type StaffLink = {
  id: string;
  name: string;
  role: string;
  code: string;
  active: boolean;
  createdAt: string;
};

export type SiteClaim = { staffId: string; claimedAt: string };
export type SiteClaims = Record<string, SiteClaim>;

const linksKey = "waterproof-mat:staff-links-preview:v1";
const claimsKey = "waterproof-mat:site-claims-preview:v1";

export function readStaffLinks(): StaffLink[] {
  if (typeof window === "undefined") return [];
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(linksKey) ?? "[]");
    if (!Array.isArray(value)) return [];
    return value.flatMap((item: unknown): StaffLink[] => {
      if (!item || typeof item !== "object") return [];
      const data = item as Record<string, unknown>;
      // Keep previously generated preview entries readable after the route change.
      const code = typeof data.code === "string" ? data.code : typeof data.token === "string" ? data.token : null;
      if (typeof data.id !== "string" || typeof data.name !== "string"
        || typeof data.role !== "string" || !code || typeof data.active !== "boolean"
        || typeof data.createdAt !== "string") return [];
      return [{ id: data.id, name: data.name, role: data.role, code, active: data.active, createdAt: data.createdAt }];
    });
  } catch {
    return [];
  }
}

export function saveStaffLinks(links: StaffLink[]): void {
  window.localStorage.setItem(linksKey, JSON.stringify(links));
}

export function generateStaffCode(links: StaffLink[]): string {
  let code: string;
  do {
    code = `ST-${crypto.randomUUID().replaceAll("-", "").slice(0, 8).toUpperCase()}`;
  } while (links.some((link) => link.code === code));
  return code;
}

export function readSiteClaims(): SiteClaims {
  if (typeof window === "undefined") return {};
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(claimsKey) ?? "{}");
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, SiteClaim] =>
      !!entry[1] && typeof entry[1] === "object" && "staffId" in entry[1]
      && "claimedAt" in entry[1] && typeof entry[1].staffId === "string"
      && typeof entry[1].claimedAt === "string"));
  } catch {
    return {};
  }
}

export function claimSite(siteId: string, staffId: string): SiteClaims | null {
  const current = readSiteClaims();
  if (current[siteId]) return null;
  const updated = { ...current, [siteId]: { staffId, claimedAt: new Date().toISOString() } };
  window.localStorage.setItem(claimsKey, JSON.stringify(updated));
  return updated;
}
