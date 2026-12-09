/* Explore Logistics Inc — contact form → dispatch@explorelogistics.com (see forms.js) */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const form = $('#contactForm'); if (!form) return;
  const q = new URLSearchParams(location.search);
  const topics = { broker: 'Broker — carrier setup / packet', driver: 'Driver — job question', shipper: 'Shipper — quote request' };
  if (q.has('topic') && topics[q.get('topic')]) form.querySelector(`input[value="${topics[q.get('topic')]}"]`).checked = true;
  if (q.get('topic') === 'broker' && !form.message.value) form.message.value = 'Please send your carrier packet (W-9, operating authority, certificate of insurance). Our MC # is: ';

  const sync = () => { form.querySelector('[data-ship]').hidden = !/Shipper|Broker/.test(form.topic.value); };
  form.addEventListener('change', sync); sync();

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const bad = [...form.querySelectorAll('[required]')].filter(i => !i.value.trim() || (i.type === 'email' && !i.checkValidity()));
    form.querySelectorAll('.input,.textarea').forEach(i => i.classList.toggle('is-bad', bad.includes(i)));
    if (bad.length) { bad[0].focus(); EX.toast('Please fill in the highlighted fields'); return; }
    const btn = form.querySelector('button[type="submit"]'); btn.disabled = true; btn.textContent = 'Sending…';
    const fd = new FormData(form);
    const fields = {
      'Topic': fd.get('topic'), 'Name': fd.get('name'), 'Company': fd.get('company'), 'Email': fd.get('email'), 'Phone': fd.get('phone'),
      'Pickup': fd.get('pickup'), 'Delivery': fd.get('delivery'), 'Message': fd.get('message'), _honey: fd.get('_honey')
    };
    const res = await EX.send(fields, { subject: `${fd.get('topic').split(' —')[0]} inquiry from ${fd.get('name')} — explorelogistics.com`, replyTo: fd.get('email') });
    [...form.children].forEach(c => { if (c.id !== 'contactDone') c.hidden = true; });
    EX.done($('#contactDone'), res.via === 'email' ? 'Message sent ✓' : 'Almost done — press send in your email app',
      res.via === 'email' ? `Thanks, ${fd.get('name').split(' ')[0]}. Dispatch will reply to ${fd.get('email')} within one business day.` : 'Your email app opened with your message filled in. Hit send and it goes straight to dispatch.');
  });
})();
