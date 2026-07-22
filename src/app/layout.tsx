import type { Metadata } from "next";
import Shell from "@/components/Shell";
import AuthCallbackRedirect from "@/components/AuthCallbackRedirect";
import "./globals.css";

export const metadata: Metadata = {
  title: "Client Portal — Voxa",
  description: "See your calls, appointments, and team",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthCallbackRedirect />
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
