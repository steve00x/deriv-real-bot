import { Form } from '@/components/Form';
import { Shell } from '@/components/Shell';
import { getDb } from '@/lib/db';
import { audit, byArea, DESKS, roleName, staff, waiting } from '@/lib/people';
import { showPhone } from '@/lib/phone';
import { needAdmin } from '@/lib/session';
import { addStaff, decide, removeStaff } from '../actions';

export default async function Page() {
  const me = await needAdmin(), db = await getDb(), owner = me.roles.includes('admin_owner');
  const [asks, areas, team, log] = await Promise.all([waiting(db, me), byArea(db), owner ? staff(db) : [], owner ? audit(db) : []]);
  return (
    <Shell me={me}>
      <h1>Admin</h1>
      <p className="mut">{me.roles.filter((r) => r.startsWith('admin_')).map(roleName).join(', ')}</p>

      <h2>Waiting for you: {asks.length}</h2>
      {asks.length === 0 && <p className="mut">Nobody is waiting.</p>}
      {asks.map((a) => (
        <div className="card" key={a.user_id + a.role}>
          <b>{a.name}</b><span className="tag">{roleName(a.role)}</span>
          <p>{a.note}</p><p className="mut">{showPhone(a.phone)}{a.area && `, ${a.area}`}</p>
          <div className="pair">
            <Form action={decide} button="Approve" look="small" hidden={{ user: a.user_id, role: a.role, yes: '1' }} label={`Approve ${a.name} as ${roleName(a.role)}`} />
            <Form action={decide} button="Refuse" look="small" hidden={{ user: a.user_id, role: a.role, yes: '0' }} label={`Refuse ${a.name} as ${roleName(a.role)}`} />
          </div>
        </div>
      ))}

      <h2>Who is where</h2>
      <table><thead><tr><th scope="col">Area</th><th scope="col">People</th><th scope="col">Sellers</th><th scope="col">Riders</th><th scope="col">Bars</th></tr></thead>
        <tbody>{areas.map((a) => <tr key={a.area}><td>{a.area}</td><td>{a.people}</td><td>{a.sellers}</td><td>{a.riders}</td><td>{a.bars}</td></tr>)}</tbody></table>
      <p className="hint">Counts only. Exact addresses stay private.</p>

      {owner && <>
        <h2>Admin staff</h2>
        {team.map((t) => (
          <div className="card" key={t.user_id + t.role}><b>{t.name ?? showPhone(t.phone)}</b><span className="tag">{roleName(t.role)}</span>
            {t.role !== 'admin_owner' && <div className="pair"><Form action={removeStaff} button="Remove" look="small" hidden={{ user: t.user_id, desk: t.role }} label={`Remove ${t.name} from ${roleName(t.role)}`} /></div>}
          </div>
        ))}
        <details><summary>Add someone</summary>
          <Form action={addStaff} button="Add">
            <label>Their TAPA phone number<input name="phone" type="tel" required autoComplete="off" placeholder="0712 345 678" /></label>
            <label>Desk<select name="desk">{Object.entries(DESKS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          </Form>
        </details>
        <h2>What staff did</h2>
        {log.length === 0 && <p className="mut">Nothing yet.</p>}
        {log.map((l) => <p key={l.id} style={{ marginBottom: 8 }}>{l.action}<br /><span className="mut">{l.actor_name}, {new Date(l.created_at).toLocaleString('en-GB', { timeZone: 'Africa/Nairobi', dateStyle: 'medium', timeStyle: 'short' })}</span></p>)}
      </>}
    </Shell>
  );
}
