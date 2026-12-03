const TZ = 'America/Los_Angeles';

export const clock = (iso: string) =>
  new Date(iso)
    .toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: TZ })
    .toLowerCase();

export const money = (n: number) =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });

/** Model cost is fractions of a cent, so show enough digits to compare runs. */
export const cents = (n: number) => `$${n.toFixed(n < 0.01 ? 4 : 3)}`;

export const thousands = (n: number) => n.toLocaleString('en-US');

export const pct = (n: number) => `${Math.round(n * 100)}%`;

export const hours = (h: number) => (h >= 10 ? `${Math.round(h)} h` : `${h.toFixed(1)} h`);
