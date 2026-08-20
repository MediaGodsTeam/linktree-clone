import type { Metadata } from "next";
import { Fraunces, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin", "cyrillic"],
  variable: "--font-display",
  weight: ["400", "500", "600"]
});

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  variable: "--font-body"
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono"
});

export const metadata: Metadata = {
  title: "Link in bio + analytics",
  description: "Один шаблон, глубокая аналитика переходов."
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru">
      <body
        className={`${fraunces.variable} ${inter.variable} ${jetbrainsMono.variable} font-body text-ink`}
      >
        {children}
      </body>
    </html>
  );
}
