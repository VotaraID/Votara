import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySignature } from "@/lib/midtrans";

/**
 * Midtrans Webhook Handler
 * Dipanggil oleh Midtrans saat status pembayaran berubah.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    console.log(`[Midtrans Webhook] Received notification for order: ${body.order_id}, status: ${body.transaction_status}`);

    const {
      order_id,
      status_code,
      gross_amount,
      signature_key,
      transaction_status,
      fraud_status,
    } = body;

    // 1. Verify signature
    const serverKey = process.env.MIDTRANS_SERVER_KEY || "";
    const isValid = verifySignature(order_id, status_code, gross_amount, serverKey, signature_key);

    if (!isValid) {
      console.warn("[Midtrans Webhook] ⚠️ Invalid signature rejected");
      return NextResponse.json({ error: "Invalid signature" }, { status: 403 });
    }

    // 2. Find the transaction by paymentGatewayOrderId
    const transaction = await prisma.transaction.findUnique({
      where: { paymentGatewayOrderId: order_id },
      include: {
        event: { include: { seller: true } },
        ticketDetails: {
          include: {
            ticketCategory: { include: { ticketEvent: { include: { event: true } } } },
            tickets: true,
          },
        },
        votingDetails: {
          include: { candidate: true },
        },
        user: { select: { email: true, fullName: true } },
      },
    });

    if (!transaction) {
      // Midtrans test notification or already-processed order — return 200 OK
      console.log(`[Midtrans Webhook] Transaction not found: ${order_id} (may be a test notification)`);
      return NextResponse.json({ status: "ok", message: "notification received" });
    }

    // 3. Determine action based on transaction_status
    const isSuccess =
      (transaction_status === "capture" && fraud_status === "accept") ||
      transaction_status === "settlement";

    const isExpired = transaction_status === "expire";
    const isCancelled = transaction_status === "cancel" || transaction_status === "deny";

    if (isSuccess && transaction.paymentStatus !== "paid") {
      // === PAYMENT SUCCESSFUL ===
      console.log(`[Midtrans Webhook] Payment SUCCESS for ${order_id}`);

      await prisma.transaction.update({
        where: { id: transaction.id },
        data: {
          paymentStatus: "paid",
          paidAt: new Date(),
          paymentGatewayResponse: body,
        },
      });

      // --- Process based on transaction type ---
      if (transaction.type === "ticket") {
        await processTicketPayment(transaction);
      } else if (transaction.type === "voting") {
        await processVotingPayment(transaction, body);
      }

      // --- Credit seller wallet (atomic transaction) ---
      if (transaction.event.seller) {
        const sellerNet = Number(transaction.sellerNetAmount);
        await prisma.$transaction(async (tx) => {
          const wallet = await tx.wallet.upsert({
            where: { userId: transaction.event.seller.userId },
            create: { userId: transaction.event.seller.userId, balance: sellerNet },
            update: { balance: { increment: sellerNet } },
          });
          await tx.walletTransaction.create({
            data: {
              walletId: wallet.id,
              type: "credit",
              amount: sellerNet,
              sourceType: transaction.type === "ticket" ? "ticket_revenue" : "voting_revenue",
              referenceId: transaction.id,
              notes: `Pendapatan dari ${order_id}`,
              balanceAfter: Number(wallet.balance),
            },
          });
        });
        console.log(`[Midtrans Webhook] Seller wallet credited: Rp ${sellerNet}`);
      }

    } else if (isExpired && transaction.paymentStatus === "pending") {
      // === PAYMENT EXPIRED ===
      console.log(`[Midtrans Webhook] Payment EXPIRED for ${order_id}`);

      await prisma.transaction.update({
        where: { id: transaction.id },
        data: { paymentStatus: "expired", paymentGatewayResponse: body },
      });

      // Rollback ticket stock if needed
      if (transaction.type === "ticket") {
        for (const detail of transaction.ticketDetails) {
          await prisma.ticketCategory.update({
            where: { id: detail.ticketCategoryId },
            data: { soldCount: { decrement: detail.quantity } },
          });
          console.log(`[Midtrans Webhook] Rolled back ${detail.quantity} tickets`);
        }
      }

    } else if (isCancelled && transaction.paymentStatus === "pending") {
      // === PAYMENT CANCELLED ===
      console.log(`[Midtrans Webhook] Payment CANCELLED for ${order_id}`);

      await prisma.transaction.update({
        where: { id: transaction.id },
        data: { paymentStatus: "cancelled", paymentGatewayResponse: body },
      });

      // Rollback ticket stock
      if (transaction.type === "ticket") {
        for (const detail of transaction.ticketDetails) {
          await prisma.ticketCategory.update({
            where: { id: detail.ticketCategoryId },
            data: { soldCount: { decrement: detail.quantity } },
          });
        }
      }
    }

    // Midtrans expects 200 OK
    return NextResponse.json({ status: "ok" });
  } catch (error: any) {
    console.error("[Midtrans Webhook] Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// ============================================================
// Helper: Process successful ticket payment
// ============================================================
async function processTicketPayment(transaction: any) {
  for (const detail of transaction.ticketDetails) {
    for (const ticket of detail.tickets) {
      const emailTarget = ticket.emailSentTo || transaction.user?.email;
      if (!emailTarget) continue;

      const tData = {
        id: ticket.id,
        eventName: detail.ticketCategory.ticketEvent.event.title,
        categoryName: detail.ticketCategory.name,
        qrCodeHash: ticket.qrCodeHash,
      };

      // We only queue the email generation for ticket. The PDF will be generated by the worker.
      await prisma.emailQueue.create({
        data: {
          type: "ticket",
          targetEmail: emailTarget,
          subject: `Tiket Anda - ${tData.eventName}`,
          payload: tData,
        }
      });
      console.log(`[Midtrans Webhook] ⏳ Ticket email queued for ${emailTarget}`);
    }
  }
}

// ============================================================
// Helper: Process successful voting payment
// ============================================================
async function processVotingPayment(transaction: any, webhookBody: any) {
  for (const detail of transaction.votingDetails) {
    // Increment candidate vote count
    await prisma.candidate.update({
      where: { id: detail.candidateId },
      data: { voteCount: { increment: detail.voteCount } },
    });
    console.log(`[Midtrans Webhook] ✅ Added ${detail.voteCount} votes to candidate ${detail.candidate.name}`);

    // Queue email confirmation
    const emailTarget = transaction.guestEmail || transaction.user?.email;
    if (emailTarget) {
      await prisma.emailQueue.create({
        data: {
          type: "voting",
          targetEmail: emailTarget,
          subject: `Konfirmasi Voting - ${transaction.event.title}`,
          payload: {
            eventTitle: transaction.event.title,
            candidateName: detail.candidate.name,
            voteCount: detail.voteCount,
            amount: Number(transaction.amount),
            orderId: transaction.paymentGatewayOrderId
          }
        }
      });
      console.log(`[Midtrans Webhook] ⏳ Voting email queued for ${emailTarget}`);
    }
  }
}
