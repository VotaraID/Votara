"use client";

import { QRCodeSVG } from "qrcode.react";
import { useRef, useState } from "react";
import styles from "./PrintableReceipt.module.css";
import { Hexagon, Download, ArrowLeft } from "lucide-react";
import Link from "next/link";
import html2canvas from "html2canvas";

interface ReceiptProps {
  transaction: any;
  validationUrl: string;
}

export function PrintableReceipt({ transaction, validationUrl }: ReceiptProps) {
  const isVoting = transaction.type === "voting";
  const detail = isVoting ? transaction.votingDetails[0] : transaction.ticketDetails[0];
  const receiptRef = useRef<HTMLDivElement>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownloadImage = async () => {
    if (!receiptRef.current) return;
    
    try {
      setIsDownloading(true);
      const canvas = await html2canvas(receiptRef.current, {
        scale: 2, // Higher resolution for better quality
        useCORS: true,
        backgroundColor: "#ffffff",
      });
      
      const image = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = image;
      link.download = `Struk-${transaction.paymentGatewayOrderId}.png`;
      link.click();
    } catch (error) {
      console.error("Error generating receipt image:", error);
      alert("Gagal menyimpan struk. Silakan coba lagi.");
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className={styles.receiptWrapper}>
      <div className={styles.actions}>
        <Link href="/dashboard/transactions" className={styles.actionBtn}>
          <ArrowLeft size={18} /> Kembali
        </Link>
        <button onClick={handleDownloadImage} disabled={isDownloading} className={styles.printBtn}>
          <Download size={18} /> {isDownloading ? "Menyimpan..." : "Simpan Gambar"}
        </button>
      </div>

      <div className={styles.receipt} ref={receiptRef}>
        <div className={styles.receiptHeader}>
          <div className={styles.logo}>
            <Hexagon size={28} fill="currentColor" />
            <span>Votara</span>
          </div>
          <div className={styles.receiptTitle}>STRUK TRANSAKSI</div>
        </div>

        <div className={styles.receiptBody}>
          <div className={styles.row}>
            <span className={styles.label}>Order ID:</span>
            <span className={styles.value}>{transaction.paymentGatewayOrderId}</span>
          </div>
          <div className={styles.row}>
            <span className={styles.label}>Tanggal:</span>
            <span className={styles.value}>
              {transaction.paidAt ? new Date(transaction.paidAt).toLocaleString("id-ID") : "-"}
            </span>
          </div>
          <div className={styles.row}>
            <span className={styles.label}>Status:</span>
            <span className={styles.statusBadge}>
              {transaction.paymentStatus.toUpperCase()}
            </span>
          </div>

          <div className={styles.divider} />

          <div className={styles.row}>
            <span className={styles.label}>Event:</span>
            <span className={styles.valueBold}>{transaction.event?.title}</span>
          </div>

          {isVoting ? (
            <>
              <div className={styles.row}>
                <span className={styles.label}>Kandidat:</span>
                <span className={styles.value}>{detail?.candidate?.name}</span>
              </div>
              <div className={styles.row}>
                <span className={styles.label}>Jumlah Vote:</span>
                <span className={styles.value}>{detail?.voteCount} vote</span>
              </div>
            </>
          ) : (
            <>
              <div className={styles.row}>
                <span className={styles.label}>Tiket:</span>
                <span className={styles.value}>{detail?.ticketCategory?.name}</span>
              </div>
              <div className={styles.row}>
                <span className={styles.label}>Jumlah Tiket:</span>
                <span className={styles.value}>{detail?.quantity}x</span>
              </div>
            </>
          )}

          <div className={styles.divider} />

          <div className={styles.rowTotal}>
            <span>Total Pembayaran</span>
            <span>Rp {Number(transaction.amount).toLocaleString("id-ID")}</span>
          </div>
        </div>

        <div className={styles.receiptFooter}>
          <p className={styles.footerText}>Pindai QR Code di bawah untuk memvalidasi keaslian struk ini.</p>
          <div className={styles.qrContainer}>
            <QRCodeSVG value={validationUrl} size={120} level="H" includeMargin={true} />
          </div>
          <p className={styles.thankYou}>Terima kasih telah menggunakan Votara!</p>
        </div>
      </div>
    </div>
  );
}
