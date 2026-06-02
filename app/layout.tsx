import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";

import { ThemeBootstrap } from "@/components/ThemeBootstrap";
import { AuthProvider } from "@/contexts/AuthContext";

import "./globals.css";

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Prompt Optimizer — split-pane",
  description:
    "Generate, run, judge, and rank prompt variants across model families.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="uk" data-theme="dark" className={jetbrainsMono.variable} suppressHydrationWarning>
      <head>
        <ThemeBootstrap />
      </head>
      <body className="min-h-screen flex flex-col">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
