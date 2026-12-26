// Approximate centres, used only to suggest an area name from GPS. People can type any other area.
export const AREAS: [name: string, lat: number, lng: number][] = [
  ['Nairobi CBD', -1.2864, 36.8232], ['Westlands', -1.2676, 36.8108], ['Parklands', -1.2622, 36.8219],
  ['Kilimani', -1.2893, 36.7869], ['Kileleshwa', -1.2807, 36.7853], ['Lavington', -1.2794, 36.7680],
  ['Hurlingham', -1.2966, 36.7950], ['Upper Hill', -1.2997, 36.8140], ['Ngong Road', -1.3003, 36.7740],
  ['Kawangware', -1.2851, 36.7480], ['Kangemi', -1.2647, 36.7497], ['Karen', -1.3197, 36.7073],
  ["Lang'ata", -1.3389, 36.7629], ['South B', -1.3120, 36.8390], ['South C', -1.3215, 36.8290],
  ['Kibera', -1.3133, 36.7876], ['Eastleigh', -1.2745, 36.8500], ['Pangani', -1.2690, 36.8380],
  ['Buruburu', -1.2870, 36.8780], ['Donholm', -1.2950, 36.8890], ['Umoja', -1.2830, 36.8970],
  ['Embakasi', -1.3180, 36.9000], ['Pipeline', -1.3160, 36.8930], ['Kasarani', -1.2215, 36.8970],
  ['Roysambu', -1.2180, 36.8870], ['Zimmerman', -1.2100, 36.8950], ['Githurai', -1.2020, 36.9130],
  ['Kahawa', -1.1870, 36.9170], ['Ruaka', -1.2060, 36.7830], ['Kikuyu', -1.2460, 36.6630],
  ['Rongai', -1.3960, 36.7430], ['Ngong', -1.3530, 36.6560], ['Syokimau', -1.3700, 36.9300],
  ['Mlolongo', -1.3910, 36.9400], ['Kitengela', -1.4740, 36.9570], ['Athi River', -1.4560, 36.9780],
  ['Ruiru', -1.1460, 36.9610], ['Juja', -1.1010, 37.0140], ['Thika', -1.0330, 37.0690],
];

export function km(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const r = Math.PI / 180;
  const h = Math.sin(((bLat - aLat) * r) / 2) ** 2 + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(((bLng - aLng) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** The closest known area, or '' when nothing is near enough to be a fair guess. */
export function nearestArea(lat: number, lng: number): string {
  let best = '', d = 4;
  for (const [n, a, b] of AREAS) {
    const x = km(lat, lng, a, b);
    if (x < d) [best, d] = [n, x];
  }
  return best;
}
export const inKenya = (lat: number, lng: number) => lat > -5 && lat < 5.6 && lng > 33.8 && lng < 42;
