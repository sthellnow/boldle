import type { Metadata, Viewport } from "next";
import { Jua, Gowun_Dodum } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const display = Jua({ weight: "400", preload: false, variable: "--font-display" });
const body = Gowun_Dodum({ weight: "400", preload: false, variable: "--font-body" });

export const metadata: Metadata = { title: "Boldle", description: "트릭컬 리바이브 일일 캐릭터 추리 게임" };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={`${display.variable} ${body.variable}`}>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
