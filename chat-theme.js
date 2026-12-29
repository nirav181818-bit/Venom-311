(function () {
  // તમે મોકલેલા મેસેજના રંગ
  const colors = {
    VENOM:  '#0b6e7a',
    JARVIS: '#1d4ed8',
    TONY:   '#b91c1c',
    VISION: '#7e22ce',
    KANG:   '#047857',
    STEVE:  '#c2410c'
  };
  const KEY = 'venom-sent-messages';
  let active = 'VENOM';
  let sent = {};
  try { sent = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}

  // બેકગ્રાઉન્ડ કાળું (ગોળાને અડતું નથી)
  const style = document.createElement('style');
  style.textContent = `
    html, body { background:#000 !important; }
ground:none !important; }`;
  document.head.appendChild(style);

  // મોટા ભાગોનો પોતાનો રંગ કાઢે, જેથી પાછળનું કાળું દેખાય
  function makeBlack() {
    document.querySelectorAll('body div, body main, body section').forEach(el => {
      if (el.offsetWidth >= innerWidth * 0.9 &&
          el.offsetHeight >= innerHeight * 0.4 &&
          !el.dataset.msg) {
        el.style.setProperty('background', 'transparent', 'important');
      }
    });
  }

  // મોકલેલા મેસેજ શોધીને રંગ આપે
  function colorMessages() {
    document.querySelectorAll('body div, body p, body span, body li').forEach(el => {
      const text = el.textContent.trim();
      const agent = sent[text];
      if (!agent || el.dataset.msg) return;
      if ([...el.children].some(c => c.textContent.trim() === text)) return;
      el.dataset.msg = agent;
      const set = (k, v) => el.style.setProperty(k, v, 'important');
      set('background', colors[agent]);
      set('color', '#fff');
      set('padding', '10px 14px');
      set('border-radius', '16px 16px 4px 16px');
      if (getComputedStyle(el).display === 'inline') set('display', 'inline-block');
    });
  }

  // મેસેજ મોકલતી વખતે લખાણ યાદ રાખે
  function remember() {
    document.querySelectorAll('textarea, input[type="text"], input:not([type])')
      .forEach(box => {
        const text = box.value.trim();
        if (!text) return;
        sent[text] = active;
        const keys = Object.keys(sent);
        if (keys.length > 200) delete sent[keys[0]];
        try { localStorage.setItem(KEY, JSON.stringify(sent)); } catch (e) {}
      });
  }

  document.addEventListener('keydown', e => {
    if (e.key === 'Enter') remember();
  }, true);

  document.addEventListener('click', e => {
    let el = e.target;
    for (let i = 0; i < 3 && el; i++, el = el.parentElement) {
      const text = el.textContent.trim().toUpperCase();
      if (text.length > 20) break;
      const name = Object.keys(colors).find(n => text.includes(n));
      if (name) { active = name; return; }
    }
    remember();
  }, true);

  function refresh() {
    makeBlack();
    colorMessages();
  }
  new MutationObserver(refresh)
    .observe(document.body, { childList: true, subtree: true, characterData: true });
  refresh();
})();
