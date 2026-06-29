import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const session = await verifySession();
    if (!session || (session.role !== "admin" && session.role !== "superadmin")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { eventId, action } = await request.json();

    if (!eventId || !action) {
      return NextResponse.json({ error: "Bad Request" }, { status: 400 });
    }

    const validActions = ['approve', 'reject', 'cancel'];
    if (!validActions.includes(action)) {
      return NextResponse.json({ error: "Action tidak valid. Gunakan: approve, reject, atau cancel" }, { status: 400 });
    }

    const newStatus = action === 'approve' ? 'published' : action === 'cancel' ? 'cancelled' : 'rejected';

    await prisma.event.update({
      where: { id: eventId },
      data: {
        status: newStatus,
        ...(action === 'cancel' ? { cancelledById: session.userId, cancelledAt: new Date() } : { reviewedById: session.userId, reviewedAt: new Date() }),
      },
    });

    return NextResponse.json({ message: `Event berhasil di-${action}` });
  } catch (error: any) {
    console.error("Admin event approval error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
