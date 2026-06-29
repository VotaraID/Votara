import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const session = await verifySession();
    if (!session || session.role !== "superadmin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const users = await prisma.user.findMany({
      include: {
        wallet: true,
        _count: {
          select: { transactions: true, eventsReviewed: true }
        },
        sellerProfile: {
          include: {
            _count: {
              select: { events: true }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const formattedUsers = users.map(user => ({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt,
      balance: user.wallet?.balance || 0,
      transactionCount: user._count.transactions,
      eventCount: user.sellerProfile?._count.events || 0,
    }));

    return NextResponse.json(formattedUsers, { status: 200 });
  } catch (error) {
    console.error("Fetch users error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await verifySession();
    if (!session || session.role !== "superadmin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { userId, action } = body;

    if (!userId || !action || !["suspend", "activate", "promote_admin", "demote_admin"].includes(action)) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    if (userId === session.userId) {
      return NextResponse.json({ error: "Cannot perform action on yourself" }, { status: 400 });
    }

    // Fetch the target user to check their current state
    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
      include: { sellerProfile: true },
    });

    if (!targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Prevent demoting superadmin
    if (targetUser.role === "superadmin") {
      return NextResponse.json({ error: "Cannot modify superadmin" }, { status: 403 });
    }

    let updateData: any = {};

    switch (action) {
      case "suspend":
        updateData.status = "suspended";
        break;
      case "activate":
        updateData.status = "active";
        break;
      case "promote_admin":
        updateData.role = "admin";
        break;
      case "demote_admin":
        // Restore to seller if they have a seller profile, otherwise buyer
        updateData.role = targetUser.sellerProfile ? "seller" : "buyer";
        break;
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        action: `ADMIN_${action.toUpperCase()}`,
        entityType: 'User',
        entityId: userId,
      }
    });

    return NextResponse.json({ message: "User updated successfully" }, { status: 200 });
  } catch (error) {
    console.error("Update user error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
