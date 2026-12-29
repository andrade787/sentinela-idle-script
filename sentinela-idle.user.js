// ==UserScript==
// @name        Sentinela Idle
// @namespace   https://github.com/andrade787/sentinela-idle-script
// @version     2.6.1
// @description Fila de baús e ovos, equipe, inventário e aventuras no Valor Idle. Encerre a sessão com Parar.
// @match       https://valoridle.com.br/*
// @run-at      document-idle
// @noframes
// @sandbox     DOM
// @grant       GM_getValue
// @grant       GM_setValue
// @grant       GM_deleteValue
// @grant       GM_xmlhttpRequest
// @connect     raw.githubusercontent.com
// @updateURL   https://raw.githubusercontent.com/andrade787/sentinela-idle-script/main/sentinela-idle.meta.js
// @downloadURL https://raw.githubusercontent.com/andrade787/sentinela-idle-script/main/sentinela-idle.user.js
// ==/UserScript==

(() => {
const META_URL = "https://raw.githubusercontent.com/andrade787/sentinela-idle-script/main/sentinela-idle.meta.js", SCRIPT_URL = "https://raw.githubusercontent.com/andrade787/sentinela-idle-script/main/sentinela-idle.user.js";
// Faz a Sentinela rodar no Tampermonkey com o mesmo código da extensão. Entra no topo
// do script montado por ferramentas/montar.cjs, que define META_URL e SCRIPT_URL.
const chrome = (() => {
  const version = GM_info.script.version;
  const read = key => {
    const saved = GM_getValue(key);
    return saved === undefined ? undefined : JSON.parse(saved);
  };
  const local = {
    async get(keys) {
      return Object.fromEntries([].concat(keys).map(key => [key, read(key)]).filter(([, value]) => value !== undefined));
    },
    async set(items) {
      for (const [key, value] of Object.entries(items)) GM_setValue(key, JSON.stringify(value));
    },
    async remove(keys) {
      for (const key of [].concat(keys)) GM_deleteValue(key);
    }
  };

  // O Tampermonkey atualiza sozinho, mas só confere de tempos em tempos e a versão nova
  // só entra ao recarregar o jogo. Este aviso cobre os dois casos. Lê apenas o cabeçalho
  // publicado e não envia nada da conta.
  const HOUR = 3600000;
  function watch(listener) {
    const check = () => GM_xmlhttpRequest({
      method: 'GET', url: META_URL, nocache: true, timeout: 20000,
      onload({ status, responseText }) {
        const next = status === 200 && responseText.match(/^\/\/ @version\s+(\d+(?:\.\d+)*)\s*$/m)?.[1];
        if (next && next.localeCompare(version, 'en', { numeric: true }) > 0) listener({ version: next, url: SCRIPT_URL });
      }
    });
    check();
    setInterval(check, HOUR);
  }
  return {
    storage: { local },
    runtime: { getManifest: () => ({ version }), onUpdateAvailable: { addListener: watch } }
  };
})();
function createPanel({ names, version, stock, available, advice, start, resume, stop, saveLog }) {
  const host = document.createElement('div');
  host.id = 'vi-baus';
  host.style.cssText = 'all:initial;position:fixed;top:12px;right:12px;z-index:2147483647';
  const ui = host.attachShadow({ mode: 'open' });
  ui.innerHTML = `
    <style>
      *{box-sizing:border-box} [hidden]{display:none!important}
      section{background:#18172a;color:#faf9ff;border:1px solid #655984;border-radius:13px;
        font:14px/1.45 system-ui;box-shadow:0 6px 24px #06041466;overflow:hidden}
      button,select,input{font:inherit;color:inherit;border:0;border-radius:7px;padding:8px 11px}
      button{cursor:pointer;font-weight:700;background:#35304e}
      button:hover{filter:brightness(1.2)} button:disabled{opacity:.6;cursor:default}
      :focus-visible{outline:2px solid #80dfff;outline-offset:-2px}
      #toggle{background:transparent;color:#ffd77b;width:100%;display:flex;gap:9px;align-items:center}
      #toggle span{margin-left:auto} article{width:min(372px,94vw);padding:0 13px 10px;max-height:calc(100vh - 86px);overflow:auto;scrollbar-width:thin}
      #list{margin:4px 0 8px;display:grid;gap:4px}
      .row{display:grid;align-items:center;grid-template-columns:minmax(124px,1fr) 68px 30px 30px;gap:4px}
      .row button{padding:3px 0;font-size:16px}
      label{display:flex;align-items:center;gap:6px;cursor:pointer;font-weight:600}
      input[type=checkbox]{margin:0;accent-color:#ffd77b;width:16px;height:16px}
      input[type=number]{background:#0e0d1b;border:1px solid #474361;width:100%;padding:4px}
      input::placeholder{color:#afaac5} .count{font-size:12px;color:#cec9e6}
      .row button:disabled,input:disabled{opacity:.4}
      #start{background:#ffd77b;color:#20172b;width:100%}
      footer{position:sticky;bottom:0;background:#18172a;padding:7px 0 0}
      footer small{font-size:11px;color:#ffd2bd;margin:0 0 7px}
      small,p{display:block;color:#cec9e6;font-size:12px;margin:0 0 10px}
      p{margin:0} #run{padding:9px 12px;display:flex;align-items:center;gap:12px}
      b{color:#ffd77b}
      #resume{background:#ffd77b;color:#211934}
      #run{flex-wrap:wrap} #run p{max-width:210px}
      .row label{white-space:nowrap;font-size:13px} .count{margin-left:auto;margin-right:4px}
      #options{padding:8px 0;border-top:1px solid #474361;display:grid;gap:4px}
      #options small{margin:0}
      #options label{font-size:13px;font-weight:500}
      #options strong{color:#ffd77b;font-size:12px}
      #run{max-width:min(380px,94vw);gap:9px} #run>div{flex:1;min-width:130px}
      #run b{font-size:13px} #progress,#notice{line-height:1.4}
      #notice{color:#91e6cd;font-size:12px} #notice:empty{display:none}
      #run button{font-size:13px;padding:7px 9px}
      #stats{border-top:1px solid #474361;color:#cec9e6;font-size:12px;padding:7px 12px;max-width:min(380px,94vw)}
      #priority{margin-top:5px;color:#faf9ff;line-height:1.5}
      summary{cursor:pointer;color:#ffd77b;font-weight:600}
      #events{padding:0 0 0 15px;margin:6px 0;max-height:30vh;overflow:auto}
      #stop{background:#812741}
      #log{display:flex;justify-content:space-between;width:100%;background:transparent;color:#cec9e6;font-size:12px;font-weight:500;
        border-top:1px solid #474361;border-radius:0;padding:6px 12px;text-align:left}
      #update{display:flex;align-items:center;gap:10px;padding:8px 12px;background:#2b2744;max-width:min(380px,94vw)}
      #update div{flex:1} #update p{margin:0}
      #update a{background:#ffd77b;color:#211934;font-size:13px;font-weight:700;text-decoration:none;border-radius:7px;padding:7px 9px}
      #update a:hover{filter:brightness(1.1)}
      @media(max-width:366px){.row{grid-template-columns:1fr 49px 26px 26px}.row label{font-size:12px}}
    </style>
    <section>
      <button id="toggle" aria-expanded="false">
        <svg width="21" height="17" viewBox="0 0 21 17" aria-hidden="true">
          <path fill="#c97d3e" d="M1 4h2V2h15v2h2v12H1z"/>
          <path fill="#ffd77b" d="M1 4h19v2H1zM3 2h2v14H3zm13 0h2v14h-2z"/>
          <path fill="#482333" d="M1 8h19v2H1z"/><path fill="#ffe9a4" d="M8 7h5v5H8z"/>
        </svg>Sentinela Idle <span>▾</span>
      </button>
      <div id="update" role="alert" hidden><div><b></b><p>Instale e recarregue o jogo. A sessão continua sozinha.</p></div>
        <a target="_blank" rel="noopener">Atualizar</a></div>
      <article hidden>
        <div id="settings">
          <strong>Ordem de abertura</strong>
          <small>Use ↑ e ↓ para definir a prioridade. A fila é revista entre lotes. Sem limite, abre tudo que chegar. O símbolo M identifica baús de masmorra de qualquer cor.</small>
          <div id="list"></div>
          <div id="options">
            <label><input id="continuous" type="checkbox" checked>Modo contínuo · aguardar novos baús e ovos</label>
            <strong>Equipe</strong>
            <label><input id="builds" type="checkbox" checked>Usar a build de Mapa recomendada pelo jogo</label>
            <label><input id="team" type="checkbox" checked>Trocar por heróis da reserva que rendem mais</label>
            <small>Compara raridade e potencial e passa itens e pet. Quem entra em nível baixo derruba o Poder por algumas horas.</small>
            <label><input id="gear" type="checkbox" checked>Equipar melhores itens após mudanças</label>
            <label><input id="pets" type="checkbox" checked>Chocar Ovos Raros e equipar os melhores pets</label>
            <strong>Campanha</strong>
            <label><input id="farm" type="checkbox" checked>Repetir o chefe que mais rende quando travar</label>
            <label><input id="boosts" type="checkbox" checked>Usar os boosts guardados, 1 hora por vez</label>
            <strong>Aventuras · grátis e cotas diárias</strong>
            <label><input id="dungeon" type="checkbox" checked>Masmorras, do nível mais alto que der</label>
            <label><input id="tower" type="checkbox" checked>Torre, andar por andar até travar</label>
            <label><input id="gifts" type="checkbox" checked>Pegar presentes, passe e renda da Torre</label>
            <strong>Gastos</strong>
            <label><input id="refine" type="checkbox" checked>Refinar o que mais fortalece a equipe, até +6</label>
            <small>Arma, peitoral, calça e bota Lendários ou melhores. Acima de +3 pode falhar. Usa os fragmentos e até 60% do ouro do dia.</small>
            <label><input id="vip" type="checkbox">Manter o VIP com diamantes</label>
            <small>Compra só quando não há VIP ativo: 90 dias por 25 diamantes ou, com menos saldo, 30 dias por 10. Nada além disso.</small>
            <strong>Quando faltar espaço</strong>
            <label><input id="forge" type="checkbox" checked>Combinar 4 comuns livres na Forja</label>
            <label><input id="prepare" type="checkbox" checked>Abrir espaço para até 30 baús de uma vez na Forja</label>
            <label><input id="sell" type="checkbox" checked>Vender excedentes comuns livres</label>
            <label><input id="uncommon" type="checkbox">Incluir Incomuns nas combinações e vendas</label>
          </div>
          <footer>
            <small>Combinar e vender consome itens e heróis em definitivo. A equipe salva pode mudar. Automação pode gerar punição no jogo.</small>
            <button id="start">Iniciar</button>
          </footer>
        </div>
        <p role="status"></p>
      </article>
      <div id="run" hidden><div><b></b><p id="progress"></p><div id="notice"></div></div>
        <button id="resume" hidden>Continuar</button><button id="stop">Parar</button></div>
      <button id="log" title="Baixa o histórico desta e das últimas sessões para análise">Baixar registro<span>v${version}</span></button>
      <details id="stats" hidden><summary></summary><div id="priority"></div><div id="counts"></div><ol id="events"></ol></details>
    </section>`;
  document.body.append(host);

  const get = selector => ui.querySelector(selector);
  const toggle = get('#toggle'), article = get('article'), list = get('#list');
  const status = get('[role=status]');

  const options = [...get('#options').querySelectorAll('input')];
  let order = Object.keys(names);
  let selected = ['branco', 'ovo'];
  const limits = {};
  const prefs = chrome.storage.local.get(['order', 'selected', 'options']).then(saved => {
    if (Array.isArray(saved.order)) {
      order = [...new Set([...saved.order.filter(key => order.includes(key)), ...order])];
    }
    if (Array.isArray(saved.selected)) selected = order.filter(key => saved.selected.includes(key));
    for (const input of options) {
      if (typeof saved.options?.[input.id] === 'boolean') input.checked = saved.options[input.id];
    }
  });

  const values = () => Object.fromEntries(options.map(input => [input.id, input.checked]));
  function save() {
    chrome.storage.local.set({ order, selected, options: values() });
  }
  function linkForge() { get('#prepare').disabled = !get('#forge').checked; }
  get('#options').onchange = () => { linkForge(); save(); };

  function renderList() {
    list.replaceChildren();
    order.forEach((key, index) => {
      const row = document.createElement('div');
      row.className = 'row';
      const label = key === 'dungeon' ? 'Masmorra (M)' : names[key];
      row.innerHTML = `
        <label><input type="checkbox" aria-label="${label}">${label}<span class="count">×${stock(key)}</span></label>
        <input type="number" aria-label="Limite ${label}" min="1" step="1" placeholder="Todos">
        <button aria-label="Subir ${label}" title="Aumentar prioridade">↑</button>
        <button aria-label="Descer ${label}" title="Diminuir prioridade">↓</button>`;
      const [check, limit] = row.querySelectorAll('input');
      check.checked = selected.includes(key);
      limit.disabled = !check.checked;
      limit.value = limits[key] ?? '';
      limit.oninput = () => { limits[key] = limit.value; };
      check.onchange = () => {
        selected = check.checked ? [...selected, key] : selected.filter(k => k !== key);
        limit.disabled = !check.checked;
        save();
      };
      row.querySelectorAll('button').forEach((button, i) => {
        const dest = index + (i ? 1 : -1);
        button.disabled = !order[dest];
        button.onclick = () => {
          [order[index], order[dest]] = [order[dest], order[index]];
          save();
          renderList();
        };
      });
      list.append(row);
    });
  }


  function showOptions(message = '') {
    linkForge();
    renderList();
    const ready = available();
    get('#settings').hidden = !ready;
    status.textContent = message || (ready ? '' : (advice() || 'Abra Jogar ou Baús para iniciar a fila.'));
    status.style.marginTop = ready && message ? '10px' : '0';
    article.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    get('#toggle span').textContent = '▴';
  }
  function collapse() {
    article.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    get('#toggle span').textContent = '▾';
  }
  toggle.onclick = async () => {
    await prefs;
    article.hidden ? showOptions() : collapse();
  };
  get('#start').onclick = event => {
    if (!event.isTrusted || !available()) return;
    for (const input of list.querySelectorAll('input[type=number]')) {
      if (!input.reportValidity()) return;
    }
    const keys = order.filter(key => selected.includes(key));
    const settings = values();
    if (!keys.length && !settings.tower && !settings.dungeon) return showOptions('Selecione ao menos uma atividade.');
    if (!settings.continuous && !keys.some(stock) && !settings.tower && !settings.dungeon) {
      return showOptions('Não há estoque para a seleção.');
    }
    launch(keys, Object.fromEntries(keys.map(key => [key, Number(limits[key]) || Infinity])), settings);
  };
  function launch(keys, counts, settings) {
    get('#priority').textContent = keys.length ? 'Prioridade · ' +
      keys.map(key => key === 'dungeon' ? 'Masmorra (M)' : names[key]).join(' → ') : '';
    collapse();
    toggle.hidden = true;
    get('#run').hidden = false;
    get('#resume').hidden = true;
    get('#notice').textContent = '';
    get('#events').replaceChildren();
    get('#stats').hidden = false;
    start(keys, counts, settings);
  }
  get('#resume').onclick = event => { if (event.isTrusted) resume(); };
  get('#stop').onclick = () => stop();
  get('#log').onclick = saveLog;
  return {
    host,
    // Sessão que a recarga da página interrompeu: mesma fila, com as opções salvas no painel.
    async restore(keys, counts) {
      await prefs;
      launch(keys, counts, values());
    },
    update(next, url) {
      get('#update b').textContent = 'Versão ' + next + ' disponível';
      get('#update a').href = url;
      get('#update').hidden = false;
    },
    message(title, text) {
      get('#run b').textContent = title;
      get('#progress').textContent = text;
    },
    note(text) {
      get('#notice').textContent = text;
      const events = get('#events');
      if (events.firstChild?.dataset.message === text) return;
      const item = document.createElement('li');
      item.dataset.message = text;
      item.textContent = new Date().toLocaleTimeString('pt-BR') + ' · ' + text;
      events.prepend(item);
      if (events.childElementCount > 12) events.lastChild.remove();
    },
    stats(j) {
      const hours = (Date.now() - j.startedAt) / 3600000;
      const title = j.opened + ' abertos' + (hours > 0.05 ? ' (' + Math.round(j.opened / hours) + '/h)' : '') + ' · ' + j.wins + ' vitórias · ' + j.fusions + ' combinações';
      if (get('summary').textContent !== title) get('summary').textContent = title;
      const counts = j.keys.filter(k => j.totals[k]).map(k => names[k] + ' ' + j.totals[k]);
      const details = [...counts, 'Vendas ' + j.sales, 'Refinos ' + j.refines].join(' · ');
      if (get('#counts').textContent !== details) get('#counts').textContent = details;
    },
    paused(active) { get('#resume').hidden = !active; },
    finish(text) {
      get('#run').hidden = true;
      get('#stats').hidden = true;
      toggle.hidden = false;
      showOptions(text);
    }
  };
}
// Registro da sessão para diagnóstico. Fica no armazenamento local da extensão e só
// sai do navegador quando alguém clica em Registro, que baixa um arquivo JSON.
function createLog() {
  const SIZE = 200, KEEP = 25, FLUSH = 5000;
  const store = chrome.storage.local;
  const version = chrome.runtime.getManifest().version;
  const name = n => 'log:' + n;
  let part = 0, first = 0, entries = [], dirty = false, saving = Promise.resolve();
  // Últimos comandos enviados ao jogo. Só entram no registro junto de uma falha.
  const trail = [];

  const loaded = store.get('logIndex').then(async ({ logIndex }) => {
    if (!logIndex) return;
    first = logIndex.first;
    part = logIndex.last + 1;
  });
  function flush() {
    if (!dirty) return saving;
    dirty = false;
    saving = loaded.then(async () => {
      const old = [];
      while (part - first >= KEEP) old.push(name(first++));
      await store.set({ [name(part)]: entries, logIndex: { first, last: part } });
      if (old.length) await store.remove(old);
      if (entries.length >= SIZE) { part++; entries = []; }
    }).catch(error => console.warn('Sentinela Idle: registro não salvo', error));
    return saving;
  }
  setInterval(flush, FLUSH);

  function add(kind, data = {}) {
    entries.push({ t: Date.now(), k: kind, ...data });
    dirty = true;
  }
  function touch(el) {
    const { act, k, id, n, tab, i, s, v } = el.dataset;
    trail.push([Date.now(), act, ...[k, id, n, tab, i, s, v].filter(Boolean)].join(' '));
    if (trail.length > 15) trail.shift();
  }
  function fail(kind, reason, extra = {}) { add(kind, { reason, ...extra, trail: trail.slice() }); }

  async function read() {
    await flush();
    const keys = Array.from({ length: part - first + 1 }, (_, i) => name(first + i));
    const saved = await store.get(keys);
    return keys.flatMap(key => saved[key] || []);
  }
  async function download() {
    const body = JSON.stringify({ app: 'Sentinela Idle', version, exported: Date.now(), entries: await read() });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([body], { type: 'application/json' }));
    const stamp = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 19).replace(/[T:]/g, '-');
    link.download = 'sentinela-registro-' + stamp + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  }
  return { version, add, fail, touch, flush, download };
}
// Inventário, Forja e Coleção. Só interage pela interface do jogo.
// As regras vêm de docs/02-itens-forja.md e docs/01-herois.md.
function createRoutines({ $, all, text, ready, click, wait, until, go, modal, report, note, defer, progress, visible }) {
  const RARITY = ['Comum', 'Incomum'];
  const id = node => node?.dataset.id;
  const safeId = value => /^\d+$/.test(value || '');
  const byId = (root, action, key) => $(root + ' [data-act="' + action + '"][data-id="' + key + '"]');
  const rarity = node => Number(node?.className.match(/\br(\d+)\b/)?.[1]);
  const label = kind => kind === 'hero' ? 'heróis' : 'itens';
  const capacityTab = kind => kind === 'hero' ? 'agentes' : 'itens';
  const normalize = value => value.trim().toLowerCase().replace(/\s+\+\d+$/, '');
  const valueOf = (selector, root) => text($(selector, root));

  function capacity(kind) {
    const selector = kind === 'hero' ? '.ag-count b' : '[data-act="invTab"][data-v="inv"] small';
    const match = valueOf('#panel ' + selector).match(/^(\d+)\s*\/\s*(\d+)$/);
    if (!match || +match[1] > +match[2] || !+match[2]) return null;
    return +match[2] - +match[1];
  }

  // Não usa comandos em massa. Revalida a seleção antes dos dois cliques.
  async function confirmOne(button, check) {
    if (!ready(button) || button.dataset.confirm !== '1' || button.dataset.hold ||
        button.dataset.armed || !check()) defer('Não consegui validar a seleção. Nada foi consumido.', 60000, true);
    click(button);
    await wait(420);
    if (!ready(button) || !button.matches('.armed[data-armed="1"]') || !check()) {
      defer('A seleção mudou antes de confirmar. Nada foi consumido.', 60000, true);
    }
    click(button);
  }

  function heroSafe(card, r = 0) {
    return card?.matches('.agc.r' + r + ':not(.tm):not(.msel)') && safeId(id(card)) &&
      new RegExp('·\\s*' + RARITY[r] + '\\s*·\\s*Nv\\s*1$', 'i').test(card.title) &&
      !$('.lkc,.hu-tags,.vm-sb,[data-bri],.br', card) &&
      /Potencial \d+\/100\b/.test($('.agc-pot', card)?.title || '');
  }

  function itemSafe(card, r = 0) {
    return card?.matches('.icard.r' + r + ':not(.eqd):not(.msel)') && safeId(id(card)) &&
      new RegExp('^' + RARITY[r] + '\\s*·', 'i').test(valueOf('.hr', card)) &&
      !$('.lk,.rft,.rfn,.vm-sb,.pk-eq', card);
  }

  async function collection() {
    await go('colecao');
    const totals = new Map();
    const previous = $('#panel .col-chips .on')?.dataset.k;
    const every = $('#panel [data-act="colRole"][data-k="all"]');
    if (previous && previous !== 'all' && ready(every)) {
      click(every);
      await wait(300);
    }
    for (const card of all('#panel .col-grid .col-c:not(.no)')) {
      const name = normalize(valueOf('.col-n b', card));
      const amount = Number(valueOf('.col-own', card).match(/·\s*(\d+)$/)?.[1] || 1);
      if (name) totals.set(name, { amount });
    }
    const counts = all('#panel .col-sum b').map(text);
    if (counts.length === 2) note('Coleção: ' + counts.join('/') + ' heróis.');
    if (previous && previous !== 'all') {
      const restore = all('#panel [data-act="colRole"]').find(btn => btn.dataset.k === previous);
      if (ready(restore)) click(restore);
    }
    return totals;
  }

  function freeHero(key, r) {
    const hero = byId('#panel .ag-grid', 'agSel', key);
    const sell = byId('#panel .ag-detail', 'sellHero', key);
    const empty = all('#panel .ag-detail .agd-eqrow .eqs.empty').filter(b => id(b) === key);
    return heroSafe(hero, r) && ready(sell) && empty.length === 6 &&
      valueOf('#panel .ag-detail .agd-info.r' + r + ' .agd-chip') === RARITY[r] &&
      !$('#panel .ag-detail .agd-use') && !byId('#partyBar', 'hero', key);
  }

  // Heróis que vestem algum item, por raridade. Com filtro ativo no Inventário a
  // lista fica incompleta, então devolve null e todos passam pela ficha.
  async function dressed() {
    await go('itens');
    const shown = valueOf('#panel .ires-n').match(/(\d+)\D+(\d+)/);
    if (!shown || shown[1] !== shown[2]) return null;
    return all('#panel .icard.eqd .pk-eq').map(el => ({ r: rarity(el), title: normalize(el.title) }));
  }

  async function heroCandidates(levels, limit) {
    const worn = await dressed();
    const counts = await collection();
    await go('agentes');
    const cards = levels.flatMap(r => all('#panel .ag-grid .agc[data-act="agSel"]').filter(card => heroSafe(card, r))
      .map(card => ({ r, id: id(card), name: normalize(valueOf('.nm', card)), potential: Number(valueOf('.agc-pot', card)) }))
      .filter(h => Number.isFinite(h.potential) && h.name)
      .sort((a, b) => a.potential - b.potential));
    const result = [];
    for (const h of cards) {
      const copies = counts.get(h.name);
      if (!copies || copies.amount < 2) continue;
      const card = byId('#panel .ag-grid', 'agSel', h.id);
      if (!heroSafe(card, h.r) || byId('#partyBar', 'hero', h.id)) continue;
      // Abrir a ficha é lento. A Forja já exclui heróis em uso, então ela só é aberta
      // quando um herói igual está vestido. A venda sempre a confere.
      if (!worn || worn.some(w => w.r === h.r && w.title.includes(h.name))) {
        click(card);
        await wait(80);
        if (!freeHero(h.id, h.r)) continue;
      }
      result.push(h);
      copies.amount--;
      if (result.length >= limit) break;
    }
    return result;
  }

  async function itemCandidates(levels) {
    const tab = $('#panel [data-act="invTab"][data-v="inv"]');
    if (tab && !tab.matches('.on')) { click(tab); await wait(350); }
    const cards = all('#panel .grid.items .icard[data-act="item"]');
    const candidates = levels.flatMap(r => cards.filter(card => itemSafe(card, r))
      .map(c => ({ r, id: id(c), name: normalize(valueOf('.in', c)) })));
    if (!candidates.length) return [];
    await go('forja');
    await forgeTab('conjuntos');
    const sets = new Set();
    for (const el of all('#panel .fg-set .fg-pcs li.on span')) {
      const name = normalize(el.firstChild?.textContent || '');
      if (name) sets.add(name);
    }
    const strongest = new Map();
    // A aba Conjuntos informa quais peças têm bônus. Guarde ao menos uma de cada.
    for (const card of cards) {
      const name = normalize(valueOf('.in', card));
      if (!name || (sets.size && !sets.has(name))) continue;
      const score = rarity(card) * 10 + (itemSafe(card, rarity(card) || 0) ? 0 : 1);
      if (!strongest.has(name) || score > strongest.get(name).score) strongest.set(name, { score, id: id(card) });
    }
    return candidates.filter(c => c.name && strongest.get(c.name)?.id !== c.id);
  }

  async function forgeTab(tab) {
    const btn = $('#panel .fgp [data-act="fgTab"][data-v="' + tab + '"]');
    if (!ready(btn)) defer('A aba Forja não está disponível agora.');
    if (!btn.classList.contains('on')) { click(btn); await wait(350); }
  }

  async function forgePool(kind, candidates, r) {
    await go('forja');
    await forgeTab('combinar');
    const type = $('#panel .fgp [data-act="fgKind"][data-v="' + kind + '"]');
    if (!ready(type)) defer('Tipo de combinação indisponível.');
    if (!type.matches('.on')) { click(type); await wait(350); }
    const tab = $('#panel .fg-fuse [data-act="fgR"][data-v="' + r + '"]');
    if (!ready(tab) || valueOf('b', tab) !== RARITY[r]) defer('Raridade não identificada na Forja.');
    click(tab);
    await wait(350);
    const allowed = new Map(candidates.filter(c => c.r === r).map(c => [c.id, c]));
    const pool = [];
    for (const el of all('#panel .fg-fuse .fg-grid .fg-ic.r' + r + '[data-act="fgPick"]')) {
      const record = allowed.get(id(el));
      if (record && !$('.rft,.vm-sb,em', el) && normalize(valueOf('span', el)) === record.name) pool.push(record);
    }
    return pool;
  }

  function chooseFour(pool) {
    // A lista da Forja vem do mais fraco para o mais forte. Iguais mantêm o tipo.
    const groups = new Map();
    for (const c of pool) {
      if (!groups.has(c.name)) groups.set(c.name, []);
      const same = groups.get(c.name);
      same.push(c);
      if (same.length === 4) return same;
    }
    return pool.slice(0, 4);
  }

  async function combine(j, kind, four, r) {
    const keys = new Set(four.map(x => x.id));
    const valid = () => !modal() && keys.size === 4 &&
      $('#panel .fg-fuse .on[data-act="fgKind"]')?.dataset.v === kind &&
      valueOf('#panel .fg-fuse .on[data-act="fgR"][data-v="' + r + '"] b') === RARITY[r] &&
      all('#panel .fg-pick [data-act="fgPick"]').length === 4 &&
      four.every(c => {
        const chosen = byId('#panel .fg-pick', 'fgPick', c.id);
        return chosen?.matches('.fg-ic.on.r' + r) && !$('.rft,em,.vm-sb', chosen) &&
          normalize(valueOf('span', chosen)) === c.name &&
          (kind !== 'hero' || /^Nv 1$/.test(valueOf('.fg-rf.lv', chosen)));
      });
    for (const c of four) {
      const tile = byId('#panel .fg-fuse .fg-grid', 'fgPick', c.id);
      if (!tile?.matches('.r' + r + ':not(.on)')) defer('As peças da Forja mudaram. Nada foi consumido.', 60000, true);
      click(tile);
      await wait(120);
    }
    const chance = $('#panel .fg-fuse .fgg.full') ? 'garantida' : valueOf('#panel .fg-fuse .fg-out b');
    report('Forja · ' + chance, 'Combinando 4 ' + label(kind) + ' (' + RARITY[r] + ').');
    const button = $('#panel .fg-fuse button[data-act="fgFuse"]');
    await confirmOne(button, valid);
    const finished = () => $('#modal:not(.hidden) #fz.res #fzRes [data-act="closeModal"], #modal:not(.hidden) .fg-resm [data-act="closeModal"]');
    // O resultado já saiu do servidor. "Toque para pular" encurta só a animação.
    const scene = await until(() => finished() || $('#fz:not(.res) #fzSt', modal()), 20000);
    if (scene?.id === 'fzSt') { await wait(200); if (scene.isConnected && !finished()) click(scene); }
    const close = await until(finished, 26000);
    if (!close) defer('Forja sem resultado na tela. Releio o inventário em 10 min.', 600000, true);
    await wait(200);
    const upgraded = !!$('#fz.up,.fg-resm.up', modal());
    click(close);
    j.fusions++;
    progress();
    note('Forja de ' + label(kind) + (upgraded ? ' · subiu de raridade.' : ' · sem aumento de raridade.'));
    j.rewards.add(kind);
    await wait(250);
  }

  async function sell(j, kind, candidate) {
    const key = candidate.id;
    await go(capacityTab(kind));
    if (capacity(kind) === null || capacity(kind) > 1) return;
    const isHero = kind === 'hero';
    const card = byId(isHero ? '#panel .ag-grid' : '#panel .grid.items', isHero ? 'agSel' : 'item', key);
    const r = candidate.r;
    if (!(isHero ? heroSafe(card, r) : itemSafe(card, r))) defer('O excedente mudou. Nada foi vendido.', 60000, true);
    click(card);
    await wait(400);
    // Em uso, vestido ou protegido: tenta o próximo candidato.
    if (isHero && !freeHero(key, r)) return false;
    const valid = () => isHero ? !modal() && freeHero(key, r) :
      itemSafe(byId('#panel .grid.items', 'item', key), r) &&
      $('#modal:not(.hidden) .item-modal .im-top.r' + r)?.dataset.pid === key &&
      !$('#modal .item-modal [data-act="unequip"], #modal .item-modal .rft') &&
      valueOf('#modal .item-modal .rchip.r' + r) === RARITY[r];
    const button = isHero ? byId('#panel .ag-detail', 'sellHero', key) : byId('#modal .item-modal', 'sellItem', key);
    report('Liberando espaço', 'Venda de 1 excedente (' + RARITY[r] + ') · ' + candidate.name);
    await confirmOne(button, valid);
    await wait(950);
    return true;
  }

  async function makeSpace(j, kind, target) {
    const { forge, sell: selling, uncommon } = j.options;
    const levels = uncommon ? [0, 1] : [0];
    report('Conferindo espaço', 'Verificando ' + label(kind) + ' livres.');
    await go(capacityTab(kind));
    const start = capacity(kind);
    if (start === null) defer('Não identifiquei a capacidade de ' + label(kind) + '.');
    const auto = $('#panel [data-act="asOpen"]');
    if (auto && !$('.as-on', auto) && !j.autoSellTip) {
      j.autoSellTip = true;
      note('Dica: ligue a Venda automática no Inventário para Comum e Incomum. Evita quase toda parada por espaço.');
    }
    // Só consome peças extras depois de confirmar que encheu. A folga maior
    // aproveita a mesma ida à Forja, em vez de voltar a cada dois baús.
    const goal = start < 2 ? target : 2;
    let free = start;
    if (free < goal) {
      // As animações da Forja param com a guia escondida.
      if (forge && !visible()) defer('Preciso da guia do jogo visível para usar a Forja.', 30000);
      if (!forge && !selling) defer('Libere espaço em ' + label(kind) + '. Sigo com o resto da fila.');
      const candidates = kind === 'hero' ? await heroCandidates(levels, Math.min(60, Math.ceil((goal - free) / 3) * 4 + 4))
        : await itemCandidates(levels);
      // Cada combinação libera três vagas. O resultado tem outro id e fica fora
      // da lista, então nunca é combinado de novo nesta limpeza.
      const used = new Set();
      const left = () => candidates.filter(c => !used.has(c.id));
      const loose = [];
      for (const r of levels) {
        while (candidates.some(c => c.r === r)) {
          const pool = await forgePool(kind, left(), r);
          if (!forge || pool.length < 4 || free >= goal) { loose.push(...pool); break; }
          const four = chooseFour(pool);
          await combine(j, kind, four, r);
          for (const c of four) used.add(c.id);
          free += 3;
          report('Forja', 'Cerca de ' + free + ' vagas livres · meta ' + goal);
        }
      }
      await go(capacityTab(kind));
      free = capacity(kind);
      if (free === null || (used.size && free <= start)) defer('Espaço não confirmado em ' + label(kind) + '.', 600000, true);
      // Venda individual só até o mínimo de duas vagas, nunca para criar folga.
      while (free < 2 && selling && loose.length) {
        const before = free;
        if (await sell(j, kind, loose.shift()) === false) continue;
        await go(capacityTab(kind));
        free = capacity(kind);
        if (free === null || free <= before) defer('Venda não confirmada em ' + label(kind) + '.', 600000, true);
        j.sales++;
        progress();
      }
      if (free < 2) {
        defer('Sem excedentes livres em ' + label(kind) + (uncommon ? '' : '. Marque "Incluir Incomuns" ou ligue a Venda automática') +
          '. Pauso esses baús por 10 min.');
      }
    }
    note('Espaço livre em ' + label(kind) + ': ' + free + '.');
    j.full = null;
  }

  // Saldos arredondados na interface: reserve uma margem quando houver sufixo.
  function amount(str, upper = false) {
    const m = str.trim().match(/^(\d+(?:,\d+)?)\s*([KMBT]?)$/);
    if (!m) return NaN;
    const factor = 1000 ** ' KMBT'.indexOf(m[2] || ' ');
    const value = Number(m[1].replace(',', '.'));
    const error = factor === 1 ? 0 : value < 10 ? 0.01 : value < 100 ? 0.1 : 1;
    return (value + (upper ? error : -error)) * factor;
  }

  // Fica para o jogador o que ele tinha de ouro no começo do dia, menos 60%.
  const gold = () => amount(valueOf('#wallet .cur.gold')) || 0;
  const frags = () => amount(valueOf('#wallet .cur.frag')) || 0;
  const budget = () => ({ today: new Date().toDateString(), keep: gold() * 0.4 });

  // Pontos médios do item, custo de cada passo e quanto ele rende por fragmento, já contando as
  // falhas e a linha extra do +6 (docs/02, 4.2 e docs/10, "Ouro e fragmentos").
  const POINTS = { 4: 69, 5: 112, 6: 142, 7: 160, 8: 180 };
  const BASE = { 4: 6000, 5: 15000, 6: 40000, 7: 100000, 8: 250000 };
  const STEPS = [[10, 1, 0.3], [20, 2, 0.15], [30, 4, 0.1], [40, 7, 0.13], [50, 11, 0.14], [60, 16, 0.2]];
  const WORTH = ['arma', 'mouse', 'mousepad', 'teclado'];
  // O mesmo refino vale mais em quem tem mais Poder. O custo pesa pelo que está mais curto no saldo.
  function worthOf(p) {
    const [frag, times, rate] = STEPS[p.level];
    return POINTS[p.rarity] * p.strength * rate * frag / (frag / frags() + BASE[p.rarity] * times / gold());
  }

  async function refine(j) {
    const again = 600000;
    if (j.budget.today !== new Date().toDateString()) j.budget = budget();
    if (gold() - 6000 < j.budget.keep || frags() < 10) return 1800000;
    const party = all('#partyBar .pcard[data-act="hero"]').filter(el => safeId(id(el)))
      .map(el => ({ key: id(el), strength: amount(el.title.match(/Poder (\d[\d,]*[KMBT]?)/)?.[1] || '') || 1 }));
    if (!party.length) return again;
    report('Refino', 'Conferindo as peças da equipe.');
    await go('agentes');
    const worn = new Map();
    for (const { key, strength } of party) {
      const hero = byId('#panel .ag-team', 'agSel', key);
      if (!ready(hero)) continue;
      click(hero);
      await wait(250);
      for (const el of all('#panel .ag-detail .eqs[data-tip^="item:"]')) {
        const item = el.dataset.tip.slice(5);
        if (id(el) === key && safeId(item) && POINTS[rarity(el)] && WORTH.includes(el.dataset.slot)) worn.set(item, strength);
      }
    }
    if (!worn.size) return 1800000;
    await go('forja');
    await forgeTab('refino');
    const level = el => Number(valueOf('.rft', el).replace('+', '') || 0);
    const pieces = all('#panel .fg-list .fg-ic[data-act="fgSel"]').filter(el =>
      worn.has(id(el)) && $('em', el) && POINTS[rarity(el)] && level(el) < STEPS.length
    ).map(el => ({ id: id(el), level: level(el), rarity: rarity(el), strength: worn.get(id(el)) }));
    pieces.sort((a, b) => worthOf(b) - worthOf(a));
    for (const piece of pieces) {
      const card = byId('#panel .fg-list', 'fgSel', piece.id);
      if (!ready(card) || !$('em', card) || level(card) !== piece.level) continue;
      click(card);
      await wait(380);
      const pane = $('#panel .fg-side .fg-item');
      if (!pane || rarity(pane) !== piece.rarity || modal() ||
          !byId('#panel .fg-list', 'fgSel', piece.id)?.matches('.on')) continue;
      const button = $('[data-act="fgRefine"]', pane);
      const cost = all('.fg-cost > span > b', pane).map(el => Math.ceil(amount(text(el), true)));
      if (!ready(button) || text(button) !== 'Refinar para +' + (piece.level + 1) ||
          !(parseInt(valueOf('.fg-p b', pane), 10) >= (piece.level < 3 ? 100 : 50)) ||
          !(cost[0] > 0 && cost[0] <= frags() && cost[1] > 0 && gold() - cost[1] >= j.budget.keep)) continue;
      const name = valueOf('h3', pane);
      report('Refino · ' + valueOf('.fg-p b', pane), name + ' → +' + (piece.level + 1));
      click(button);
      // Acima do +3 a falha tira um nível, e a próxima tentativa ganha chance.
      const now = await until(() => {
        const updated = byId('#panel .fg-list', 'fgSel', piece.id);
        return updated && level(updated) !== piece.level && !$('.fu-stage.rf') && '+' + level(updated);
      }, 25000);
      if (!now) defer('Refino sem confirmação na tela. Releio a Forja em 10 min.', 600000, true);
      j.refines++;
      progress();
      note(name + (now === '+' + (piece.level + 1) ? ' refinado para ' : ': o refino falhou e voltou para ') + now + '.');
      await wait(650);
      // Ainda há saldo: continua logo na próxima brecha da fila.
      return 20000;
    }
    return 1800000;
  }

  function advice() {
    const kind = $('#panel .ag-count') ? 'hero' : 'item';
    const free = capacity(kind);
    if (free !== null) {
      const rows = kind === 'hero' ? all('#panel .ag-grid .agc').filter(c => heroSafe(c)) : all('#panel .icard').filter(c => itemSafe(c));
      return 'Espaços livres em ' + label(kind) + ': ' + free + '. Comuns visíveis para avaliar: ' + rows.length +
        (free < 2 ? '. Antes de abrir, confira as duplicatas e as peças de conjunto.' : '. Há espaço para a próxima abertura.');
    }
    if ($('#panel .colsec')) {
      const counts = all('#panel .col-sum b').map(text);
      const missing = all('#panel .col-c.no .col-n b').map(text);
      const extra = all('#panel .col-own:not(.no)').reduce((sum, el) =>
        sum + Number(text(el).match(/·\s*(\d+)$/)?.[1] || 1) - 1, 0);
      return 'Coleção: ' + counts.join('/') + '. Cópias extras no filtro atual: ' + extra + '. ' +
        (missing.length ? 'Faltam: ' + missing.join(', ') + '.' : 'Nenhum herói faltando nesse filtro.');
    }
    if ($('#panel .fgp')) {
      if ($('#panel .fg-fuse')) {
        const n = all('#panel .fg-fuse .fg-grid .fg-ic').length;
        return 'Peças disponíveis: ' + n + '. ' + ($('#panel .fgg.full') ? 'O jogo indica aumento de raridade garantido.' :
          'Chance indicada: ' + valueOf('#panel .fg-out b') + '. Quatro peças iguais preservam o tipo.') +
          ' A fila só usa comuns excedentes.';
      }
      if ($('#panel [data-act="fgExtract"]')) return 'Extrair destrói a peça. O Sentinela mantém essa ação manual.';
      if ($('#panel .fg-cost .fg-p')) return 'Chance de refino: ' + valueOf('#panel .fg-cost .fg-p b') +
        '. O automático usa arma, peitoral, calça ou bota de raridade Lendária ou melhor, equipada na equipe, até +6, começando por quem tem mais Poder.';
      const near = all('#panel .fg-set h4').filter(h => /^(1|3|5)\/6$/.test(valueOf('small', h)))
        .map(h => h.firstChild.textContent.trim());
      if (near.length) return 'Falta uma peça para o próximo bônus destes conjuntos: ' + near.join(', ') + '.';
      return 'Para liberar espaço, o Sentinela verifica primeiro os conjuntos e as cópias da Coleção.';
    }
    return '';
  }
  return { makeSpace, refine, budget, amount, advice, confirmOne };
}
// Builds, pets, presentes, masmorras e Torre. Só interage pela interface.
// Cada rotina devolve em quantos milissegundos quer ser chamada de novo.
function createActivities({ $, all, text, ready, click, wait, until, go, modal, active, report, note, defer,
  progress, visible, amount, log }) {
  const MIN = 60000, HOUR = 60 * MIN;
  const valueOf = (selector, root) => text($(selector, root));
  const badge = tab => $('#tabs .nv[data-tab="' + tab + '"] .tb');
  const power = () => amount(valueOf('#partyBar #pbPow'));
  // O dia do jogo vira à meia-noite de Brasília.
  const brt = options => new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', ...options }).format(new Date());
  const day = () => brt({ day: '2-digit', month: '2-digit' });

  // docs/01, "Builds recomendadas": as habilidades padrão perdem até 65% de dano no
  // mapa. Com a build ativa, "Equipar melhores" também passa a respeitar o conjunto.
  async function builds(j) {
    await go('jogar');
    const party = all('#partyBar .pcard[data-act="hero"]').map(el => el.dataset.id).filter(Boolean);
    let applied = 0;
    for (const key of party.filter(k => !j.built.has(k))) {
      const card = $('#partyBar .pcard[data-act="hero"][data-id="' + key + '"]');
      if (!ready(card)) continue;
      report('Builds', 'Conferindo as habilidades da equipe.');
      click(card);
      const sheet = await until(() => $('.hm2', modal()), 4000);
      if (!sheet) defer('A ficha do herói não abriu.', 10 * MIN);
      await wait(350);
      const map = $('.rb-map', modal());
      // Outra build ativa foi escolha do jogador. Não troca.
      const chosen = $('.rb-c.on', modal());
      const button = $('[data-act="bldUse"][data-k="map"][data-id="' + key + '"]', map);
      if (map && !chosen && ready(button)) {
        click(button);
        if (!await until(() => $('.rb-map.on', modal()), 4000)) defer('Build sem confirmação na ficha.', 10 * MIN);
        applied++;
      }
      j.built.add(key);
      const close = $('.mclose[data-act="closeModal"]', modal());
      if (ready(close)) click(close);
      await wait(350);
    }
    if (applied) {
      // Itens e pets são escolhidos pela build ativa.
      j.rewards.add('item');
      j.petsAt = null;
      j.due.pets = Date.now();
      progress();
      note('Build de Mapa aplicada em ' + applied + (applied === 1 ? ' herói.' : ' heróis.'));
    }
    return 6 * HOUR;
  }

  // Espera o pet aparecer e fecha a animação, sem abrir outro ovo.
  async function closeEgg() {
    const end = Date.now() + 35000;
    let born = false;
    while (Date.now() < end) {
      const stage = $('.fu-stage.ph:not(.out)');
      if (!stage) {
        if (born) return true;
        await wait(300);
        continue;
      }
      const close = all('.ph-again', stage).find(el => /^Fechar$/i.test(text(el)));
      const prompt = /^toque para continuar$/i.test(valueOf('.ph-tip', stage));
      if ($('.fu-cap .fu-cn', stage)) born = true;
      if (!born || (!close && !prompt)) { await wait(350); continue; }
      await wait(1200);
      if (stage.isConnected && !stage.matches('.out')) click(close || stage);
      await wait(600);
    }
    return false;
  }

  // docs/08: o Ovo Raro é a fonte real de pets fortes e choca em 12 h. Incubadora
  // vazia é tempo perdido. Nunca usa acelerador nem compra incubadora.
  async function pets(j) {
    await go('pets');
    if (!await until(() => $('#panel .pt-inc'), 6000)) return 10 * MIN;
    let born = 0, placed = 0;
    while (visible() && born < 10) {
      const hatch = $('#panel .pt-inc.ok [data-act="ptHatch"]');
      if (!ready(hatch)) break;
      report('Pets', 'Abrindo um Ovo Raro pronto.');
      click(hatch);
      if (!await closeEgg()) defer('Ovo Raro sem confirmação. Confiro de novo em 10 min.', 10 * MIN, true);
      born++;
      progress();
      await wait(700);
    }
    const busy = () => all('#panel .pt-inc:not(.empty)').length;
    while (placed < 10) {
      const slot = $('#panel .pt-inc.empty [data-act="ptInc"]');
      if (!ready(slot)) break;
      const before = busy();
      report('Pets', 'Colocando um Ovo Raro na incubadora.');
      click(slot);
      if (!await until(() => busy() > before, 15000)) defer('Incubadora sem confirmação. Confiro em 10 min.', 10 * MIN, true);
      placed++;
      progress();
      await wait(500);
    }
    if (placed) note(placed + (placed === 1 ? ' Ovo Raro na incubadora.' : ' Ovos Raros nas incubadoras.') + ' Prontos em 12 h.');
    if (born) note(born + (born === 1 ? ' Ovo Raro aberto.' : ' Ovos Raros abertos.'));
    // Primeira visita da sessão ou pet novo desde a última.
    const hatched = j.totals.ovo || 0;
    if (born || j.petsAt !== hatched) {
      // "Equipar os melhores" ignora o pet de quem só luta na Torre. Solta antes.
      for (const h of j.towerOnly || []) {
        const card = all('#panel .pt-card').find(el => $('.pt-eq.r' + h.rank, el)?.title === 'Equipado em ' + h.name);
        const take = $('[data-act="ptUneq"]', card || null);
        if (ready(take)) { click(take); await wait(400); }
      }
      const best = $('#panel [data-act="ptBest"]');
      if (ready(best)) { click(best); await wait(700); }
      j.petsAt = hatched;
    }
    return 30 * MIN;
  }

  // Só recompensas gratuitas: presentes da Loja, passe e renda diária da Torre.
  async function gifts(j) {
    let got = 0;
    if ($('#tabs .nv[data-tab="loja"] .frg-tb')) {
      await go('loja');
      const next = () => all('#panel [data-act="frgGet"]').find(ready);
      if (!await until(next, 3000)) {
        const free = $('#panel [data-act="shTab"][data-k="free"]');
        if (ready(free)) { click(free); await wait(500); }
      }
      for (let i = 0; i < 3; i++) {
        const button = next();
        if (!button) break;
        const same = '#panel [data-act="frgGet"][data-k="' + button.dataset.k + '"]';
        report('Presentes', 'Pegando um presente grátis da Loja.');
        click(button);
        if (!await until(() => !$(same), 20000)) defer('Presente da Loja sem confirmação. Tento em 1 h.', HOUR);
        got++;
        await wait(900);
      }
    }
    if (Number(text(badge('passe'))) > 0) {
      await go('passe');
      const claim = await until(() => $('#panel [data-act="bpClaimAll"]') || $('#panel [data-act="bpClaim"]'), 3000);
      if (ready(claim)) {
        report('Passe', 'Pegando os prêmios liberados.');
        click(claim);
        got++;
        await wait(2500);
      }
    }
    if (j.incomeDay !== day() && ready($('#tabs .nv[data-tab="torre"]'))) {
      await go('torre');
      await until(() => $('#panel [data-act="twDaily"]'), 5000);
      const income = $('#panel [data-act="twDaily"]');
      if (ready(income)) {
        click(income);
        if (await until(() => /coletado hoje/i.test(valueOf('#panel [data-act="twDaily"]')), 12000)) got++;
      }
      // A renda não acumula. Sem andar vencido, confere de novo na próxima hora.
      if (/coletado hoje/i.test(valueOf('#panel [data-act="twDaily"]'))) j.incomeDay = day();
    }
    const hour = Number(brt({ hour: '2-digit', hourCycle: 'h23' }));
    if ((hour === 19 || hour === 20) && j.hydraDay !== day() && $('#tabs .nv[data-tab="worldboss"]')) {
      j.hydraDay = day();
      note('Hidra: inscrição aberta até as 21h. Escolha um herói na aba Chefão, de preferência curandeiro.');
    }
    if (got) { progress(); note('Recompensas grátis coletadas: ' + got + '.'); }
    return hour === 18 ? 30 * MIN : HOUR;
  }

  // Perder não gasta entrada na masmorra nem na Torre (docs/04 e 06). Vale tentar um
  // pouco abaixo do recomendado e só repetir a derrota quando a equipe crescer.
  const REACH = 0.75;
  function odds(root) {
    const target = amount(valueOf('b', root));
    const ours = amount(valueOf('small', root).split(':').pop());
    return ours > 0 && target > 0 ? { target, ours } : null;
  }
  const worthTrying = (j, key, o) => o.ours >= o.target * REACH && !(o.ours < j.lost.get(key) * 1.05);

  function dungeonChoice(j) {
    const choices = [];
    for (const card of all('#panel .dgrid .dcard.dk')) {
      const button = $('button[data-act="dungeon"]', card);
      const o = odds($('.dpow', card));
      const free = !!$('.dk-free', card);
      if (!ready(button) || !o || button.dataset.confirm || !/^\d+$/.test(button.dataset.i) ||
          !/^(?:Entrar(?: \(grátis\))?|Repetir)$/i.test(text(button))) continue;
      if (!free && !/^[1-9]\d* de \d+ entradas hoje/i.test(valueOf('#panel .pxpill.ok'))) continue;
      const name = [valueOf('.dk-n span', card), valueOf('.dlv', card)].filter(Boolean).join(' · ');
      const key = 'dungeon:' + button.dataset.i + ':' + o.target;
      if (worthTrying(j, key, o)) choices.push({ button, free, name, key, ...o });
    }
    // Grátis primeiro. Nas cotas do dia, o nível mais alto dá mais baús por entrada.
    return choices.sort((a, b) => Number(b.free) - Number(a.free) ||
      (a.free ? a.target - b.target : b.target - a.target))[0];
  }
  // A Torre guarda equipe e build próprias, copiadas do mapa na primeira visita. Depois de uma troca
  // no mapa, o herói antigo segue nela sem os itens que passou. A build dela aceita qualquer item.
  async function towerTeam() {
    const act = (name, key) => $('#panel .tw-bd [data-act="' + name + '"][data-id="' + key + '"]');
    const party = all('#partyBar .pcard').map(el => el.dataset.id).filter(Boolean);
    const own = all('#panel .tw-bd [data-act="twOut"]').map(el => el.dataset.id);
    const old = own.filter(key => !party.includes(key));
    if (!party.length || !own.length || (!old.length && own.length >= party.length)) return;
    for (const key of old) {
      // Quem ainda tem algum item na Torre fica como está.
      if ($('#panel .tw-bd[data-pid="' + key + '"] .tw-sl:not(.empty)') || !ready(act('twBest', key))) continue;
      click(act('twBest', key));
      await wait(400);
    }
    if (!(power() > amount(valueOf('#panel .tw-main .tw-pow small').split(':').pop()))) return;
    // Sem ninguém, ela copia de novo a equipe do mapa.
    for (const key of own) { click(act('twOut', key)); await wait(400); }
    note('Torre: agora com a mesma equipe do mapa.');
  }
  function towerChoice(j) {
    // O botão fica em uma barra fora de .tw-main.
    const button = $('#panel button[data-act="twGo"]');
    const auto = $('#panel input[data-act="twAuto"]');
    const o = odds($('#panel .tw-main .tw-pow'));
    if (!ready(button) || button.dataset.confirm || !auto || auto.checked || !o ||
        !/^(Livres|[1-9]\d*\/\d+)$/.test(valueOf('#panel .tw-ent > b')) ||
        !/^Enfrentar o Andar \d+$/i.test(text(button))) return null;
    const key = 'tower:' + text(button);
    return worthTrying(j, key, o) ? { button, name: text(button), key, ...o } : null;
  }

  async function adventure(j, kind) {
    const tower = kind === 'tower';
    const name = tower ? 'Torre' : 'Masmorras';
    report(name, 'Verificando poder e entradas.');
    await go(tower ? 'torre' : 'masmorras');
    await until(() => $(tower ? '#panel .tw-main' : '#panel .dgrid'), 4500);
    await wait(800);
    if (active() || modal()) return MIN;
    if (tower) await towerTeam();
    const choice = tower ? towerChoice(j) : dungeonChoice(j);
    if (!choice) {
      if (tower && $('#panel [data-act="twAuto"]:checked') && !j.autoTowerTip) {
        j.autoTowerTip = true;
        note('Torre: modo automático do jogo já marcado. Não iniciei outra sequência.');
      }
      return 10 * MIN;
    }
    report(name, choice.name + (choice.ours >= choice.target ? ' · poder suficiente' : ' · perto do recomendado, perder não gasta entrada'));
    const index = choice.button.dataset.i;
    j.fight = { kind, name, index, before: progressOf(kind, index), at: Date.now(), target: choice.target, level: choice.name, key: choice.key, ours: choice.ours, seen: false,
      startBy: Date.now() + 45000, deadline: Date.now() + 200000 };
    click(choice.button);
    await wait(500);
    return 5 * MIN;
  }

  function finish(j, win, line) {
    const f = j.fight;
    j.fight = null;
    log.add('fight', { name: f.name, level: f.level, win, ours: f.ours, target: f.target, ms: Date.now() - f.at });
    if (win) {
      // Os baús abrem durante a próxima luta, então ela pode começar logo.
      j.due[f.kind] = Date.now() + 4000;
      j.wins++;
      progress();
    } else {
      j.lost.set(f.key, f.ours);
      j.due[f.kind] = Date.now() + (f.kind === 'dungeon' ? 20000 : 10 * MIN);
    }
    note(f.name + ' · ' + line);
  }

  const outcomeBox = f => f.kind === 'tower' ? $('#modal:not(.hidden) .tw-res') :
    $('#modal:not(.hidden) .dch.big')?.closest('#modal');
  // Guarda o resultado assim que ele aparece: a janela de um baú pode cobri-lo.
  function observe(j) {
    const f = j.fight, box = outcomeBox(f);
    if (active()) f.seen = true;
    if (box && !f.outcome) {
      f.outcome = { win: f.kind === 'tower' ? box.classList.contains('win') : /nível \d+ concluído/i.test(valueOf('h2', box)) };
    }
    return box;
  }
  // Sem janela de resultado, o próprio painel diz se o andar ou o nível avançou.
  async function advanced(f) {
    await go(f.kind === 'tower' ? 'torre' : 'masmorras');
    await until(() => $(f.kind === 'tower' ? '#panel button[data-act="twGo"]' : '#panel .dgrid'), 5000);
    await wait(600);
    const now = progressOf(f.kind, f.index);
    return now !== '' && now !== f.before;
  }
  function progressOf(kind, index) {
    if (kind === 'tower') return text($('#panel button[data-act="twGo"]')).match(/Andar (\d+)/i)?.[1] || '';
    const card = $('#panel button[data-act="dungeon"][data-i="' + index + '"]')?.closest('.dcard');
    return card ? [valueOf('.dlv', card), !!$('.dk-free', card), valueOf('#panel .pxpill')].join() : '';
  }

  async function watchFight(j) {
    const f = j.fight, box = observe(j);
    if (box) {
      const close = all('button[data-act="closeModal"]', box).pop();
      if (!ready(close) || (f.kind === 'tower' && !box.matches('.win,.lose'))) return wait(400);
      click(close);
      await wait(500);
    } else if (!f.outcome) {
      if (modal()) {
        report(f.name, 'Aguardo o fechamento do aviso.');
        return wait(650);
      }
      if (!f.seen && Date.now() > f.startBy) {
        j.fight = null;
        j.due[f.kind] = Date.now() + 10 * MIN;
        note(f.name + ' · a luta não começou. Tento de novo em 10 min.');
        return;
      }
      if (f.seen && !active()) f.ended ??= Date.now();
      if (!(f.ended && Date.now() - f.ended > 3000) && Date.now() < f.deadline) return wait(400);
      f.outcome = { win: await advanced(f) };
    }
    const { win } = f.outcome;
    finish(j, win, win ? 'vitória.' : 'derrota. Volto a este nível quando o poder subir 5%.');
  }

  // Aviso aberto sem ninguém por perto trava a noite toda. Pega o prêmio de login e
  // fecha avisos simples após dois minutos sem toque. O resultado de uma luta que a sessão
  // não começou só informa, então espera 15 segundos. Nunca confirma nada.
  function dismiss(j, lastTouch) {
    const box = modal();
    const patience = box && j.options.gifts && $('.lgn', box) ? 10000 :
      box && $('.tw-res.win,.tw-res.lose,.dch.big', box) ? 15000 : 2 * MIN;
    if (!box || Date.now() - Math.max(lastTouch, j.pausedAt || 0) < patience) return;
    if ($('canvas,input,textarea,select', box) || $('#modalBox', box)?.matches('.m-pvp')) return;
    const login = $('[data-act="lgnGet"]', box);
    const button = j.options.gifts && ready(login) ? login : $('[data-act="closeModal"]', box);
    if (!ready(button)) return;
    j.pausedAt = Date.now();
    button.click();
    note(button === login ? 'Prêmio de login coletado.' : 'Fechei um aviso do jogo que ficou aberto.');
  }

  return { builds, pets, gifts, adventure, observe, watchFight, dismiss };
}
// O que faz a conta crescer: quem luta, com que itens e pets, em qual fase e com que bônus.
// Só interage pela interface. As constantes foram medidas com as fórmulas e o simulador de
// fases do próprio jogo (docs/10, "Crescer mais rápido").
function createGrowth({ $, all, text, ready, click, wait, until, go, modal, report, note, defer, progress, log, account, amount, confirmOne }) {
  const MIN = 60000, HOUR = 60 * MIN;
  const valueOf = (selector, root) => text($(selector, root));
  const power = () => amount(valueOf('#partyBar #pbPow'));
  const sum = list => list.reduce((a, b) => a + b, 0);

  // Raridade maior multiplica o herói, mas também encarece cada nível. Com a mesma EXP, do Raro ao
  // Mítico dá quase empate, e quem decide é o potencial. CEILING é o maior atributo base da raridade.
  const RARITY = ['Comum', 'Incomum', 'Raro', 'Épico', 'Lendário', 'Mítico', 'Supremo', 'Celestial', 'Divino'];
  const CEILING = [60, 70, 80, 90, 100, 100, 100, 120, 150];
  const EDGE = [1.1, 1.05, 1.03, 1, 0.95, 0.9, 1.2, 1.5, 1.7];
  const future = h => EDGE[h.rank] * (CEILING[h.rank] * h.potential / 100 + 30);
  // Vantagem mínima para entrar: 15% vindo do nível 1, porque leva dias para alcançar o titular, e menos
  // quanto mais perto do Poder dele. Em 633 trocas sorteadas, exigir menos ou mais rendeu menos.
  // Trocar a função mexe na equipe toda e pede mais 25%.
  const needed = (hero, out) => (hero.role === out.role ? 1 : 1.25) *
    (hero.power > out.power * 1.05 ? 1 : 1.03 + 0.12 * Math.max(0, 1 - hero.power / out.power));
  // Troca aos poucos: a equipe fica com ao menos 60% do Poder e carrega os novatos em fases altas.
  const CARRY = 0.6;
  const BASIC = ['Tanque', 'DPS', 'Curandeiro'];
  const covered = (party, role) => party.some(m => m.role === role);
  const rankOf = el => Number(el.className.match(/\br(\d)\b/)?.[1]);
  const label = h => h.name + ' ' + RARITY[h.rank] + ' (potencial ' + h.potential + ')';
  const slots = () => all('#partyBar .pcard');
  const ids = list => list.map(h => h.id).sort().join();
  const card = key => $('#panel .ag-grid .agc[data-act="agSel"][data-id="' + key + '"]');

  function lineup() {
    return slots().map((el, slot) => {
      const [name, , role] = el.title.split(' · ');
      const find = pattern => el.title.match(pattern)?.[1] || '';
      return { slot, id: el.dataset.id, rank: rankOf(el), name, role, potential: Number(find(/Potencial (\d+)/)),
        power: amount(find(/Poder (\d[\d,]*[KMBT]?)/)) };
    }).filter(h => h.id);
  }
  function bench() {
    return all('#panel .ag-grid .agc[data-act="agSel"]').filter(el => !/expedi/i.test($('.hu-tags', el)?.title))
      .map(el => ({ id: el.dataset.id, rank: rankOf(el), name: valueOf('.nm', el), role: $('.lvr', el)?.title,
        potential: Number(valueOf('.agc-pot', el)), power: amount(valueOf('.agc-pw', el)) }));
  }

  // A equipe não repete personagem e mantém ao menos um de cada função básica.
  function nextMove(j, party, reserve) {
    const strongest = m => Math.max(m.power, ...reserve.filter(h => h.role === m.role && h.power > 0).map(h => h.power));
    const full = sum(party.map(strongest)), now = sum(party.map(m => m.power));
    const lacking = h => BASIC.includes(h.role) && !covered(party, h.role);
    const fresh = reserve.filter(h => !party.some(m => m.name === h.name))
      .sort((a, b) => lacking(b) - lacking(a) || b.rank - a.rank || future(b) - future(a));
    if (party.length < 5 && fresh.length) return { hero: fresh[0] };
    let best = null;
    for (const out of party.filter(m => !j.chosen.has(m.id))) {
      const others = party.filter(m => m !== out);
      for (const hero of reserve) {
        if (others.some(m => m.name === hero.name) || (BASIC.includes(out.role) && !covered([...others, hero], out.role))) continue;
        // Raridade menor nunca entra no lugar de uma maior.
        const gain = future(hero) / future(out);
        const better = hero.rank >= out.rank && gain >= needed(hero, out) && now - out.power + hero.power >= full * CARRY;
        if (!lacking(hero) && !better) continue;
        // Primeiro a função que falta, depois as trocas dentro da mesma função.
        const order = gain + (lacking(hero) ? 200 : hero.role === out.role ? 100 : 0);
        if (!(best?.order >= order)) best = { hero, out, order };
      }
    }
    return best;
  }

  // Vaga livre e cópia do mesmo personagem entram direto. Nos outros casos o jogo pergunta quem sai.
  async function enlist(hero, out) {
    const inside = () => $('#panel .ag-team [data-id="' + hero.id + '"]');
    const place = () => $('[data-act="partySwap"][data-id="' + hero.id + '"][data-slot="' + out?.slot + '"]', modal() || null);
    click(card(hero.id));
    click(await until(() => $('#panel .ag-detail [data-act="agEquip"][data-id="' + hero.id + '"]'), 3000));
    await until(() => inside() || place(), 3000);
    if (!inside()) click(place());
    const entered = await until(inside, 3000);
    await wait(350);
    // "Passar os itens?": sim. Se o antigo ainda estiver na Torre, "Equipar melhores" não os alcança.
    const give = $('[data-act="eqPass"]', modal() || null);
    if (ready(give)) { click(give); await wait(500); }
    const sheet = $('.mclose[data-act="closeModal"]', modal() || null);
    if (ready(sheet)) { click(sheet); await wait(350); }
    if (!entered) defer('A troca de ' + hero.name + ' não apareceu na tela. Confiro de novo em 10 min.', 10 * MIN, true);
  }

  // "Montar melhor equipe" refaz tudo pelo Poder de agora e tira quem ainda está subindo de nível,
  // inclusive quem o jogador escolheu. Por isso cada troca é feita e explicada uma a uma.
  async function team(j) {
    await go('jogar');
    if (slots().length !== 5) return 10 * MIN;
    let party = lineup();
    await go('agentes');
    if (!await until(() => $('#panel .ag-team'), 5000)) return 10 * MIN;
    await wait(300);
    let reserve = bench(), moves = 0, move;
    j.teamAt = Date.now();
    while (moves < 5 && (move = nextMove(j, party, reserve))) {
      const { hero, out } = move;
      const line = label(hero) + (out ? ' no lugar de ' + label(out) : ' na vaga livre') + '.';
      report('Equipe', line);
      await enlist(hero, out);
      const slot = out ? out.slot : [0, 1, 2, 3, 4].find(i => !party.some(m => m.slot === i));
      party = [...party.filter(m => m !== out), { ...hero, slot }];
      reserve = [...reserve.filter(h => h !== hero), ...(out ? [out] : [])];
      j.lineup = ids(party);
      moves++;
      progress();
      changed(j);
      note('Entrou ' + line + (hero.power < out?.power ? ' O Poder cai até ele subir de nível.' : ''));
    }
    if (!moves) explain(j, party, reserve);
    if (j.options.tower && j.options.gear) await release(j);
    if (moves) await passPets(j);
    return HOUR;
  }
  // Herói novo entra com habilidades padrão. Itens e pets são redistribuídos entre os cinco, antes
  // das outras atividades.
  function changed(j) {
    j.rewards.add('item');
    j.petsAt = null;
    j.due.builds = j.due.pets = 0;
  }
  // Troca feita pelo jogador: a escolha dele fica até o fim da sessão, e o resto se ajusta a ela.
  function watch(j) {
    const party = slots().map(el => el.dataset.id).filter(Boolean), now = party.sort().join();
    if (!now || now === j.lineup) return;
    if (j.lineup) {
      const before = j.lineup.split(',');
      for (const key of party) if (!before.includes(key)) j.chosen.add(key);
      changed(j);
      j.due.team = Math.min(j.due.team, Date.now() + 5000);
    }
    j.lineup = now;
  }
  // Diz por que um herói mais raro ficou na reserva, uma vez por sessão.
  function explain(j, party, reserve) {
    const kept = party.flatMap(out => reserve.filter(h => h.role === out.role && h.rank > out.rank &&
      !party.some(m => m !== out && m.name === h.name)).map(hero => ({ hero, out, gain: future(hero) / future(out) })))
      .filter(k => k.gain < needed(k.hero, k.out)).sort((a, b) => b.hero.rank - a.hero.rank || b.gain - a.gain)[0];
    if (!kept || j.kept === kept.hero.id) return;
    j.kept = kept.hero.id;
    note('Mantive ' + label(kept.out) + '. ' + label(kept.hero) + ', da reserva, ' +
      (kept.gain < 1 ? 'renderia menos.' : 'não rende o bastante para recomeçar do nível baixo.'));
  }

  // "Equipar melhores" não tira nada de quem está em outra equipe, e a da Torre nasce como cópia da
  // do mapa: o herói que saiu continua nela com itens e pet. A Torre tem build própria e aceita
  // qualquer item, então eles só fazem falta no mapa. Item fixado é escolha do jogador.
  async function release(j) {
    j.towerOnly = all('#panel .ag-grid .agc[data-act="agSel"]').filter(el => $('.hu-tags', el)?.title === 'Torre do Infinito')
      .map(el => ({ id: el.dataset.id, name: valueOf('.nm', el), rank: rankOf(el) }));
    const freed = [];
    for (const h of j.towerOnly) {
      const strip = () => $('#panel .ag-detail [data-act="unequipAll"][data-id="' + h.id + '"]');
      click(card(h.id));
      await until(strip, 3000);
      if (!ready(strip()) || $('#panel .ag-detail .pin-t.on')) continue;
      click(strip());
      await wait(420);
      if (strip()?.dataset.armed !== '1') continue;
      click(strip());
      if (await until(() => strip()?.disabled, 3000)) freed.push(h.name + ' ' + RARITY[h.rank]);
    }
    if (!freed.length) return;
    progress();
    changed(j);
    note('Itens de ' + freed.join(' e ') + ', que só a Torre usava, liberados para a equipe do mapa.');
  }

  // O pet fica com quem saiu da equipe. O jogo oferece "Passar" por 5 minutos e depois desiste.
  const petOffer = () => $('#partyBar [data-act="ptPass"]');
  async function passPets(j) {
    await go('jogar');
    await wait(300);
    let passed = 0;
    for (; passed < 5 && ready(petOffer()); passed++) {
      report('Pets', 'Passando o pet para o herói que entrou.');
      click(petOffer());
      await wait(450);
    }
    // Oferta que não sai da tela espera um pouco antes de outra tentativa.
    if (petOffer()) j.passAt = Date.now() + 30000;
    if (!passed) return;
    progress();
    changed(j);
    note(passed === 1 ? 'Pet passado para o herói que entrou na equipe.' : passed + ' pets passados para os heróis que entraram na equipe.');
  }
  // Um herói recém-chegado tão raro quanto o menos raro da equipe merece uma conferida.
  function arrived(j, reward) {
    if (reward && rankOf(reward) < Math.min(...slots().map(rankOf))) return;
    j.due.team = Math.min(j.due.team, Math.max(Date.now(), (j.teamAt || 0) + 5 * MIN));
  }

  // Bater na fronteira rende metade da EXP. O melhor é repetir o chefe mais avançado que pede até 80% do
  // Poder: 40 vezes a EXP de um monstro, baús raros, fragmentos e Ovos Raros. Pedindo mais que isso, uma
  // equipe com novatos perde, e sem "Avançar sozinho" o jogo repete a mesma derrota sem parar.
  const FIT = 0.8, STRETCH = 1.2;
  // As equipes costumam vencer a fronteira com uns 60% do Poder pedido. Abaixo de 50%, nem vale tentar.
  const REACH = 0.6, HOPELESS = 0.5;
  const STUCK = 8 * MIN, GROWTH = 1.05, RETRY = 3 * HOUR, TRIAL = 4 * MIN;
  let wall = null;
  const loaded = chrome.storage.local.get('farm').then(saved => { wall = saved.farm || null; });
  function setWall(value) {
    wall = value;
    chrome.storage.local.set({ farm: value });
  }
  const autoBox = () => $('#panel input[data-chg="auto"]');
  const repeating = () => !!wall && autoBox()?.checked === false;
  const worldName = world => 'Mundo ' + (world % 20 + 1);
  async function setAuto(on) {
    const box = autoBox();
    if (box.checked === on) return;
    click(box.closest('label') || box);
    await wait(400);
    if (autoBox()?.checked !== on) defer('Não consegui mudar "Avançar sozinho".', 10 * MIN);
  }
  // Mundos contados desde o início: 20 por dificuldade.
  async function bossOf(world) {
    const tier = $('#panel .m2-dt[data-v="' + Math.floor(world / 20) + '"]');
    if (tier && !tier.matches('.on')) { click(tier); await wait(450); }
    const isle = $('#panel [data-act="mapWorld"][data-v="' + world % 20 + '"]');
    if (!ready(isle)) return null;
    if (!isle.matches('.on')) { click(isle); await wait(450); }
    return $('#panel .m2-node.boss.done[data-s="' + (world * 10 + 9) + '"]');
  }
  async function bestBoss(front, strength) {
    const tier = Number(all('#panel .m2-dt:not(.locked)').pop()?.dataset.v || 0);
    const top = tier * 20 + Number(front.match(/^M(\d+)/)[1]) - 1;
    // Chefe que já derrotou esta equipe só volta a ser opção com 10% mais Poder.
    const limit = wall?.limit && strength < wall.limit.power * 1.1 ? wall.limit.world : top;
    let harder = null;
    for (let world = Math.min(top, limit) - 1; world >= Math.max(0, top - 9); world--) {
      const boss = await bossOf(world);
      const need = ready(boss) ? amount(valueOf('small', boss)) : NaN;
      // Chefe fácil demais não dá baú. Um pouco acima do ideal compensa, e as derrotas são conferidas.
      if (need <= strength * FIT) return $('.m2-bc:not(.off)', boss) || harder === null ? world : harder;
      if (need <= strength * STRETCH) harder = world;
    }
    return harder;
  }
  // O próprio jogo conta vitórias e derrotas de cada fase: Relatório > Rendimento por fase.
  async function tally() {
    const open = $('[data-act="repOpen"]');
    if (!ready(open)) return null;
    click(open);
    const view = await until(() => $('[data-act="repView"][data-v="1"]', modal() || null), 4000);
    if (view && !view.matches('.on')) { click(view); await wait(400); }
    const line = valueOf('.rd-r.on .rd-h small', modal() || null);
    const count = word => Number(line.match(new RegExp('(\\d+) ' + word))?.[1] || 0);
    const close = $('.mclose[data-act="closeModal"]', modal() || null);
    if (ready(close)) { click(close); await wait(300); }
    return view && { wins: count('vitória'), losses: count('derrota') };
  }
  async function settle(j, front, strength, need) {
    const world = await bestBoss(front, strength);
    if (world === null) {
      await setAuto(true);
      j.front = { text: front, since: Date.now() };
      note('Campanha travada em ' + front + ', sem um chefe ao alcance para repetir. Sigo tentando avançar.');
      return HOUR;
    }
    const known = wall?.front === front ? wall : null, again = repeating() && known;
    const next = { front, need, limit: wall?.limit, at: strength, world, since: again ? known.since : Date.now(),
      power: again ? known.power : Math.max(strength, known?.power || 0) };
    if (again && known.world === world) { setWall(next); return 5 * MIN; }
    const before = valueOf('.xpm b');
    await setAuto(false);
    const target = await bossOf(world);
    if (!ready(target)) { await setAuto(true); return 10 * MIN; }
    click(target);
    setWall(next);
    j.due.boosts = Date.now();
    note('Campanha travada em ' + front + '. Repetindo o chefe do ' + worldName(world) + ', que dá mais EXP, baús e fragmentos.');
    await wait(900);
    j.trial = { world, before, since: Date.now(), ...await tally() };
    return TRIAL;
  }
  async function farm(j) {
    await loaded;
    await go('jogar');
    const front = valueOf('#panel [data-act="goFront"] b');
    const strength = power();
    if (!autoBox() || !/^M\d+-F\d+/.test(front) || !(strength > 0)) return 10 * MIN;
    const auto = autoBox().checked, first = !j.front;
    // Avanço desligado pelo jogador: a fase é escolha dele.
    if (!auto && !wall) return 10 * MIN;
    const known = wall?.front === front ? wall : null;
    const need = amount(valueOf('#panel .m2-node.front small')) || known?.need || 0;
    const chance = strength >= need * HOPELESS;
    const ripe = !known || strength >= Math.max(known.power * GROWTH, need * REACH) || (chance && Date.now() - known.since >= RETRY);
    if (auto) {
      if (j.front?.text !== front) j.front = { text: front, since: Date.now() };
      // Fronteira fora de alcance, ou que venceu esta equipe há pouco, não precisa de outra espera.
      if (chance && Date.now() - j.front.since < STUCK && !(first && !ripe)) return 2 * MIN;
      return settle(j, front, strength, need);
    }
    if (ripe) {
      await setAuto(true);
      const advance = $('#panel [data-act="goFront"]');
      if (ready(advance)) click(advance);
      setWall({ front, need, limit: wall.limit, power: known?.power || 0, since: Date.now() });
      j.front = { text: front, since: Date.now() };
      note('Campanha: de volta à fronteira ' + front + ' para tentar avançar.');
      return 5 * MIN;
    }
    j.front ||= { text: front, since: Date.now() };
    // O melhor chefe muda junto com o Poder da equipe.
    if (!(Math.abs(strength / wall.at - 1) < 0.08) || $('#panel .m2-node.boss.here .m2-bc.off')) return settle(j, front, strength, need);
    if (j.trial?.world !== wall.world || j.trial.wins === undefined) {
      j.trial = { world: wall.world, since: Date.now(), ...await tally() };
      return TRIAL;
    }
    if (Date.now() - j.trial.since < TRIAL) return TRIAL;
    const result = await tally();
    if (!result) return 30 * MIN;
    const wins = result.wins - j.trial.wins, losses = result.losses - j.trial.losses, rate = valueOf('.xpm b');
    log.add('boss', { world: wall.world + 1, wins, losses, exp: rate, power: valueOf('#partyBar #pbPow') });
    if (losses > 1 && losses > wins * 0.1) {
      note('O chefe do ' + worldName(wall.world) + ' venceu ' + losses + ' de ' + (wins + losses) + ' lutas. Desço para um mais fácil.');
      setWall({ ...wall, limit: { world: wall.world, power: strength } });
      return settle(j, front, strength, need);
    }
    if (wins + losses < 2) return TRIAL;
    if (j.trial.before !== undefined) {
      note('Chefe do ' + worldName(wall.world) + ': ' + wins + (wins === 1 ? ' vitória, ' : ' vitórias, ') + (losses || 'nenhuma') + (losses > 1 ? ' derrotas.' : ' derrota.') +
        (amount(rate) > 0 ? ' Rende ' + rate + ' de EXP por minuto' + (amount(j.trial.before) > 0 ? ', contra ' + j.trial.before + ' antes.' : '.') : ''));
    }
    j.trial = { world: wall.world, ...result, since: Date.now() + 25 * MIN };
    return 5 * MIN;
  }

  // Boost guardado não rende. Liga uma hora por vez, para não gastar com o jogo fechado.
  const BOOSTS = { xp: 'EXP', gold: 'ouro', frag: 'fragmentos' };
  const minutes = line => sum([[/(\d+)h/, 60], [/(\d+)m/, 1], [/(\d+)s/, 1 / 60]].map(([unit, factor]) => (Number(line.match(unit)?.[1]) || 0) * factor));
  async function boosts(j) {
    await loaded;
    await go('jogar');
    const open = $('#pbBuffs [data-act="buffOpen"]');
    if (!ready(open) || !$('.bag', open)) return 30 * MIN;
    // Só os chefes repetidos dão fragmentos em quantidade.
    const wanted = Object.keys(BOOSTS).filter(key => key !== 'frag' || repeating());
    click(open);
    if (!await until(() => $('#modal:not(.hidden) .bm'), 4000)) defer('A janela de bônus não abriu.', 10 * MIN);
    await wait(300);
    const left = key => minutes(all('#modal:not(.hidden) [data-bend^="' + key + '"]').map(text).join(' '));
    const used = [];
    let next = 60;
    for (const key of wanted) {
      // O "3" é a versão mais forte do mesmo boost.
      const button = [key + '3', key].map(k => $('#modal:not(.hidden) [data-act="bagUse"][data-k="' + k + '"]')).find(ready);
      if (button && !left(key)) {
        report('Boosts', 'Ligando 1 hora de ' + BOOSTS[key] + '.');
        click(button);
        if (await until(() => left(key) > 0, 12000)) { used.push(BOOSTS[key]); progress(); }
        else next = Math.min(next, 10);
        await wait(400);
      }
      if (left(key)) next = Math.min(next, left(key));
    }
    const close = all('#modal:not(.hidden) [data-act="closeModal"]').pop();
    if (ready(close)) { click(close); await wait(300); }
    if (used.length) note('Boost de ' + used.join(', ') + ' ligado por 1 hora.');
    return next * MIN + 5000;
  }

  // O VIP dá +25% de EXP o tempo todo, mais incubadoras e soneca melhor. É o que mais rende por
  // diamante (docs/05, 8.1). Só compra sem VIP ativo, pelo preço esperado, e nunca duas vezes no prazo
  // do último, mesmo que a Loja deixe de mostrar que ele está valendo.
  const PLANS = { vip90: { price: 25, days: 90, name: 'VIP de 90 dias' }, vip: { price: 10, days: 30, name: 'VIP de 30 dias' } };
  const DAY = 24 * 60 * 60000;
  async function vip(j) {
    const { bought } = await chrome.storage.local.get('bought');
    if (bought?.account === account() && Date.now() < bought.until) return 6 * HOUR;
    await go('loja');
    // A aba "Tudo" da Loja mostra só um resumo e esconde os cartões.
    const tab = await until(() => $('#panel [data-act="shTab"][data-k="vip"]'), 6000);
    if (ready(tab) && !tab.matches('.on')) { click(tab); await wait(500); }
    const card = await until(() => all('#panel .vipc').find(el => el.getClientRects().length), 6000);
    if (!card) return HOUR;
    if (card.matches('.on')) return 6 * HOUR;
    const button = k => $('#panel [data-act="shopBuy"][data-k="' + k + '"]');
    const priced = k => ready(button(k)) && valueOf('.mk-cur.dia', button(k)) === String(PLANS[k].price);
    const key = Object.keys(PLANS).find(priced);
    if (!key) return 6 * HOUR;
    const { price, days, name } = PLANS[key];
    report('Loja', 'Comprando ' + name + ' por ' + price + ' diamantes.');
    const block = ms => chrome.storage.local.set({ bought: { account: account(), until: Date.now() + ms } });
    // Trava antes do clique que compra. Sem confirmação na tela, só tenta de novo no dia seguinte.
    await block(DAY);
    await confirmOne(button(key), () => !modal() && (button(key).dataset.armed === '1' || priced(key)));
    if (!await until(() => $('#panel .vipc.on'), 20000)) defer('Compra do VIP sem confirmação na tela. Confira a Loja.', 6 * HOUR, true);
    await block((days - 1) * DAY);
    progress();
    log.add('buy', { key, price });
    note(name + ' comprado por ' + price + ' diamantes.');
    return 6 * HOUR;
  }

  return { team, watch, arrived, petOffer, passPets, farm, boosts, vip };
}
(() => {
  'use strict';
  const $ = (selector, root = document) => root?.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const text = node => node?.textContent.trim() ?? '';
  if (!$('#app #panel') || !$('#hudTray') || $('#vi-baus')) return;

  const names = { branco: 'Branco', azul: 'Azul', dourado: 'Dourado', vermelho: 'Vermelho',
    ovo: 'Ovo Comum', dungeon: 'Masmorra' };
  const modal = () => $('#modal:not(.hidden)');
  const result = () => $('#cxg', modal());
  const playing = () => !!$('#playView:not([hidden])');
  const active = () => !!$('#stageInfo .mode-tag,#hudQuit:not([hidden])');
  const panel = () => $('#panel .chest-card .bxc-btns');
  const ready = el => !!(el?.isConnected && !el.disabled && el.getClientRects().length &&
    getComputedStyle(el).visibility !== 'hidden' && !el.closest('[hidden],[inert],[aria-disabled="true"]'));
  const nameOf = key => key === 'dungeon' ? 'Baú de masmorra (M)' : key === 'ovo' ? names[key] : 'Baú ' + names[key];
  const report = (title, line) => ui.message(title, line);
  const log = createLog();
  const note = line => {
    if (job.notice !== line) log.add('note', { line });
    job.notice = line;
    ui.note(line);
  };
  const visible = () => document.visibilityState !== 'hidden';
  let job = null, lastTouch = 0;
  const ui = createPanel({ names, version: log.version, stock, available: () => !!(playing() || panel() || result()),
    advice: () => routines.advice(), start, resume, stop, saveLog: () => { snapshot('snap'); log.download(); } });
  // Só existe no Tampermonkey (tampermonkey/adaptador.js). Na extensão, esta linha não faz nada.
  chrome.runtime.onUpdateAvailable?.addListener(({ version, url }) => ui.update(version, url));
  // Atividades com horário próprio. Rodam entre lotes, a mais atrasada primeiro.
  const TASKS = {
    team: { tab: 'agentes', first: 500, run: j => growth.team(j) },
    builds: { tab: 'jogar', first: 1000, run: j => activities.builds(j) },
    boosts: { tab: 'jogar', first: 8000, run: j => growth.boosts(j) },
    pets: { tab: 'pets', first: 15000, run: j => activities.pets(j) },
    farm: { tab: 'jogar', first: 18000, run: j => growth.farm(j) },
    dungeon: { tab: 'masmorras', first: 20000, run: j => activities.adventure(j, 'dungeon') },
    gifts: { tab: 'loja', first: 30000, run: j => activities.gifts(j) },
    tower: { tab: 'torre', first: 35000, run: j => activities.adventure(j, 'tower') },
    vip: { tab: 'loja', first: 45000, run: j => growth.vip(j) },
    refine: { tab: 'forja', first: 60000, run: j => routines.refine(j) }
  };
  const tray = key => $('#hudTray button' + (key === 'ovo' ? '[data-act="etrOpen"][data-n="1"]' :
    key === 'dungeon' ? '[data-act="trayOpenD"]' : '[data-act="trayOpen"][data-k="' + key + '"]'));
  const row = key => $('#panel .bxc-btns [data-act="openChest"][data-k="' + key + '"]')?.closest('.bxc-btns');

  function stock(key) {
    const n = tray(key)?.title.match(/:\s*(\d+)\s+para abrir/i);
    if (n) return Number(n[1]);
    if (key === 'dungeon') return all('#panel .dchest .count').reduce((s, el) => s + (Number(text(el).slice(1)) || 0), 0);
    const count = text($('.bxc-n', row(key)?.closest('.chest-card')));
    return /^x\d+$/i.test(count) ? Number(count.slice(1)) : 0;
  }

  // Retrato da conta para comparar o começo e o fim de uma sessão.
  function snapshot(kind, extra = {}) {
    if (!job) return;
    const { opened, unverified, wins, fusions, sales, refines, totals } = job;
    const time = Object.fromEntries(Object.entries(job.time).map(([k, ms]) => [k, Math.round(ms)]));
    log.add(kind, { ...extra, power: text($('#partyBar #pbPow')), gold: text($('#wallet .cur.gold')), frag: text($('#wallet .cur.frag')),
      exp: text($('.xpm b')) || undefined, front: text($('#panel [data-act="goFront"] b')) || undefined, stock: Object.fromEntries(Object.keys(names).map(k => [k, stock(k)])),
      opened, unverified, wins, fusions, sales, refines, totals: { ...totals }, time });
    job.snapAt = Date.now();
  }

  const interrupted = Symbol('interrupted');
  function pause(reason, auto = false) {
    if (!job || job.paused) return;
    job.pausedAt = Date.now();
    job.paused = true;
    job.autoResume = auto;
    job.epoch++;
    ui.paused(!auto);
    report(auto ? 'Aguardando o jogo' : 'Revisão necessária', reason);
  }
  function hold(reason) {
    log.fail('hold', reason, { phase: job.phase });
    pause(reason);
    throw interrupted;
  }
  // Adia só a atividade atual. O resto da sessão continua sem esperar o jogador.
  // Com "strike", três resultados sem confirmação seguidos pedem revisão.
  function defer(line, ms = 600000, strike = false) {
    if (strike && ++job.strikes >= 3) hold(line);
    log.fail('defer', line, { phase: job.phase, ms });
    throw { defer: true, line, ms };
  }
  // Tela em transição: descarta os controles antigos, espera e relê.
  function retry(reason) {
    if (++job.retries > 6) hold(reason);
    log.fail('retry', reason, { phase: job.phase });
    job.resumeAt = Date.now() + 1000 * job.retries;
    report('Relendo a tela', reason);
    throw interrupted;
  }
  function progress() { job.strikes = job.retries = job.refusals = 0; }
  function waitForScreen() {
    const box = $('#modalBox', modal());
    log.add('wait', { phase: job.phase, reason: box ? 'janela ' + box.className.replace('modal-box', '').trim() : $('.fu-stage') ? 'animação' : 'outra luta' });
    pause('Retomo assim que a janela fechar.', true);
    throw interrupted;
  }
  function resume() {
    if (!job?.paused) return;
    if (modal() && !result() && !job.fight && !$('.cxg-full', modal())) {
      return report('Pausado', 'Feche o aviso do jogo e clique em Continuar.');
    }
    if (job.pending && job.pending.key !== 'ovo' && !result() &&
        (job.pending.seen || stock(job.pending.key) < job.pending.before)) {
      // Quem fechou o resumo já enviou o pedido. Debitar o limite evita repetir.
      debit(job, job.pending.size, false);
    }
    job.paused = false;
    job.autoResume = false;
    job.epoch++;
    job.resumeAt = Date.now() + 450;
    if (job.pending) job.pending.deadline = Date.now() + 120000;
    ui.paused(false);
    report('Retomando', 'Conferindo a tela do jogo…');
  }
  // O jogo recarrega a página sozinho quando sai uma versão nova, e isso não é um Parar. A sessão
  // que rodava há menos de 10 minutos, na mesma conta, volta assim que a equipe aparecer.
  const CLOSED = 'Página fechada.';
  const account = () => text($('#acctChip')).replace(/\d+/g, '').trim();
  function remember(j) {
    j.savedAt = Date.now();
    chrome.storage.local.set({ session: { at: j.savedAt, account: account(), keys: j.keys,
      remaining: j.keys.map(key => Number.isFinite(j.remaining[key]) ? j.remaining[key] : null) } });
  }
  async function restore() {
    const { session } = await chrome.storage.local.get('session');
    if (!session || Date.now() - session.at > 600000) return;
    for (let i = 0; i < 600 && !job; i++) {
      await delay(1000);
      if (!$('#partyBar .pcard[data-id]') || !hasTab('jogar')) continue;
      // Tempo para o jogo abrir os avisos de entrada.
      await delay(5000);
      if (job || account() !== session.account) return;
      await ui.restore(session.keys, Object.fromEntries(session.keys.map((key, n) => [key, session.remaining[n] ?? Infinity])));
      return note('A página recarregou. Sessão retomada sozinha.');
    }
  }
  function stop(reason = 'Parado.') {
    const j = job;
    if (!j) return;
    snapshot('stop', { reason });
    log.flush();
    if (reason === CLOSED) remember(j);
    else chrome.storage.local.remove('session');
    job = null;
    let message = reason + ' Aberturas confirmadas: ' + j.opened + '.';
    if (j.unverified) message += ' Sem confirmação: ' + j.unverified + '.';
    if (j.pending || j.fight) message += ' O jogo pode terminar a ação em andamento.';
    if (j.wins || j.sales || j.fusions || j.refines) {
      message += ' Vitórias: ' + j.wins + ' · Combinações: ' + j.fusions + ' · Vendas: ' + j.sales + ' · Refino: ' + j.refines + '.';
    }
    ui.finish(message + (j.notice ? ' ' + j.notice : ''));
  }

  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
  async function wait(ms) {
    const owner = job, epoch = owner?.epoch;
    await delay(ms);
    if (!owner || job !== owner || owner.paused || owner.epoch !== epoch) throw interrupted;
  }
  async function until(read, timeout) {
    const end = Date.now() + timeout;
    do {
      const value = read();
      if (value) return value;
      await wait(200);
    } while (Date.now() < end);
    return null;
  }
  function click(el) {
    if (!job || job.paused) throw interrupted;
    // A animação do ovo fica por cima de qualquer janela do jogo.
    const stage = $('.fu-stage:not(.out)');
    const covered = stage ? !stage.matches('.ph') || !stage.contains(el) : modal() && !modal().contains(el);
    if (covered || (active() && !job.fight)) waitForScreen();
    if (!ready(el)) {
      retry('O controle mudou ou está bloqueado.');
    }
    log.touch(el);
    el.click();
  }
  async function go(tab) {
    const current = () => $('#tabs .nv.on')?.dataset.tab || $('#panel')?.dataset.tab ||
      (playing() ? 'jogar' : panel() ? 'baus' : '');
    if (current() === tab) return;
    if (modal() || (active() && !job.fight)) waitForScreen();
    click($('#tabs .nv[data-tab="' + tab + '"]'));
    await wait(550);
    if (!await until(() => current() === tab, 3500)) retry('Não foi possível mudar de aba no jogo.');
  }
  const kit = { $, all, text, ready, click, wait, until, go, modal, active, report, note, hold, defer, progress,
    visible, log, account };
  const routines = createRoutines(kit);
  const activities = createActivities({ ...kit, amount: routines.amount });
  const growth = createGrowth({ ...kit, amount: routines.amount, confirmOne: routines.confirmOne });
  const hasTab = tab => ready($('#tabs .nv[data-tab="' + tab + '"]'));

  async function closeResult() {
    const box = result();
    if (!box) return;
    const close = $('#cxgBtns button[data-act="closeModal"]', box);
    if (!box.matches('.done') || !ready(close)) retry('Aguardando o resultado dos baús.');
    click(close);
    await wait(550);
    if (result() === box) retry('O jogo manteve o resultado aberto.');
  }

  function pick(root, key, remaining) {
    if (!root) return null;
    const byAction = (act, extra = '') => {
      const button = $('button[data-k="' + key + '"][data-act="' + act + '"]' + extra, root);
      return ready(button) ? button : null;
    };
    const lot = group => {
      const size = Math.min(stock(key), Number(text(group).match(/abrir\s+(\d+)/i)?.[1]));
      return size >= 2 && size <= 10 && size <= remaining ? { button: group, size } : null;
    };
    // "Juntos" e VIP abrem o lote de uma vez. Sem eles, "Abrir 10" também abre um por
    // um, com 1,4 s de pausa entre cada. "Abrir outro" faz o mesmo sem a pausa.
    const together = lot(byAction('openW10') || byAction('openMany', '[data-n="10"]'));
    if (together) return together;
    const one = byAction('openMany', '[data-n="1"]') || byAction('openChest');
    return one ? { button: one, size: 1 } : lot(byAction('openAuto'));
  }
  function dungeonChest(root) {
    const one = $('button[data-act="openD"]', root);
    return ready(one) ? { button: one, size: 1 } : null;
  }

  async function openNext(j, key, left) {
    const box = result();
    if (box && !$('#cxgBtns [data-act="closeModal"]', box)) {
      report('Aguardando o jogo', 'O lote atual ainda está abrindo.');
      await wait(500);
      return;
    }
    let action;
    if (key === 'ovo') {
      await closeResult();
      if ($('.fu-stage')) waitForScreen();
      // Com vários guardados, a aba Pets choca até dez de uma vez.
      if (left >= 2 && stock(key) >= 3 && hasTab('pets')) {
        const before = stock(key);
        await go('pets');
        const many = await until(() => $('#panel .pt-eggb [data-act="etrOpen"]:not([data-n="1"])'), 5000);
        const size = Number(many?.dataset.n);
        if (ready(many) && size > 1 && size <= 10 && size <= left && size <= before) action = { button: many, size };
      }
      if (!action) {
        await go('jogar');
        const egg = tray(key);
        if (ready(egg) && !egg.matches('.wait') && /^Ovo Comum:/i.test(egg.title)) action = { button: egg, size: 1 };
      }
    } else if (key === 'dungeon') {
      action = box === j.lastResult && dungeonChest($('#cxgBtns', box));
      if (!action) {
        await closeResult();
        await go('baus');
        action = dungeonChest($('#panel .dchest'));
      }
    } else {
      // Os lotes diários de "10 juntos" abrem quase na hora e só aparecem em Baús.
      const today = new Date().toDateString();
      if (key === 'branco' && left >= 10 && stock(key) >= 10 && j.w10 !== today && !$('#cxgBtns [data-act="openW10"]', box)) {
        await closeResult();
        await go('baus');
        const together = $('[data-act="openW10"]', row(key));
        if (ready(together)) action = { button: together, size: 10 };
        else j.w10 = today;
      }
      if (!action && result()) action = pick($('#cxgBtns', result()), key, left);
      if (!action) {
        await closeResult();
        await go(j.home);
        const button = tray(key);
        if (playing() && ready(button) && /Clique para abrir o próximo$/i.test(button.title)) {
          action = { button, size: 1 };
        } else {
          // A bandeja de contas VIP pode abrir tudo sem respeitar o limite.
          await go('baus');
          action = pick(row(key), key, left);
        }
      }
    }
    // A navegação pode ter revelado um estoque mais recente.
    if (!stock(key) || (j.options.continuous && firstInQueue(j) !== key)) return;
    if (!action) {
      j.cool[key] = Date.now() + 60000;
      note(nameOf(key) + ': sem botão disponível agora. Tento de novo em 1 min.');
      return;
    }
    const { button, size } = action;
    report(nameOf(key), 'Abrindo ' + size + ' · ' + j.opened + ' confirmados');
    const pending = { key, size, at: Date.now(), previous: result(), before: stock(key),
      quiet: Date.now() + 16000, deadline: Date.now() + (key === 'ovo' ? 30000 : 120000), toasts: new Set(all('#toasts .toast')) };
    click(button);
    j.pending = pending;
    await wait(150);
  }

  function debit(j, count, confirmed = true) {
    const key = j.pending.key;
    log.add('open', { key, n: count, ms: Date.now() - j.pending.at, ok: confirmed });
    j.remaining[key] -= count;
    j.batch[key] = Math.max(0, j.batch[key] - count);
    if (confirmed) {
      j.opened += count;
      j.totals[key] = (j.totals[key] || 0) + count;
    }
    else j.unverified += count;
    if (key !== 'ovo') j.sinceUpdate += count;
    j.pending = null;
    if (confirmed) progress();
  }

  // Fecha a abertura sem repetir: o lote conta no limite e a cor descansa.
  function giveUp(j, line, ms) {
    const key = j.pending.key;
    debit(j, j.pending.size, false);
    j.cool[key] = Date.now() + ms;
    note(line);
    if (++j.strikes >= 3) hold(line);
  }

  // O jogo às vezes aceita o clique e não abre janela: servidor lento, pedido anterior em
  // curso ou janela fechada antes da leitura. Cada pedido dele leva até 14 s (duas
  // tentativas de 7 s), e mais quando ele mesmo avisa que vai esperar.
  function windowless(j, fresh) {
    const p = j.pending, now = Date.now();
    const pacing = fresh.map(t => t.match(/continua em (\d+)s/i)).find(Boolean);
    if (pacing) p.quiet = now + pacing[1] * 1000 + 16000;
    const busy = fresh.map(t => t.match(/Espere os baús terminarem.*?(\d+)s/i)).find(Boolean);
    const refused = busy || fresh.some(t => /demorou para responder|Não deu para abrir o baú/i.test(t));
    // Estoque menor por 4 s seguidos prova que abriu. Um instante só pode ser a bandeja redesenhando.
    p.lowAt = stock(p.key) < p.before ? p.lowAt || now : 0;
    const opened = p.lowAt && now - p.lowAt > 4000;
    if (!refused && !opened && now < p.quiet) return false;
    log.fail('lost', refused ? 'o jogo recusou a abertura' : 'nenhuma janela abriu', { key: p.key, n: p.size, before: p.before, stock: stock(p.key) });
    if (!refused && p.lowAt) {
      countByStock(j);
      return true;
    }
    // Um baú recém-chegado pode esconder a abertura no estoque. Com limite, conta o lote.
    if (!refused && Number.isFinite(j.remaining[p.key])) debit(j, p.size, false);
    j.pending = null;
    const pause = Math.max(3000 * ++j.refusals, busy ? busy[1] * 1000 + 500 : 0);
    if (j.refusals > 3) {
      j.cool[p.key] = now + 60000;
      note(nameOf(p.key) + ': o jogo não está abrindo agora. Tento de novo em 1 min.');
    } else {
      j.resumeAt = now + pause;
      report(nameOf(p.key), 'O jogo não abriu. Tento de novo em ' + Math.ceil(pause / 1000) + ' s.');
    }
    return true;
  }
  function countByStock(j) {
    const p = j.pending;
    debit(j, Math.max(1, Math.min(p.size, p.before - stock(p.key))));
    j.rewards.add('item');
    growth.arrived(j);
  }

  function petNotice() {
    const n = all('#partyBar .ptc.empty[data-act="ptHero"]').length;
    if (job.options.pets) note('Pet novo · vou equipar os melhores na próxima brecha.');
    else if (n) note('Pet novo · ' + n + (n === 1 ? ' vaga livre.' : ' vagas livres.') + ' Use Equipar pet.');
    else note('Pet novo · confira a aba Pets.');
  }
  async function checkEgg(j, p) {
    const stage = $('.fu-stage.ph:not(.out)');
    const gotPet = stage && $('.fu-cap .fu-cn', stage);
    const changed = stock('ovo') < p.before;
    const toast = all('#toasts .toast').some(t => !p.toasts.has(t) && /^Nasceu |^Ovo aberto/i.test(text(t)));
    if (stage) {
      if (!gotPet) return wait(350);
      if (p.stage && p.stage !== stage) return waitForScreen();
      p.stage = stage;
      // O texto aparece antes de o jogo aceitar o toque. Repita apenas o fechamento
      // da mesma animação, sem acionar "Abrir outro" nem chocar um novo ovo.
      const close = all('.ph-again', stage).find(el => /^Fechar$/i.test(text(el)));
      const prompt = /^toque para continuar$/i.test(text($('.ph-tip', stage)));
      if (!close && !prompt) return wait(350);
      p.closeAt ??= Date.now() + 1200;
      if (Date.now() < p.closeAt) return wait(250);
      if (p.attempts >= 5) return waitForScreen();
      p.attempts = (p.attempts || 0) + 1;
      p.closeAt = Date.now() + 1000 * p.attempts;
      report('Ovo Comum', 'Pet revelado · aguardando o fim da animação.');
      click(close || stage);
      return wait(400);
    }
    if (!(toast || changed || p.stage)) return wait(350);
    debit(j, p.size);
    j.due.pets = Math.min(j.due.pets, Date.now() + 5000);
    petNotice();
  }

  function fullKind(message) {
    if (/vagas? (?:de|para mais) her[óo]i|limite de heróis/i.test(message)) return 'hero';
    if (/espaço no inventário|inventário cheio|espaço para os itens|mais itens/i.test(message)) return 'item';
    return null;
  }
  // O servidor limita Azuis, Dourados e Vermelhos por hora e avisa quando libera.
  function quota(message) {
    if (!/servidor (?:libera|liberou)|limite de baús por hora/i.test(message)) return 0;
    const m = message.match(/libera em ~(\d+)\s*(min|h)/i);
    return m ? Number(m[1]) * (m[2] === 'h' ? 3600000 : 60000) + 15000 : 600000;
  }
  function rest(j, key, ms) {
    j.cool[key] = Date.now() + ms;
    note(nameOf(key) + ': limite por hora do servidor. Volto em ' + Math.ceil(ms / 60000) + ' min e sigo a fila.');
  }

  async function checkOpening(j) {
    const p = j.pending;
    if (Date.now() > p.deadline) {
      return giveUp(j, 'Sem resposta do jogo para ' + nameOf(p.key) + '. Não repeti a abertura.', 300000);
    }
    if (p.key === 'ovo') return checkEgg(j, p);
    const box = result();
    const full = $('.cxg-full', modal());
    const fresh = all('#toasts .toast').filter(t => !p.toasts.has(t)).map(text);
    const warning = text(full) || text($('.cxg-stop', box)) || fresh.find(fullKind);
    const kind = fullKind(warning || '');
    const pauseFor = Math.max(quota(text($('.cxg-stop', box))), ...fresh.map(quota));
    if (pauseFor && (!box || box === p.previous)) {
      j.pending = null;
      return rest(j, p.key, pauseFor);
    }
    if (full || (kind && (!box || box === p.previous))) {
      j.pending = null;
      j.full = kind;
      if (!kind) hold('Confira o aviso do inventário.');
      if (full) click($('[data-act="closeModal"]', full));
      await wait(500);
      return;
    }
    if (modal() && !box) waitForScreen();
    if (box && box !== p.previous) p.seen = true;
    if (p.seen && !box) {
      debit(j, p.size, false);
      note('Resumo fechado. Reservei o lote no limite sem repetir.');
      return;
    }
    if ((!box || box === p.previous) && windowless(j, fresh)) return;
    const progress = text($('.cxg-h h2', box)).match(/(\d+)\s+de\s+(\d+)$/i);
    if (progress && box !== p.previous && Number(progress[2]) === p.size && p.step !== progress[1]) {
      p.step = progress[1];
      p.deadline = Date.now() + 120000;
      report(nameOf(p.key), 'Abrindo ' + p.step + ' de ' + p.size + ' · ' + j.opened + ' confirmados');
    }
    if (!box || box === p.previous || !box.matches('.done') || !$('#cxgBtns [data-act="closeModal"]', box)) {
      await wait(120);
      return;
    }
    const cells = all('#cxgGrid .cxc', box);
    if (!cells.length || cells.length > p.size || cells.some(cell => {
      const title = $('.cxc-ch img', cell)?.alt;
      return p.key === 'dungeon' ? !/^Baú (Branco|Azul|Dourado|Vermelho)$/.test(title) : title !== nameOf(p.key);
    })) hold('Resultado inesperado. Confira os baús antes de continuar.');
    for (const reward of all('#cxgGrid .cxi[data-act]:not(.sold):not(:disabled)', box)) {
      if (reward.dataset.act === 'hero') growth.arrived(j, reward);
      else if (reward.dataset.act === 'item') j.rewards.add('item');
    }
    debit(j, cells.length);
    j.lastResult = box;
    j.full = kind;
    if (pauseFor) rest(j, p.key, pauseFor);
    else if (!kind && cells.length !== p.size) note('Lote parcial: ' + cells.length + ' de ' + p.size + '.');
    if (kind) note('Faltou espaço para ' + (kind === 'hero' ? 'heróis' : 'itens') + ' após ' + cells.length + ' de ' + p.size + '.');
    report(nameOf(p.key), j.opened + ' abertos · ' + (kind ? 'lote parcial' : 'lote concluído'));
    await wait(p.size > 1 ? 500 : 150);
  }

  async function optimize(j) {
    if (j.options.gear) {
      await closeResult();
      await go('jogar');
      const power = () => text($('#partyBar #pbPow'));
      const initial = power();
      report('Equipamentos', 'Aplicando os melhores itens por função.');
      click($('#partyBar .pb-acts button[data-act="bestItems"]'));
      j.rewards.clear();
      await wait(900);
      if (modal()) waitForScreen();
      if (initial && power() && power() !== initial) note('Poder da equipe: ' + initial + ' → ' + power());
    }
    j.rewards.clear();
    j.sinceUpdate = 0;
  }

  function nextCycle(j) {
    j.batch = Object.fromEntries(j.keys.map(key => [key, Math.min(j.remaining[key], stock(key))]));
  }

  function firstInQueue(j) {
    return j.keys.find(key => waiting(j, key) && !(j.cool[key] > Date.now()) && (key !== 'ovo' || visible()));
  }
  const waiting = (j, key) => (j.options.continuous ? j.remaining[key] : j.batch[key]) > 0 && stock(key) > 0;
  const dueTasks = j => Object.keys(TASKS).filter(k => j.options[k] && Date.now() >= j.due[k] && hasTab(TASKS[k].tab))
    .sort((a, b) => j.due[a] - j.due[b]);

  // Um adiamento encerra só esta atividade e fecha as fichas que ela abriu.
  async function attempt(run, deferred) {
    try { await run(); } catch (error) {
      if (!error?.defer) throw error;
      deferred(Date.now() + error.ms);
      if (error.line) note(error.line);
      const close = $('.mclose[data-act="closeModal"]', $('.item-modal,.hm2', modal())?.closest('#modal'));
      if (ready(close)) click(close);
    }
  }
  async function clearSpace(j) {
    const kind = j.full;
    await closeResult();
    const backlog = Object.entries(j.batch).reduce((n, [key, count]) =>
      n + (key === 'ovo' || (kind === 'hero' && key === 'dungeon') ? 0 : Math.min(count, stock(key))), 0);
    const target = j.options.prepare && j.options.forge ? Math.max(2, Math.min(30, backlog) + 1) : 2;
    await attempt(() => routines.makeSpace(j, kind, target), until => {
      j.full = null;
      for (const key of j.keys) if (key !== 'ovo' && (kind === 'item' || key !== 'dungeon')) j.cool[key] = until;
    });
    if (j.rewards.delete('hero')) growth.arrived(j);
  }

  // O jogo aceita abrir baús e ovos enquanto a luta roda. Equipe, Forja e outras
  // lutas esperam o fim dela.
  async function duringFight(j) {
    const outcome = activities.observe(j);
    if (j.pending && outcome && j.pending.key !== 'ovo') {
      // O resultado da luta cobriu a janela do baú. O estoque diz se ele abriu.
      const p = j.pending;
      if (p.seen || stock(p.key) < p.before) {
        countByStock(j);
      } else if (Date.now() - p.at > 8000) j.pending = null;
      else return wait(200);
    }
    if (j.pending) { j.phase = 'baús'; return checkOpening(j); }
    if (j.options.continuous) nextCycle(j);
    const key = firstInQueue(j);
    const clear = !$('.fu-stage') && (!modal() || result() === j.lastResult);
    if (j.fight.seen && active() && !outcome && !j.full && key && clear) {
      j.phase = 'baús';
      j.lastKey = key;
      return openNext(j, key, j.batch[key]);
    }
    j.phase = 'luta';
    if (result() && result() === j.lastResult) await closeResult();
    return activities.watchFight(j);
  }

  async function step(j) {
    if (Date.now() - j.snapAt > 300000) snapshot('snap');
    if (j.fight) return duringFight(j);
    if (active()) {
      j.phase = 'luta do jogador';
      report('Luta em andamento', 'Aguardando o retorno à campanha.');
      return wait(1200);
    }
    if (j.pending) { j.phase = 'baús'; return checkOpening(j); }
    if ((modal() && result() !== j.lastResult) || $('.fu-stage')) waitForScreen();
    // Reavaliar prioridades entre lotes permite atender um ovo ou baú raro
    // recém-chegado sem esperar o fim de centenas de brancos.
    if (j.options.continuous) nextCycle(j);
    growth.watch(j);
    if (j.options.pets && growth.petOffer() && !(j.passAt > Date.now())) {
      j.phase = 'equipe';
      await closeResult();
      return growth.passPets(j);
    }
    const nextKey = firstInQueue(j);
    const boundary = !nextKey || nextKey !== j.lastKey;
    const due = dueTasks(j);
    if (j.rewards.size && (boundary || j.full || due.length || j.sinceUpdate >= 30)) { j.phase = 'equipe'; return optimize(j); }
    if (j.full) { j.phase = 'espaço'; return clearSpace(j); }
    if (due.length) {
      const name = due[0], began = Date.now();
      j.phase = name;
      await closeResult();
      // Volta curta caso um clique do jogador interrompa. Ao terminar, a rotina
      // devolve o intervalo até a próxima visita.
      j.due[name] = Date.now() + 15000;
      await attempt(async () => {
        const next = await TASKS[name].run(j);
        j.due[name] = Date.now() + (next || 300000);
        j.retries = 0;
        log.add('task', { name, ms: Date.now() - began, next: next || 300000 });
      }, until => { j.due[name] = until; });
      return;
    }
    if (nextKey) {
      j.lastKey = nextKey;
      j.phase = 'baús';
      return openNext(j, nextKey, j.batch[nextKey]);
    }
    if (!j.options.continuous || (!j.keys.some(key => j.remaining[key] > 0) && !Object.keys(TASKS).some(k => j.options[k]))) {
      const left = j.keys.filter(key => waiting(j, key));
      if (!result() && !modal()) await go(j.home);
      return stop(left.length ? 'Parei com ' + left.map(nameOf).join(', ') + ' na fila.' : 'Concluído!');
    }
    j.phase = 'ocioso';
    await closeResult();
    await go(j.home);
    j.retries = 0;
    nextCycle(j);
    if (firstInQueue(j)) return;
    const resting = j.keys.filter(key => waiting(j, key)).map(nameOf);
    report('Modo contínuo · ' + j.opened + ' abertos', resting.length ? 'Em espera: ' + resting.join(', ') + '.' :
      'Aguardando novos baús, ovos ou aventuras.');
    await wait(2500);
  }

  function start(keys, remaining, options) {
    if (job) return;
    const home = playing() ? 'jogar' : 'baus';
    const j = job = { home, options, keys, remaining, epoch: 0, opened: 0, unverified: 0, totals: {},
      rewards: new Set(), sinceUpdate: 0, full: null, wins: 0, fusions: 0, sales: 0, refines: 0,
      strikes: 0, retries: 0, refusals: 0, cool: {}, built: new Set(), chosen: new Set(), lost: new Map(), budget: routines.budget(),
      startedAt: Date.now(), phase: 'ocioso', time: {} };
    nextCycle(j);
    const idle = !keys.some(key => j.batch[key]);
    j.due = Object.fromEntries(Object.entries(TASKS).map(([k, task]) => [k, Date.now() + (idle ? 0 : task.first)]));
    report('Sentinela Idle', 'Conferindo a fila…');
    ui.stats(j);
    snapshot('start', { version: log.version, options, keys,
      limits: Object.fromEntries(Object.entries(remaining).filter(([, n]) => Number.isFinite(n))) });
    run(j);
  }
  async function run(j) {
    let mark = Date.now();
    while (job === j) {
      await delay(200);
      if (job !== j) return;
      const bucket = j.paused ? 'janela aberta' : j.phase;
      j.time[bucket] = (j.time[bucket] || 0) + Date.now() - mark;
      mark = Date.now();
      // Pediu revisão e ninguém veio: depois de 10 minutos, relê a tela e segue.
      if (j.paused && !j.autoResume && Date.now() - Math.max(j.pausedAt, lastTouch) > 600000) {
        j.strikes = j.retries = j.refusals = 0;
        j.autoResume = true;
        ui.paused(false);
      }
      if (j.paused && j.autoResume) {
        if ((!modal() || (j.pending && result())) && !$('.fu-stage') && (!active() || j.fight)) resume();
        else activities.dismiss(j, lastTouch);
      }
      if (Date.now() - (j.savedAt || 0) > 20000) remember(j);
      if (j.paused || Date.now() < j.resumeAt) continue;
      try {
        await step(j);
        if (job === j) ui.stats(j);
      } catch (error) {
        if (error?.defer && job === j) note(error.line);
        else if (error !== interrupted && job === j) {
          console.error('Sentinela Idle', error);
          log.fail('error', String(error?.message || error), { phase: j.phase, stack: String(error?.stack || '').slice(0, 900) });
          pause('Falha inesperada. Confira a tela do jogo.');
        }
      }
    }
  }
  // Cliques comuns e Esc pertencem ao jogo. Se o jogador mudar a tela
  // durante uma rotina, descarte os controles antigos e releia a interface.
  for (const type of ['pointerdown', 'keydown']) {
    window.addEventListener(type, event => { if (event.isTrusted) lastTouch = Date.now(); }, true);
  }
  window.addEventListener('click', event => {
    if (!job || job.paused || !event.isTrusted || event.target === ui.host) return;
    if (!event.target.closest?.('[data-act],#modal,.fu-stage')) return;
    job.epoch++;
    job.resumeAt = Date.now() + 850;
  }, true);
  document.addEventListener('visibilitychange', () => { if (job) log.add('guia', { visivel: visible() }); });
  window.addEventListener('pagehide', () => stop(CLOSED));
  restore();
})();
})();
