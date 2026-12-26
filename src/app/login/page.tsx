import { redirect } from 'next/navigation';
import { Shell } from '@/components/Shell';
import { currentUser } from '@/lib/session';
import { LoginForm } from './LoginForm';

export default async function Page() {
  if (await currentUser()) redirect('/');
  return <Shell><LoginForm /></Shell>;
}
