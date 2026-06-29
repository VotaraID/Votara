import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const session = await verifySession();
    if (!session || session.role !== "seller") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const seller = await prisma.sellerProfile.findUnique({
      where: { userId: session.userId },
    });

    if (!seller || seller.applicationStatus !== "approved") {
      return NextResponse.json({ error: "Seller profile not approved" }, { status: 403 });
    }

    const body = await request.json();
    const { title, description, bannerUrl, location, startDate, endDate, categories } = body;

    // Validation
    if (!title || !startDate || !endDate || !location || !categories || categories.length < 1) {
      return NextResponse.json({ error: "Data tidak lengkap." }, { status: 400 });
    }

    // Create Event using Transaction
    await prisma.$transaction(async (tx) => {
      // 1. Create Base Event
      const event = await tx.event.create({
        data: {
          sellerId: seller.id,
          type: "ticket",
          title,
          description: description || null,
          bannerUrl: bannerUrl || null,
          status: "pending", // Sesuai PRD, event harus diapprove Admin
          startDate: new Date(startDate),
          endDate: new Date(endDate),
        },
      });

      // 2. Create Ticket Event Details
      const ticketEvent = await tx.ticketEvent.create({
        data: {
          eventId: event.id,
          location,
        },
      });

      // 3. Create Ticket Categories
      await tx.ticketCategory.createMany({
        data: categories.map((c: any, i: number) => ({
          ticketEventId: ticketEvent.id,
          name: c.name,
          description: c.description || null,
          price: parseFloat(c.price),
          totalQuota: parseInt(c.totalQuota, 10),
          displayOrder: i,
        })),
      });
    });

    return NextResponse.json({ message: "Event Tiket berhasil dibuat dan menunggu persetujuan." }, { status: 201 });
  } catch (error: any) {
    console.error("Create ticket event error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
