export type LeadSource =
  | 'contact'
  | 'schedule-tour'
  | 'commercial'
  | 'redevelopment'
  | 'brochure'
  | 'newsletter';

export interface LeadPayload {
  source: LeadSource;
  fullName?: string;
  email?: string;
  phone?: string;
  propertyId?: string;
  propertyTitle?: string;
  preferredDate?: string;
  preferredTime?: string;
  tourType?: string;
  preferredLocation?: string;
  budgetRange?: string;
  purpose?: string;
  businessCategory?: string;
  propertyType?: string;
  location?: string;
  approxArea?: string;
  numberOfOwners?: string;
  message?: string;
  notes?: string;
  pageUrl?: string;
}

/**
 * Submits a lead or enquiry payload to the `/api/lead` Next.js route handler.
 */
export async function submitLead(payload: LeadPayload): Promise<void> {
  const response = await fetch('/api/lead', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...payload,
      pageUrl: typeof window !== 'undefined' ? window.location.href : undefined,
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'Unable to submit your enquiry. Please try again or call us directly.');
  }
}
