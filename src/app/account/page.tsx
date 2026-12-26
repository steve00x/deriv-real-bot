import { Form } from '@/components/Form';
import { PlaceFields } from '@/components/PlaceFields';
import { Shell } from '@/components/Shell';
import { getDb } from '@/lib/db';
import { addresses, myRoles, ROLES, type Role } from '@/lib/people';
import { showPhone } from '@/lib/phone';
import { needMe } from '@/lib/session';
import { apply, changeName, deleteMe, dropPlace, logOut, newPlace, usePlace } from '../actions';

export default async function Page() {
  const me = await needMe(), db = await getDb();
  const [places, roles] = await Promise.all([addresses(db, me.id), myRoles(db, me.id)]);
  return (
    <Shell me={me}>
      <h1>{me.name}</h1>
      <p className="mut">{showPhone(me.phone)}</p>

      <h2>Your places</h2>
      {places.map((a) => (
        <div className="card" key={a.id}>
          <b>{a.label}, {a.area}</b>{a.is_default && <span className="tag good">In use</span>}
          <p className="mut">{a.landmark}{a.lat !== null && '. GPS pin saved'}</p>
          <div className="pair">
            {!a.is_default && <Form action={usePlace} button="Use this" look="small" hidden={{ id: a.id }} label={`Use ${a.label}`} />}
            {places.length > 1 && <Form action={dropPlace} button="Remove" look="small" hidden={{ id: a.id }} label={`Remove ${a.label}`} />}
          </div>
        </div>
      ))}
      <details><summary>Add a place</summary><Form action={newPlace} button="Save place"><PlaceFields key={places.length} /></Form></details>

      <h2 id="roles">Work with TAPA</h2>
      {(Object.keys(ROLES) as Role[]).map((r) => {
        const [name, what, ask] = ROLES[r], mine = roles.find((x) => x.role === r);
        if (mine && mine.status !== 'rejected')
          return <div className="card" key={r}><b>{name}</b><span className={`tag ${mine.status === 'approved' ? 'good' : ''}`}>{mine.status === 'approved' ? 'Approved' : 'Being checked'}</span><p className="mut">{mine.note}</p></div>;
        return (
          <details key={r}><summary>{name}{mine && <span className="tag bad">Not approved</span>}</summary>
            <p className="mut" style={{ marginBottom: 12 }}>{what}.{mine && ' You can correct the details and send again.'}</p>
            <Form action={apply} button="Send request" hidden={{ role: r }}><label>{ask}<input name="note" required minLength={3} maxLength={200} defaultValue={mine?.note} autoComplete="off" /></label></Form>
          </details>
        );
      })}

      <h2>Your account</h2>
      <details><summary>Change your name</summary><Form action={changeName} button="Save name"><label>Name<input name="name" defaultValue={me.name!} required maxLength={60} autoComplete="name" /></label></Form></details>
      <details><summary>Delete my account</summary>
        <p className="mut" style={{ marginBottom: 12 }}>This removes your name, number, places and roles. It cannot be undone.</p>
        <Form action={deleteMe} button="Delete for good" look="plain"><label>Type DELETE<input name="sure" required autoComplete="off" /></label></Form>
      </details>
      <div className="gap" />
      <form action={logOut}><button className="btn plain">Log out</button></form>
    </Shell>
  );
}
