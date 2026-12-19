import type { Metadata } from "next";
import { Suspense } from "react";
import StaffSchedule from "./StaffSchedule";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function StaffCodePage({ params }: { params: Promise<{ code: string }> }) {
  return <Suspense fallback={<main>직원 일정을 불러오는 중입니다.</main>}><StaffCodeContent params={params} /></Suspense>;
}

async function StaffCodeContent({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <StaffSchedule code={code} />;
}
