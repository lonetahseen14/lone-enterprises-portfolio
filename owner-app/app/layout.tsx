import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LONE ENTERPRISES Owner",
  description: "Official business management app for LONE ENTERPRISES.",
  applicationName: "LONE ENTERPRISES Owner",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}