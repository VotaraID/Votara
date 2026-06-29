import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateTicketPdf } from "@/lib/pdf";
import { sendTicketEmail, sendVotingConfirmationEmail } from "@/lib/email";

export async function GET(request: Request) {
  // Authorization check — CRON_SECRET must be set and match
  const authHeader = request.headers.get('authorization');
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Ambil maksimal 10 antrean email yang belum diproses atau gagal
    const queue = await prisma.emailQueue.findMany({
      where: {
        status: { in: ["pending", "failed"] },
        retryCount: { lt: 3 }
      },
      take: 10,
      orderBy: { createdAt: "asc" }
    });

    if (queue.length === 0) {
      return NextResponse.json({ status: "ok", message: "Queue is empty" });
    }

    console.log(`[Cron] Processing ${queue.length} emails in queue...`);

    for (const item of queue) {
      try {
        // Tandai sedang diproses
        await prisma.emailQueue.update({
          where: { id: item.id },
          data: { status: "processing" }
        });

        if (item.type === "ticket") {
          const tData = item.payload as any;
          // Generate PDF
          const pdfBuffer = await generateTicketPdf(tData);
          await prisma.ticket.update({
            where: { id: tData.id },
            data: { pdfFilePath: `generated-${tData.id}.pdf` },
          });

          // Send Email
          await sendTicketEmail(item.targetEmail, tData, pdfBuffer);

        } else if (item.type === "voting") {
          const vData = item.payload as any;
          await sendVotingConfirmationEmail(
            item.targetEmail,
            item.subject || `Konfirmasi Voting - ${vData.eventTitle}`,
            vData
          );
        }

        // Jika berhasil
        await prisma.emailQueue.update({
          where: { id: item.id },
          data: { status: "completed" }
        });
        console.log(`[Cron] ✅ Successfully processed queue ${item.id}`);

      } catch (err: any) {
        console.error(`[Cron] ❌ Failed to process queue ${item.id}:`, err);
        // Tandai gagal dan tambah retry count
        await prisma.emailQueue.update({
          where: { id: item.id },
          data: { 
            status: "failed",
            error: err.message || String(err),
            retryCount: { increment: 1 }
          }
        });
      }
    }

    return NextResponse.json({ status: "ok", processed: queue.length });
  } catch (error: any) {
    console.error("[Cron] Error processing email queue:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
