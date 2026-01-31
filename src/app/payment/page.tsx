import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import PaymentClient from './PaymentClient';

export default async function PaymentPage() {
  const session = await auth();

  if (!session) {
    redirect('/login');
  }

  return <PaymentClient session={session} />;
}
