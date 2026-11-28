// Fills the contact card and footer from CONFIG, so details live in one place.
import { CONFIG } from '../config.js';

const digits = s => s.replace(/[^\d+]/g, '');

export function initContact() {
  const mail = `mailto:${CONFIG.contactEmail}`;
  for (const id of ['mailLink', 'footerMail']) {
    const a = document.getElementById(id);
    if (a) { a.href = mail; a.textContent = CONFIG.contactEmail; }
  }

  const items = [];
  if (CONFIG.phone) items.push({ icon: 'i-phone', href: `tel:${digits(CONFIG.phone)}`, text: `Call ${CONFIG.phone}` });
  if (CONFIG.whatsapp) items.push({ icon: 'i-chat', href: `https://wa.me/${digits(CONFIG.whatsapp).replace('+', '')}`, text: 'Message us on WhatsApp' });

  const card = document.getElementById('contactList');
  const foot = document.getElementById('footerContact');
  for (const it of items) {
    if (card) {
      const li = document.createElement('li');
      li.innerHTML = `<svg class="icon" aria-hidden="true"><use href="#${it.icon}"/></svg>`;
      const a = Object.assign(document.createElement('a'), { href: it.href, textContent: it.text });
      if (it.href.startsWith('https:')) a.rel = 'noopener';
      li.append(a); card.append(li);
    }
    if (foot) {
      const li = document.createElement('li');
      li.append(Object.assign(document.createElement('a'), { href: it.href, textContent: it.text }));
      foot.append(li);
    }
  }
}
