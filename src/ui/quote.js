// Quote request form: three steps (route → cargo → details), validation, an honest
// demo mode and the backend integration point. Without JavaScript the same form
// shows all three groups at once and still has its labels and fields.
import { CONFIG } from '../config.js';

const LABELS = {
  pickup: 'Pickup', delivery: 'Delivery', description: 'Cargo', weight: 'Approx. weight (kg)',
  mode: 'Mode', name: 'Name', email: 'Business email', phone: 'Phone / WhatsApp', notes: 'Notes',
};

/**
 * INTEGRATION POINT — replace or extend to connect an approved backend / email workflow.
 * Receives a plain object; must resolve on success and throw on failure.
 * If the endpoint returns JSON with a `reference`, it is shown to the customer.
 */
export async function submitQuote(data) {
  if (!CONFIG.quoteEndpoint) throw Object.assign(new Error('demo'), { demo: true });
  const res = await fetch(CONFIG.quoteEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  try { return await res.json(); } catch { return {}; }
}

const RULES = {
  pickup: v => v.trim().length >= 2,
  delivery: v => v.trim().length >= 2,
  description: v => v.trim().length >= 3,
  weight: v => !v.trim() || /^\d+([.,]\d+)?$/.test(v.trim()),
  name: v => v.trim().length >= 2,
  email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()),
  phone: v => !v.trim() || /^[+()\d\s-]{6,20}$/.test(v.trim()),
};

export function initQuote() {
  const form = document.getElementById('quoteForm');
  if (!form) return;
  const out = document.getElementById('qResult');
  const steps = [...form.querySelectorAll('.qstep')];
  const back = document.getElementById('qBack');
  const next = document.getElementById('qNext');
  const submit = document.getElementById('qSubmit');
  const progress = document.getElementById('qProgress');
  const label = document.getElementById('qStepLabel');
  const bar = document.getElementById('qBar');
  const swap = document.getElementById('swapBtn');
  let current = 0;

  // ---- validation (inline, under each field)
  const check = el => {
    const rule = RULES[el.name];
    if (!rule) return true;
    const ok = rule(el.value);
    el.closest('.field').classList.toggle('is-invalid', !ok);
    el.setAttribute('aria-invalid', String(!ok));
    return ok;
  };
  form.querySelectorAll('.field__input').forEach(el => {
    const err = document.getElementById(`${el.id}-err`);
    if (err) el.setAttribute('aria-describedby', err.id);
    el.addEventListener('blur', () => { if (el.value) check(el); });
    el.addEventListener('input', () => { if (el.closest('.field').classList.contains('is-invalid')) check(el); });
  });
  const validate = scope => {
    const bad = [...scope.querySelectorAll('.field__input')].filter(el => !check(el));
    if (bad.length) bad[0].focus();
    return bad.length === 0;
  };

  // ---- steps
  form.classList.add('is-stepped');
  progress.hidden = false;
  swap.hidden = false;
  const show = (i, focus = true) => {
    // the next step slides in from the right, the previous one from the left
    form.style.setProperty('--step-from', i < current ? '-12px' : '12px');
    current = i;
    steps.forEach((s, k) => s.classList.toggle('is-current', k === i));
    const last = i === steps.length - 1;
    back.hidden = i === 0;
    next.hidden = last;
    submit.hidden = !last;
    if (!last) next.textContent = `Next: ${steps[i + 1].dataset.name.toLowerCase()}`;
    label.textContent = `Step ${i + 1} of ${steps.length}: ${steps[i].dataset.name}`;
    bar.style.setProperty('--progress', String((i + 1) / steps.length));
    if (focus) steps[i].querySelector('input, textarea')?.focus();
  };
  next.addEventListener('click', () => { if (validate(steps[current])) show(current + 1); });
  back.addEventListener('click', () => show(current - 1));
  // Enter in a text field moves forward instead of submitting an unfinished form
  form.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches('input') && current < steps.length - 1) {
      e.preventDefault(); next.click();
    }
  });
  let turns = 0;
  swap.addEventListener('click', () => {
    swap.style.setProperty('--swap-turn', `${++turns * 180}deg`);
    const a = form.elements.pickup, b = form.elements.delivery;
    [a.value, b.value] = [b.value, a.value];
    [a, b].forEach(el => { if (el.closest('.field').classList.contains('is-invalid')) check(el); });
  });
  show(0, false);

  // arriving from the shipping guide (contact.html?mode=Air%20freight): pre-select that mode
  const wanted = new URLSearchParams(location.search).get('mode');
  const radio = wanted && [...form.elements.mode].find(r => r.value === wanted);
  if (radio) radio.checked = true;

  // ---- submit
  form.addEventListener('submit', async e => {
    e.preventDefault();
    for (let i = 0; i < steps.length; i++) {
      if (!steps[i].querySelectorAll('.field__input').length) continue;
      const ok = [...steps[i].querySelectorAll('.field__input')].every(el => check(el));
      if (!ok) { show(i, false); validate(steps[i]); return; }
    }
    const data = Object.fromEntries(new FormData(form).entries());
    if (data.website) return;            // honeypot filled: a bot, not a person
    delete data.website;
    data.submittedAt = new Date().toISOString();
    const summary = Object.entries(LABELS).filter(([k]) => data[k]).map(([k, l]) => `${l}: ${data[k]}`).join('\n');

    out.hidden = false;
    out.classList.remove('result--error');
    out.innerHTML = '<p>Sending your request…</p>';
    const submitText = submit.textContent;
    submit.disabled = true;
    submit.setAttribute('aria-busy', 'true');
    submit.textContent = 'Sending…';
    try {
      const res = await submitQuote(data);
      const ref = res && res.reference ? ` Your reference is <b>${esc(res.reference)}</b>.` : '';
      out.innerHTML = `<h3>Request sent</h3><p>Thank you. The Amicis team has your request and will reply to ${esc(data.email)}.${ref}</p>`;
      form.reset();
      show(0, false);
    } catch (err) {
      if (err.demo) {
        out.innerHTML = `<h3>Not sent: this preview isn't connected yet</h3>
          <p>Your request <b>has not been submitted</b>. To send it now, email the details below to <b>${esc(CONFIG.contactEmail)}</b>.</p>
          <pre>${esc(summary)}</pre>
          <div class="result__row"><button class="btn btn--secondary btn--sm" type="button" id="qCopy">Copy details</button><a class="btn btn--secondary btn--sm" href="mailto:${esc(CONFIG.contactEmail)}?subject=${encodeURIComponent('Shipping quote request')}&body=${encodeURIComponent(summary)}">Open in email app</a></div>`;
        const copy = document.getElementById('qCopy');
        copy.addEventListener('click', async () => {
          try {
            await navigator.clipboard.writeText(summary);
            copy.textContent = 'Copied';
            setTimeout(() => { copy.textContent = 'Copy details'; }, 1800);
          } catch { copy.textContent = 'Select the text above to copy it'; }
        });
      } else {
        out.classList.add('result--error');
        out.innerHTML = `<h3>Your request wasn't sent</h3><p>The connection failed. Try again, or email the details to <a class="link" href="mailto:${esc(CONFIG.contactEmail)}">${esc(CONFIG.contactEmail)}</a>.</p>`;
      }
    } finally {
      submit.disabled = false;
      submit.removeAttribute('aria-busy');
      submit.textContent = submitText;
    }
    out.focus();
  });
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
