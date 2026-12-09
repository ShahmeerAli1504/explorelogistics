/* Explore Logistics Inc — online driver employment application (49 CFR 391.21)
   8-step wizard · repeatable sections · progress saved on the device · sends to dispatch via forms.js */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const form = $('#appForm'); if (!form) return;
  const KEY = 'explore-driver-app-v1';
  const panels = $$('.step-panel', form), navBtns = $$('.app__nav [data-goto]'), total = panels.length;
  let cur = 1, maxSeen = 1;

  /* ---------- repeatable groups ---------- */
  const TITLES = { res: i => i === 0 ? 'Current address' : `Previous address ${i}`, lic: i => i === 0 ? 'Current license' : `Previous license ${i}`,
    acc: i => `Accident ${i + 1}`, conv: i => `Conviction ${i + 1}`, emp: i => i === 0 ? 'Current / most recent employer' : `Employer ${i + 1}` };
  const reps = {}; $$('[data-rep]', form).forEach(r => reps[r.dataset.rep] = r);
  const retitle = key => { const box = reps[key]; $$(':scope > .rep-item', box).forEach((it, i) => { it.querySelector('[data-title]').textContent = TITLES[key](i); it.querySelector('[data-del]').hidden = $$(':scope > .rep-item', box).length <= +box.dataset.min; }); syncAdd(key); };
  const syncAdd = key => { const b = form.querySelector(`[data-add="${key}"]`), box = reps[key]; if (b) b.hidden = $$(':scope > .rep-item', box).length >= +box.dataset.max || box.hidden; };
  const addItem = (key, data) => {
    const box = reps[key]; if ($$(':scope > .rep-item', box).length >= +box.dataset.max) return null;
    const node = document.getElementById('tpl-' + key).content.firstElementChild.cloneNode(true);
    if (data) $$('[data-f]', node).forEach(i => { if (data[i.dataset.f] != null) i.value = data[i.dataset.f]; });
    node.querySelector('[data-del]').addEventListener('click', () => { node.remove(); retitle(key); save(); });
    box.appendChild(node); retitle(key); return node;
  };
  $$('[data-add]', form).forEach(b => b.addEventListener('click', () => { const n = addItem(b.dataset.add); if (n) { n.querySelector('[data-f]').focus(); save(); } }));

  /* "None" checkboxes for accidents / convictions */
  $$('[data-none]', form).forEach(cb => cb.addEventListener('change', () => syncNone(cb)));
  const syncNone = cb => { const key = cb.dataset.none, box = reps[key]; box.hidden = cb.checked; if (cb.checked) box.innerHTML = ''; syncAdd(key); };

  /* yes → explain */
  const syncIf = () => $$('[data-if]', form).forEach(f => { const r = form.querySelector(`input[name="${f.dataset.if}"]:checked`); f.hidden = !(r && r.value === 'Yes'); });
  /* experience rows */
  const syncExp = () => $$('[data-exp]', form).forEach(row => { row.querySelector('[data-exp-fields]').hidden = !row.querySelector('[data-exp-on]').checked; });

  /* ---------- collect / save / restore ---------- */
  function collect() {
    const s = {};
    for (const el of form.elements) {
      if (!el.name || el.closest('template')) continue;
      if (el.type === 'radio') { if (el.checked) s[el.name] = el.value; else if (!(el.name in s)) s[el.name] = ''; }
      else if (el.type === 'checkbox') s[el.name] = el.checked ? el.value : '';
      else s[el.name] = el.value;
    }
    const rep = {}; Object.entries(reps).forEach(([k, box]) => rep[k] = $$(':scope > .rep-item', box).map(it => Object.fromEntries($$('[data-f]', it).map(i => [i.dataset.f, i.value]))));
    const exp = {}; $$('[data-exp]', form).forEach(row => exp[row.dataset.exp] = { on: row.querySelector('[data-exp-on]').checked, ...Object.fromEntries($$('[data-f]', row).map(i => [i.dataset.f, i.value])) });
    const edu = {}; $$('[data-edu]', form).forEach(row => edu[row.dataset.edu] = Object.fromEntries($$('[data-f]', row).map(i => [i.dataset.f, i.value])));
    return { s, rep, exp, edu };
  }
  let saveT;
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify({ ...collect(), step: maxSeen, at: Date.now() })); $('#appSaved').textContent = 'Saved on this device ✓'; } catch {} }, 400);
  }
  function restore() {
    let d = null; try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch {}
    if (d) {
      Object.entries(d.s || {}).forEach(([n, v]) => {
        if (n === '_honey') return;
        const els = $$(`[name="${CSS.escape(n)}"]`, form);
        els.forEach(el => { if (el.type === 'radio') el.checked = el.value === v; else if (el.type === 'checkbox') el.checked = !!v; else el.value = v; });
      });
      Object.entries(d.rep || {}).forEach(([k, arr]) => arr.forEach(item => addItem(k, item)));
      Object.entries(d.exp || {}).forEach(([c, v]) => { const row = form.querySelector(`[data-exp="${CSS.escape(c)}"]`); if (!row) return; row.querySelector('[data-exp-on]').checked = v.on; $$('[data-f]', row).forEach(i => i.value = v[i.dataset.f] || ''); });
      Object.entries(d.edu || {}).forEach(([l, v]) => { const row = form.querySelector(`[data-edu="${CSS.escape(l)}"]`); if (row) $$('[data-f]', row).forEach(i => i.value = v[i.dataset.f] || ''); });
      maxSeen = Math.min(total, d.step || 1);
      $('#appSaved').textContent = 'Welcome back — your answers were restored.';
    }
    Object.entries(reps).forEach(([k, box]) => { while ($$(':scope > .rep-item', box).length < +box.dataset.min) addItem(k); });
    $$('[data-none]', form).forEach(syncNone);
    syncIf(); syncExp();
  }

  /* ---------- validation ---------- */
  function validate(n) {
    const p = panels[n - 1], errs = [];
    $$('.is-bad', p).forEach(i => i.classList.remove('is-bad'));
    const vis = el => !el.closest('[hidden]');
    $$('input[required], select[required], textarea[required], [data-req]', p).filter(vis).forEach(el => {
      if (el.type === 'radio') { if (!p.querySelector(`input[name="${el.name}"]:checked`)) { if (!errs.includes(el.name)) errs.push(el.name); el.closest('.choice')?.querySelectorAll('span').forEach(s => s.style.borderColor = '#e5604f'); } return; }
      if (el.type === 'checkbox') { if (!el.checked) errs.push(el.name); return; }
      if (!el.value.trim() || (el.type === 'email' && !el.checkValidity())) { el.classList.add('is-bad'); errs.push(el.name || el.dataset.f); }
    });
    // accidents / convictions: need "None" or at least one entry
    if (n === 5) ['acc', 'conv'].forEach(k => { const none = form.querySelector(`[data-none="${k}"]`); if (!none.checked && !$$(':scope > .rep-item', reps[k]).length) errs.push(k); });
    const box = p.querySelector('[data-err]');
    if (errs.length) {
      box.hidden = false;
      box.textContent = n === 5 && errs.some(e => e === 'acc' || e === 'conv')
        ? 'Tick "None" or add an entry for accidents and for convictions — and answer every Yes / No question.'
        : 'Please complete the highlighted fields marked * before continuing.';
      const first = p.querySelector('.is-bad'); (first || box).scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    box.hidden = true; return true;
  }
  form.addEventListener('change', e => { const c = e.target.closest('.choice'); if (c) c.querySelectorAll('span').forEach(s => s.style.borderColor = ''); });

  /* ---------- navigation ---------- */
  function go(n, scroll = true) {
    cur = Math.max(1, Math.min(total, n)); maxSeen = Math.max(maxSeen, cur);
    panels.forEach((p, i) => p.classList.toggle('is-on', i + 1 === cur));
    navBtns.forEach((b, i) => { b.classList.toggle('is-on', i + 1 === cur); b.classList.toggle('is-done', i + 1 < maxSeen && i + 1 !== cur); });
    $('#appBar').style.width = ((cur - 1) / (total - 1) * 100) + '%';
    if (cur === total) review();
    if (scroll) $('#apply').scrollIntoView({ behavior: 'smooth', block: 'start' });
    save();
  }
  form.addEventListener('click', e => {
    if (e.target.closest('[data-next]')) { if (validate(cur)) go(cur + 1); }
    if (e.target.closest('[data-prev]')) go(cur - 1);
  });
  navBtns.forEach(b => b.addEventListener('click', () => {
    const n = +b.dataset.goto;
    if (n <= cur || n <= maxSeen) return go(n);
    for (let i = cur; i < n; i++) { if (!validate(i)) { go(i); return; } }
    go(n);
  }));
  form.addEventListener('input', save);
  form.addEventListener('change', () => { syncIf(); syncExp(); save(); });

  /* ---------- review + text for email ---------- */
  const fmtM = v => { if (!v) return ''; const [y, m] = v.split('-'); return m ? `${m}/${y}` : v; };
  const fmtD = v => { if (!v) return ''; const [y, m, d] = v.split('-'); return d ? `${m}/${d}/${y}` : v; };
  function toText() {
    const { s, rep, exp, edu } = collect();
    const j = (...a) => a.filter(Boolean).join(' · ');
    const list = (arr, fn) => arr.length ? arr.map((x, i) => `${i + 1}. ${fn(x)}`).join('\n') : '—';
    return {
      'Applicant': [s.first, s.middle, s.last].filter(Boolean).join(' '),
      'Phone': s.phone, 'Email': s.email, 'Position applied for': s.position,
      'Date available': fmtD(s.available), 'Heard about us': s.source,
      'Legal right to work in the US': s.workAuth,
      'Addresses (past 3 years)': list(rep.res, a => `${a.street}, ${a.city}, ${a.state} ${a.zip} — ${a.years} yr(s)`),
      'Licenses (past 3 years)': list(rep.lic, l => j(`${l.state} #${l.number}`, `Class ${l.class}`, l.endorse && `Endorsements: ${l.endorse}`, `Exp ${fmtD(l.exp)}`)),
      'Certifies only one license': s.oneLicense ? 'Yes' : 'No',
      'Driving experience': Object.entries(exp).filter(([, v]) => v.on).map(([c, v]) => `• ${c}: ${j(v.type, (v.from || v.to) && `${fmtM(v.from)} – ${fmtM(v.to) || 'present'}`, v.miles && `${(+v.miles).toLocaleString()} mi`)}`).join('\n') || 'None listed',
      'Experience notes': s.expNotes,
      'Accidents (past 3 years)': s.noAccidents ? 'None' : list(rep.acc, a => j(fmtD(a.date), a.nature, `Fatalities ${a.fatal || 0}`, `Injuries ${a.inj || 0}`, a.spill && `Chemical spill: ${a.spill}`)),
      'Traffic convictions (past 3 years)': s.noConvictions ? 'None' : list(rep.conv, c => j(fmtM(c.date), c.violation, c.state, c.penalty)),
      'Ever denied a license / permit': j(s.denied, s.denied === 'Yes' && s.deniedExplain),
      'Ever suspended or revoked': j(s.suspended, s.suspended === 'Yes' && s.suspendedExplain),
      'Employment history': rep.emp.map((e, i) => [
        `${i + 1}. ${e.name} — ${e.phone}`, `   ${e.address}`, `   ${e.position}, ${fmtM(e.from)} – ${fmtM(e.to) || 'present'}${e.salary ? ` · Pay: ${e.salary}` : ''}`,
        e.reason && `   Reason for leaving: ${e.reason}`, e.gaps && `   Gaps: ${e.gaps}`,
        `   Subject to FMCSRs: ${e.fmcsr || '—'} · DOT drug/alcohol testing position: ${e.dot || '—'}`].filter(Boolean).join('\n')).join('\n\n'),
      'Education': Object.entries(edu).filter(([, v]) => v.name || v.course).map(([l, v]) => `• ${l}: ${j(v.name, v.course, v.years && `${v.years} yr(s)`, v.grad && `Graduated: ${v.grad}`)}`).join('\n') || '—',
      'Other qualifications': s.otherQual,
      'Electronic signature': `${s.signature} — signed ${fmtD(s.signDate)}; applicant agreed to the authorization & certification statement (49 CFR 391.21 / 391.23).`,
      _honey: s._honey
    };
  }
  function review() {
    const t = toText(), box = $('#appReview'); box.innerHTML = '';
    ['Applicant', 'Position applied for', 'Phone', 'Email', 'Date available', 'Addresses (past 3 years)', 'Licenses (past 3 years)', 'Accidents (past 3 years)', 'Traffic convictions (past 3 years)'].forEach(k => {
      const d = document.createElement('div'), a = document.createElement('span'), b = document.createElement('b');
      a.textContent = k; b.textContent = (t[k] || '—').split('\n').length > 1 ? `${t[k].split('\n').length} entries` : (t[k] || '—');
      d.append(a, b); box.appendChild(d);
    });
  }

  /* ---------- submit ---------- */
  form.addEventListener('submit', async e => {
    e.preventDefault();
    for (let i = 1; i <= total; i++) if (!validate(i)) { go(i); return; }
    const btn = $('#appSubmit'); btn.disabled = true; btn.textContent = 'Sending…';
    const t = toText();
    const res = await EX.send(t, { subject: `Driver application — ${t['Applicant']} (${t['Position applied for']})`, replyTo: t['Email'] });
    panels.forEach(p => p.hidden = true);
    $('#appBar').style.width = '100%';
    EX.done($('#appDone'), res.via === 'email' ? 'Application received ✓' : 'Almost done — press send in your email app',
      res.via === 'email' ? `Thanks, ${t['Applicant'].split(' ')[0]}. Your application went straight to Explore Logistics dispatch. We'll reach out at ${t['Email']} or ${t['Phone']}.`
        : 'Your email app opened with your application filled in (it was also copied to your clipboard). Hit send and it goes to dispatch@explorelogistics.com.');
    if (res.via === 'email') try { localStorage.removeItem(KEY); } catch {}
    $('#apply').scrollIntoView({ behavior: 'smooth' });
  });

  /* ---------- init ---------- */
  const n0 = new Date(), today = `${n0.getFullYear()}-${String(n0.getMonth() + 1).padStart(2, '0')}-${String(n0.getDate()).padStart(2, '0')}`;
  form.signDate.value = today; form.available.min = today;
  restore();
  if (!form.signDate.value) form.signDate.value = today;
  go(1, false);
})();
