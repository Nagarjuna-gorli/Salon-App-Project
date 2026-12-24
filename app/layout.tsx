import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SnipSlot — Salon Booking",
  description: "Book salon appointments quickly and easily",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
