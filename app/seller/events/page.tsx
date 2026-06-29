import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import styles from "../../dashboard/page.module.css";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/Button";

export default async function SellerEventsPage() {
  const session = await verifySession();
  if (!session) redirect("/login");

  const seller = await prisma.sellerProfile.findUnique({
    where: { userId: session.userId },
  });

  if (!seller) redirect("/dashboard");

  const events = await prisma.event.findMany({
    where: { sellerId: seller.id },
    orderBy: { createdAt: 'desc' },
    include: {
      votingEvent: { include: { categories: { include: { candidates: true } } } },
      ticketEvent: { include: { categories: true } }
    }
  });

  return (
    <div className="animate-fade-in">
      <div className={`${styles.header} ${styles.headerFlex}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className={styles.title}>Manajemen Event</h1>
          <p className={styles.subtitle}>Kelola semua event voting dan tiket Anda</p>
        </div>
        <Link href="/seller/events/create" style={{ width: '100%' }}>
          <Button type="button" variant="primary" style={{ width: '100%' }}>+ Buat Event Baru</Button>
        </Link>
      </div>

      <div className={styles.card}>
        {events.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)' }}>Anda belum membuat event apapun.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {events.map(event => (
              <div key={event.id} className={styles.eventRow} style={{ padding: '1rem', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'var(--bg-primary)' }}>
                <div>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
                    <span style={{ 
                      padding: '0.25rem 0.5rem', 
                      borderRadius: '1rem', 
                      fontSize: '0.75rem', 
                      fontWeight: 'bold',
                      backgroundColor: event.type === 'voting' ? 'rgba(99, 102, 241, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                      color: event.type === 'voting' ? 'var(--brand-primary)' : 'var(--success)'
                    }}>
                      {event.type.toUpperCase()}
                    </span>
                    <h3 style={{ fontWeight: 600, fontSize: '1.125rem', margin: 0 }}>{event.title}</h3>
                  </div>
                  
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                    {new Date(event.startDate).toLocaleDateString("id-ID")} - {new Date(event.endDate).toLocaleDateString("id-ID")}
                  </p>
                  
                  {event.type === 'voting' && (
                    <p style={{ fontSize: '0.875rem', marginTop: '0.5rem' }}>
                      {event.votingEvent?.categories?.length || 0} Grup | {event.votingEvent?.categories?.reduce((sum: number, c: any) => sum + (c.candidates?.length || 0), 0) || 0} Kandidat
                    </p>
                  )}
                  {event.type === 'ticket' && (
                    <p style={{ fontSize: '0.875rem', marginTop: '0.5rem' }}>
                      {event.ticketEvent?.categories.length} Kategori Tiket | Lokasi: {event.ticketEvent?.location}
                    </p>
                  )}
                </div>
                
                <div className={styles.eventRowRight} style={{ textAlign: 'right' }}>
                  <span style={{ 
                    display: 'inline-block',
                    padding: '0.25rem 0.75rem',
                    borderRadius: 'var(--border-radius-sm)',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    backgroundColor: event.status === 'pending' ? 'rgba(245, 158, 11, 0.1)' : 
                                     event.status === 'published' ? 'rgba(16, 185, 129, 0.1)' : 'var(--bg-secondary)',
                    color: event.status === 'pending' ? '#f59e0b' : 
                           event.status === 'published' ? 'var(--success)' : 'var(--text-secondary)',
                    textTransform: 'capitalize'
                  }}>
                    {event.status}
                  </span>
                  
                  <div style={{ marginTop: '1rem' }}>
                    <Link href={`/seller/events/${event.id}`}>
                      <Button variant="secondary" style={{ fontSize: '0.8rem', padding: '0.25rem 0.75rem', height: 'auto' }}>
                        Detail & Penugasan
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
