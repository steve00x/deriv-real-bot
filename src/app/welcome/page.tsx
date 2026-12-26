import { redirect } from 'next/navigation';
import { Form } from '@/components/Form';
import { PlaceFields } from '@/components/PlaceFields';
import { Shell } from '@/components/Shell';
import { needLogin } from '@/lib/session';
import { signUp } from '../actions';

export default async function Page() {
  if ((await needLogin()).name) redirect('/');
  return (
    <Shell>
      <h1>Welcome to TAPA</h1>
      <p className="mut lead">Two things, then you are in.</p>
      <Form action={signUp} button="Finish">
        <label>Your name<input name="name" autoComplete="name" required minLength={2} maxLength={60} placeholder="First and last name" /></label>
        <h2 style={{ margin: '10px 0 0' }}>Where are you?</h2>
        <PlaceFields />
      </Form>
    </Shell>
  );
}
