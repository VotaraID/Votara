import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import styles from "@/app/events/event-detail.module.css";
import { CountdownTimer } from "@/components/CountdownTimer";
import { TicketPurchaseForm } from "@/components/TicketPurchaseForm";
import { verifySession } from "@/lib/auth";
import Link from "next/link";
import { Ticket, MapPin, Store, Calendar, CreditCard, LogIn } from "lucide-react";

export default async function TicketEventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await verifySession();
  const isExpired = false; // will be set below
  
  const event = await prisma.event.findUnique({
    where: { id, type: "ticket", status: "published" },
    include: {
      ticketEvent: {
        include: {
          categories: { orderBy: { displayOrder: "asc" } }
        }
      },
      seller: true
    }
  });

  if (!event || !event.ticketEvent) return notFound();

  const eventExpired = new Date(event.endDate) < new Date();

  // Serialize categories for client component
  const categoriesForForm = event.ticketEvent.categories.map(c => ({
    id: c.id,
    name: c.name,
    description: c.description,
    price: Number(c.price),
    totalQuota: c.totalQuota,
    soldCount: c.soldCount,
  }));

  return (
    <div className={styles.detailContainer}>
      <div className="animate-fade-in">
        {/* Banner */}
        {event.bannerUrl ? (
          <img src={event.bannerUrl} alt={event.title} className={styles.banner} />
        ) : (
          <div className={styles.bannerPlaceholder}><Ticket size={48} /></div>
        )}

        {/* Title & Meta */}
        <h1 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '1rem', color: 'var(--text-primary)', letterSpacing: '-0.02em', lineHeight: 1.1 }}>
          {event.title}
        </h1>
        
        <div className={styles.eventMeta}>
          <span className={styles.metaBadge}><Ticket size={14} /> E-Tiket</span>
          <span className={styles.metaBadge}><MapPin size={14} /> {event.ticketEvent.location}</span>
          <span className={styles.metaBadge}><Store size={14} /> {event.seller.brandName}</span>
          <span className={styles.metaBadge}><Calendar size={14} /> {new Date(event.startDate).toLocaleDateString("id-ID")}</span>
        </div>

        {/* Countdown */}
        <div style={{ marginBottom: '3rem' }}>
          <h2 style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '1rem' }}>
            Sisa Waktu Penjualan
          </h2>
          <CountdownTimer endDate={event.endDate.toISOString()} />
        </div>

        {/* Description */}
        {event.description && (
          <div style={{ marginBottom: '3rem', padding: '1.5rem', backgroundColor: 'var(--bg-primary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
            <h2 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '0.75rem' }}>Deskripsi</h2>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, whiteSpace: 'pre-wrap', fontSize: '0.95rem' }}>{event.description}</p>
          </div>
        )}

        {/* Ticket Categories */}
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <CreditCard size={20} color="var(--text-secondary)" /> Pilih Kategori Tiket
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {event.ticketEvent.categories.map(category => {
              const remaining = category.totalQuota - category.soldCount;
              const percentSold = (category.soldCount / category.totalQuota) * 100;
              const isAlmostSoldOut = remaining <= Math.ceil(category.totalQuota * 0.1);
              const isSoldOut = remaining <= 0;

              return (
                <div key={category.id} className={styles.categoryCard}>
                  <div className={styles.categoryHeader}>
                    <div>
                      <span className={styles.categoryName}>{category.name}</span>
                      {isSoldOut && (
                        <span style={{ marginLeft: '0.5rem', padding: '0.15rem 0.5rem', borderRadius: '1rem', fontSize: '0.7rem', fontWeight: 700, backgroundColor: 'rgba(244, 63, 94, 0.1)', color: 'var(--error)' }}>
                          HABIS
                        </span>
                      )}
                      {!isSoldOut && isAlmostSoldOut && (
                        <span style={{ marginLeft: '0.5rem', padding: '0.15rem 0.5rem', borderRadius: '1rem', fontSize: '0.7rem', fontWeight: 700, backgroundColor: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b' }}>
                          HAMPIR HABIS
                        </span>
                      )}
                    </div>
                    <span className={styles.categoryPrice}>
                      {Number(category.price) > 0 ? `Rp ${Number(category.price).toLocaleString("id-ID")}` : 'GRATIS'}
                    </span>
                  </div>
                  
                  {category.description && (
                    <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                      {category.description}
                    </p>
                  )}
                  
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    Sisa: {remaining.toLocaleString("id-ID")} / {category.totalQuota.toLocaleString("id-ID")} tiket
                  </p>
                  
                  <div className={styles.stockBar}>
                    <div 
                      className={`${styles.stockFill} ${isSoldOut ? styles.stockDanger : isAlmostSoldOut ? styles.stockWarning : ''}`} 
                      style={{ width: `${Math.min(percentSold, 100)}%` }} 
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Purchase Form or Login Gate */}
        {!eventExpired && (
          session ? (
            <TicketPurchaseForm eventId={event.id} categories={categoriesForForm} />
          ) : (
            <div style={{ marginTop: '3rem', padding: '2rem', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-lg)', border: '1px solid var(--border-color)', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '50%', backgroundColor: 'var(--text-primary)', color: 'var(--bg-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Ticket size={24} />
              </div>
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.25rem' }}>Ingin Beli Tiket?</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Anda harus login terlebih dahulu untuk melakukan pembelian tiket ini.</p>
              </div>
              <Link href="/login" style={{ marginTop: '0.5rem', padding: '0.75rem 2rem', backgroundColor: 'var(--text-primary)', color: 'var(--bg-primary)', borderRadius: 'var(--border-radius-full)', textDecoration: 'none', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                <LogIn size={18} /> Login Sekarang
              </Link>
            </div>
          )
        )}
      </div>
    </div>
  );
}
