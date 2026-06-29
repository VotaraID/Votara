"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./Navbar.module.css";
import { LogIn, Hexagon } from "lucide-react";
import { NotificationBell } from "./NotificationBell";
import { UserProfileMenu } from "./UserProfileMenu";

interface NavbarProps {
  user?: {
    fullName: string;
    email: string;
    role: string;
  } | null;
}

export function Navbar({ user }: NavbarProps) {
  const pathname = usePathname();
  


  const isDashboardRoute = pathname.startsWith("/dashboard") || pathname.startsWith("/seller") || pathname.startsWith("/admin");

  return (
    <header className={`${styles.header} ${isDashboardRoute ? styles.hideOnMobileDashboard : ""}`}>
      <div className={styles.logo}>
        <Hexagon fill="var(--text-primary)" color="var(--text-primary)" size={24} />
        <Link href="/" style={{ textDecoration: 'none', color: 'inherit' }}>Votara</Link>
      </div>
      <nav className={styles.nav}>
        {user ? (
          <div style={{ display: "flex", alignItems: "center", gap: "1.5rem" }}>
            <NotificationBell />
            <UserProfileMenu user={user} />
          </div>
        ) : (
          <Link href="/login" className={styles.navLink} style={{ fontWeight: 600, color: "var(--text-primary)" }}>
            <LogIn size={16} />
            Masuk
          </Link>
        )}
      </nav>
    </header>
  );
}
