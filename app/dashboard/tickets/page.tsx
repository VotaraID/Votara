import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import styles from "@/app/dashboard/page.module.css";
import { redirect } from "next/navigation";
import { TicketCardActions } from "./TicketCardActions";
import { TicketControls } from "@/components/tickets/TicketControls";
import { TransactionPagination } from "@/components/transactions/TransactionPagination";
import { Prisma } from "@prisma/client";

export default async function MyTicketsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const session = await verifySession();
  if (!session) redirect("/login");

  const resolvedSearchParams = await searchParams;
  const q = typeof resolvedSearchParams.q === 'string' ? resolvedSearchParams.q : '';
  const page = typeof resolvedSearchParams.page === 'string' ? parseInt(resolvedSearchParams.page) : 1;
  const take = 10;
  const skip = (page - 1) * take;

  const where: Prisma.TicketWhereInput = {
    detail: {
      transaction: {
        userId: session.userId,
        paymentStatus: 'paid',
        ...(q ? {
          event: {
            title: {
              contains: q,
              mode: 'insensitive'
            }
          }
        } : {})
      }
    }
  };

  const [total, tickets] = await Promise.all([
    prisma.ticket.count({ where }),
    prisma.ticket.findMany({
      where,
      include: {
        detail: {
          include: {
            ticketCategory: true,
            transaction: {
              include: {
                event: {
                  include: {
                    ticketEvent: true
                  }
                }
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    })
  ]);

  const allTickets = tickets.map(ticket => ({
    ...ticket,
    categoryName: ticket.detail.ticketCategory?.name || '-',
    eventTitle: ticket.detail.transaction.event?.title || 'Event',
    location: ticket.detail.transaction.event?.ticketEvent?.location || '-',
    purchasedAt: ticket.detail.transaction.paidAt || ticket.createdAt,
  }));

  const totalPages = Math.ceil(total / take);

  return (
    <div className="animate-fade-in">
      <div className={styles.header}>
        <h1 className={styles.title}>Tiket Saya</h1>
        <p className={styles.subtitle}>Daftar tiket event yang telah Anda beli</p>
      </div>

      <TicketControls placeholder="Cari tiket atau event..." />

      <div className={styles.card}>
        {allTickets.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)' }}>Anda belum memiliki tiket yang cocok.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {allTickets.map(ticket => (
              <div key={ticket.id} style={{ 
                padding: '1rem', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', 
                display: 'flex', flexDirection: 'column',
                borderLeft: `4px solid ${ticket.status === 'valid' ? 'var(--success)' : ticket.status === 'used' ? 'var(--text-secondary)' : 'var(--error)'}`
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <h3 style={{ fontWeight: 600, fontSize: '1rem', marginBottom: '0.25rem' }}>
                    {ticket.eventTitle}
                  </h3>
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                    Kategori: {ticket.categoryName}
                  </p>
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                    Lokasi: {ticket.location}
                  </p>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                    Dibeli: {new Date(ticket.purchasedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ 
                    display: 'inline-flex', alignItems: 'center', gap: '0.25rem', whiteSpace: 'nowrap',
                    padding: '0.25rem 0.75rem', borderRadius: 'var(--border-radius-sm)', fontSize: '0.8rem', fontWeight: 600,
                    backgroundColor: ticket.status === 'valid' ? 'rgba(16,185,129,0.1)' : 'var(--bg-secondary)',
                    color: ticket.status === 'valid' ? 'var(--success)' : 'var(--text-secondary)',
                    textTransform: 'uppercase'
                  }}>
                    {ticket.status === 'valid' ? '✅ Valid' : ticket.status === 'used' ? '✓ Terpakai' : '❌ Batal'}
                  </span>
                </div>
                </div>
                
                <div style={{ width: '100%', marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
                  <TicketCardActions 
                    qrCodeHash={ticket.qrCodeHash} 
                    pdfFilePath={ticket.pdfFilePath} 
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <TransactionPagination totalPages={totalPages} />
      )}
    </div>
  );
}
