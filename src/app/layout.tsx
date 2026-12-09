import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Command Center Sukamiskin",
  description: "Sistem Informasi Command Center Kelurahan Sukamiskin",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}