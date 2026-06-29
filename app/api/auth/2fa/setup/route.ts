import { NextResponse } from "next/server";
import { verifySession, generateOTP } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { authenticator } from "otplib";
import { redis } from "@/lib/redis";
import { sendOTPEmail } from "@/lib/email";

export async function POST(req: Request) {
  try {
    const session = await verifySession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { method } = await req.json();
    const user = await prisma.user.findUnique({ where: { id: session.userId } });

    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    if (method === "google") {
      const secret = authenticator.generateSecret();
      const otpauth = authenticator.keyuri(user.email, "Votara", secret);

      await prisma.user.update({
        where: { id: user.id },
        data: { twoFactorMethod: "google", twoFactorSecret: secret, twoFactorEnabled: false }
      });

      return NextResponse.json({ otpauth, secret });
    } 
    else if (method === "email") {
      const otp = generateOTP();
      await redis.set(`2fa_setup_${user.id}`, otp, "EX", 600); // 10 mins
      await sendOTPEmail(user.email, otp);

      await prisma.user.update({
        where: { id: user.id },
        data: { twoFactorMethod: "email", twoFactorSecret: null, twoFactorEnabled: false }
      });

      return NextResponse.json({ message: "OTP sent to email" });
    }

    return NextResponse.json({ error: "Invalid method" }, { status: 400 });
  } catch (error) {
    console.error("[2FA Setup Error]:", error);
    return NextResponse.json({ error: "Internal Error" }, { status: 500 });
  }
}
