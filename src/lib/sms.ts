export const smsReady = () => !!(process.env.AT_USERNAME && process.env.AT_API_KEY);

/** Sends through Africa's Talking. Without keys, development prints the text instead and production refuses. */
export async function sendSms(phone: string, message: string): Promise<void> {
  if (!smsReady()) {
    if (process.env.NODE_ENV === 'production') throw new Error('SMS is not set up: AT_USERNAME and AT_API_KEY are missing');
    console.log(`[SMS to ${phone}] ${message}`);
    return;
  }
  const user = process.env.AT_USERNAME!;
  const body = new URLSearchParams({ username: user, to: phone, message });
  if (process.env.AT_SENDER_ID) body.set('from', process.env.AT_SENDER_ID);
  const host = user === 'sandbox' ? 'api.sandbox.africastalking.com' : 'api.africastalking.com';
  const res = await fetch(`https://${host}/version1/messaging`, {
    method: 'POST',
    headers: { apiKey: process.env.AT_API_KEY!, Accept: 'application/json' },
    body,
    signal: AbortSignal.timeout(10_000),
  });
  const data = (await res.json().catch(() => null)) as { SMSMessageData?: { Recipients?: { statusCode: number; status: string }[] } } | null;
  const to = data?.SMSMessageData?.Recipients?.[0];
  // 100 processed, 101 sent, 102 queued
  if (!res.ok || !to || to.statusCode > 102) throw new Error(`SMS failed: HTTP ${res.status}, ${to?.status ?? 'no recipient'}`);
}
