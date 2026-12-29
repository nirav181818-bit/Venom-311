(function () {
  const style = document.createElement('style');
  style.textContent = `
    #venom-orb-box { width:100%; flex-basis:100%; text-align:center; }
    #venom-orb-box > * {
      position:static !important;
      transform:none !important;
      margin:0 auto !important;
    }
    #venom-orb-box canvas {
      display:block;
      width:100% !important;
      height:520px !important;
      object-fit:contain;
    }`;
  document.head.appendChild(style);

  // આપેલું લખાણ ધરાવતું સૌથી અંદરનું element શોધે
  function find(text) {
    return [...document.body.querySelectorAll('*')].find(el =>
      !['SCRIPT', 'STYLE'].includes(el.tagName) &&
      el.textContent.includes(text) &&
      ![...el.children].some(c => c.textContent.includes(text)));
  }

  function moveOrb() {
    const title = find('VENOM COMMAND');
    const status = find('AUTONOMOUS AGENT');
    if (!title || !status) return false;

    let wrap = status.parentElement;
    while (wrap !== document.body && !wrap.querySelector('canvas')) {
      wrap = wrap.parentElement;
    }
    // સૌથી મોટું canvas = ઓર્બ
    const canvas = [...wrap.querySelectorAll('canvas')].sort((a, b) =>
      b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0];
    if (!canvas) return false;

    const p = status.parentElement;
    const label = (p === document.body || p.contains(canvas) || p.contains(title))
      ? [status.previousElementSibling, status]
      : [p];

    const box = document.createElement('div');
    box.id = 'venom-orb-box';
    title.after(box);
    box.append(canvas, ...label.filter(x => x && x !== canvas));

    // નીચે ખાલી રહેલું ખોખું છુપાવે
    if (wrap !== document.body && !wrap.contains(box) &&
        !wrap.textContent.trim() &&
        !wrap.querySelector('canvas, input, button')) {
      wrap.style.display = 'none';
    }
    window.dispatchEvent(new Event('resize'));
    return true;
  }

  let tries = 0;
  const timer = setInterval(() => {
    if (moveOrb()) clearInterval(timer);
    else if (++tries > 20) {
      clearInterval(timer);
      alert('ઓર્બ ખસેડી શકાયું નહીં');
    }
  }, 500);
})();