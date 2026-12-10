import type { Metadata } from "next";
import "tdesign-react/dist/tdesign.min.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "官网管理 · 会员空间平台员工工作台",
  description: "参观排班、预约名单与同步异常三个页签的运营后台，数据来自本地 mock 服务。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="t-body">{children}</body>
    </html>
  );
}
