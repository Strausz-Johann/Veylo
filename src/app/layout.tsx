import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Veylo · Cofre Inteligente",
  description:
    "Cofre de senhas moderno, fluido e zero-knowledge com criptografia AES-256-GCM no cliente — ecossistema Kairo.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${inter.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="min-h-screen bg-[#0D0F15] text-slate-100 font-sans antialiased selection:bg-[#9B5CFF]/35 selection:text-white">
        {children}
      </body>
    </html>
  );
}
