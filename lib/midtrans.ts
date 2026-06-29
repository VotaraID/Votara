import midtransClient from "midtrans-client";

// Inisialisasi Midtrans Snap client
const snap = new midtransClient.Snap({
  isProduction: process.env.MIDTRANS_IS_PRODUCTION === "true",
  serverKey: process.env.MIDTRANS_SERVER_KEY || "",
  clientKey: process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || "",
});

export interface SnapTransactionParams {
  orderId: string;
  grossAmount: number;
  customerName?: string;
  customerEmail?: string;
  itemDetails: {
    id: string;
    name: string;
    price: number;
    quantity: number;
  }[];
}

/**
 * Buat transaksi Midtrans Snap dan dapatkan token pembayaran.
 */
export async function createSnapTransaction(params: SnapTransactionParams) {
  const { orderId, grossAmount, customerName, customerEmail, itemDetails } = params;

  const transactionDetails = {
    transaction_details: {
      order_id: orderId,
      gross_amount: grossAmount,
    },
    customer_details: {
      first_name: customerName || "Buyer",
      email: customerEmail || undefined,
    },
    item_details: itemDetails,
  };

  console.log(`[Midtrans] Creating Snap transaction for order ${orderId}...`);
  const transaction = await snap.createTransaction(transactionDetails);
  console.log(`[Midtrans] Snap token created for order ${orderId}`);

  return {
    token: transaction.token as string,
    redirectUrl: transaction.redirect_url as string,
  };
}

/**
 * Verifikasi signature hash dari notifikasi Midtrans webhook.
 */
export function verifySignature(
  orderId: string,
  statusCode: string,
  grossAmount: string,
  serverKey: string,
  signatureKey: string
): boolean {
  const crypto = require("crypto");
  const payload = orderId + statusCode + grossAmount + serverKey;
  const hash = crypto.createHash("sha512").update(payload).digest("hex");
  return hash === signatureKey;
}

export { snap };
