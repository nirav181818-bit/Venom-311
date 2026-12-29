/* VENOM - મુખ્ય page સાફ: 5 ગોળા છુપાવો + વધારાની ખાલી જગ્યા કાઢો
   કંઈ delete થતું નથી. આ script line કાઢો એટલે બધું પહેલાં જેવું. */
(function () {
  'use strict';
  const ROLES = ['Personal Intelligence Assistant', 'Chief Coding Engineer',
    'Research Intelligence', 'Memory Intelligence', 'Strategic Task Commander'];

  const css = document.createElement('style');
  css.textContent = `
    .v-hide{display:none!important}
    .v-tight{min-height:0!important;height:auto!important;max-height:none!important;
      flex-grow:0!important;justify-content:flex-start!important;align-content:flex-start!important}`;
  document.head.appendChild(css);

  const labels = (root) => Array.from(root.querySelectorAll('*'))
    .filter((e) => !e.children.length && ROLES.includes(e.textContent.trim()));
  const rolesIn = (el) => new Set(labels(el).map((e) => e.textContent.trim())).size;

  // જે ભાગમાં પાંચેય નામ સાથે છે તે જ home વાળા ગોળા છે (બીજા page ના નહીં)
  function hideOrbs() {
    // પાંચેય નામ વાળું સૌથી અંદરનું ખોખું શોધો
    let grid = null, depth = -1;
    labels(document.body).forEach((label) => {
      let g = label.parentElement, d = 0;
      while (g && g !== document.body && rolesIn(g) < 5) g = g.parentElement;
      if (!g || g === document.body) return;
      for (let e = g; e; e = e.parentElement) d++;
      if (d > depth) { grid = g; depth = d; }
    });
    // chat box વાળો મોટો ભાગ મળે તો કંઈ ન છુપાવો
    if (!grid || grid.querySelector('input,textarea')) return;
    labels(grid).forEach((label) => {
      let card = label;
      while (card.parentElement !== grid && rolesIn(card.parentElement) === 1) card = card.parentElement;
      if (card === label) return;
      card.classList.add('v-hide');
      // અંદર બધું છુપાઈ ગયું હોય તો ખાલી ખોખું પણ કાઢો
      let box = card.parentElement;
      while (box && box !== document.body && Array.from(box.children).every((c) => c.classList.contains('v-hide'))) {
        box.classList.add('v-hide');
        box = box.parentElement;
      }
    });
  }

  function hasContent(el) {
    return el.textContent.trim() !== '' || el.matches('canvas,img,video,svg,iframe,input,button') ||
      el.querySelector('canvas,img,video,svg,iframe,input,textarea,button') !== null;
  }
  // chat box ની આસપાસના ખાલી, ખેંચાયેલા ભાગ સંકોચો
  function tighten() {
    const input = document.querySelector('[placeholder*="website, project"]');
    if (!input) return;
    for (let el = input.parentElement; el && el !== document.documentElement; el = el.parentElement) {
      el.classList.add('v-tight');
      Array.from(el.children).forEach((c) => {
        if (/^(SCRIPT|STYLE)$/.test(c.tagName)) return;
        // ખાલી ભાગ (દા.ત. સંદેશ વગરનો chat log): ઊંચાઈ સામગ્રી જેટલી જ
        if (!hasContent(c) && getComputedStyle(c).position === 'static') c.classList.add('v-tight');
      });
    }
  }

  let timer = 0;
  function clean() { timer = 0; hideOrbs(); tighten(); }
  function start() {
    clean();
    new MutationObserver(() => { if (!timer) timer = setTimeout(clean, 200); })
      .observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
