import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import styles from "../page.module.css";
import { redirect } from "next/navigation";
import { ProfileLogoutButton } from "./ProfileLogoutButton";
import Link from "next/link";
import { LayoutDashboard, User as UserIcon, Mail, ShieldCheck } from "lucide-react";

import { TwoFactorSettings } from "@/components/profile/TwoFactorSettings";

export default async function ProfilePage() {
  const session = await verifySession();
  if (!session) redirect("/login");

  const [user, wallet] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.userId },
    }),
    prisma.wallet.findUnique({
      where: { userId: session.userId },
    })
  ]);

  if (!user) redirect("/login");

  return (
    <div className="animate-fade-in">
      <div className={styles.header}>
        <h1 className={styles.title}>Ringkasan Akun</h1>
        <p className={styles.subtitle}>Selamat datang kembali, {user.fullName}!</p>
      </div>

      <div className={styles.card} style={{ maxWidth: '600px', margin: '0 auto', border: 'none', background: 'transparent', padding: '0', boxShadow: 'none' }}>
        
        {/* Avatar & Header Profile */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '2rem', textAlign: 'center' }}>
          <div style={{ width: '80px', height: '80px', borderRadius: '50%', backgroundColor: 'var(--brand-primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem', fontWeight: 700, marginBottom: '1rem', boxShadow: '0 4px 14px rgba(99, 102, 241, 0.3)' }}>
            {user.fullName.charAt(0).toUpperCase()}
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>{user.fullName}</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>{user.email}</p>
        </div>

        {/* Ringkasan Akun (Stat Cards) */}
        <div className={styles.statRow} style={{ marginBottom: '2rem' }}>
          <div className={styles.statCard}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
              <span className={styles.statLabel} style={{ marginBottom: 0 }}>Saldo Wallet</span>
              <Link href="/dashboard/wallet" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--brand-primary)', textDecoration: 'none', padding: '0.25rem 0.5rem', backgroundColor: 'rgba(99, 102, 241, 0.1)', borderRadius: '4px', transition: 'background-color 0.2s' }}>
                Tarik Saldo
              </Link>
            </div>
            <span className={styles.statValue}>
              Rp {Number(wallet?.balance || 0).toLocaleString("id-ID")}
            </span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statLabel}>Tipe Akun</span>
            <span className={styles.statValue} style={{ textTransform: 'capitalize' }}>
              {user.role}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
          <Link href="/dashboard/profile/edit" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '1rem', backgroundColor: 'var(--brand-primary)', color: 'white', borderRadius: 'var(--border-radius-md)', textDecoration: 'none', fontWeight: 600, transition: 'all 0.2s', boxShadow: '0 4px 12px rgba(99, 102, 241, 0.25)' }}>
            Edit Profil
          </Link>
          <ProfileLogoutButton />
        </div>

        <TwoFactorSettings enabled={user.twoFactorEnabled} method={user.twoFactorMethod} />
      </div>
    </div>
  );
}
