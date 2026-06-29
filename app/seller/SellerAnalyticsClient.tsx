"use client";

import { useState, useMemo } from "react";
import styles from "../dashboard/page.module.css";

type TransactionDTO = {
  id: string;
  amount: number;
  commissionAmount: number;
  sellerNetAmount: number;
  createdAt: string;
  eventId: string;
  eventTitle: string;
};

export default function SellerAnalyticsClient({ transactions }: { transactions: TransactionDTO[] }) {
  const [filterMonth, setFilterMonth] = useState<string>("all");
  const [filterEvent, setFilterEvent] = useState<string>("all");

  // Get unique months from transactions (e.g., "2026-06")
  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    transactions.forEach(tx => {
      const date = new Date(tx.createdAt);
      months.add(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`);
    });
    return Array.from(months).sort().reverse();
  }, [transactions]);

  // Get unique events from transactions
  const availableEvents = useMemo(() => {
    const events = new Map<string, string>();
    transactions.forEach(tx => {
      if (!events.has(tx.eventId)) {
        events.set(tx.eventId, tx.eventTitle);
      }
    });
    return Array.from(events.entries());
  }, [transactions]);

  // Filter transactions
  const filteredTransactions = useMemo(() => {
    return transactions.filter(tx => {
      let matchMonth = true;
      let matchEvent = true;

      if (filterMonth !== "all") {
        const date = new Date(tx.createdAt);
        const txMonth = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        matchMonth = txMonth === filterMonth;
      }

      if (filterEvent !== "all") {
        matchEvent = tx.eventId === filterEvent;
      }

      return matchMonth && matchEvent;
    });
  }, [transactions, filterMonth, filterEvent]);

  // Calculate Aggregates
  const totalGross = filteredTransactions.reduce((acc, curr) => acc + curr.amount, 0);
  const totalCommission = filteredTransactions.reduce((acc, curr) => acc + curr.commissionAmount, 0);
  const totalNet = filteredTransactions.reduce((acc, curr) => acc + curr.sellerNetAmount, 0);
  const totalTransactionsCount = filteredTransactions.length;

  return (
    <div className={styles.card} style={{ marginTop: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <h2 className={styles.title} style={{ fontSize: '1.25rem', margin: 0 }}>Analitik Keuangan</h2>
        
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <select 
            value={filterMonth} 
            onChange={(e) => setFilterMonth(e.target.value)}
            style={{ padding: '0.5rem', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-color)', background: 'var(--bg-primary)' }}
          >
            <option value="all">Semua Bulan</option>
            {availableMonths.map(m => {
              const [year, month] = m.split('-');
              const date = new Date(Number(year), Number(month) - 1);
              return <option key={m} value={m}>{date.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}</option>;
            })}
          </select>

          <select 
            value={filterEvent} 
            onChange={(e) => setFilterEvent(e.target.value)}
            style={{ padding: '0.5rem', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-color)', background: 'var(--bg-primary)', maxWidth: '200px' }}
          >
            <option value="all">Semua Event</option>
            {availableEvents.map(([id, title]) => (
              <option key={id} value={id}>{title}</option>
            ))}
          </select>
        </div>
      </div>

      <div className={styles.statRow} style={{ marginBottom: 0 }}>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Pendapatan Kotor (GMV)</span>
          <span className={styles.statValue} style={{ fontSize: '1.5rem' }}>
            Rp {totalGross.toLocaleString('id-ID')}
          </span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Total uang masuk dari pembeli</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Potongan Komisi</span>
          <span className={styles.statValue} style={{ fontSize: '1.5rem', color: 'var(--error)' }}>
            -Rp {totalCommission.toLocaleString('id-ID')}
          </span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Biaya layanan platform</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Pendapatan Bersih (Net)</span>
          <span className={styles.statValue} style={{ fontSize: '1.5rem', color: 'var(--success)' }}>
            Rp {totalNet.toLocaleString('id-ID')}
          </span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Uang yang dapat dicairkan</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Total Transaksi</span>
          <span className={styles.statValue} style={{ fontSize: '1.5rem' }}>
            {totalTransactionsCount}
          </span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Jumlah pembayaran berhasil</span>
        </div>
      </div>
    </div>
  );
}
