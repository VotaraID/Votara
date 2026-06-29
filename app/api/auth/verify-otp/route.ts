import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { redis } from '@/lib/redis';
import { createSession } from '@/lib/auth';
import { checkOTPAttempts, recordFailedOTPAttempt, clearOTPAttempts } from '@/lib/rate-limit';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, otp } = body;

    if (!email || !otp) {
      return NextResponse.json({ error: 'Email and OTP are required' }, { status: 400 });
    }

    // Brute-force protection: max 5 failed OTP attempts per email
    const { allowed, attemptsLeft } = await checkOTPAttempts(email);
    if (!allowed) {
      return NextResponse.json(
        { error: 'Terlalu banyak percobaan gagal. Akun dikunci sementara 15 menit.' },
        { status: 429 }
      );
    }

    // Ambil OTP dari Redis
    const storedOtp = await redis.get(`otp:${email}`);

    if (!storedOtp) {
      return NextResponse.json({ error: 'OTP expired or invalid' }, { status: 400 });
    }

    if (storedOtp !== otp) {
      // Record failed attempt
      await recordFailedOTPAttempt(email);
      return NextResponse.json(
        { error: `Invalid OTP. ${attemptsLeft - 1} percobaan tersisa.` },
        { status: 400 }
      );
    }

    // OTP Valid -> Update status user dan hapus OTP dari Redis
    const user = await prisma.user.update({
      where: { email },
      data: {
        status: 'active',
        emailVerifiedAt: new Date(),
      },
    });

    await redis.del(`otp:${email}`);
    await clearOTPAttempts(email);

    // Auto login setelah verify
    await createSession(user.id, user.role, false);

    return NextResponse.json({
      message: 'Email verified successfully',
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      }
    }, { status: 200 });

  } catch (error) {
    console.error('Verify OTP error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
