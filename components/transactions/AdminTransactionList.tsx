"use client";

import { useState, useMemo } from "react";
import { Search, Filter, Calendar, DollarSign, ArrowUpRight } from "lucide-react";

type Transaction = {
  id: string;
  createdAt: string | Date;
  amount: number | string;
  commissionAmount: number | string;
  paymentGatewayOrderId: string | null;
  paymentStatus: string;
  guestEmail: string | null;
  event: {
    title: string;
    type: string;
    seller: { brandName: string | null };
  };
  user: {
    fullName: string | null;
    email: string | null;
  } | null;
};

export function AdminTransactionList({ initialTransactions }: { initialTransactions: Transaction[] }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const filteredTransactions = useMemo(() => {
    return initialTransactions.filter((tx) => {
      // Status Filter
      if (statusFilter !== "ALL" && tx.paymentStatus.toLowerCase() !== statusFilter.toLowerCase()) {
        return false;
      }

      // Search Query
      if (searchQuery.trim() !== "") {
        const query = searchQuery.toLowerCase();
        const eventTitle = tx.event.title.toLowerCase();
        const sellerName = tx.event.seller.brandName?.toLowerCase() || "";
        const userEmail = (tx.user?.email || tx.guestEmail || "").toLowerCase();
        const userName = (tx.user?.fullName || "guest").toLowerCase();
        const gatewayId = (tx.paymentGatewayOrderId || "").toLowerCase();

        return (
          eventTitle.includes(query) ||
          sellerName.includes(query) ||
          userEmail.includes(query) ||
          userName.includes(query) ||
          gatewayId.includes(query)
        );
      }

      return true;
    });
  }, [initialTransactions, searchQuery, statusFilter]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Controls: Search and Filter */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 300px' }}>
          <div style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }}>
            <Search size={18} />
          </div>
          <input 
            type="text" 
            placeholder="Cari transaksi berdasarkan event, email, ID..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ 
              width: '100%', 
              padding: '0.75rem 1rem 0.75rem 2.5rem', 
              borderRadius: 'var(--border-radius-md)',
              border: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-primary)',
              color: 'var(--text-primary)',
              fontSize: '0.9rem'
            }}
          />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', padding: '0.25rem 0.5rem' }}>
          <Filter size={16} color="var(--text-secondary)" />
          <select 
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              padding: '0.5rem',
              border: 'none',
              backgroundColor: 'transparent',
              color: 'var(--text-primary)',
              outline: 'none',
              cursor: 'pointer',
              fontSize: '0.9rem'
            }}
          >
            <option value="ALL">Semua Status</option>
            <option value="PAID">Paid</option>
            <option value="PENDING">Pending</option>
            <option value="FAILED">Failed</option>
          </select>
        </div>
      </div>

      {/* Desktop View: Table */}
      <div className="hidden md-block" style={{ backgroundColor: 'var(--bg-primary)', borderRadius: 'var(--border-radius-lg)', border: '1px solid var(--border-color)' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '1000px' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
                <th style={{ padding: '1rem', color: 'var(--text-secondary)' }}>Tanggal</th>
                <th style={{ padding: '1rem', color: 'var(--text-secondary)' }}>Event / Seller</th>
                <th style={{ padding: '1rem', color: 'var(--text-secondary)' }}>Pembeli</th>
                <th style={{ padding: '1rem', color: 'var(--text-secondary)', textAlign: 'right' }}>Total Bayar</th>
                <th style={{ padding: '1rem', color: 'var(--text-secondary)', textAlign: 'right' }}>Komisi Platform</th>
                <th style={{ padding: '1rem', color: 'var(--text-secondary)' }}>Gateway ID</th>
                <th style={{ padding: '1rem', color: 'var(--text-secondary)' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                    Tidak ada transaksi yang cocok.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map(tx => (
                  <tr key={tx.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '1rem' }}>
                      {new Date(tx.createdAt).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <span style={{ fontWeight: 600 }}>{tx.event.title}</span>
                      <br/>
                      <span style={{ fontSize: '0.75rem', color: 'var(--brand-primary)' }}>
                        {tx.event.seller.brandName || "Unknown Seller"} • {tx.event.type.toUpperCase()}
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
                    <td style={{ padding: '1rem', textAlign: 'right', color: 'var(--success)', fontWeight: 700 }}>
                      +Rp {Number(tx.commissionAmount).toLocaleString('id-ID')}
                    </td>
                    <td style={{ padding: '1rem', fontSize: '0.75rem', fontFamily: 'monospace' }}>
                      {tx.paymentGatewayOrderId || "-"}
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
      </div>

      {/* Mobile View: Cards */}
      <div className="md-hidden" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {filteredTransactions.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-primary)', borderRadius: 'var(--border-radius-md)' }}>
            Tidak ada transaksi yang cocok.
          </div>
        ) : (
          filteredTransactions.map(tx => (
            <div key={tx.id} style={{ 
              backgroundColor: 'var(--bg-primary)', 
              borderRadius: 'var(--border-radius-md)', 
              border: '1px solid var(--border-color)',
              padding: '1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem'
            }}>
              {/* Header: Date & Status */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  <Calendar size={14} />
                  {new Date(tx.createdAt).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </div>
                <span style={{ 
                  padding: '0.15rem 0.5rem', 
                  borderRadius: '1rem', 
                  fontSize: '0.7rem', 
                  fontWeight: 600,
                  backgroundColor: tx.paymentStatus === 'paid' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                  color: tx.paymentStatus === 'paid' ? 'var(--success)' : 'var(--warning)'
                }}>
                  {tx.paymentStatus.toUpperCase()}
                </span>
              </div>
              
              {/* Body: Event & Buyer */}
              <div>
                <div style={{ fontWeight: 600, fontSize: '1rem' }}>{tx.event.title}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--brand-primary)', marginBottom: '0.5rem' }}>
                  {tx.event.seller.brandName || "Unknown Seller"} • {tx.event.type.toUpperCase()}
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.1rem', fontSize: '0.85rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Pembeli:</span>
                  <span>{tx.user?.fullName || 'Guest'} ({tx.user?.email || tx.guestEmail})</span>
                </div>
              </div>
              
              {/* Footer: Amounts & Gateway */}
              <div style={{ 
                marginTop: '0.25rem', 
                paddingTop: '0.75rem', 
                borderTop: '1px dashed var(--border-color)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Total Bayar</span>
                  <span style={{ fontWeight: 700, fontSize: '1rem' }}>Rp {Number(tx.amount).toLocaleString('id-ID')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Komisi</span>
                  <span style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--success)' }}>+Rp {Number(tx.commissionAmount).toLocaleString('id-ID')}</span>
                </div>
                {tx.paymentGatewayOrderId && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.25rem' }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Gateway ID</span>
                    <span style={{ fontSize: '0.75rem', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>{tx.paymentGatewayOrderId}</span>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
      
      {/* CSS for visibility */}
      <style dangerouslySetInnerHTML={{__html: `
        .hidden { display: none !important; }
        @media (min-width: 768px) {
          .md-block { display: block !important; }
          .md-hidden { display: none !important; }
        }
        @media (max-width: 767px) {
          .md-block { display: none !important; }
          .md-hidden { display: flex !important; }
        }
      `}} />
    </div>
  );
}
