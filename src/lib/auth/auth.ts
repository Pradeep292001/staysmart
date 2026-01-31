import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';
import Credentials from 'next-auth/providers/credentials';
import { verifyOtp, generateOtp, storeOtp } from './otp';

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    Credentials({
      id: 'email-otp',
      name: 'Email OTP',
      credentials: {
        email: { label: 'Email', type: 'email' },
        otp: { label: 'OTP', type: 'text' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.otp) {
          return null;
        }

        const email = credentials.email as string;
        const otp = credentials.otp as string;

        const isValid = verifyOtp(email, otp);
        if (!isValid) {
          return null;
        }

        return {
          id: email,
          email: email,
          name: email.split('@')[0],
          provider: 'email',
        };
      },
    }),
    Credentials({
      id: 'mobile-otp',
      name: 'Mobile OTP',
      credentials: {
        phone: { label: 'Phone', type: 'tel' },
        otp: { label: 'OTP', type: 'text' },
      },
      async authorize(credentials) {
        if (!credentials?.phone || !credentials?.otp) {
          return null;
        }

        const phone = credentials.phone as string;
        const otp = credentials.otp as string;

        const isValid = verifyOtp(phone, otp);
        if (!isValid) {
          return null;
        }

        return {
          id: phone,
          phone: phone,
          name: `User ${phone.slice(-4)}`,
          provider: 'phone',
        };
      },
    }),
  ],
  pages: {
    signIn: '/auth/signin',
    error: '/auth/error',
  },
  callbacks: {
    async jwt({ token, user, account }) {
      if (user) {
        token.id = user.id;
        token.provider = account?.provider || (user as { provider?: string }).provider || 'unknown';
        if ((user as { phone?: string }).phone) {
          token.phone = (user as { phone?: string }).phone;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        (session.user as { provider?: string }).provider = token.provider as string;
        if (token.phone) {
          (session.user as { phone?: string }).phone = token.phone as string;
        }
      }
      return session;
    },
  },
  session: {
    strategy: 'jwt',
  },
  secret: process.env.NEXTAUTH_SECRET || 'dev-secret-change-in-production-12345',
  debug: process.env.NODE_ENV === 'development',
});

export { generateOtp, storeOtp };
