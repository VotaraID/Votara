import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> }
) {
  try {
    const session = await verifySession();
    if (!session || session.role !== "seller") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { eventId } = await params;
    const body = await request.json();
    const { organizerId } = body;

    if (!organizerId) {
      return NextResponse.json({ error: "Organizer ID wajib diisi" }, { status: 400 });
    }

    const sellerProfile = await prisma.sellerProfile.findUnique({
      where: { userId: session.userId }
    });

    if (!sellerProfile) {
      return NextResponse.json({ error: "Profil seller tidak ditemukan" }, { status: 404 });
    }

    // Verify event belongs to seller
    const event = await prisma.event.findUnique({
      where: { id: eventId, sellerId: sellerProfile.id }
    });

    if (!event) {
      return NextResponse.json({ error: "Event tidak valid" }, { status: 404 });
    }

    // Verify organizer belongs to seller
    const organizer = await prisma.organizerProfile.findUnique({
      where: { id: organizerId, sellerId: sellerProfile.id }
    });

    if (!organizer) {
      return NextResponse.json({ error: "Organizer tidak valid" }, { status: 404 });
    }

    // Create Assignment
    await prisma.eventOrganizerAssignment.create({
      data: {
        eventId,
        organizerId,
      }
    });

    return NextResponse.json({ message: "Organizer berhasil ditugaskan" }, { status: 201 });

  } catch (error: any) {
    console.error("Assign organizer error:", error);
    if (error.code === 'P2002') {
      return NextResponse.json({ error: "Organizer sudah ditugaskan ke event ini" }, { status: 400 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
