import { prisma } from "@/lib/prisma";
import styles from "@/app/dashboard/page.module.css";
import { verifySession } from "@/lib/auth";
import { redirect } from "next/navigation";

import { SearchInput } from "@/components/ui/SearchInput";

export default async function AuditLogsPage({
  searchParams,
}: {
  searchParams?: Promise<{ page?: string, q?: string }>;
}) {
  const session = await verifySession();
  if (!session || session.role !== "superadmin") {
    redirect("/admin/overview");
  }

  const resolvedSearchParams = await searchParams;
  const currentPage = Number(resolvedSearchParams?.page) || 1;
  const take = 20;
  const skip = (currentPage - 1) * take;
  const query = resolvedSearchParams?.q || "";

  const whereClause = query ? {
    OR: [
      { action: { contains: query, mode: "insensitive" as any } },
      { user: { fullName: { contains: query, mode: "insensitive" as any } } },
      { user: { email: { contains: query, mode: "insensitive" as any } } }
    ]
  } : {};

  const [logs, totalCount] = await Promise.all([
    prisma.auditLog.findMany({
      where: whereClause,
      include: {
        user: {
          select: { fullName: true, email: true, role: true }
        }
      },
      orderBy: { createdAt: 'desc' },
      take,
      skip
    }),
    prisma.auditLog.count({ where: whereClause })
  ]);

  const totalPages = Math.ceil(totalCount / take);

  return (
    <div className="animate-fade-in">
      <div className={styles.header}>
        <h1 className={styles.title}>Log Aktivitas Sistem</h1>
        <p className={styles.subtitle}>Riwayat lengkap aktivitas pengguna dan transaksi (Superadmin Only).</p>
      </div>

      <div style={{ marginBottom: '1.5rem' }}>
        <SearchInput placeholder="Cari nama, email, atau aksi (misal: LOGIN)..." />
      </div>

      <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '1.5rem', borderRadius: '16px', border: '1px solid var(--border-color)', overflowX: 'auto' }}>
        {logs.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)' }}>Belum ada log aktivitas yang tercatat.</p>
        ) : (
          <>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '800px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
                  <th style={{ padding: '1rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Waktu</th>
                  <th style={{ padding: '1rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Pengguna</th>
                  <th style={{ padding: '1rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Aksi</th>
                  <th style={{ padding: '1rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Entitas</th>
                  <th style={{ padding: '1rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Alamat IP</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log: any) => (
                  <tr key={log.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '1rem', color: 'var(--text-primary)', fontSize: '0.875rem' }}>
                      {new Intl.DateTimeFormat('id-ID', {
                        day: '2-digit', month: 'short', year: 'numeric',
                        hour: '2-digit', minute: '2-digit'
                      }).format(new Date(log.createdAt))}
                    </td>
                    <td style={{ padding: '1rem' }}>
                      {log.user ? (
                        <>
                          <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.875rem' }}>{log.user.fullName}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{log.user.email}</div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--brand-primary)', textTransform: 'uppercase' }}>{log.user.role}</div>
                        </>
                      ) : (
                        <div style={{ color: 'var(--text-secondary)', fontStyle: 'italic', fontSize: '0.875rem' }}>Sistem / Guest</div>
                      )}
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <span style={{ 
                        padding: '0.25rem 0.5rem', 
                        borderRadius: '0.25rem', 
                        fontSize: '0.75rem', 
                        fontWeight: 600,
                        backgroundColor: 'var(--bg-tertiary)',
                        color: 'var(--text-primary)'
                      }}>
                        {log.action}
                      </span>
                    </td>
                    <td style={{ padding: '1rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                      {log.entityType ? (
                        <>
                          <div><strong>{log.entityType}</strong></div>
                          <div style={{ fontSize: '0.75rem', fontFamily: 'monospace' }}>{log.entityId}</div>
                        </>
                      ) : '-'}
                    </td>
                    <td style={{ padding: '1rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                      {log.ipAddress || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem', marginTop: '2rem' }}>
                {currentPage > 1 && (
                  <a href={`?page=${currentPage - 1}`} style={{ padding: '0.5rem 1rem', border: '1px solid var(--border-color)', borderRadius: '8px', color: 'var(--text-primary)' }}>
                    Sebelumnya
                  </a>
                )}
                <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                  Halaman {currentPage} dari {totalPages}
                </span>
                {currentPage < totalPages && (
                  <a href={`?page=${currentPage + 1}`} style={{ padding: '0.5rem 1rem', border: '1px solid var(--border-color)', borderRadius: '8px', color: 'var(--text-primary)' }}>
                    Selanjutnya
                  </a>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
