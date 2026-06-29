"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import styles from "../app/page.module.css";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { motion } from "framer-motion";
import { Search } from "lucide-react";

type EventItem = {
  id: string;
  title: string;
  price: string;
  date: string;
};

interface LandingPageClientProps {
  votingEvents: EventItem[];
  ticketEvents: EventItem[];
}

type SearchResult = {
  id: string;
  type: string;
  title: string;
  price: string;
  meta: string;
};

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 }
};

export function LandingPageClient({ votingEvents, ticketEvents }: LandingPageClientProps) {
  const [activeTab, setActiveTab] = useState<"voting" | "ticket">("voting");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [visibleVoting, setVisibleVoting] = useState(10);
  const [visibleTicket, setVisibleTicket] = useState(10);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setHasSearched(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(`/api/events/search?q=${encodeURIComponent(searchQuery)}&type=all`);
        const data = await res.json();
        setSearchResults(data.events || []);
        setHasSearched(true);
      } catch {
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={`animate-fade-in ${styles.pageContainer}`}>
      <section className={styles.hero}>
        <motion.h1 
          initial={{ y: 20, opacity: 0 }} 
          animate={{ y: 0, opacity: 1 }} 
          className={styles.title}
        >
          Satu Platform untuk Voting & Ticketing
        </motion.h1>
        <motion.p 
          initial={{ y: 20, opacity: 0 }} 
          animate={{ y: 0, opacity: 1 }} 
          transition={{ delay: 0.1 }}
          className={styles.subtitle}
        >
          Dukung kandidat favoritmu dengan mudah, atau dapatkan tiket event terbaik di kota Anda dalam hitungan detik.
        </motion.p>
        <motion.div 
          initial={{ y: 20, opacity: 0 }} 
          animate={{ y: 0, opacity: 1 }} 
          transition={{ delay: 0.2 }}
          style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}
        >
          <Link href="#events"><Button variant="primary">Jelajahi Event</Button></Link>
          <Link href="/seller/events/create"><Button variant="secondary">Buat Event</Button></Link>
        </motion.div>
      </section>

      {/* Search Bar */}
      <div className={styles.searchContainer} style={{ position: 'relative' }}>
        <div style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }}>
          <Search size={20} />
        </div>
        <input
          type="text"
          className={styles.searchInput}
          style={{ paddingLeft: '3rem' }}
          placeholder="Cari event voting atau tiket..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Search Results */}
      {hasSearched && (
        <section style={{ marginBottom: '2rem' }}>
          <h2 className={styles.sectionTitle}>
            Hasil Pencarian: &quot;{searchQuery}&quot; ({searchResults.length} ditemukan)
          </h2>
          {searchResults.length === 0 ? (
            <p className={styles.noResults}>Tidak ada event yang cocok dengan pencarian Anda.</p>
          ) : (
            <motion.div variants={containerVariants} initial="hidden" animate="show" className={styles.grid}>
              {searchResults.map((event, index) => (
                <motion.div key={event.id} variants={itemVariants} className={index === 0 ? styles.largeCard : ''}>
                  <Link href={`/events/${event.type}/${event.id}`} style={{ textDecoration: 'none' }}>
                    <Card
                      isLarge={index === 0}
                      title={event.title}
                      description={event.meta}
                      price={event.price}
                      footerContent={
                        <Button variant="primary">
                          {event.type === 'voting' ? 'Vote Sekarang' : 'Beli Tiket'}
                        </Button>
                      }
                    />
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          )}
        </section>
      )}

      {/* Default tabs */}
      {!hasSearched && (
        <section id="events">
          <div className={styles.tabs}>
            <button
              className={`${styles.tab} ${activeTab === 'voting' ? styles.active : ''}`}
              onClick={() => setActiveTab('voting')}
            >
              E-Voting Aktif
            </button>
            <button
              className={`${styles.tab} ${activeTab === 'ticket' ? styles.active : ''}`}
              onClick={() => setActiveTab('ticket')}
            >
              E-Ticket Event
            </button>
          </div>

          {activeTab === "voting" && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <h2 className={styles.sectionTitle}>Event Voting Sedang Berlangsung</h2>
              <motion.div variants={containerVariants} initial="hidden" animate="show" className={styles.grid}>
                {votingEvents.length > 0 ? votingEvents.slice(0, visibleVoting).map((event, index) => (
                  <motion.div key={event.id} variants={itemVariants} className={index === 0 ? styles.largeCard : ''}>
                    <Link href={`/events/voting/${event.id}`} style={{ textDecoration: 'none', height: '100%', display: 'block' }}>
                      <Card
                        isLarge={index === 0}
                        title={event.title}
                        description={event.date}
                        price={event.price}
                        footerContent={<Button variant="primary" size="sm">Vote Sekarang</Button>}
                      />
                    </Link>
                  </motion.div>
                )) : <p className={styles.noResults}>Tidak ada event voting saat ini.</p>}
              </motion.div>
              {votingEvents.length > visibleVoting && (
                <div style={{ display: 'flex', justifyContent: 'center', marginTop: '2rem' }}>
                  <Button variant="secondary" onClick={() => setVisibleVoting(prev => prev + 10)}>Tampilkan Lebih Banyak</Button>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === "ticket" && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <h2 className={styles.sectionTitle}>Event Tiket Tersedia</h2>
              <motion.div variants={containerVariants} initial="hidden" animate="show" className={styles.grid}>
                {ticketEvents.length > 0 ? ticketEvents.slice(0, visibleTicket).map((event, index) => (
                  <motion.div key={event.id} variants={itemVariants} className={index === 0 ? styles.largeCard : ''}>
                    <Link href={`/events/ticket/${event.id}`} style={{ textDecoration: 'none', height: '100%', display: 'block' }}>
                      <Card
                        isLarge={index === 0}
                        title={event.title}
                        description={event.date}
                        price={event.price}
                        footerContent={<Button variant="primary" size="sm">Beli Tiket</Button>}
                      />
                    </Link>
                  </motion.div>
                )) : <p className={styles.noResults}>Tidak ada event tiket saat ini.</p>}
              </motion.div>
              {ticketEvents.length > visibleTicket && (
                <div style={{ display: 'flex', justifyContent: 'center', marginTop: '2rem' }}>
                  <Button variant="secondary" onClick={() => setVisibleTicket(prev => prev + 10)}>Tampilkan Lebih Banyak</Button>
                </div>
              )}
            </motion.div>
          )}
        </section>
      )}
    </motion.div>
  );
}
