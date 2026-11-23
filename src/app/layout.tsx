import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Survivordle",
  description: "An unofficial daily Survivor castaway guessing game.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
