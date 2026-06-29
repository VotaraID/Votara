import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const session = await verifySession();
    if (!session || (session.role !== "admin" && session.role !== "superadmin")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [votingSettings, ticketSettings] = await Promise.all([
      prisma.commissionSetting.findFirst({
        where: { type: "voting" },
        orderBy: { effectiveFrom: "desc" },
      }),
      prisma.commissionSetting.findFirst({
        where: { type: "ticket" },
        orderBy: { effectiveFrom: "desc" },
      })
    ]);

    return NextResponse.json({
      voting: votingSettings?.percentage || 5.0,
      ticket: ticketSettings?.percentage || 5.0,
    }, { status: 200 });

  } catch (error) {
    console.error("Fetch commission settings error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await verifySession();
    if (!session || session.role !== "superadmin") {
      return NextResponse.json({ error: "Hanya Superadmin yang dapat mengubah pengaturan ini" }, { status: 403 });
    }

    const body = await request.json();
    const { type, percentage } = body;

    if (!type || (type !== "voting" && type !== "ticket") || percentage === undefined || percentage < 0 || percentage > 100) {
      return NextResponse.json({ error: "Input tidak valid" }, { status: 400 });
    }

    const newSetting = await prisma.commissionSetting.create({
      data: {
        type,
        percentage,
        setById: session.userId,
      }
    });

    return NextResponse.json({ message: "Pengaturan berhasil diperbarui", data: newSetting }, { status: 201 });

  } catch (error) {
    console.error("Update commission settings error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
