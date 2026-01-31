// In-memory OTP store (use Redis in production)
const otpStore = new Map<string, { otp: string; expiresAt: number }>();

const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes

export function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function storeOtp(identifier: string, otp: string): void {
  otpStore.set(identifier, {
    otp,
    expiresAt: Date.now() + OTP_EXPIRY_MS,
  });
}

export function verifyOtp(identifier: string, otp: string): boolean {
  const stored = otpStore.get(identifier);

  if (!stored) {
    return false;
  }

  if (Date.now() > stored.expiresAt) {
    otpStore.delete(identifier);
    return false;
  }

  if (stored.otp !== otp) {
    return false;
  }

  // OTP is valid - delete it (one-time use)
  otpStore.delete(identifier);
  return true;
}

export function getStoredOtp(identifier: string): string | null {
  const stored = otpStore.get(identifier);
  if (!stored || Date.now() > stored.expiresAt) {
    return null;
  }
  return stored.otp;
}

// Mock email sending (replace with real email service in production)
export async function sendEmailOtp(email: string): Promise<{ success: boolean; otp?: string }> {
  const otp = generateOtp();
  storeOtp(email, otp);

  // In production, send actual email here
  console.log(`[DEV] Email OTP for ${email}: ${otp}`);

  return { success: true, otp }; // Return OTP only for development
}

// Mock SMS sending (replace with real SMS service in production)
export async function sendMobileOtp(phone: string): Promise<{ success: boolean; otp?: string }> {
  const otp = generateOtp();
  storeOtp(phone, otp);

  // In production, send actual SMS here
  console.log(`[DEV] Mobile OTP for ${phone}: ${otp}`);

  return { success: true, otp }; // Return OTP only for development
}
