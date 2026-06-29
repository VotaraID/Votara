"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./layout.module.css";
import { LayoutDashboard, User, Ticket, History, Wallet, Store, Shield, Menu, X, ChevronLeft, ChevronRight } from "lucide-react";

export function DashboardSidebar({ role = "buyer" }: { role?: string }) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);

  const navItems = [
    { href: "/dashboard", label: "Ringkasan", icon: LayoutDashboard },
    { href: "/dashboard/tickets", label: "Tiket Saya", icon: Ticket },
    { href: "/dashboard/transactions", label: "Riwayat Transaksi", icon: History },
    { href: "/dashboard/wallet", label: "In-App Wallet", icon: Wallet },
  ];

  if (role === "seller") {
    navItems.push({ href: "/seller", label: "Panel Seller", icon: Store });
  } else if (role !== "admin" && role !== "superadmin") {
    navItems.push({ href: "/dashboard/become-seller", label: "Jadi Seller", icon: Store });
  }

  if (role === "admin" || role === "superadmin") {
    navItems.push({ href: "/admin/overview", label: "Admin Panel", icon: Shield });
  }

  return (
    <>
      <button 
        className={styles.mobileMenuBtn} 
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Toggle Menu"
      >
        {isOpen ? <X size={20} /> : <Menu size={20} />}
        <span style={{ marginLeft: '0.5rem' }}>Menu Utama</span>
      </button>

      <aside className={`${styles.sidebar} ${isOpen ? styles.sidebarOpen : ""} ${isMinimized ? styles.sidebarMinimized : ""}`}>
        <button 
          className={styles.collapseBtn}
          onClick={() => setIsMinimized(!isMinimized)}
          aria-label={isMinimized ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isMinimized ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>

        <div className={styles.sidebarScroll}>
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.navItem} ${isActive ? styles.active : ""}`}
                title={isMinimized ? item.label : undefined}
              >
                <Icon size={18} />
                <span className={`${styles.navLabel} ${isMinimized ? styles.labelHidden : ""}`}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </aside>
    </>
  );
}
