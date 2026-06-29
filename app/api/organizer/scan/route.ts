import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const session = await verifySession();
    if (!session || session.role !== "organizer") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { qrCodeHash } = body;

    if (!qrCodeHash) {
      return NextResponse.json({ error: "QR Code Hash diperlukan" }, { status: 400 });
    }

    const organizerProfile = await prisma.organizerProfile.findUnique({
      where: { userId: session.userId },
      include: { assignments: true }
    });

    if (!organizerProfile || !organizerProfile.isActive) {
      return NextResponse.json({ error: "Akun Organizer tidak valid atau non-aktif" }, { status: 403 });
    }

    // 1. Find the ticket
    const ticket = await prisma.ticket.findUnique({
      where: { qrCodeHash },
      include: {
        detail: {
          include: {
            ticketCategory: {
              include: {
                ticketEvent: {
                  include: { event: true }
                }
              }
            },
            transaction: {
              include: { user: true }
            }
          }
        }
      }
    });

    if (!ticket) {
      return NextResponse.json({ error: "Tiket tidak ditemukan di sistem" }, { status: 404 });
    }

    const eventId = ticket.detail.ticketCategory.ticketEvent.eventId;

    // 2. Check if this organizer is assigned to the event
    const isAssigned = organizerProfile.assignments.some(a => a.eventId === eventId);
    if (!isAssigned) {
      return NextResponse.json({ error: "Anda tidak ditugaskan untuk memindai tiket event ini" }, { status: 403 });
    }

    // 3. Check ticket status
    if (ticket.status === "scanned") {
      return NextResponse.json({ error: `Tiket sudah digunakan pada ${new Date(ticket.scannedAt!).toLocaleString('id-ID')}` }, { status: 400 });
    }
    if (ticket.status === "cancelled") {
      return NextResponse.json({ error: "Tiket telah dibatalkan" }, { status: 400 });
    }

    // 4. Update ticket status
    await prisma.ticket.update({
      where: { id: ticket.id },
      data: {
        status: "scanned",
        scannedAt: new Date(),
        scannedById: organizerProfile.id,
      }
    });

    const buyerName = ticket.detail.transaction.user?.fullName || ticket.detail.transaction.guestEmail || "Tamu";
    
    return NextResponse.json({ 
      message: "Tiket berhasil divalidasi",
      ticket: {
        eventName: ticket.detail.ticketCategory.ticketEvent.event.title,
        categoryName: ticket.detail.ticketCategory.name,
        buyerName,
      }
    }, { status: 200 });

  } catch (error) {
    console.error("QR Scan error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
