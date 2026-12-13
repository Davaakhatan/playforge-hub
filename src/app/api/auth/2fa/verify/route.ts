import { checkRateLimit, getClientIP } from '@/lib/rate-limit';
import { validChallenge } from '@/lib/challenge';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { validateSession, createSession } from '@/lib/auth';
import { verifyTOTP } from '@/lib/totp';
import bcrypt from 'bcryptjs';

// POST - Verify TOTP and enable 2FA
export async function POST(request: Request) {
  try {
    const quota = await checkRateLimit(
      getClientIP(request),
      '/api/auth/2fa/verify',
    );
    if (!quota.allowed)
      return NextResponse.json(
        { error: 'Too many attempts. Try again later.' },
        { status: 429 },
      );
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get('playforge_session')?.value;
    const challenge = cookieStore.get('pending_2fa_user')?.value || '';
    const pendingLoginUserId = challenge.split('.')[0];

    const body = await request.json();
    const { code, action } = body;

    const backupLogin =
      action === 'login' &&
      typeof code === 'string' &&
      /^[a-f0-9]{4}-?[a-f0-9]{4}$/i.test(code);
    if (typeof code !== 'string' || (!backupLogin && !/^\d{6}$/.test(code))) {
      return NextResponse.json(
        { error: 'Invalid code format' },
        { status: 400 },
      );
    }

    // Handle login verification
    if (action === 'login') {
      const user = await prisma.user.findUnique({
        where: { id: pendingLoginUserId },
      });

      if (
        !user ||
        !user.twoFactorSecret ||
        !user.twoFactorEnabled ||
        !validChallenge(user, challenge)
      ) {
        return NextResponse.json(
          { error: 'Invalid 2FA state' },
          { status: 400 },
        );
      }

      // Check TOTP
      const isValid = !backupLogin && verifyTOTP(user.twoFactorSecret, code);

      // If TOTP fails, check backup codes
      if (!isValid && !backupLogin)
        return NextResponse.json(
          { error: 'Invalid verification code' },
          { status: 401 },
        );
      if (backupLogin) {
        const backupCodes = await prisma.twoFactorBackup.findMany({
          where: { userId: user.id, used: false },
        });

        let backupCodeValid = false;
        let usedBackupId: string | null = null;

        for (const backup of backupCodes) {
          const matches = await bcrypt.compare(
            code
              .toUpperCase()
              .replace('-', '')
              .replace(/^(.{4})/, '$1-'),
            backup.code,
          );
          if (matches) {
            backupCodeValid = true;
            usedBackupId = backup.id;
            break;
          }
        }

        if (!backupCodeValid) {
          return NextResponse.json(
            { error: 'Invalid verification code' },
            { status: 401 },
          );
        }

        // Mark backup code as used
        if (usedBackupId) {
          const claim = await prisma.twoFactorBackup.updateMany({
            where: { id: usedBackupId, used: false },
            data: { used: true },
          });
          if (!claim.count)
            return NextResponse.json(
              { error: 'Code already used' },
              { status: 401 },
            );
        }
      }

      // Create session
      const newSessionToken = await createSession(user.id);

      // Clear pending 2FA cookie and set session
      const response = NextResponse.json({
        success: true,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role,
          avatar: user.avatar,
        },
      });

      response.cookies.delete('pending_2fa_user');
      response.cookies.set('playforge_session', newSessionToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7,
        path: '/',
      });

      return response;
    }

    // Handle setup verification (enable 2FA)
    if (!sessionToken) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const user = await validateSession(sessionToken);
    if (!user) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
    }

    if (!user.twoFactorSecret) {
      return NextResponse.json(
        { error: 'Please start 2FA setup first' },
        { status: 400 },
      );
    }

    if (user.twoFactorEnabled) {
      return NextResponse.json(
        { error: '2FA is already enabled' },
        { status: 400 },
      );
    }

    // Verify the TOTP code
    const isValid = verifyTOTP(user.twoFactorSecret, code);

    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid verification code' },
        { status: 401 },
      );
    }

    // Enable 2FA
    await prisma.user.update({
      where: { id: user.id },
      data: { twoFactorEnabled: true },
    });

    return NextResponse.json({
      success: true,
      message: '2FA has been enabled successfully',
    });
  } catch (error) {
    console.error('2FA verify error:', error);
    return NextResponse.json(
      { error: 'Failed to verify 2FA' },
      { status: 500 },
    );
  }
}
