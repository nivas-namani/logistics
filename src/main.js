// Amicis Logistics — page behaviour, shared by every page. Each module enhances markup
// that already works without JavaScript and does nothing on pages it doesn't apply to.
import { initSmooth } from './ui/smooth.js';
import { initNav } from './ui/nav.js';
import { initReveal } from './ui/reveal.js';
import { initStory } from './journey/story.js';
import { initContact } from './ui/contact.js';
import { initQuote } from './ui/quote.js';

initSmooth();
initReveal();
initNav();
initStory();
initContact();
initQuote();

const year = document.getElementById('year');
if (year) year.textContent = String(new Date().getFullYear());
