(() => {
  'use strict';
  /**
   * Carrega o conteúdo salvo no painel (/admin) e aplica na página.
   * Economia de Firestore: cache local de 5 minutos — a maioria das
   * visitas não gera NENHUMA leitura; quando gera, é 1 leitura só.
   * Se a API não existir (ex.: GitHub Pages), a página segue com o
   * HTML original, sem erros.
   */
  const ENDPOINT = '/api/content';
  const STORAGE_KEY = 'mbec:content:v1';
  const TTL_MS = 5 * 60 * 1000;

  const readCache = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.data || typeof parsed.at !== 'number') return null;
      return parsed;
    } catch (err) {
      return null;
    }
  };

  const writeCache = (data) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ at: Date.now(), data }));
    } catch (err) {
      /* modo privado / cota cheia: segue sem cache */
    }
  };

  const stripTags = (html) => {
    const box = document.createElement('div');
    box.innerHTML = html;
    return box.textContent || '';
  };

  const elementsFor = (key) => Array.from(document.querySelectorAll('[data-cms="' + key + '"]'));

  const applyText = (key, value) => {
    if (typeof value !== 'string') return;
    elementsFor(key).forEach((el) => {
      const tag = el.tagName;
      if (tag === 'IMG' || tag === 'IFRAME') {
        el.setAttribute('src', value);
        return;
      }
      if (tag === 'META') {
        el.setAttribute('content', value);
        return;
      }
      if (tag === 'TITLE') {
        el.textContent = value;
        return;
      }
      // Elementos com ícone (svg): troca só o texto, preservando o ícone.
      const hasSvg = !!el.querySelector('svg');
      const textNodes = Array.from(el.childNodes).filter(
        (node) => node.nodeType === 3 && node.textContent.trim()
      );
      if (hasSvg && textNodes.length) {
        const plain = stripTags(value);
        textNodes[0].nodeValue = plain;
        for (let i = 1; i < textNodes.length; i += 1) textNodes[i].nodeValue = '';
        return;
      }
      el.innerHTML = value;
    });
  };

  const absoluteUrl = (value) => {
    try {
      return new URL(value, document.baseURI).href;
    } catch (err) {
      return value;
    }
  };

  const applyImage = (key, value) => {
    if (typeof value !== 'string' || !value) return;
    elementsFor(key).forEach((el) => {
      const tag = el.tagName;
      if (tag === 'IMG') {
        el.setAttribute('src', value);
        el.removeAttribute('srcset');
        return;
      }
      if (tag === 'IFRAME') {
        el.setAttribute('src', value);
        return;
      }
      if (tag === 'META') {
        el.setAttribute('content', absoluteUrl(value));
        return;
      }
      el.setAttribute('src', value);
    });
  };

  const apply = (data) => {
    if (!data) return;
    const texts = data.texts || {};
    const images = data.images || {};
    Object.keys(texts).forEach((key) => applyText(key, texts[key]));
    Object.keys(images).forEach((key) => applyImage(key, images[key]));
  };

  const cached = readCache();
  if (cached) apply(cached.data);

  // Cache ainda válido: não consulta o servidor (0 leituras no Firestore).
  if (cached && Date.now() - cached.at < TTL_MS) return;

  fetch(ENDPOINT, { headers: { accept: 'application/json' } })
    .then((response) => (response.ok ? response.json() : null))
    .then((data) => {
      if (data && data.texts) {
        writeCache(data);
        apply(data);
      }
    })
    .catch(() => {
      /* API indisponível: mantém o HTML original */
    });
})();
