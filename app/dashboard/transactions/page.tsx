import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import styles from "@/app/dashboard/page.module.css";
import { redirect } from "next/navigation";
import Link from "next/link";
import { TransactionControls } from "@/components/transactions/TransactionControls";
import { TransactionPagination } from "@/components/transactions/TransactionPagination";
import { Prisma } from "@prisma/client";

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const session = await verifySession();
  if (!session) redirect("/login");

  const resolvedSearchParams = await searchParams;
  const q = typeof resolvedSearchParams.q === 'string' ? resolvedSearchParams.q : '';
  const status = typeof resolvedSearchParams.status === 'string' ? resolvedSearchParams.status : 'all';
  const type = typeof resolvedSearchParams.type === 'string' ? resolvedSearchParams.type : 'all';
  const page = typeof resolvedSearchParams.page === 'string' ? parseInt(resolvedSearchParams.page) : 1;
  const take = 10;
  const skip = (page - 1) * take;

  const where: Prisma.TransactionWhereInput = {
    userId: session.userId,
  };

  if (q) {
    where.event = { title: { contains: q, mode: 'insensitive' } };
  }

  if (status !== 'all') {
    where.paymentStatus = status;
  } else {
    // Default for buyer transactions view was to only show paid, but now we have a filter.
    // If no filter selected, maybe show all? The previous implementation hardcoded paymentStatus: 'paid'.
    // We should probably show all if 'all' is selected.
  }

  if (type !== 'all') {
    where.type = type;
  }

  const [total, transactions] = await Promise.all([
    prisma.transaction.count({ where }),
    prisma.transaction.findMany({
      where,
      include: {
        event: true,
        votingDetails: { include: { candidate: true } },
        ticketDetails: { include: { ticketCategory: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    })
  ]);

  const totalPages = Math.ceil(total / take);

  return (
    <div className="animate-fade-in">
      <div className={styles.header}>
        <h1 className={styles.title}>Riwayat Transaksi</h1>
        <p className={styles.subtitle}>Semua aktivitas pembelian vote dan tiket Anda</p>
      </div>

      <TransactionControls placeholder="Cari nama event..." />

      <div className={styles.card}>
        {transactions.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)' }}>Belum ada riwayat transaksi yang cocok.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {transactions.map(tx => {
              const isVoting = tx.type === 'voting';
              const detail = isVoting ? tx.votingDetails[0] : tx.ticketDetails[0];
              
              return (
                <div key={tx.id} style={{ 
                  padding: '1rem', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)',
                  display: 'flex', flexDirection: 'column', gap: '1rem',
                  borderLeft: `4px solid ${isVoting ? 'var(--brand-primary)' : 'var(--success)'}`,
                  transition: 'border-color 0.15s',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.25rem' }}>
                        <span style={{ 
                          padding: '0.15rem 0.4rem', borderRadius: '1rem', fontSize: '0.65rem', fontWeight: 700,
                          backgroundColor: isVoting ? 'rgba(99,102,241,0.1)' : 'rgba(16,185,129,0.1)',
                          color: isVoting ? 'var(--brand-primary)' : 'var(--success)'
                        }}>
                          {isVoting ? 'VOTE' : 'TIKET'}
                        </span>
                        <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>{tx.event?.title}</span>
                      </div>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {isVoting && detail && 'candidate' in detail
                          ? `${(detail as any).voteCount} vote → ${(detail as any).candidate?.name}`
                          : !isVoting && detail && 'ticketCategory' in detail
                          ? `${(detail as any).quantity}x ${(detail as any).ticketCategory?.name}`
                          : '-'
                        }
                      </p>
                      <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                        {new Date(tx.createdAt).toLocaleString('id-ID')}
                      </p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-primary)' }}>
                        Rp {Number(tx.amount).toLocaleString('id-ID')}
                      </span>
                      <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                        <span style={{ 
                          display: 'inline-block', padding: '0.1rem 0.3rem', borderRadius: '0.25rem', marginTop: '0.25rem',
                          backgroundColor: tx.paymentStatus === 'paid' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                          color: tx.paymentStatus === 'paid' ? 'var(--success)' : 'var(--warning)',
                          fontWeight: 600
                        }}>
                          {tx.paymentStatus.toUpperCase()}
                        </span>
                      </p>
                      <p style={{ fontSize: '0.6rem', color: 'var(--text-secondary)', fontFamily: 'monospace', marginTop: '0.25rem' }}>
                        {tx.paymentGatewayOrderId || '-'}
                      </p>
                    </div>
                  </div>
                  
                  <div style={{ display: 'flex', gap: '0.75rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                    <Link href={`/events/${tx.type}/${tx.eventId}`} style={{ flex: 1, textAlign: 'center', padding: '0.5rem', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-sm)', fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-primary)', textDecoration: 'none' }}>
                      Lihat Event
                    </Link>
                    {tx.paymentStatus === 'paid' && (
                      <Link href={`/dashboard/transactions/${tx.id}/receipt`} style={{ flex: 1, textAlign: 'center', padding: '0.5rem', backgroundColor: 'var(--text-primary)', borderRadius: 'var(--border-radius-sm)', fontSize: '0.875rem', fontWeight: 500, color: 'var(--bg-primary)', textDecoration: 'none' }}>
                        Unduh Struk
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <TransactionPagination totalPages={totalPages} />
    </div>
  );
}
