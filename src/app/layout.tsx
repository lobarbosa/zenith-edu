import type { Metadata, Viewport } from "next";
import { Arimo, Gelasio, Geist_Mono } from "next/font/google";
import "./globals.css";

// Substitutas de mesma métrica para Arial e Georgia — as fontes da
// apresentação comercial — onde o sistema não as tem. Ver globals.css.
const arimo = Arimo({
  variable: "--font-arimo",
  subsets: ["latin"],
});

const gelasio = Gelasio({
  variable: "--font-gelasio",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "T-Shaped Executive",
  description: "Executive advisory e aceleração de carreira.",
};

export const viewport: Viewport = {
  themeColor: "#0e0e0e",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${arimo.variable} ${gelasio.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
