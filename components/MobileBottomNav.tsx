"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./MobileBottomNav.module.css";
import { LayoutDashboard, Ticket, FileText, User, Users, Store, Settings, Box, Home, History, Menu } from "lucide-react";

export function MobileBottomNav({ role }: { role?: string }) {
  const pathname = usePathname();

  // Hide on auth pages
  if (pathname.startsWith("/login") || pathname.startsWith("/register")) {
    return null;
  }

  // Links for User
  const userLinks = [
    { href: "/", label: "Beranda", icon: Home },
    { href: "/dashboard/tickets", label: "Tiket & Vote", icon: Ticket },
    { href: "/dashboard/transactions", label: "Transaksi", icon: FileText },
    { href: "/dashboard/profile", label: "Profil", icon: User },
  ];

  // Links for Seller
  const sellerLinks = [
    { href: "/", label: "Beranda", icon: Home },
    { href: "/seller", label: "Bisnis", icon: Store },
    { href: "/seller/events", label: "Event", icon: Box },
    { href: "/seller/organizers", label: "Tim", icon: Users },
    { href: "/seller/transactions", label: "Transaksi", icon: FileText },
    { href: "/dashboard/profile", label: "Profil", icon: User },
  ];

  // Links for Admin
  const adminLinks = [
    { href: "/", label: "Beranda", icon: Home },
    { href: "/admin/overview", label: "Statistik", icon: LayoutDashboard },
    { href: "/admin/transactions", label: "Transaksi", icon: FileText },
    { href: "/admin/menu", label: "Lainnya", icon: Menu },
    { href: "/dashboard/profile", label: "Profil", icon: User },
  ];

  // Links for Superadmin
  const superadminLinks = [
    { href: "/", label: "Beranda", icon: Home },
    { href: "/admin/overview", label: "Statistik", icon: LayoutDashboard },
    { href: "/admin/transactions", label: "Transaksi", icon: FileText },
    { href: "/admin/menu", label: "Lainnya", icon: Menu },
    { href: "/dashboard/profile", label: "Profil", icon: User },
  ];

  let links = userLinks;
  if (role === "seller") links = sellerLinks;
  if (role === "admin") links = adminLinks;
  if (role === "superadmin") links = superadminLinks;

  return (
    <nav className={styles.bottomNav}>
      {links.map((link) => {
        const Icon = link.icon;
        // Exact match or sub-path match for active state
        const isActive = pathname === link.href || (pathname.startsWith(link.href) && link.href !== "/dashboard" && link.href !== "/seller" && link.href !== "/admin/overview");
        // Fix for exact dashboard match
        const isStrictActive = link.href === "/dashboard" ? pathname === "/dashboard" : 
                               link.href === "/seller" ? pathname === "/seller" : 
                               isActive;

        return (
          <Link 
            key={link.href} 
            href={link.href}
            className={`${styles.navItem} ${isStrictActive ? styles.active : ""}`}
          >
            <Icon size={24} />
            <span>{link.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
