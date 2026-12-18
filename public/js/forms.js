/* Explore Logistics Inc — form delivery
   Every form on the site (driver application, load estimator, contact) sends here.

   How it works: submissions are posted to our own endpoint (/api/submit, see api/submit.js),
   which emails them to dispatch through Gmail SMTP.

   If that fails, the visitor's email app opens with everything filled in,
   so nothing is ever lost. */
window.EX = window.EX || {};
(() => {
  const TO_EMAIL = 'dispatch@explorelogistics.com';
  const ENDPOINT = '/api/submit';

  const asText = fields => Object.entries(fields)
    .filter(([k, v]) => !k.startsWith('_') && v !== '' && v != null)
    .map(([k, v]) => String(v).includes('\n') ? `${k}:\n${v}` : `${k}: ${v}`).join('\n\n');

  EX.mailto = (subject, fields) => {
    let body = asText(fields);
    if (body.length > 1800) body = body.slice(0, 1800) + '\n\n[…continued — please paste the rest]';
    location.href = `mailto:${TO_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  /* send({ ...fields }, { form: 'contact' | 'quote' | 'application', subject }) → { ok, via: 'email' | 'mailto' } */
  EX.send = async (fields, { form, subject }) => {
    if (fields._honey) return { ok: true, via: 'email' };           // bot filled the hidden field
    const clean = Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== '' && v != null && v !== '—'));
    const payload = { form, subject, fields: clean };
    try {
      const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 30000);
      const res = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload), signal: ctrl.signal });
      clearTimeout(timer);
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) return { ok: true, via: 'email' };
      throw new Error(data.message || 'Form service unavailable');
    } catch (err) {
      console.warn('[Explore forms] falling back to email app:', err.message);
      // full application text is long, so also offer it as a copy-able block
      if (EX.copy) await EX.copy(asText(fields));
      EX.mailto(subject, fields);
      return { ok: true, via: 'mailto' };
    }
  };

  EX.done = (box, title, text) => {
    box.hidden = false; box.className = 'form-ok';
    box.innerHTML = '<b></b><p></p>'; box.querySelector('b').textContent = title; box.querySelector('p').textContent = text;
  };
})();
