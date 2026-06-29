import { prisma } from "@/lib/prisma";
import styles from "@/app/dashboard/page.module.css";
import { AdminEventActions } from "./AdminEventActions";
import { verifySession } from "@/lib/auth";
import { EventFilter } from "./EventFilter";

export default async function AdminEventsPage({
  searchParams,
}: {
  searchParams?: Promise<{ status?: string }>;
}) {
  const session = await verifySession();
  const isSuperadmin = session?.role === "superadmin";

  const resolvedSearchParams = await searchParams;
  const statusFilter = isSuperadmin && resolvedSearchParams?.status && resolvedSearchParams.status !== "all" 
    ? resolvedSearchParams.status 
    : isSuperadmin && !resolvedSearchParams?.status
      ? "pending"
      : "pending"; // Admin biasa selalu pending

  const pendingEvents = await prisma.event.findMany({
    where: isSuperadmin && resolvedSearchParams?.status === "all" ? {} : { status: statusFilter },
    include: {
      seller: { include: { user: true } },
      votingEvent: { include: { categories: { include: { candidates: true } } } },
      ticketEvent: { include: { categories: true } }
    },
    orderBy: { createdAt: "desc" }
  });

  return (
    <div className="animate-fade-in">
      <div className={styles.header}>
        <h1 className={styles.title}>{isSuperadmin && resolvedSearchParams?.status === "all" ? "Semua Event" : "Persetujuan Event"}</h1>
        <p className={styles.subtitle}>Daftar event yang diajukan oleh penyelenggara</p>
      </div>

      {isSuperadmin && <EventFilter />}

      <div className={styles.card}>
        {pendingEvents.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)' }}>Tidak ada event yang ditemukan.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {pendingEvents.map(event => (
              <div key={event.id} className={styles.eventRow} style={{ padding: '1.25rem', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'space-between', alignItems: 'flex-start', backgroundColor: 'var(--bg-primary)' }}>
                <div style={{ flex: '1 1 300px' }}>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
                    <span style={{ 
                      padding: '0.2rem 0.5rem', borderRadius: '1rem', fontSize: '0.7rem', fontWeight: 'bold',
                      backgroundColor: event.type === 'voting' ? 'rgba(99, 102, 241, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                      color: event.type === 'voting' ? 'var(--brand-primary)' : 'var(--success)'
                    }}>
                      {event.type.toUpperCase()}
                    </span>
                    <h3 style={{ fontWeight: 600, fontSize: '1.125rem', margin: 0 }}>{event.title}</h3>
                  </div>
                  
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
                    Diajukan oleh: <strong>{event.seller.user.fullName}</strong> ({event.seller.brandName})
                  </p>
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                    Periode: {new Date(event.startDate).toLocaleDateString("id-ID")} - {new Date(event.endDate).toLocaleDateString("id-ID")}
                  </p>
                  
                  {event.description && (
                    <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                      {event.description.substring(0, 200)}{event.description.length > 200 ? '...' : ''}
                    </p>
                  )}

                  {event.type === 'voting' && event.votingEvent && (
                    <p style={{ fontSize: '0.875rem' }}>
                      👥 {event.votingEvent.categories?.length || 0} grup / {event.votingEvent.categories?.reduce((sum: number, c: any) => sum + (c.candidates?.length || 0), 0) || 0} kandidat
                    </p>
                  )}

                  {event.type === 'ticket' && event.ticketEvent && (
                    <p style={{ fontSize: '0.875rem' }}>
                      📍 {event.ticketEvent.location} &nbsp;|&nbsp;
                      🎟️ {event.ticketEvent.categories.length} kategori tiket
                    </p>
                  )}
                </div>
                
                <div className={styles.eventRowRight}>
                  <AdminEventActions eventId={event.id} currentStatus={event.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
