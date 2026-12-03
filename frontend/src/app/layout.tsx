import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "클린스페이스 | 종합청소 전문회사",
  description: "공간의 가치를 높이는 종합청소 전문회사 클린스페이스",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
