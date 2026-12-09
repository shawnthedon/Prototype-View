import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Prototype-View — Spatial Workstation",
  description: "Interactive portfolio, project showcase and collaboration workstation."
};

export const viewport: Viewport = {
  themeColor: "#0b0f17",
  colorScheme: "dark"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}