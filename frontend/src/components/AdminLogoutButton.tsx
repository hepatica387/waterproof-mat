"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLogoutButton({ className }: { className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    try {
      const csrfResponse = await fetch("/api/auth/csrf", { credentials: "same-origin", cache: "no-store" });
      if (!csrfResponse.ok) throw new Error("CSRF request failed");
      const { token }: { token: string } = await csrfResponse.json();
      const response = await fetch("/api/auth/logout", {
        method: "POST", credentials: "same-origin", headers: { "X-XSRF-TOKEN": token },
      });
      if (!response.ok) throw new Error("Logout failed");
      window.sessionStorage.removeItem("waterproof-mat:admin-return-path");
      router.replace("/admin/login");
    } catch { setBusy(false); window.alert("로그아웃에 실패했습니다. 잠시 후 다시 시도해 주세요."); }
  }

  return <button type="button" className={className} onClick={() => void logout()} disabled={busy}>{busy ? "처리 중…" : "로그아웃"}</button>;
}
