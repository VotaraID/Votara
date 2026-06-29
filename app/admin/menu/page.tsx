import { verifySession } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { BarChart3, Users, CalendarCheck, FileText, ShieldCheck, Banknote, Settings, History, Box, Store } from "lucide-react";
import styles from "./page.module.css";

export default async function AdminMenuPage() {
  const session = await verifySession();
  
  if (!session || (session.role !== "admin" && session.role !== "superadmin")) {
    redirect("/login");
  }

  const role = session.role;

  const mainFeatures = [
    { href: "/admin/sellers", label: "Persetujuan Seller", icon: Store },
    { href: "/admin/events", label: "Persetujuan Event", icon: Box },
    { href: "/admin/kyc", label: "Review KYC", icon: ShieldCheck },
    { href: "/admin/withdrawals", label: "Pencairan Dana", icon: Banknote },
  ];

  const superadminFeatures = [
    { href: "/admin/users", label: "Manajemen Pengguna", icon: Users },
    { href: "/admin/events?status=all", label: "Manajemen Event", icon: Box },
    { href: "/admin/settings", label: "Pengaturan Global", icon: Settings },
    { href: "/admin/audit-logs", label: "Log Aktivitas", icon: History },
  ];

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Menu Admin</h1>
        <p className={styles.subtitle}>Pusat kontrol untuk mengelola seluruh platform Votara</p>
      </div>

      <div className={styles.section}>
        <div className={styles.grid}>
          {mainFeatures.map((item) => (
            <Link key={item.href} href={item.href} className={styles.card}>
              <div className={styles.iconWrapper}>
                <item.icon size={24} />
              </div>
              <span className={styles.cardLabel}>{item.label}</span>
            </Link>
          ))}
        </div>
      </div>

      {role === "superadmin" && (
        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>Sistem (Superadmin)</h2>
          <div className={styles.grid}>
            {superadminFeatures.map((item) => (
              <Link key={item.href} href={item.href} className={styles.card}>
                <div className={styles.iconWrapper}>
                  <item.icon size={24} />
                </div>
                <span className={styles.cardLabel}>{item.label}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
