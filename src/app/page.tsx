import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { getDb } from '@/lib/db';
import { addresses, roleName } from '@/lib/people';
import { needMe } from '@/lib/session';

export default async function Page() {
  const me = await needMe();
  const [here] = await addresses(await getDb(), me.id);
  return (
    <Shell me={me}>
      <h1>Hello, {me.name!.split(' ')[0]}</h1>
      {here && <p className="lead">You are in <b>{here.area}</b>, {here.landmark}. <Link href="/account">Change</Link></p>}
      <div className="card"><b>Shop</b><p className="mut">Opening soon. This is the next part we are building.</p></div>
      <div className="card"><b>Rides</b><p className="mut">Coming after the shop and deliveries.</p></div>
      {me.roles.length > 0 && <><h2>Your roles</h2><p>{me.roles.map(roleName).join(', ')}</p></>}
      <h2>Work with TAPA</h2>
      <p className="mut">Sell, ride, run a bar, supply drinks or earn as an influencer.</p>
      <div className="gap" /><p><Link href="/account#roles"><b>See how to join</b></Link></p>
    </Shell>
  );
}
