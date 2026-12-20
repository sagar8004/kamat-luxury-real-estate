import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import type { LeadPayload, LeadSource } from '@/lib/submitLead';

const SOURCE_LABELS: Record<LeadSource, string> = {
  contact: 'Contact & Site Visit Enquiry',
  'schedule-tour': 'VIP Private Tour Modal',
  commercial: 'Commercial Pitch Deck & Investor Enquiry',
  redevelopment: 'Redevelopment Consultation Request',
  brochure: 'Architectural Dossier / Brochure Request',
  newsletter: 'Pre-Launch Register Subscription',
};

const FIELD_ORDER: Array<[keyof LeadPayload, string]> = [
  ['fullName', 'Full Name'],
  ['phone', 'Phone / WhatsApp'],
  ['email', 'Email Address'],
  ['propertyTitle', 'Property'],
  ['propertyId', 'Property ID'],
  ['preferredDate', 'Preferred Date'],
  ['preferredTime', 'Preferred Time'],
  ['tourType', 'Tour Format'],
  ['preferredLocation', 'Preferred Location'],
  ['budgetRange', 'Budget Range'],
  ['purpose', 'Purpose'],
  ['businessCategory', 'Business Category'],
  ['propertyType', 'Property Category'],
  ['location', 'Location in Goa'],
  ['approxArea', 'Approx. Area'],
  ['numberOfOwners', 'Number of Owners'],
  ['notes', 'Notes / Requirements'],
  ['message', 'Message / Details'],
  ['pageUrl', 'Submitted From URL'],
];

const DEFAULT_RECIPIENTS = 'sagarpatil0167@gmail.com';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getRecipients(): string[] {
  const raw = process.env.LEAD_TO_EMAIL || DEFAULT_RECIPIENTS;
  return raw
    .split(',')
    .map((addr) => addr.trim())
    .filter((addr) => EMAIL_REGEX.test(addr));
}

function buildEmailContent(payload: LeadPayload, sourceLabel: string) {
  const submittedAt = new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const entries: Array<{ label: string; value: string }> = [
    { label: 'Form Source', value: sourceLabel },
    { label: 'Submitted At (IST)', value: submittedAt },
  ];

  for (const [key, label] of FIELD_ORDER) {
    const raw = payload[key];
    if (typeof raw === 'string' && raw.trim()) {
      entries.push({ label, value: raw.trim() });
    }
  }

  const text = entries.map((e) => `${e.label}: ${e.value}`).join('\n');

  const rowsHtml = entries
    .map(
      (e) => `
        <tr>
          <td style="padding:10px 14px;border-bottom:1px solid #e5e1da;font-weight:600;color:#044F92;width:190px;vertical-align:top;font-size:13px;">
            ${escapeHtml(e.label)}
          </td>
          <td style="padding:10px 14px;border-bottom:1px solid #e5e1da;color:#1a1a1a;font-size:13px;white-space:pre-wrap;">
            ${escapeHtml(e.value)}
          </td>
        </tr>`
    )
    .join('');

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;background:#fdfcfb;padding:24px;color:#1a1a1a;">
      <div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #cfe0ee;">
        <div style="background:#044F92;color:#ffffff;padding:20px 24px;">
          <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#93c5fd;">Kamat Realty • New Website Lead</p>
          <h2 style="margin:6px 0 0;font-size:20px;font-weight:600;">${escapeHtml(sourceLabel)}</h2>
        </div>
        <table style="width:100%;border-collapse:collapse;">
          ${rowsHtml}
        </table>
      </div>
    </div>
  `;

  return { text, html };
}

/**
 * Handles lead/enquiry form submissions and dispatches email notifications via SMTP.
 */
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as LeadPayload;

    if (!body || !body.source || !(body.source in SOURCE_LABELS)) {
      return NextResponse.json({ error: 'Invalid enquiry source.' }, { status: 400 });
    }

    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';

    if (!email && !phone) {
      return NextResponse.json(
        { error: 'Please provide an email address or phone number.' },
        { status: 400 }
      );
    }

    if (email && !EMAIL_REGEX.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    const recipients = getRecipients();
    if (recipients.length === 0) {
      return NextResponse.json(
        { error: 'No valid recipient email address configured.' },
        { status: 500 }
      );
    }

    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.trim();
    if (!smtpUser || !smtpPass) {
      return NextResponse.json(
        {
          error:
            'Email delivery is not configured yet. Please set SMTP_USER and SMTP_PASS in environment variables.',
        },
        { status: 503 }
      );
    }

    const smtpHost = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
    const smtpPort = Number(process.env.SMTP_PORT || 465);
    const fromAddress = process.env.LEAD_FROM_EMAIL?.trim() || `Kamat Realty Leads <${smtpUser}>`;

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const sourceLabel = SOURCE_LABELS[body.source];
    const leadIdentifier = body.fullName?.trim() || email || phone;
    const subject = `[Kamat Realty Lead] ${sourceLabel} — ${leadIdentifier}`;
    const { text, html } = buildEmailContent(body, sourceLabel);

    await transporter.sendMail({
      from: fromAddress,
      to: recipients,
      replyTo: email || undefined,
      subject,
      text,
      html,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Lead submission error:', error);
    return NextResponse.json(
      { error: 'Failed to send enquiry email. Please try again or contact us on WhatsApp.' },
      { status: 500 }
    );
  }
}
