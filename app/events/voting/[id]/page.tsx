import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import styles from "@/app/events/event-detail.module.css";
import { verifySession } from "@/lib/auth";
import { BarChart, Wallet, Store, Users } from "lucide-react";
import { VotingEventClient } from "./VotingEventClient";

export default async function VotingEventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await verifySession();
  
  const event = await prisma.event.findUnique({
    where: { id, type: "voting", status: "published" },
    include: {
      votingEvent: {
        include: {
          categories: {
            include: {
              candidates: { orderBy: { voteCount: "desc" } }
            },
            orderBy: { createdAt: "asc" }
          }
        }
      },
      seller: true
    }
  });

  if (!event || !event.votingEvent || event.votingEvent.categories.length === 0) return notFound();

  let totalVotes = 0;
  event.votingEvent.categories.forEach(cat => {
    cat.candidates.forEach(c => totalVotes += Number(c.voteCount));
  });

  const minPrice = Math.min(...event.votingEvent.categories.map(c => Number(c.pricePerVote)));

  return (
    <div className={styles.detailContainer}>
      <div className="animate-fade-in">
        {/* Banner */}
        {event.bannerUrl ? (
          <img src={event.bannerUrl} alt={event.title} className={styles.banner} />
        ) : (
          <div className={styles.bannerPlaceholder}><BarChart size={48} /></div>
        )}

        {/* Title & Meta */}
        <h1 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '1rem', color: 'var(--text-primary)', letterSpacing: '-0.02em', lineHeight: 1.1 }}>
          {event.title}
        </h1>
        
        <div className={styles.eventMeta}>
          <span className={styles.metaBadge}><BarChart size={14} /> E-Voting</span>
          <span className={styles.metaBadge}><Wallet size={14} /> Mulai Rp {minPrice.toLocaleString("id-ID")} / vote</span>
          <span className={styles.metaBadge}><Store size={14} /> {event.seller.brandName}</span>
          <span className={styles.metaBadge}><Users size={14} /> {totalVotes.toLocaleString("id-ID")} suara</span>
        </div>

        {/* Description */}
        {event.description && (
          <div style={{ marginBottom: '3rem', padding: '1.5rem', backgroundColor: 'var(--bg-primary)', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
            <h2 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '0.75rem' }}>Deskripsi</h2>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, whiteSpace: 'pre-wrap', fontSize: '0.95rem' }}>{event.description}</p>
          </div>
        )}

        {/* Interactive Client Component for Categories, Leaderboard, and Voting Form */}
        <VotingEventClient 
          event={JSON.parse(JSON.stringify(event, (key, value) =>
            typeof value === 'bigint'
              ? value.toString()
              : value // return everything else unchanged
          ))} 
          isLoggedIn={!!session} 
        />
      </div>
    </div>
  );
}
