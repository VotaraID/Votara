"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { QrCode, FileText, X } from "lucide-react";

import { QRCodeSVG } from "qrcode.react";

interface TicketCardActionsProps {
  qrCodeHash: string;
  pdfFilePath: string | null;
}

export function TicketCardActions({ qrCodeHash, pdfFilePath }: TicketCardActionsProps) {
  const [showQr, setShowQr] = useState(false);

  return (
    <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
      <Button 
        variant="secondary" 
        style={{ fontSize: '0.75rem', padding: '0.25rem 0.75rem', height: 'auto', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
        onClick={() => setShowQr(true)}
      >
        <QrCode size={14} /> Lihat QR
      </Button>
      
      {pdfFilePath && (
        <Button 
          variant="secondary" 
          style={{ fontSize: '0.75rem', padding: '0.25rem 0.75rem', height: 'auto', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
          onClick={() => alert(`Simulasi Unduh PDF dari: ${pdfFilePath}`)}
        >
          <FileText size={14} /> Unduh PDF
        </Button>
      )}

      {/* Basic QR Modal Simulator */}
      {showQr && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000,
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <div style={{
            backgroundColor: 'var(--bg-primary)', padding: '2rem', borderRadius: '16px',
            maxWidth: '400px', width: '90%', textAlign: 'center', position: 'relative'
          }}>
            <button 
              onClick={() => setShowQr(false)}
              style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'none', border: 'none', cursor: 'pointer' }}
            >
              <X size={20} color="var(--text-secondary)" />
            </button>
            <h3 style={{ marginBottom: '1rem', fontSize: '1.2rem', color: 'var(--text-primary)' }}>QR Code Tiket</h3>
            <div style={{ 
              width: '220px', height: '220px', margin: '0 auto', 
              backgroundColor: '#fff', border: '10px solid #fff', borderRadius: '8px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
            }}>
               <QRCodeSVG value={qrCodeHash} size={200} />
            </div>
            <p style={{ marginTop: '1rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Tunjukkan QR Code ini kepada panitia saat memasuki area event.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
