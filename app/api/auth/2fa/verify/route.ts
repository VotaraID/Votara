import { NextResponse } from "next/server";
import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { authenticator } from "otplib";
import { redis } from "@/lib/redis";

export async function POST(req: Request) {
  try {
    const session = await verifySession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { code } = await req.json();
    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
    if (!user.twoFactorMethod) return NextResponse.json({ error: "2FA setup not initiated" }, { status: 400 });

    if (user.twoFactorMethod === "google") {
      if (!user.twoFactorSecret) return NextResponse.json({ error: "No 2FA secret found" }, { status: 400 });
      const isValid = authenticator.verify({ token: code, secret: user.twoFactorSecret });
      if (!isValid) return NextResponse.json({ error: "Invalid code" }, { status: 400 });
    } else if (user.twoFactorMethod === "email") {
      const savedOtp = await redis.get(`2fa_setup_${user.id}`);
      if (!savedOtp || savedOtp !== code) return NextResponse.json({ error: "Invalid or expired code" }, { status: 400 });
      await redis.del(`2fa_setup_${user.id}`);
    } else {
      return NextResponse.json({ error: "Invalid 2FA method" }, { status: 400 });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { twoFactorEnabled: true }
    });

    return NextResponse.json({ message: "2FA verified and enabled successfully" });
  } catch (error) {
    console.error("[2FA Verify Error]:", error);
    return NextResponse.json({ error: "Internal Error" }, { status: 500 });
  }
}
