import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { prisma } from '@/lib/prisma';
import { createSession } from '@/lib/auth';
import { rateLimit } from '@/lib/rate-limit';

export async function POST(request: Request) {
  try {
    // Rate limiting: max 10 login attempts per IP per 15 minutes
    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    const { allowed, retryAfterSeconds } = await rateLimit(`login:${ip}`, 10, 900);
    if (!allowed) {
      return NextResponse.json(
        { error: `Terlalu banyak percobaan login. Coba lagi dalam ${Math.ceil((retryAfterSeconds || 900) / 60)} menit.` },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { email, password, rememberMe } = body;

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    if (user.status === 'pending_verification') {
      return NextResponse.json({ error: 'Please verify your email first', code: 'UNVERIFIED_EMAIL' }, { status: 403 });
    }
    
    if (user.status === 'suspended') {
      return NextResponse.json({ error: 'Account suspended' }, { status: 403 });
    }

    const passwordMatch = await bcrypt.compare(password, user.passwordHash);

    if (!passwordMatch) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // Record audit log
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'USER_LOGIN',
        entityType: 'User',
        entityId: user.id,
        ipAddress: ip,
        userAgent: request.headers.get('user-agent') || 'unknown',
      }
    });

    if (user.twoFactorEnabled) {
      if (user.twoFactorMethod === 'email') {
        const { generateOTP } = await import('@/lib/auth');
        const { redis } = await import('@/lib/redis');
        const { sendOTPEmail } = await import('@/lib/email');
        const otp = generateOTP();
        await redis.set(`2fa_login_${user.id}`, otp, "EX", 300); // 5 mins
        await sendOTPEmail(user.email, otp);
      }

      const { createPending2FASession } = await import('@/lib/auth');
      await createPending2FASession(user.id, user.role, rememberMe);

      return NextResponse.json({
        requires2FA: true,
        method: user.twoFactorMethod,
        message: '2FA required'
      }, { status: 200 });
    }

    // Create JWT Session Cookie if no 2FA
    await createSession(user.id, user.role, rememberMe);

    return NextResponse.json({
      message: 'Login successful',
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        avatarUrl: user.avatarUrl
      }
    }, { status: 200 });

  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
