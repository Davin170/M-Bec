(() => {
  'use strict';
  /**
   * Rastreamento de visitas da página pública.
   *  · visit      — a página carregou
   *  · click      — clique em link comum (menu, card, âncora)
   *  · redirect   — avançou para o WhatsApp / telefone / mapa
   *  · leave      — saiu antes de clicar em algum botão de ação
   * O IP e a cidade são preenchidos no servidor (headers da Vercel).
   * Custa 0 leituras e 2 escritas por evento no Firestore.
   */
  const ENDPOINT = '/api/track';

  const payload = (extra) =>
    Object.assign(
      {
        path: location.pathname,
        ref: document.referrer || '',
        vw: window.innerWidth || 0,
      },
      extra || {}
    );

  const send = (data, useBeacon) => {
    try {
      const body = JSON.stringify(data);
      if (useBeacon && navigator.sendBeacon) {
        navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'application/json' }));
        return;
      }
      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body,
        keepalive: true,
      }).catch(() => {});
    } catch (err) {
      /* rastreamento nunca deve quebrar a página */
    }
  };

  const sendVisit = () => send(payload({ type: 'visit' }));
  if (document.readyState === 'complete') sendVisit();
  else window.addEventListener('load', sendVisit, { once: true });

  const classify = (anchor) => {
    const href = anchor.getAttribute('href') || '';
    let target = 'link';
    let action = false;

    if (/wa\.me|whatsapp/i.test(href)) {
      target = 'whatsapp';
      action = true;
    } else if (/^tel:/i.test(href)) {
      target = 'telefone';
      action = true;
    } else if (/google\.com\/(maps|place|dir)/i.test(href)) {
      target = 'maps';
      action = true;
    } else if (anchor.classList.contains('card__link')) {
      target = 'card';
    } else if (href.charAt(0) === '#') {
      target = 'menu';
    } else if (anchor.target === '_blank') {
      target = 'link_externo';
    }

    let label = (anchor.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (target === 'card') {
      const card = anchor.closest('.card');
      const title = card && card.querySelector('h3');
      if (title) label = (title.textContent || '').replace(/\s+/g, ' ').trim();
    }
    return { target, action, label };
  };

  let acted = false;
  let lastKey = '';
  let lastAt = 0;

  document.addEventListener(
    'click',
    (event) => {
      const node = event.target;
      const anchor = node && node.closest ? node.closest('a[href]') : null;
      if (!anchor) return;

      const info = classify(anchor);
      const now = Date.now();
      const key = info.target + '|' + info.label;
      if (key === lastKey && now - lastAt < 3000) return; // evita duplicar toques
      lastKey = key;
      lastAt = now;

      if (info.action) acted = true;
      send(
        payload({
          type: info.action ? 'redirect' : 'click',
          target: info.target,
          label: info.label,
        })
      );
    },
    { passive: true }
  );

  const leave = () => {
    if (acted) return; // já avançou para o redirecionamento
    acted = true;
    send(payload({ type: 'leave' }), true);
  };

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') leave();
  });
  window.addEventListener('pagehide', leave);
})();
