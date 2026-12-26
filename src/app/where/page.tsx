import { redirect } from 'next/navigation';
import { Form } from '@/components/Form';
import { PlaceFields } from '@/components/PlaceFields';
import { Shell } from '@/components/Shell';
import { getDb } from '@/lib/db';
import { addresses } from '@/lib/people';
import { needLogin } from '@/lib/session';
import { newPlace, stillHere } from '../actions';

export default async function Page() {
  const me = await needLogin();
  if (!me.name) redirect('/welcome');
  if (me.locationConfirmed) redirect('/');
  const [now, ...others] = await addresses(await getDb(), me.id);
  return (
    <Shell>
      {now && <>
        <h1>{now.area}. Still here?</h1>
        <p className="mut lead">{now.label}: {now.landmark}</p>
        <Form action={stillHere} button="Yes, continue" hidden={{ id: now.id }} />
        {others.length > 0 && <h2>Or one of your places</h2>}
        {others.map((a) => (
          <div className="card" key={a.id}><b>{a.label}, {a.area}</b><p className="mut">{a.landmark}</p>
            <div className="pair"><Form action={stillHere} button="I am here" look="small" hidden={{ id: a.id }} label={`I am at ${a.label}`} /></div>
          </div>
        ))}
      </>}
      <h2>Somewhere new</h2>
      <Form action={newPlace} button="Save and continue" look="plain"><PlaceFields /></Form>
    </Shell>
  );
}
