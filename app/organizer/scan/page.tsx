import { verifySession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { QRScannerClient } from "./QRScannerClient";

export default async function OrganizerScanPage() {
  const session = await verifySession();
  if (!session || session.role !== "organizer") {
    redirect("/login");
  }

  return (
    <div style={{ 
      maxWidth: '480px', 
      margin: '0 auto', 
      padding: '1.5rem 1rem',
      minHeight: 'calc(100vh - 80px)',
    }}>
      <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: '0 0 0.25rem' }}>Scan Tiket</h1>
        <p style={{ fontSize: '0.9rem', color: '#888', margin: 0 }}>Arahkan kamera ke QR Code tiket peserta</p>
      </div>

      <QRScannerClient />
    </div>
  );
}
