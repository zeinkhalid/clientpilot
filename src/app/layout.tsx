import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClientPilot — AI Gmail Command Center for Freelancers",
  description:
    "Turn your multi-client Gmail inbox into an automated Client Command Center with AI task extraction, scope-creep protection, sentiment alerts, and 1-click drafts.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#090b10] font-sans text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}
