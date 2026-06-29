import { prisma } from "@/lib/prisma";
import styles from "@/app/dashboard/page.module.css";
import { verifySession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { AdminUserActions } from "./AdminUserActions";

import { SearchInput } from "@/components/ui/SearchInput";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string }>;
}) {
  const session = await verifySession();
  if (!session || session.role !== "superadmin") {
    redirect("/admin/overview");
  }

  const resolvedSearchParams = await searchParams;
  const query = resolvedSearchParams?.q || "";

  const users = await prisma.user.findMany({
    where: query ? {
      OR: [
        { fullName: { contains: query, mode: "insensitive" } },
        { email: { contains: query, mode: "insensitive" } },
      ],
    } : {},
    include: {
      wallet: true,
      _count: {
        select: { transactions: true }
      },
      sellerProfile: {
        include: {
          _count: { select: { events: true } }
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  return (
    <div className="animate-fade-in">
      <div className={styles.header}>
        <h1 className={styles.title}>Manajemen Pengguna</h1>
        <p className={styles.subtitle}>Statistik pengguna dan pengaturan role (Superadmin Only).</p>
      </div>
      
      <div style={{ marginBottom: '1.5rem' }}>
        <SearchInput placeholder="Cari nama atau email pengguna..." />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {users.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)' }}>Tidak ada pengguna yang ditemukan.</p>
        ) : (
          users.map((u) => (
          <div key={u.id} style={{ 
            backgroundColor: 'var(--bg-secondary)', 
            padding: '1.5rem', 
            borderRadius: '16px', 
            border: '1px solid var(--border-color)',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem'
          }}>
            {/* Top Row: User Info & Status */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '1.1rem' }}>{u.fullName}</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{u.email}</div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span style={{ 
                  padding: '0.25rem 0.5rem', 
                  borderRadius: '999px', 
                  fontSize: '0.75rem', 
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  backgroundColor: u.role === 'superadmin' ? '#f3e8ff' : u.role === 'admin' ? '#dbeafe' : u.role === 'seller' ? '#fef3c7' : '#f3f4f6',
                  color: u.role === 'superadmin' ? '#7e22ce' : u.role === 'admin' ? '#1d4ed8' : u.role === 'seller' ? '#d97706' : '#4b5563'
                }}>
                  {u.role}
                </span>
                <span style={{ 
                  padding: '0.25rem 0.5rem', 
                  borderRadius: '999px', 
                  fontSize: '0.75rem', 
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  backgroundColor: u.status === 'active' ? 'var(--success-light, #ecfdf5)' : 'var(--error-light, #fef2f2)',
                  color: u.status === 'active' ? 'var(--success, #10b981)' : 'var(--error, #ef4444)'
                }}>
                  {u.status}
                </span>
              </div>
            </div>

            {/* Middle Row: Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '1rem', padding: '1rem 0', borderTop: '1px solid var(--border-color)', borderBottom: '1px solid var(--border-color)' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>Total Transaksi</div>
                <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{u._count.transactions}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>Event (Seller)</div>
                <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{u.sellerProfile?._count.events || 0}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>Saldo Wallet</div>
                <div style={{ fontWeight: 600, color: 'var(--brand-primary)' }}>Rp {Number(u.wallet?.balance || 0).toLocaleString("id-ID")}</div>
              </div>
            </div>

            {/* Bottom Row: Actions */}
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <AdminUserActions userId={u.id} currentRole={u.role} currentStatus={u.status} isSelf={u.id === session.userId} />
            </div>
          </div>
        )))}
      </div>
    </div>
  );
}
