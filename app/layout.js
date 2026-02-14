import { Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
});

export const metadata = {
  title: "Cosmic Dash - 우주 무한 달리기",
  description: "초등학생을 위한 모바일 웹 기반 무한 달리기 게임. 우주를 달리며 별을 모으자!",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body className={geist.variable}>
        {children}
      </body>
    </html>
  );
}
