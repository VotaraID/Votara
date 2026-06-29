import { NextResponse } from "next/server";
import { verifyPending2FASession, destroyPending2FASession, createSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { authenticator } from "otplib";
import { redis } from "@/lib/redis";
import { checkOTPAttempts, recordFailedOTPAttempt, clearOTPAttempts } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const session = await verifyPending2FASession();
    if (!session) return NextResponse.json({ error: "2FA session expired or invalid" }, { status: 401 });

    // Brute-force protection on 2FA
    const { allowed, attemptsLeft } = await checkOTPAttempts(`2fa:${session.userId}`);
    if (!allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak percobaan gagal. Coba lagi dalam 15 menit." },
        { status: 429 }
      );
    }

    const { code } = await req.json();
    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    
    if (!user || !user.twoFactorEnabled) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    let isValid = false;

    if (user.twoFactorMethod === "google") {
      isValid = authenticator.verify({ token: code, secret: user.twoFactorSecret! });
    } else if (user.twoFactorMethod === "email") {
      const savedOtp = await redis.get(`2fa_login_${user.id}`);
      isValid = !!(savedOtp && savedOtp === code);
      if (isValid) await redis.del(`2fa_login_${user.id}`);
    } else {
      return NextResponse.json({ error: "Invalid method" }, { status: 400 });
    }

    if (!isValid) {
      await recordFailedOTPAttempt(`2fa:${session.userId}`);
      return NextResponse.json(
        { error: `Invalid code. ${attemptsLeft - 1} percobaan tersisa.` },
        { status: 400 }
      );
    }

    // Success! Create real session and destroy pending session
    await clearOTPAttempts(`2fa:${session.userId}`);
    await destroyPending2FASession();
    await createSession(user.id, user.role, session.rememberMe);

    return NextResponse.json({
      message: "Login successful",
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        avatarUrl: user.avatarUrl
      }
    });

  } catch (error) {
    console.error("[2FA Login Verify Error]:", error);
    return NextResponse.json({ error: "Internal Error" }, { status: 500 });
  }
}
