"use client";

import { useState, useEffect, useRef } from "react";
import { CheckCircle, XCircle } from "lucide-react";
import { Html5QrcodeScanner, Html5QrcodeScanType } from "html5-qrcode";

export function QRScannerClient() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string; details?: any } | null>(null);
  
  const lastScanTimeRef = useRef<number>(0);
  const lastScannedHashRef = useRef<string>("");

  useEffect(() => {
    // Flag to prevent double initialization in StrictMode
    let isMounted = true;
    let scanner: Html5QrcodeScanner | null = null;

    // Small timeout to let DOM settle before initializing
    const timer = setTimeout(() => {
      if (!isMounted) return;
      
      scanner = new Html5QrcodeScanner(
        "reader",
        { 
          fps: 10, 
          qrbox: { width: 250, height: 250 },
          supportedScanTypes: [Html5QrcodeScanType.SCAN_TYPE_CAMERA],
        },
        false
      );

      scanner.render(
        (decodedText) => {
          const now = Date.now();
          if (decodedText === lastScannedHashRef.current && (now - lastScanTimeRef.current < 5000)) {
            return;
          }
          if (!loading) {
            lastScannedHashRef.current = decodedText;
            lastScanTimeRef.current = now;
            handleScan(decodedText);
          }
        },
        () => {}
      );
    }, 100);

    return () => {
      isMounted = false;
      clearTimeout(timer);
      if (scanner) {
        scanner.clear().catch(() => {});
      }
    };
  }, []);

  const handleScan = async (hash: string) => {
    if (!hash || loading) return;
    setLoading(true);
    setResult(null);

    try {
      const res = await fetch("/api/organizer/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ qrCodeHash: hash }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResult({ success: false, message: data.error || "Gagal memvalidasi tiket" });
      } else {
        setResult({ success: true, message: "Tiket Valid!", details: data.ticket });
      }
    } catch {
      setResult({ success: false, message: "Terjadi kesalahan sistem" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', width: '100%' }}>
      
      {/* Scanner Styles - clean up html5-qrcode default UI */}
      <style dangerouslySetInnerHTML={{__html: `
        #reader { 
          width: 100% !important; border: none !important; padding: 0 !important; 
          text-align: center;
        }
        #reader video { 
          object-fit: cover; border-radius: 12px; 
          width: 100% !important; aspect-ratio: 1 / 1;
        }
        #reader__scan_region { 
          min-height: 0 !important; 
          display: flex; flex-direction: column; align-items: center; justify-content: center;
        }
        #reader__scan_region > img { display: none; }
        #reader__scan_region > br { display: none; }
        #reader__dashboard { padding: 12px 0 0 !important; text-align: center; }
        #reader__dashboard_section { padding: 0 !important; }
        #reader__dashboard_section_csr { 
          display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; align-items: center;
        }
        #reader__dashboard_section_csr span { 
          font-size: 13px; color: #888; width: 100%; text-align: center; margin-bottom: 2px; 
        }
        #reader__dashboard_section_csr select { 
          padding: 8px 12px; border-radius: 8px; border: 1px solid #ddd; font-size: 13px; background: #fff; 
        }
        #reader__dashboard_section_csr button { 
          padding: 10px 24px; border-radius: 10px; background: #111; color: #fff; 
          border: none; font-weight: 600; font-size: 14px; cursor: pointer; 
        }
        #reader__header_message { display: none !important; }
        #reader__status_span { font-size: 12px; color: #aaa; text-align: center; display: block; }
        #reader__filescan_input { display: none !important; }
        #reader__camera_permission_button { 
          padding: 12px 24px !important; border-radius: 10px !important; 
          background: #111 !important; color: #fff !important; border: none !important;
          font-weight: 600 !important; font-size: 14px !important;
        }
      `}} />

      <div id="reader" style={{ width: '100%', borderRadius: '12px', overflow: 'hidden' }}></div>

      {loading && (
        <p style={{ textAlign: 'center', color: '#888', fontSize: '0.9rem', margin: 0 }}>Memvalidasi tiket...</p>
      )}

      {result && (
        <div style={{ 
          padding: '1.25rem', 
          borderRadius: '12px', 
          backgroundColor: result.success ? '#ecfdf5' : '#fef2f2',
          display: 'flex',
          gap: '0.75rem',
          alignItems: 'flex-start',
        }}>
          {result.success 
            ? <CheckCircle color="#10b981" size={24} style={{ flexShrink: 0, marginTop: 2 }} /> 
            : <XCircle color="#ef4444" size={24} style={{ flexShrink: 0, marginTop: 2 }} />
          }
          <div style={{ wordBreak: 'break-word', flex: 1 }}>
            <p style={{ 
              margin: '0 0 0.25rem', fontWeight: 700, fontSize: '1rem',
              color: result.success ? '#059669' : '#dc2626' 
            }}>
              {result.success ? "Scan Berhasil ✓" : "Scan Gagal ✗"}
            </p>
            <p style={{ margin: 0, fontSize: '0.9rem', color: '#333' }}>{result.message}</p>
            
            {result.success && result.details && (
              <div style={{ marginTop: '0.75rem', fontSize: '0.85rem', color: '#555', lineHeight: 1.6 }}>
                <span>Event: <strong>{result.details.eventName}</strong></span><br/>
                <span>Kategori: <strong>{result.details.categoryName}</strong></span><br/>
                <span>Pemilik: <strong>{result.details.buyerName}</strong></span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
