(() => {
  'use strict';
  /**
   * Painel /admin da M-Bec Mix
   *  · Login com senha validada no servidor (ADMIN_PASSWORD)
   *  · Painel de rastreamento (leitura única em /api/admin/stats)
   *  · Editor de textos e fotos (salva tudo em UM documento no Firestore)
   * A sessão é um token guardado no localStorage; qualquer 401 volta ao login.
   */

  const TOKEN_KEY = 'mbec_admin_token';
  const $ = (sel, root) => (root || document).querySelector(sel);

  let token = '';
  try {
    token = localStorage.getItem(TOKEN_KEY) || '';
  } catch (err) {
    token = '';
  }

  let registry = [];
  let storedTexts = {};
  let storedImages = {};
  let dirty = false;
  let toastTimer = null;

  /* ------------------------------------------------------------------ */
  /* Rótulos em português                                               */
  /* ------------------------------------------------------------------ */
  const GROUP_ORDER = [
    'meta', 'nav', 'top', 'servicos', 'service-feature', 'diferenciais',
    'assistencia', 'depoimentos', 'sobre', 'localizacao', 'cta', 'foot', 'geral',
  ];
  const GROUP_LABELS = {
    meta: 'Cabeçalho e SEO',
    nav: 'Menu superior',
    top: 'Hero (topo da página)',
    servicos: 'Categorias',
    'service-feature': 'Atendimento em destaque',
    diferenciais: 'Diferenciais',
    assistencia: 'Assistência técnica',
    depoimentos: 'Depoimentos',
    sobre: 'Sobre a loja',
    localizacao: 'Localização',
    cta: 'Chamada final',
    foot: 'Rodapé',
    geral: 'Geral',
  };
  const LABELS = {
    meta_title: 'Título da página (aba)',
    meta_desc: 'Descrição de SEO',
    meta_og_title: 'Título ao compartilhar',
    meta_og_desc: 'Descrição ao compartilhar',
    meta_og_image: 'Imagem ao compartilhar',
    nav_categorias: 'Link “Categorias”',
    nav_diferenciais: 'Link “Diferenciais”',
    nav_depoimentos: 'Link “Depoimentos”',
    nav_sobre: 'Link “Sobre”',
    nav_localizacao: 'Link “Localização”',
    nav_cta_mobile: 'Botão WhatsApp (menu celular)',
    nav_cta_desk: 'Botão WhatsApp (topo)',
    hero_eyebrow: 'Sobretítulo',
    hero_title: 'Título principal',
    hero_lead: 'Texto de apoio',
    hero_cta_primary: 'Botão “Ver novidades no WhatsApp”',
    hero_cta_secondary: 'Botão “Conhecer a loja”',
    hero_rating: 'Nota em destaque',
    hero_rating_sub: 'Legenda da nota',
    hero_chip_1: 'Chip 1',
    hero_chip_2: 'Chip 2',
    hero_chip_3: 'Chip 3',
    cats_eyebrow: 'Sobretítulo das categorias',
    cats_title: 'Título das categorias',
    cats_lead: 'Texto de apoio das categorias',
    card1_title: 'Card Celulares — título',
    card1_items: 'Card Celulares — itens',
    card1_link: 'Card Celulares — botão',
    img_card1: 'Card Celulares — foto',
    card2_title: 'Card Fones — título',
    card2_items: 'Card Fones — itens',
    card2_link: 'Card Fones — botão',
    img_card2: 'Card Fones — foto',
    card3_title: 'Card Acessórios — título',
    card3_items: 'Card Acessórios — itens',
    card3_link: 'Card Acessórios — botão',
    img_card3: 'Card Acessórios — foto',
    card4_title: 'Card Roupas — título',
    card4_items: 'Card Roupas — itens',
    card4_link: 'Card Roupas — botão',
    img_card4: 'Card Roupas — foto',
    card5_title: 'Card Variedades — título',
    card5_items: 'Card Variedades — itens',
    card5_link: 'Card Variedades — botão',
    img_card5: 'Card Variedades — foto',
    sf_eyebrow: 'Sobretítulo do atendimento',
    sf_title: 'Título do atendimento',
    sf_text: 'Texto do atendimento',
    sf_checks: 'Lista de benefícios',
    sf_cta: 'Botão do atendimento',
    img_feature: 'Foto do atendimento',
    why_eyebrow: 'Sobretítulo dos diferenciais',
    why_title: 'Título dos diferenciais',
    why_text: 'Texto dos diferenciais',
    why_cta: 'Link “Tirar uma dúvida”',
    why_item1: 'Diferencial 1 (título + texto)',
    why_item2: 'Diferencial 2 (título + texto)',
    why_item3: 'Diferencial 3 (título + texto)',
    why_item4: 'Diferencial 4 (título + texto)',
    why_item5: 'Diferencial 5 (título + texto)',
    repair_eyebrow: 'Sobretítulo da assistência',
    repair_title: 'Título da assistência',
    repair_text: 'Texto da assistência',
    img_repair: 'Ícone da assistência',
    voices_score: 'Nota exibida',
    voices_label: 'Legenda da nota',
    voices_eyebrow: 'Sobretítulo dos depoimentos',
    voices_title: 'Título dos depoimentos',
    voices_text: 'Texto dos depoimentos',
    quote1_text: 'Depoimento 1',
    quote1_foot: 'Depoimento 1 — origem e data',
    quote2_text: 'Depoimento 2',
    quote2_foot: 'Depoimento 2 — origem e data',
    quote3_text: 'Depoimento 3',
    quote3_foot: 'Depoimento 3 — origem e data',
    voices_note: 'Nota sobre os depoimentos',
    about_eyebrow: 'Sobretítulo do “Sobre”',
    about_title: 'Título do “Sobre”',
    about_text: 'Texto do “Sobre”',
    about_facts: 'Lista de fatos',
    about_cap1: 'Legenda da foto 1',
    about_cap2: 'Legenda da foto 2',
    img_about1: 'Foto da fachada',
    img_about2: 'Foto do interior',
    place_eyebrow: 'Sobretítulo da localização',
    place_title: 'Título da localização',
    place_lead: 'Texto da localização',
    place_address: 'Endereço',
    place_hours_title: 'Título dos horários',
    place_hours_1: 'Horário de segunda a sábado',
    place_hours_2: 'Horário de domingo',
    place_cta1: 'Botão WhatsApp da localização',
    place_cta2: 'Botão “Traçar rota”',
    place_map: 'Mapa (Google Maps)',
    place_map_tag: 'Etiqueta do mapa',
    cta_eyebrow: 'Sobretítulo da chamada final',
    cta_title: 'Título da chamada final',
    cta_text: 'Texto da chamada final',
    cta_btn: 'Botão da chamada final',
    cta_phone: 'Telefone exibido',
    foot_tagline: 'Frase da marca',
    foot_phone: 'WhatsApp do rodapé',
    foot_nav_title: 'Título “Navegue”',
    foot_nav_links: 'Links “Navegue”',
    foot_contact_title: 'Título “Contato”',
    foot_contact_links: 'Links “Contato”',
    foot_hours_title: 'Título “Horários”',
    foot_hours_text: 'Texto “Horários”',
    foot_copy: 'Copyright',
    foot_top: 'Link “Voltar ao topo”',
    wa_label: 'Botão flutuante de WhatsApp',
  };

  const TYPE_LABEL = { visit: 'Visita', click: 'Clique', redirect: 'Avançou', leave: 'Saiu' };

  /* ------------------------------------------------------------------ */
  /* Helpers                                                            */
  /* ------------------------------------------------------------------ */
  function toast(message, kind) {
    const el = $('#toast');
    el.textContent = message;
    el.className = 'toast' + (kind ? ' toast--' + kind : '');
    el.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 3600);
  }

  function setLoginError(message) {
    const el = $('#loginError');
    el.textContent = message || '';
    el.hidden = !message;
  }

  function showConfigHint() {
    const hint = $('#configHint');
    hint.textContent = 'Configure ADMIN_PASSWORD e FIREBASE_SERVICE_ACCOUNT na Vercel';
    hint.hidden = false;
  }

  async function api(method, path, body) {
    const headers = { accept: 'application/json' };
    if (token) headers.authorization = 'Bearer ' + token;
    if (body) headers['content-type'] = 'application/json';

    let res;
    try {
      res = await fetch(path, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch (err) {
      const error = new Error('offline');
      error.status = 0;
      throw error;
    }

    let data = null;
    try {
      data = await res.json();
    } catch (err) {
      data = null;
    }

    if (res.status === 401) {
      logout('Sessão expirada. Entre novamente.');
      const error = new Error('unauthorized');
      error.status = 401;
      throw error;
    }
    if (res.status === 503) showConfigHint();
    if (!res.ok) {
      const error = new Error((data && data.error) || 'erro_' + res.status);
      error.status = res.status;
      error.data = data;
      throw error;
    }
    return data || {};
  }

  function showAuth(message) {
    $('#appView').hidden = true;
    $('#authView').hidden = false;
    if (message) setLoginError(message);
  }

  function showApp() {
    $('#authView').hidden = true;
    $('#appView').hidden = false;
    loadDash();
    loadEditor();
  }

  function logout(message) {
    token = '';
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch (err) { /* ignora */ }
    showAuth(message || '');
  }

  /* ------------------------------------------------------------------ */
  /* Login                                                              */
  /* ------------------------------------------------------------------ */
  $('#loginForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = $('#loginBtn');
    const password = $('#password').value;
    button.disabled = true;
    setLoginError('');

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      let data = null;
      try {
        data = await res.json();
      } catch (err) {
        data = null;
      }

      if (res.ok && data && data.token) {
        token = data.token;
        try {
          localStorage.setItem(TOKEN_KEY, token);
        } catch (err) { /* ignora */ }
        $('#password').value = '';
        showApp();
      } else if (res.status === 401) {
        setLoginError('Senha incorreta.');
      } else if (res.status === 403) {
        setLoginError('Muitas tentativas. Aguarde 1 minuto e tente de novo.');
      } else if (res.status === 503) {
        setLoginError('Painel não configurado: defina ADMIN_PASSWORD e FIREBASE_SERVICE_ACCOUNT nas variáveis da Vercel.');
      } else {
        setLoginError('Não foi possível entrar. Tente novamente.');
      }
    } catch (err) {
      setLoginError('Sem conexão com a API.');
    } finally {
      button.disabled = false;
    }
  });

  $('#logoutBtn').addEventListener('click', () => logout(''));

  /* ------------------------------------------------------------------ */
  /* Abas                                                               */
  /* ------------------------------------------------------------------ */
  document.querySelectorAll('.tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach((other) => {
        const active = other === tab;
        other.classList.toggle('is-active', active);
        other.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      const name = tab.dataset.tab;
      $('#tab-dash').hidden = name !== 'dash';
      $('#tab-editor').hidden = name !== 'editor';
    });
  });

  /* ------------------------------------------------------------------ */
  /* Painel de rastreamento                                             */
  /* ------------------------------------------------------------------ */
  const pad = (n) => String(n).padStart(2, '0');

  function fmtDay(dateStr) {
    const parts = String(dateStr || '').split('-');
    if (parts.length !== 3) return dateStr || '—';
    return parts[2] + '/' + parts[1];
  }

  function fmtWhen(ms) {
    if (!ms) return '—';
    try {
      return new Intl.DateTimeFormat('pt-BR', {
        timeZone: 'America/Sao_Paulo',
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(ms));
    } catch (err) {
      return new Date(ms).toLocaleString();
    }
  }

  function shortRef(ref) {
    try {
      return new URL(ref).hostname.replace(/^www\./, '');
    } catch (err) {
      return String(ref).slice(0, 30);
    }
  }

  function cell(text, className) {
    const td = document.createElement('td');
    td.textContent = text;
    if (className) td.className = className;
    return td;
  }

  function renderDash(data) {
    const days = data.days || [];
    const events = data.events || [];
    const sum = (key, count) => days.slice(0, count).reduce((acc, day) => acc + (day[key] || 0), 0);

    $('#sVisits').textContent = pad(sum('visits', 7));
    $('#sClicks').textContent = pad(sum('clicks', 7));
    $('#sRedirects').textContent = pad(sum('redirects', 7));
    $('#sLeaves').textContent = pad(sum('leaves', 7));

    const daysBody = $('#daysTable tbody');
    daysBody.textContent = '';
    if (!days.length) {
      const tr = document.createElement('tr');
      tr.appendChild(cell('Sem dados ainda — as visitas aparecem aqui.', 'empty'));
      daysBody.appendChild(tr);
    }
    days.forEach((day) => {
      const tr = document.createElement('tr');
      tr.appendChild(cell(fmtDay(day.date)));
      tr.appendChild(cell(String(day.visits || 0)));
      tr.appendChild(cell(String(day.clicks || 0)));
      tr.appendChild(cell(String(day.redirects || 0)));
      tr.appendChild(cell(String(day.leaves || 0)));
      daysBody.appendChild(tr);
    });

    const eventsBody = $('#eventsTable tbody');
    eventsBody.textContent = '';
    if (!events.length) {
      const tr = document.createElement('tr');
      tr.appendChild(cell('Nenhuma visita registrada.', 'empty'));
      eventsBody.appendChild(tr);
    }
    events.forEach((item) => {
      const tr = document.createElement('tr');
      tr.appendChild(cell(fmtWhen(item.at)));

      const what = document.createElement('td');
      const badge = document.createElement('span');
      badge.className = 'badge badge--' + (item.type || 'click');
      badge.textContent = TYPE_LABEL[item.type] || item.type || '—';
      what.appendChild(badge);
      const detail = document.createElement('span');
      detail.textContent = item.label || item.target || '';
      what.appendChild(detail);
      if (item.path || item.ref) {
        const sub = document.createElement('span');
        sub.className = 'sub';
        sub.textContent = item.path + (item.ref ? ' · via ' + shortRef(item.ref) : '');
        what.appendChild(sub);
      }
      tr.appendChild(what);

      const local = item.city
        ? item.city + (item.country ? ' · ' + item.country : '')
        : item.country || '—';
      tr.appendChild(cell(local));
      tr.appendChild(cell(item.ip || '—'));
      eventsBody.appendChild(tr);
    });

    $('#dashUpdated').textContent =
      'Atualizado às ' +
      new Intl.DateTimeFormat('pt-BR', {
        timeZone: 'America/Sao_Paulo',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date());
  }

  async function loadDash() {
    const button = $('#refreshDash');
    button.disabled = true;
    try {
      const data = await api('GET', '/api/admin/stats');
      renderDash(data);
    } catch (err) {
      $('#dashUpdated').textContent =
        err.status === 503
          ? 'Painel não configurado (variáveis da Vercel).'
          : 'Não foi possível carregar os dados.';
    } finally {
      button.disabled = false;
    }
  }

  $('#refreshDash').addEventListener('click', loadDash);

  /* ------------------------------------------------------------------ */
  /* Editor                                                             */
  /* ------------------------------------------------------------------ */
  function groupOf(element, key) {
    if (key.indexOf('meta_') === 0) return 'meta';
    const holder = element.closest('section, header, footer, aside');
    if (!holder) return 'geral';
    if (holder.id) return holder.id;
    const classes = (holder.className || '').split(/\s+/).filter((name) => name && name !== 'section');
    return classes[0] || 'geral';
  }

  function buildRegistry(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const seen = new Set();
    const items = [];

    doc.querySelectorAll('[data-cms]').forEach((element) => {
      const key = element.getAttribute('data-cms');
      if (!key || seen.has(key)) return;
      seen.add(key);

      const tag = element.tagName;
      let type = 'text';
      let value = '';

      if (tag === 'IMG' || tag === 'IFRAME') {
        type = 'image';
        value = element.getAttribute('src') || '';
      } else if (tag === 'META') {
        value = element.getAttribute('content') || '';
        type = /_image$/.test(key) ? 'image' : 'text';
      } else if (tag === 'TITLE') {
        value = element.textContent || '';
      } else if (element.querySelector('svg')) {
        // Elemento com ícone: guardamos só o texto (o ícone é do próprio site).
        value = (element.textContent || '').trim();
      } else {
        value = element.innerHTML;
      }

      items.push({ key, type, def: value, group: groupOf(element, key) });
    });

    return items;
  }

  function valueOf(item) {
    const stored = item.type === 'image' ? storedImages : storedTexts;
    return Object.prototype.hasOwnProperty.call(stored, item.key) ? stored[item.key] : item.def;
  }

  function labelFor(key) {
    return LABELS[key] || key.replace(/^img_/, '').replace(/_/g, ' ');
  }

  function buildField(item) {
    const block = document.createElement('div');
    block.className = 'fieldBlock';
    block.dataset.key = item.key;

    const head = document.createElement('div');
    head.className = 'fieldBlock__head';
    const label = document.createElement('label');
    label.textContent = labelFor(item.key);
    const code = document.createElement('code');
    code.textContent = item.key;
    head.appendChild(label);
    head.appendChild(code);
    block.appendChild(head);

    const value = valueOf(item);

    if (item.type === 'image') {
      const row = document.createElement('div');
      row.className = 'imgRow';

      const thumb = document.createElement('img');
      thumb.className = 'thumb';
      thumb.alt = '';
      thumb.src = value || '';

      const control = document.createElement('div');
      control.className = 'imgCtl';

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'imgUrl';
      input.value = value;
      input.placeholder = 'https://... ou assets/img/arquivo.jpg';
      input.addEventListener('input', () => {
        thumb.src = input.value;
        markDirty();
      });

      const tools = document.createElement('div');
      tools.className = 'fieldBlock__tools';
      const upload = document.createElement('button');
      upload.type = 'button';
      upload.className = 'mini';
      upload.dataset.act = 'upload';
      upload.textContent = 'Enviar arquivo…';
      const restore = document.createElement('button');
      restore.type = 'button';
      restore.className = 'mini';
      restore.dataset.act = 'reset';
      restore.textContent = 'Restaurar';
      tools.appendChild(upload);
      tools.appendChild(restore);

      const file = document.createElement('input');
      file.type = 'file';
      file.accept = 'image/*';
      file.className = 'imgFile';
      file.hidden = true;

      control.appendChild(input);
      control.appendChild(tools);
      control.appendChild(file);
      row.appendChild(thumb);
      row.appendChild(control);
      block.appendChild(row);
      return block;
    }

    const multiline = value.indexOf('<') >= 0 || value.length > 90;
    let input;
    if (multiline) {
      input = document.createElement('textarea');
      input.rows = Math.min(8, Math.max(2, Math.ceil(value.length / 90)));
    } else {
      input = document.createElement('input');
      input.type = 'text';
    }
    input.className = 'textValue';
    input.value = value;
    input.addEventListener('input', markDirty);
    block.appendChild(input);

    const tools = document.createElement('div');
    tools.className = 'fieldBlock__tools';
    const restore = document.createElement('button');
    restore.type = 'button';
    restore.className = 'mini';
    restore.dataset.act = 'reset';
    restore.textContent = 'Restaurar padrão';
    tools.appendChild(restore);
    block.appendChild(tools);

    return block;
  }

  function renderEditor() {
    const box = $('#editorGroups');
    box.textContent = '';

    const groups = new Map();
    registry.forEach((item) => {
      if (!groups.has(item.group)) groups.set(item.group, []);
      groups.get(item.group).push(item);
    });

    const extra = Array.from(groups.keys()).filter((name) => GROUP_ORDER.indexOf(name) < 0);
    const order = GROUP_ORDER.concat(extra);
    let first = true;

    order.forEach((name) => {
      const items = groups.get(name);
      if (!items || !items.length) return;

      const details = document.createElement('details');
      details.className = 'group';
      if (first) {
        details.open = true;
        first = false;
      }

      const summary = document.createElement('summary');
      const title = document.createElement('span');
      title.textContent = GROUP_LABELS[name] || name;
      const count = document.createElement('span');
      count.className = 'group__count';
      count.textContent = items.length + (items.length === 1 ? ' campo' : ' campos');
      summary.appendChild(title);
      summary.appendChild(count);

      const body = document.createElement('div');
      body.className = 'group__body';
      items.forEach((item) => body.appendChild(buildField(item)));

      details.appendChild(summary);
      details.appendChild(body);
      box.appendChild(details);
    });

    if (!registry.length) box.textContent = 'Nenhum campo editável encontrado na página.';
    updateSaveState();
  }

  async function loadEditor() {
    const box = $('#editorGroups');
    try {
      const page = await fetch('/', { cache: 'no-store' }).then((response) => response.text());
      const content = await api('GET', '/api/admin/content');
      storedTexts = content.texts || {};
      storedImages = content.images || {};
      registry = buildRegistry(page);
      renderEditor();
    } catch (err) {
      box.textContent =
        err.status === 503
          ? 'Painel não configurado: defina ADMIN_PASSWORD e FIREBASE_SERVICE_ACCOUNT nas variáveis da Vercel.'
          : 'Não foi possível carregar o editor. Tente novamente.';
    }
  }

  function markDirty() {
    dirty = true;
    updateSaveState();
  }

  function updateSaveState() {
    $('#saveAll').disabled = !dirty;
  }

  /* ---- Ações do editor (delegação) ---- */
  $('#editorGroups').addEventListener('click', (event) => {
    const button = event.target.closest ? event.target.closest('button[data-act]') : null;
    if (!button) return;
    const block = button.closest('.fieldBlock');
    if (!block) return;
    const item = registry.find((entry) => entry.key === block.dataset.key);
    if (!item) return;

    if (button.dataset.act === 'reset') {
      if (item.type === 'image') {
        const input = block.querySelector('.imgUrl');
        const thumb = block.querySelector('.thumb');
        input.value = item.def;
        thumb.src = item.def;
      } else {
        block.querySelector('.textValue').value = item.def;
      }
      markDirty();
    } else if (button.dataset.act === 'upload') {
      block.querySelector('.imgFile').click();
    }
  });

  $('#editorGroups').addEventListener('change', async (event) => {
    const input = event.target;
    if (!input.classList || !input.classList.contains('imgFile')) return;
    if (!input.files || !input.files[0]) return;

    const block = input.closest('.fieldBlock');
    const file = input.files[0];
    input.value = '';

    try {
      toast('Enviando foto…');
      const payload = await prepareImage(file);
      const result = await api('POST', '/api/admin/upload', payload);
      block.querySelector('.imgUrl').value = result.url;
      block.querySelector('.thumb').src = result.url;
      markDirty();
      toast('Foto enviada — salve para aplicar.', 'ok');
    } catch (err) {
      const hint = err.data && err.data.hint;
      toast(
        hint || (err.status === 503 ? 'Storage não configurado — use uma URL de imagem.' : 'Falha no envio do arquivo.'),
        'err'
      );
    }
  });

  /* ---- Leitura e preparo de imagem ---- */
  function readAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('read_error'));
      reader.readAsDataURL(file);
    });
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('decode_error'));
      img.src = src;
    });
  }

  async function prepareImage(file) {
    if (!file.type || file.type.indexOf('image/') !== 0) throw new Error('not_image');

    const MAX = Math.floor(2.4 * 1024 * 1024);
    const compressible = ['image/jpeg', 'image/png', 'image/webp'].indexOf(file.type) >= 0;
    let dataUrl = await readAsDataURL(file);
    let type = file.type;

    const bytes = Math.floor(((dataUrl.length - dataUrl.indexOf(',') - 1) * 3) / 4);

    if (bytes > MAX && !compressible) throw new Error('file_too_big');

    if (compressible && (bytes > MAX || bytes > 900 * 1024)) {
      const img = await loadImage(dataUrl);
      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const context = canvas.getContext('2d');
      context.drawImage(img, 0, 0, canvas.width, canvas.height);
      dataUrl = canvas.toDataURL('image/jpeg', 0.82);
      type = 'image/jpeg';
    }

    return {
      type,
      name: String(file.name || 'imagem').replace(/\.[^.]+$/, ''),
      data: dataUrl.split(',')[1] || '',
    };
  }

  /* ---- Salvar / restaurar ---- */
  async function saveAll() {
    const button = $('#saveAll');
    button.disabled = true;

    const texts = {};
    const images = {};

    registry.forEach((item) => {
      const block = document.querySelector('.fieldBlock[data-key="' + item.key + '"]');
      if (!block) return;
      const input = block.querySelector(item.type === 'image' ? '.imgUrl' : '.textValue');
      if (!input) return;
      const value = input.value;
      if (item.type === 'image') {
        if (value !== item.def) images[item.key] = value;
      } else if (value !== item.def) {
        texts[item.key] = value;
      }
    });

    try {
      await api('PUT', '/api/admin/content', { texts, images });
      storedTexts = texts;
      storedImages = images;
      dirty = false;
      updateSaveState();
      toast('Alterações publicadas ✓', 'ok');
    } catch (err) {
      updateSaveState();
      toast('Erro ao salvar: ' + (err.data && err.data.error ? err.data.error : err.message), 'err');
    }
  }

  async function resetAll() {
    if (!window.confirm('Restaurar todo o conteúdo para o original do site?')) return;
    try {
      await api('DELETE', '/api/admin/content');
      storedTexts = {};
      storedImages = {};
      renderEditor();
      toast('Conteúdo restaurado ao original ✓', 'ok');
    } catch (err) {
      toast('Erro ao restaurar o conteúdo.', 'err');
    }
  }

  $('#saveAll').addEventListener('click', saveAll);
  $('#resetAll').addEventListener('click', resetAll);

  /* ------------------------------------------------------------------ */
  /* Início                                                             */
  /* ------------------------------------------------------------------ */
  (async function boot() {
    if (!token) {
      showAuth('');
      return;
    }
    try {
      await api('GET', '/api/ping');
      showApp();
    } catch (err) {
      if (err.status !== 401) {
        showAuth(
          err.status === 503
            ? 'Painel não configurado: defina ADMIN_PASSWORD e FIREBASE_SERVICE_ACCOUNT nas variáveis da Vercel.'
            : 'Serviço indisponível. Tente novamente.'
        );
      }
    }
  })();
})();
