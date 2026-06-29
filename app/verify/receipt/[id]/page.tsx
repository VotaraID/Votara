import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import styles from "./page.module.css";
import { CheckCircle2, XCircle, Hexagon } from "lucide-react";

export default async function VerifyReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  const transactionId = resolvedParams.id;

  const transaction = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: {
      event: true,
      user: { select: { fullName: true } },
      votingDetails: { include: { candidate: true } },
      ticketDetails: { include: { ticketCategory: true } },
    }
  });

  if (!transaction) {
    return (
      <div className={styles.container}>
        <div className={styles.card}>
          <div className={styles.iconWrapperError}>
            <XCircle size={64} />
          </div>
          <h1 className={styles.titleError}>Transaksi Tidak Ditemukan</h1>
          <p className={styles.message}>Maaf, struk transaksi ini tidak valid atau tidak ditemukan dalam sistem kami.</p>
        </div>
      </div>
    );
  }

  const isVoting = transaction.type === "voting";
  const detail = isVoting ? transaction.votingDetails[0] : transaction.ticketDetails[0];
  const isPaid = transaction.paymentStatus === "paid";

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.header}>
          <Hexagon size={32} />
          <span>Votara Validasi</span>
        </div>

        {isPaid ? (
          <div className={styles.iconWrapperSuccess}>
            <CheckCircle2 size={64} />
          </div>
        ) : (
          <div className={styles.iconWrapperWarning}>
            <XCircle size={64} />
          </div>
        )}

        <h1 className={styles.title}>
          {isPaid ? "Struk Valid" : "Pembayaran Belum Lunas"}
        </h1>
        <p className={styles.message}>
          {isPaid 
            ? "Transaksi ini tercatat sah di sistem kami dengan rincian berikut:"
            : "Transaksi ini tercatat di sistem, namun status pembayarannya belum lunas atau gagal."}
        </p>

        <div className={styles.detailsBox}>
          <div className={styles.row}>
            <span className={styles.label}>Order ID</span>
            <span className={styles.value}>{transaction.paymentGatewayOrderId}</span>
          </div>
          <div className={styles.row}>
            <span className={styles.label}>Pembeli</span>
            <span className={styles.value}>{transaction.user?.fullName || "Guest"}</span>
          </div>
          <div className={styles.row}>
            <span className={styles.label}>Waktu Transaksi</span>
            <span className={styles.value}>{new Date(transaction.createdAt).toLocaleString('id-ID')}</span>
          </div>
          <div className={styles.divider} />
          <div className={styles.row}>
            <span className={styles.label}>Event</span>
            <span className={styles.valueBold}>{transaction.event.title}</span>
          </div>
          {isVoting ? (
            <>
              <div className={styles.row}>
                <span className={styles.label}>Kandidat</span>
                <span className={styles.value}>{(detail as any)?.candidate?.name}</span>
              </div>
              <div className={styles.row}>
                <span className={styles.label}>Jumlah Vote</span>
                <span className={styles.value}>{(detail as any)?.voteCount}</span>
              </div>
            </>
          ) : (
            <>
              <div className={styles.row}>
                <span className={styles.label}>Kategori Tiket</span>
                <span className={styles.value}>{(detail as any)?.ticketCategory?.name}</span>
              </div>
              <div className={styles.row}>
                <span className={styles.label}>Jumlah</span>
                <span className={styles.value}>{(detail as any)?.quantity}x</span>
              </div>
            </>
          )}
          <div className={styles.divider} />
          <div className={styles.rowTotal}>
            <span>Total Transaksi</span>
            <span>Rp {Number(transaction.amount).toLocaleString('id-ID')}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
