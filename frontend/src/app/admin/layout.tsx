"use client";

import { usePathname } from "next/navigation";
import AdminAuthGate from "../../components/AdminAuthGate";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/admin/login") return children;
  return <AdminAuthGate>{children}</AdminAuthGate>;
}
