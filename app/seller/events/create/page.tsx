import Link from "next/link";
import styles from "@/app/dashboard/page.module.css";
import createStyles from "./page.module.css";
import { verifySession } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function CreateEventSelectionPage() {
  const session = await verifySession();
  if (!session) redirect("/login");

  return (
    <div className="animate-fade-in">
      <div className={styles.header}>
        <h1 className={styles.title}>Buat Event Baru</h1>
        <p className={styles.subtitle}>Pilih tipe event yang ingin Anda selenggarakan</p>
      </div>

      <div className={createStyles.createGrid}>
        <Link href="/seller/events/create/voting" style={{ textDecoration: 'none' }}>
          <div className={`${styles.card} ${createStyles.eventTypeCard} ${createStyles.votingCard}`}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📊</div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--text-primary)' }}>E-Voting</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', lineHeight: 1.5 }}>
              Buat sistem polling berbayar. Anda dapat menambahkan kandidat, menentukan harga per suara (vote), dan memantau leaderboard secara real-time.
            </p>
          </div>
        </Link>

        <Link href="/seller/events/create/ticket" style={{ textDecoration: 'none' }}>
          <div className={`${styles.card} ${createStyles.eventTypeCard} ${createStyles.ticketCard}`}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🎟️</div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--text-primary)' }}>E-Tiket</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', lineHeight: 1.5 }}>
              Jual tiket untuk event offline/online Anda. Dukungan untuk berbagai kategori tiket (VIP, Reguler, dll) dengan kuota dan harga yang dapat diatur.
            </p>
          </div>
        </Link>
      </div>
    </div>
  );
}
