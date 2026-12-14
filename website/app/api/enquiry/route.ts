import { NextResponse } from 'next/server';

type EnquiryPayload = {
  type?: 'brands' | 'oem-odm' | 'general';
  name?: string;
  email?: string;
  phone?: string;
  company?: string;
  brandInterest?: string;
  partnershipType?: string;
  programType?: string;
  productLine?: string;
  quantity?: string;
  salesReferral?: string;
  location?: string;
  extraNotes?: string;
  topic?: string;
  message?: string;
};

export async function POST(request: Request) {
  let body: EnquiryPayload;
  try {
    body = (await request.json()) as EnquiryPayload;
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const type = body.type;
  const name = body.name?.trim() ?? '';
  const email = body.email?.trim() ?? '';

  if (type !== 'brands' && type !== 'oem-odm' && type !== 'general') {
    return NextResponse.json({ error: 'Please select a valid enquiry type.' }, { status: 400 });
  }

  if (!name || !email || !email.includes('@')) {
    return NextResponse.json(
      { error: 'Please provide your name and a valid email address.' },
      { status: 400 }
    );
  }

  if (type === 'brands' && (!body.company?.trim() || !body.location?.trim() || !body.message?.trim())) {
    return NextResponse.json(
      { error: 'Please complete your business name, location, and message.' },
      { status: 400 }
    );
  }

  if (type === 'oem-odm' && (!body.company?.trim() || !body.location?.trim())) {
    return NextResponse.json(
      { error: 'Please provide your company name and location for OEM/ODM enquiries.' },
      { status: 400 }
    );
  }

  if (type === 'general' && !body.message?.trim()) {
    return NextResponse.json(
      { error: 'Please enter your question or message.' },
      { status: 400 }
    );
  }

  const referenceId = `STZ-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  return NextResponse.json({
    ok: true,
    referenceId,
    receivedAt: new Date().toISOString(),
  });
}
