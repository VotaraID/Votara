"use client";

import { useState } from "react";
import styles from "@/app/events/event-detail.module.css";
import { CountdownTimer } from "@/components/CountdownTimer";
import { VotingForm } from "@/components/VotingForm";
import { Trophy, Users } from "lucide-react";

export function VotingEventClient({ event, isLoggedIn }: { event: any, isLoggedIn: boolean }) {
  const [selectedCatId, setSelectedCatId] = useState(event.votingEvent.categories[0].id);

  const selectedCategory = event.votingEvent.categories.find((c: any) => c.id === selectedCatId);
  const totalVotes = selectedCategory.candidates.reduce((sum: number, c: any) => sum + Number(c.voteCount), 0);
  const isExpired = new Date(event.endDate) < new Date();

  return (
    <div>
      {/* Countdown */}
      <div style={{ marginBottom: '3rem' }}>
        <h2 style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '1rem' }}>
          Sisa Waktu Voting
        </h2>
        <CountdownTimer endDate={event.endDate} />
      </div>

      {/* Category Tabs */}
      {event.votingEvent.categories.length > 1 && (
        <div style={{ marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '1rem' }}>Kategori / Grup</h2>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {event.votingEvent.categories.map((cat: any) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCatId(cat.id)}
                style={{
                  padding: '0.75rem 1.5rem',
                  borderRadius: 'var(--border-radius-full)',
                  border: selectedCatId === cat.id ? '2px solid var(--brand-primary)' : '1px solid var(--border-color)',
                  backgroundColor: selectedCatId === cat.id ? 'var(--brand-primary)' : 'var(--bg-primary)',
                  color: selectedCatId === cat.id ? '#fff' : 'var(--text-primary)',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Leaderboard for Selected Category */}
      <div>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Trophy size={20} color="var(--text-secondary)" /> Leaderboard {selectedCategory.name}
        </h2>
        <div className={styles.leaderboard}>
          {selectedCategory.candidates.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)', padding: '1rem' }}>Belum ada kandidat di kategori ini.</p>
          ) : (
            selectedCategory.candidates.map((candidate: any, index: number) => {
              const percentage = totalVotes > 0 ? (Number(candidate.voteCount) / totalVotes * 100) : 0;
              return (
                <div key={candidate.id} className={styles.candidateRow}>
                  <span className={styles.rank}>#{index + 1}</span>
                  <div className={styles.candidateInfo}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
                      {candidate.photoUrl ? (
                        <img src={candidate.photoUrl} alt={candidate.name} style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--border-color)' }} />
                      ) : (
                        <div style={{ width: '48px', height: '48px', borderRadius: '50%', backgroundColor: 'var(--bg-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', border: '2px solid var(--border-color)' }}>
                          👤
                        </div>
                      )}
                      <div>
                        <div className={styles.candidateName}>{candidate.name}</div>
                        {candidate.description && <div className={styles.candidateDesc} style={{ fontSize: '0.875rem' }}>{candidate.description}</div>}
                      </div>
                    </div>
                    <div style={{ marginTop: '0.75rem', height: '4px', backgroundColor: 'var(--bg-tertiary)', borderRadius: '2px', overflow: 'hidden' }}>
                      <div style={{ width: `${percentage}%`, height: '100%', backgroundColor: 'var(--text-primary)', borderRadius: '2px', transition: 'width 0.5s ease' }} />
                    </div>
                  </div>
                  <div className={styles.voteCount}>
                    {Number(candidate.voteCount).toLocaleString("id-ID")}
                    <span className={styles.voteLabel}>suara ({percentage.toFixed(1)}%)</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Voting Form */}
      {!isExpired && selectedCategory.candidates.length > 0 && (
        <VotingForm
          eventId={event.id}
          pricePerVote={Number(selectedCategory.pricePerVote)}
          candidates={selectedCategory.candidates}
          isLoggedIn={isLoggedIn}
        />
      )}
    </div>
  );
}
