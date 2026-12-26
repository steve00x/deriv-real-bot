'use client';
import { useActionState, useState } from 'react';
import { Form } from '@/components/Form';
import { showPhone } from '@/lib/phone';
import { logIn, sendCode, type LoginState } from '../actions';

export function LoginForm() {
  const [state, send, busy] = useActionState<LoginState, FormData>(sendCode, {});
  const [typed, setTyped] = useState('');
  const [other, setOther] = useState<LoginState | null>(null);
  const phone = other === state ? undefined : state.phone;

  if (!phone)
    return (
      <form action={send} className="form">
        <h1>Log in or join</h1>
        <p className="mut">Enter your phone number. We send a code by SMS.</p>
        <label>Phone number
          <input name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="0712 345 678" required value={typed} onChange={(e) => setTyped(e.target.value)} />
        </label>
        {state.error && other !== state && <p className="error" role="alert">{state.error}</p>}
        <button className="btn main" disabled={busy}>{busy ? 'Sending' : 'Send code'}</button>
      </form>
    );
  return (
    <>
      <h1>Enter the code</h1>
      <p className="mut lead">We sent 6 digits to {showPhone(phone)}.</p>
      {state.devCode && <p className="note lead">Test mode, no SMS sent. Your code is <b>{state.devCode}</b></p>}
      <Form action={logIn} button="Continue" hidden={{ phone }}>
        <label>Code
          <input className="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required autoFocus />
        </label>
      </Form>
      {state.error && <p className="error" role="alert" style={{ marginTop: 14 }}>{state.error}</p>}
      <div className="pair">
        <form action={send}>
          <input type="hidden" name="phone" value={phone} /><input type="hidden" name="again" value={phone} />
          <button className="btn small" disabled={busy}>Send again</button>
        </form>
        <button className="btn small" onClick={() => setOther(state)}>Change number</button>
      </div>
    </>
  );
}
