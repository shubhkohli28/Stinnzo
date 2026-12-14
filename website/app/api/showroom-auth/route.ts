import { NextResponse } from 'next/server';
import {
  createShowroomToken,
  SHOWROOM_COOKIE_NAME,
  verifyShowroomPassword,
} from '../../../lib/showroom-auth';

export async function POST(request: Request) {
  let password = '';
  try {
    const body = (await request.json()) as { password?: unknown };
    if (typeof body?.password === 'string') {
      password = body.password;
    }
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  if (!verifyShowroomPassword(password)) {
    return NextResponse.json(
      { error: 'Incorrect password. Please try again.' },
      { status: 401 }
    );
  }

  const response = NextResponse.json({ authorized: true });
  response.cookies.set(SHOWROOM_COOKIE_NAME, createShowroomToken(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });
  return response;
}
