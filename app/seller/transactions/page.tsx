import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import styles from "@/app/dashboard/page.module.css";
import { redirect } from "next/navigation";
import { TransactionControls } from "@/components/transactions/TransactionControls";
import { TransactionPagination } from "@/components/transactions/TransactionPagination";
import { ExportButton } from "@/components/transactions/ExportButton";
import { Prisma } from "@prisma/client";

export default async function SellerTransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const session = await verifySession();
  if (!session || session.role !== "seller") redirect("/login");

  const sellerProfile = await prisma.sellerProfile.findUnique({
    where: { userId: session.userId }
  });

  if (!sellerProfile) redirect("/seller/kyc");

  // Parse search params
  const resolvedSearchParams = await searchParams;
  const q = typeof resolvedSearchParams.q === 'string' ? resolvedSearchParams.q : '';
  const status = typeof resolvedSearchParams.status === 'string' ? resolvedSearchParams.status : 'all';
  const type = typeof resolvedSearchParams.type === 'string' ? resolvedSearchParams.type : 'all';
  const page = typeof resolvedSearchParams.page === 'string' ? parseInt(resolvedSearchParams.page) : 1;
  const take = 10;
  const skip = (page - 1) * take;

  // Build where clause
  const where: Prisma.TransactionWhereInput = {
    event: { sellerId: sellerProfile.id },
  };

  if (q) {
    where.OR = [
      { event: { title: { contains: q, mode: 'insensitive' } } },
      { user: { fullName: { contains: q, mode: 'insensitive' } } },
      { user: { email: { contains: q, mode: 'insensitive' } } },
      { guestEmail: { contains: q, mode: 'insensitive' } }
    ];
  }

  if (status !== 'all') {
    where.paymentStatus = status;
  }

  if (type !== 'all') {
    where.event = {
      ...where.event as any,
      type: type,
    };
  }

  // Fetch data
  const [total, transactions] = await Promise.all([
    prisma.transaction.count({ where }),
    prisma.transaction.findMany({
      where,
      include: {
        event: { select: { title: true, type: true } },
        user: { select: { fullName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    })
  ]);

    const totalPages = Math.ceil(total / take);

  // Build export url with current params
  const searchParamsObj = new URLSearchParams();
  if (q) searchParamsObj.set('q', q);
  if (status !== 'all') searchParamsObj.set('status', status);
  if (type !== 'all') searchParamsObj.set('type', type);
  const exportUrl = `/api/seller/transactions/export?${searchParamsObj.toString()}`;

  return (
    <div className="animate-fade-in">
      <div className={styles.header} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className={styles.title}>Riwayat Transaksi Penjualan</h1>
          <p className={styles.subtitle}>Daftar semua transaksi yang terjadi pada event Anda</p>
        </div>
        <ExportButton url={exportUrl} filename="Laporan_Transaksi_Seller.xlsx" />
      </div>
      
      <TransactionControls />

      <div className={styles.card}>
        <div className={styles.desktopOnly} style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '800px' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
                <th style={{ padding: '1rem', color: 'var(--text-secondary)' }}>Tanggal</th>
                <th style={{ padding: '1rem', color: 'var(--text-secondary)' }}>Event</th>
                <th style={{ padding: '1rem', color: 'var(--text-secondary)' }}>Pembeli</th>
                <th style={{ padding: '1rem', color: 'var(--text-secondary)', textAlign: 'right' }}>Total Transaksi</th>
                <th style={{ padding: '1rem', color: 'var(--text-secondary)', textAlign: 'right' }}>Potongan Komisi</th>
                <th style={{ padding: '1rem', color: 'var(--text-secondary)', textAlign: 'right' }}>Pendapatan Bersih</th>
                <th style={{ padding: '1rem', color: 'var(--text-secondary)' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                    Belum ada transaksi yang cocok dengan kriteria pencarian.
                  </td>
                </tr>
              ) : (
                transactions.map(tx => (
                  <tr key={tx.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '1rem' }}>
                      {new Date(tx.createdAt).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <span style={{ fontWeight: 600 }}>{tx.event.title}</span>
                      <br/>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                        {tx.event.type}
                      </span>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      {tx.user?.fullName || 'Guest'}
                      <br/>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        {tx.user?.email || tx.guestEmail}
                      </span>
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'right', fontWeight: 600 }}>
                      Rp {Number(tx.amount).toLocaleString('id-ID')}
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'right', color: 'var(--error)' }}>
                      -Rp {Number(tx.commissionAmount).toLocaleString('id-ID')}
                      <br/>
                      <span style={{ fontSize: '0.75rem' }}>({Number(tx.commissionRate)}%)</span>
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'right', color: 'var(--success)', fontWeight: 700 }}>
                      Rp {Number(tx.sellerNetAmount).toLocaleString('id-ID')}
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <span style={{ 
                        padding: '0.25rem 0.5rem', 
                        borderRadius: '1rem', 
                        fontSize: '0.75rem', 
                        fontWeight: 600,
                        backgroundColor: tx.paymentStatus === 'paid' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                        color: tx.paymentStatus === 'paid' ? 'var(--success)' : 'var(--warning)'
                      }}>
                        {tx.paymentStatus.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile View: Transaction Cards */}
        <div className={styles.mobileOnly}>
          {transactions.length === 0 ? (
            <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem 0' }}>
              Belum ada transaksi yang cocok dengan kriteria pencarian.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {transactions.map(tx => (
                <div key={`mob-${tx.id}`} style={{ padding: '1.25rem', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', backgroundColor: 'var(--bg-primary)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                    <div>
                      <span style={{ 
                        display: 'inline-block',
                        padding: '0.2rem 0.5rem', 
                        borderRadius: '1rem', 
                        fontSize: '0.7rem', 
                        fontWeight: 'bold',
                        marginBottom: '0.25rem',
                        backgroundColor: tx.event.type === 'voting' ? 'rgba(99, 102, 241, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                        color: tx.event.type === 'voting' ? 'var(--brand-primary)' : 'var(--success)'
                      }}>
                        {tx.event.type.toUpperCase()}
                      </span>
                      <h3 style={{ fontWeight: 600, fontSize: '1rem', margin: 0, lineHeight: 1.2 }}>{tx.event.title}</h3>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                        {new Date(tx.createdAt).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    <span style={{ 
                      padding: '0.25rem 0.5rem', 
                      borderRadius: '1rem', 
                      fontSize: '0.75rem', 
                      fontWeight: 600,
                      backgroundColor: tx.paymentStatus === 'paid' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                      color: tx.paymentStatus === 'paid' ? 'var(--success)' : 'var(--warning)'
                    }}>
                      {tx.paymentStatus.toUpperCase()}
                    </span>
                  </div>
                  
                  <div style={{ padding: '0.75rem 0', borderTop: '1px dashed var(--border-color)', borderBottom: '1px dashed var(--border-color)', marginBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem', fontSize: '0.875rem' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Pembeli:</span>
                      <span style={{ fontWeight: 500, textAlign: 'right' }}>
                        {tx.user?.fullName || 'Guest'}<br/>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 400 }}>{tx.user?.email || tx.guestEmail}</span>
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem', fontSize: '0.875rem' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Total Bayar:</span>
                      <span>Rp {Number(tx.amount).toLocaleString('id-ID')}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Potongan ({Number(tx.commissionRate)}%):</span>
                      <span style={{ color: 'var(--error)' }}>- Rp {Number(tx.commissionAmount).toLocaleString('id-ID')}</span>
                    </div>
                  </div>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>Pendapatan Bersih:</span>
                    <span style={{ fontWeight: 700, color: 'var(--success)', fontSize: '1.125rem' }}>
                      Rp {Number(tx.sellerNetAmount).toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <TransactionPagination totalPages={totalPages} />
    </div>
  );
}
