import { NextResponse } from "next/server";
import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcrypt";

export async function POST(req: Request) {
  try {
    const session = await verifySession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { password } = await req.json();

    // SECURITY: Require password confirmation to disable 2FA
    if (!password) {
      return NextResponse.json({ error: "Password diperlukan untuk menonaktifkan 2FA" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    // Verify password
    const passwordMatch = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatch) {
      return NextResponse.json({ error: "Password salah" }, { status: 401 });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { twoFactorEnabled: false, twoFactorMethod: null, twoFactorSecret: null }
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: '2FA_DISABLED',
        entityType: 'User',
        entityId: user.id,
      }
    });

    return NextResponse.json({ message: "2FA disabled successfully" });
  } catch (error) {
    console.error("[2FA Disable Error]:", error);
    return NextResponse.json({ error: "Internal Error" }, { status: 500 });
  }
}
