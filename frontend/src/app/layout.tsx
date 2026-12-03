import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "WATERPROOF MAT | 방수 매트와 공간 서비스", description: "방수 매트 제품과 공간 맞춤 상담, 설치 안내 서비스를 소개합니다." };
export default function RootLayout({ children }: LayoutProps<"/">) { return <html lang="ko"><body>{children}</body></html>; }
