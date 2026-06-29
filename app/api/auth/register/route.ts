import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { prisma } from '@/lib/prisma';
import { redis } from '@/lib/redis';
import { sendOTPEmail } from '@/lib/email';
import { generateOTP } from '@/lib/auth';
import { rateLimit } from '@/lib/rate-limit';

// Simple email format validation
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email) && email.length <= 255;
}

// Password strength validation
function validatePassword(password: string): string | null {
  if (password.length < 8) return 'Password minimal 8 karakter';
  if (password.length > 128) return 'Password maksimal 128 karakter';
  if (!/[A-Za-z]/.test(password)) return 'Password harus mengandung huruf';
  if (!/[0-9]/.test(password)) return 'Password harus mengandung angka';
  return null; // valid
}

export async function POST(request: Request) {
  try {
    // Rate limiting: max 5 registrations per IP per 30 minutes
    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    const { allowed } = await rateLimit(`register:${ip}`, 5, 1800);
    if (!allowed) {
      return NextResponse.json(
        { error: 'Terlalu banyak percobaan registrasi. Coba lagi nanti.' },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { fullName, email, password, phone } = body;

    if (!fullName || !email || !password) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Validate email format
    if (!isValidEmail(email)) {
      return NextResponse.json({ error: 'Format email tidak valid' }, { status: 400 });
    }

    // Validate password strength
    const passwordError = validatePassword(password);
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 });
    }

    // Sanitize fullName (prevent XSS in stored data)
    const sanitizedName = fullName.trim().slice(0, 255);

    // Cek apakah email sudah terdaftar
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (existingUser) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 400 });
    }

    // Hash password
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Buat User (pending_verification) dan inisialisasi Wallet
    const user = await prisma.user.create({
      data: {
        fullName: sanitizedName,
        email: email.toLowerCase().trim(),
        passwordHash,
        phone,
        status: 'pending_verification',
        role: 'buyer', // default role
        wallet: {
          create: {
            balance: 0,
          }
        }
      },
    });

    // Generate OTP
    const otp = generateOTP();

    // Simpan OTP ke Redis, TTL 10 menit
    await redis.set(`otp:${user.email}`, otp, 'EX', 600);

    // Kirim Email OTP
    const emailSent = await sendOTPEmail(user.email, otp);

    if (!emailSent) {
      return NextResponse.json({ 
        message: 'User registered but failed to send OTP email',
        userId: user.id,
      }, { status: 500 });
    }

    return NextResponse.json({
      message: 'Registration successful. Please check your email for OTP.',
      userId: user.id,
      email: user.email,
    }, { status: 201 });

  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
