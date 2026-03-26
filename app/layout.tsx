import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Quote of the Day",
  description: "Get inspired with a random quote every day",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
