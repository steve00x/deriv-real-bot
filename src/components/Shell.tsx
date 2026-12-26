import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Me } from '@/lib/auth';
import { isAdmin } from '@/lib/people';

export function Shell({ me, children }: { me?: Me | null; children: ReactNode }) {
  return (
    <>
      <header className="top">
        <Link href="/" className="logo">TAPA<i>.</i></Link>
        {me?.name && me.locationConfirmed && (
          <nav aria-label="Main">
            {isAdmin(me.roles) && <Link href="/admin">Admin</Link>}
            <Link href="/account">Account</Link>
          </nav>
        )}
      </header>
      <main>{children}</main>
    </>
  );
}
