import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FlowForge AI — Free Visual AI Flow Builder",
  description:
    "Build AI workflows visually with drag-and-drop nodes. 100% free, runs entirely in your browser — no API keys, no paid tools.",
  keywords: [
    "AI flow builder",
    "Flowise alternative",
    "Langflow alternative",
    "free AI tool",
    "browser LLM",
    "WebLLM",
    "visual workflow",
  ],
  authors: [{ name: "FlowForge AI" }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
        suppressHydrationWarning
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
