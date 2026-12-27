import type { Metadata } from "next";
import { Geist, Geist_Mono, Outfit, Manrope, Inter } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/pocketbase-server";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Epixum - Data Stack",
  description: "Plataforma de gestión educativa",
  icons: {
    icon: '/epixum-logo.png',
  },
};

async function SessionHeader() {
  const user = await getCurrentUser();
  if (user?.collectionName !== "users") return <Header user={null} />;
  const { id, name, avatar, role } = user;
  return <Header user={{ id, name, avatar, role }} />;
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="dark">
      <head>
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${outfit.variable} ${manrope.variable} ${inter.variable} antialiased`}
      >
        <Suspense fallback={null}>
          <SessionHeader />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
