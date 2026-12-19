import type { Metadata, Viewport } from "next";
import { Secular_One, Heebo, Gveret_Levin } from "next/font/google";
import "./globals.css";

const display = Secular_One({
  weight: "400",
  subsets: ["hebrew", "latin"],
  variable: "--font-display",
});
const body = Heebo({
  subsets: ["hebrew", "latin"],
  variable: "--font-body",
});
const hand = Gveret_Levin({
  weight: "400",
  subsets: ["hebrew", "latin"],
  variable: "--font-hand",
});

export const metadata: Metadata = {
  title: "משה מנע · אתר זיכרון",
  description: "אתר זיכרון משפחתי למשה מנע: סיפורים, הודעות, תמונות ומילים מכל מי שהכיר אותו.",
};

export const viewport: Viewport = {
  themeColor: "#f6ecd9",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="he" dir="rtl" className={`${display.variable} ${body.variable} ${hand.variable}`}>
      <body>{children}</body>
    </html>
  );
}
