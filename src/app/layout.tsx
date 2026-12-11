import type { Metadata } from "next";
import { SiteFooter } from "@/components/SiteFooter/SiteFooter";
import "./globals.css";

export const metadata: Metadata = {
  title: "Survivordle",
  description: "An unofficial daily Survivor castaway guessing game.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
