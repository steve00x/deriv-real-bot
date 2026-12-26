'use client';
import { useActionState, type ReactNode } from 'react';
import type { Result } from '@/lib/session';

type Action = (prev: Result, form: FormData) => Promise<Result>;

export function Form({ action, children, button, hidden, look = 'main', label }: {
  action: Action; children?: ReactNode; button: string; hidden?: Record<string, string>; look?: 'main' | 'plain' | 'small'; label?: string;
}) {
  const [state, run, busy] = useActionState(action, {});
  return (
    <form action={run} className="form">
      {Object.entries(hidden ?? {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {children}
      {state.error && <p className="error" role="alert">{state.error}</p>}
      {state.ok && <p className="ok" role="status">{state.ok}</p>}
      <button className={`btn ${look}`} disabled={busy} aria-label={label}>{busy ? 'Please wait' : button}</button>
    </form>
  );
}
