import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import styles from "./layout.module.css";
import { Navbar } from "@/components/Navbar";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Votara | Platform E-Voting & E-Ticket",
  description: "Platform E-Voting dan penjualan E-Tiket modern terpercaya di Indonesia.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Baca sesi dari cookie di sisi server
  const session = await verifySession();

  let user = null;
  if (session?.userId) {
    try {
      const dbUser = await prisma.user.findUnique({
        where: { id: session.userId },
        select: { fullName: true, email: true, role: true },
      });
      user = dbUser;
    } catch {
      // Tidak berhasil membaca user, anggap tidak login
    }
  }

  return (
    <html lang="id" className={`${inter.variable}`}>
      <head>
        <script
          type="text/javascript"
          src={process.env.MIDTRANS_IS_PRODUCTION === "true" 
            ? "https://app.midtrans.com/snap/snap.js" 
            : "https://app.sandbox.midtrans.com/snap/snap.js"}
          data-client-key={process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY}
          async
        />
      </head>
      <body>
        <Navbar user={user} />

        <main className={styles.main}>
          {children}
        </main>

        <footer className={`${styles.footer} ${user ? styles.footerHiddenMobile : ''}`}>
          &copy; {new Date().getFullYear()} Votara. All rights reserved.
        </footer>
        
        {user && <MobileBottomNav role={user.role} />}
      </body>
    </html>
  );
}
