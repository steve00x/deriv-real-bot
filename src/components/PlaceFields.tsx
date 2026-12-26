'use client';
import { useState } from 'react';
import { AREAS, inKenya, nearestArea } from '@/lib/areas';

export function PlaceFields() {
  const [area, setArea] = useState('');
  const [label, setLabel] = useState('Home');
  const [landmark, setLandmark] = useState('');
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  function locate() {
    if (!navigator.geolocation) return setNote('This phone cannot share its location. Type your area below.');
    setBusy(true);
    setNote('');
    navigator.geolocation.getCurrentPosition(
      ({ coords: { latitude: lat, longitude: lng } }) => {
        setBusy(false);
        if (!inKenya(lat, lng)) return setNote('TAPA works in Kenya only for now. Type your area below.');
        const near = nearestArea(lat, lng);
        setPin({ lat, lng });
        if (near) setArea(near);
        setNote(near ? `Found you near ${near}. Change it if that is wrong.` : 'Pin saved. Now type the name of your area.');
      },
      (e) => {
        setBusy(false);
        setNote(e.code === 1 ? 'Location is off for TAPA. That is fine, type your area below.' : 'We could not find you. Type your area below.');
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  }

  return (
    <>
      <button type="button" className="btn plain" onClick={locate} disabled={busy}>{busy ? 'Finding you' : 'Use my location'}</button>
      <p className="hint">We use it to find shops and riders near you. You can also just type your area.</p>
      {note && <p className="note" role="status">{note}</p>}
      <label>Area
        <input name="area" list="areas" value={area} onChange={(e) => { setArea(e.target.value); setPin(null); }} placeholder="Kilimani" required maxLength={60} autoComplete="off" />
      </label>
      <datalist id="areas">{AREAS.map(([n]) => <option key={n} value={n} />)}</datalist>
      <label>Landmark
        <input name="landmark" value={landmark} onChange={(e) => setLandmark(e.target.value)} placeholder="Opposite the petrol station, blue gate" required maxLength={120} autoComplete="off" />
      </label>
      <label>Name of this place
        <input name="label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Home, Work, Mum's place" required maxLength={30} autoComplete="off" />
      </label>
      <input type="hidden" name="lat" value={pin?.lat ?? ''} />
      <input type="hidden" name="lng" value={pin?.lng ?? ''} />
    </>
  );
}
