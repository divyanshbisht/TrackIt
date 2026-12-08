/**
 * Email delivery service using Resend HTTP API (zero extra dependencies).
 */

const RESEND_ENDPOINT = 'https://api.resend.com/emails';

/**
 * Send a 6-digit OTP verification email via Resend.
 * Returns { sent: boolean, provider: 'resend' | 'console', error?: string }.
 */
async function sendOTPEmail(toEmail, otp, type = 'SIGNUP') {
  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.RESEND_FROM_EMAIL || 'TrackIt <onboarding@resend.dev>';

  if (!apiKey) {
    console.log(`=========================================`);
    console.log(`[TrackIt Auth OTP - Console Fallback] ${type} code for: ${toEmail}`);
    console.log(`OTP: ${otp} (Valid for 10 minutes)`);
    console.log(`=========================================`);
    return { sent: false, provider: 'console' };
  }

  const subject =
    type === 'LOGIN'
      ? `Your TrackIt sign-in code: ${otp}`
      : `Verify your TrackIt account: ${otp}`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #09090b; color: #fafafa; padding: 32px 24px; border-radius: 12px; max-width: 460px; margin: 0 auto;">
      <h2 style="margin: 0 0 8px; font-size: 22px; font-weight: 800; letter-spacing: -0.5px; color: #fafafa;">TrackIt</h2>
      <p style="margin: 0 0 24px; font-size: 14px; color: #a1a1aa;">Use this 6-digit verification code to complete your ${type === 'LOGIN' ? 'sign-in' : 'account setup'}:</p>
      <div style="background-color: #18181c; border: 1px solid #27272a; border-radius: 10px; padding: 18px; text-align: center; margin-bottom: 24px;">
        <span style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #ff5a1f;">${otp}</span>
      </div>
      <p style="margin: 0; font-size: 12px; color: #71717a;">This code expires in 10 minutes. If you didn't request this, you can safely ignore this email.</p>
    </div>
  `;

  const text = `Your TrackIt verification code is: ${otp}\n\nThis code expires in 10 minutes.`;

  const response = await fetch(RESEND_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [toEmail],
      subject,
      html,
      text,
    }),
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    const message = errBody?.message || `Resend HTTP ${response.status}`;
    throw new Error(message);
  }

  return { sent: true, provider: 'resend' };
}

module.exports = { sendOTPEmail };
