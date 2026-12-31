// ==UserScript==
// @name        Sentinela Idle
// @namespace   https://github.com/andrade787/sentinela-idle-script
// @version     2.8.10
// @description Fila de baús e ovos, equipe, inventário, Mercado e aventuras no Valor Idle. Encerre a sessão com Parar.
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
// Números curtos, como o jogo escreve: 620K, 1,25M.
function short(n) {
  const step = Math.min(4, Math.floor(Math.log10(Math.max(1, n)) / 3)), value = n / 1000 ** step;
  return String(+value.toFixed(!step || value >= 100 ? 0 : value < 10 ? 2 : 1)).replace('.', ',') + ['', 'K', 'M', 'B', 'T'][step];
}

// Aparência do painel. As cores, a moldura e as fontes são as das janelas do próprio jogo: ele já
// carrega "Jersey 10", "VN Texto" e Barlow, então o painel só precisa citar os nomes.
// Cada letra dos desenhos é uma cor, e "." é vazio. Dois pixels da tela por ponto ficam nítidos em 100%,
// 150% e 200% de zoom.
function sprite(name, tint = {}) {
  const { rows, ink, scale = 2 } = sprite.ART[name], width = rows[0].length, paths = {};
  rows.forEach((row, y) => {
    for (const run of row.matchAll(/([^.])\1*/g)) {
      const n = run[0].length;
      paths[run[1]] = (paths[run[1]] || '') + 'M' + run.index + ' ' + y + 'h' + n + 'v1h-' + n + 'z';
    }
  });
  return '<svg class="px ' + name + '" viewBox="0 0 ' + width + ' ' + rows.length + '" width="' + width * scale + '" height="' + rows.length * scale +
    '" shape-rendering="crispEdges" aria-hidden="true">' + Object.entries(paths).map(([c, d]) =>
    '<path class="i' + c + '" fill="' + (tint[c] || ink[c] || 'currentColor') + '" d="' + d + '"/>').join('') + '</svg>';
}
sprite.ART = {
  // O elmo da Sentinela. Os olhos (E) mudam de cor com o estado da sessão.
  helm: { ink: { K: '#0b0716', S: '#dcd6f2', M: '#a79fc9', D: '#6a608f', G: '#ffd25a', g: '#b9791f', R: '#e2374a', r: '#8b1424', V: '#150e26' }, rows: [
    '.....RRR.....',
    '....RRRRr....',
    '...KKKRKKK...',
    '..KSSSRSMMK..',
    '.KSSSSRSMMDK.',
    '.KSSSSrSMMDK.',
    'KGGGGGGGGGGgK',
    'KSVVVVVVVVVDK',
    'KSVEEVVVEEVDK',
    'KSSVVVGVVVMDK',
    '.KSSSVGVMMDK.',
    '.KSSSVGVMMDK.',
    '..KKSVGVMKK..',
    '....KKKKK....'] },
  chest: { ink: { K: '#0b0716', B: '#0b0716' }, rows: [
    '.KKKKKKKKKKKK.',
    'KLLLLLLLLLLLLK',
    'KLMMMMMMMMMMDK',
    'KMMMMMMMMMMMDK',
    'KKKKKTTTTKKKKK',
    'KMMMKTBBTKMMDK',
    'KMMMKTBBTKMMDK',
    'KMMMMKTTKMMMDK',
    'KMMMMMMMMMMMDK',
    'KDDDDDDDDDDDDK',
    '.KKKKKKKKKKKK.'] },
  egg: { ink: { K: '#0b0716' }, rows: [
    '....KKKK....',
    '...KLLMMK...',
    '..KLLMMMMK..',
    '..KLMMTTMK..',
    '.KLMMMTTMDK.',
    '.KLMTMMMMDK.',
    '.KMMTTMMMDK.',
    '.KMMMMMTMDK.',
    '..KMMMMMDK..',
    '...KDDDDK...',
    '....KKKK....'] },
  gem: { ink: { C: '#59d3ff', L: '#d6f5ff', D: '#1f86c4' }, rows: [
    '.CCCC.',
    'CLLCCD',
    '.CLCD.',
    '..CD..'] },
  gear: { ink: {}, rows: [
    '...XXX...',
    '.XXXXXXX.',
    '.XXXXXXX.',
    'XXX...XXX',
    'XXX...XXX',
    'XXX...XXX',
    '.XXXXXXX.',
    '.XXXXXXX.',
    '...XXX...'] },
  close: { ink: {}, rows: [
    'XX...XX',
    '.XX.XX.',
    '..XXX..',
    '..XXX..',
    '.XX.XX.',
    'XX...XX'] },
  grip: { ink: {}, rows: ['X.X', '...', 'X.X', '...', 'X.X'] }
};
// Claro, médio, escuro e fecho de cada baú, na ordem L, M, D, T.
sprite.CHESTS = {
  branco: ['#f1eef9', '#bfb8d6', '#857c9f', '#8d5a2b'],
  azul: ['#8fd0ff', '#2f7fd6', '#1b4c8f', '#cfe0f5'],
  dourado: ['#ffe79a', '#e8a62a', '#9a5f14', '#fff3c4'],
  vermelho: ['#ff9a8a', '#c92b3b', '#7a1322', '#ffd25a'],
  dungeon: ['#c7a4ff', '#7a45d1', '#452383', '#ffd25a'],
  ovo: ['#fff7e2', '#e9d3a6', '#b08d55', '#5fbf8f'],
  divino: ['#ffffff', '#ffe9b0', '#d99a3a', '#ff5a8a']
};
sprite.chest = key => {
  const [L, M, D, T] = sprite.CHESTS[key];
  return sprite(key === 'ovo' ? 'egg' : 'chest', { L, M, D, T });
};

const PANEL_STYLE = `
  :host{--gold:#ffd25a;--edge:rgba(255,210,120,.75);--faint:rgba(255,210,120,.24);--text:#ece8e1;--soft:#b9b1d0;
    --teal:#3ee0c4;--amber:#ffb347;--red:#ff5a64;--pit:#0b0817;
    --title:"Jersey 10","VN Texto","Barlow Condensed",system-ui,sans-serif;--label:"VN Texto","Barlow Condensed",system-ui,sans-serif}
  *{box-sizing:border-box;margin:0} [hidden]{display:none!important}
  #bar,#notice,#card,#options{font:500 14px/1.4 Barlow,system-ui,"Segoe UI",sans-serif;color:var(--text);-webkit-font-smoothing:antialiased}
  button,input,select{font:inherit;color:inherit;border:0;background:none;padding:0} button,a,select{cursor:pointer}
  :focus{outline:0} :focus-visible{outline:2px solid var(--teal);outline-offset:2px}
  .px{display:block;flex:none}

  /* A mesma moldura das janelas do jogo: fio dourado, faixa escura e outro fio mais fraco. */
  #bar,#notice,#card,#options{background:radial-gradient(120% 420px at 50% 0,#241c42,#100c20 70%);border:1px solid var(--edge);border-radius:6px;
    box-shadow:0 0 0 4px rgba(9,7,19,.92),0 0 0 5px var(--faint),0 12px 34px rgba(0,0,0,.6)}

  #bar{position:fixed;display:flex;align-items:center;gap:4px;height:38px;padding:0 5px;touch-action:none;user-select:none;cursor:grab}
  #bar.held{cursor:grabbing;box-shadow:0 0 0 4px rgba(9,7,19,.92),0 0 0 5px var(--edge),0 20px 44px rgba(0,0,0,.7)}
  #bar.held *{cursor:grabbing}
  #toggle{display:flex;align-items:center;gap:9px;height:100%;padding:0 6px 0 2px;cursor:inherit;border-radius:4px}
  #title{width:128px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;text-align:left;font-weight:600;font-size:15px}
  #clock{color:var(--soft);font-weight:500;font-size:13px;margin-left:7px}
  [data-state=off] #title{width:auto;padding-right:4px}
  .tool{display:grid;place-items:center;width:28px;height:28px;border-radius:4px;color:var(--soft)}
  .tool:hover{color:var(--gold);background:rgba(255,210,120,.1)}
  #stop::before{content:"";width:12px;height:12px;background:currentColor}
  #stop:hover{color:#fff;background:linear-gradient(#d13447,#8b1424)}
  .iE{transition:fill .25s} [data-state=on] .iE{fill:var(--teal);animation:blink 5.2s infinite steps(1)}
  [data-state=wait] .iE{fill:var(--amber)} [data-state=alert] .iE{fill:var(--red);animation:blink 1.4s infinite steps(1)} [data-state=off] .iE{fill:#3d3459}
  @keyframes blink{0%,96%{opacity:1}97%,100%{opacity:0}}

  .cta,#update{display:inline-flex;align-items:center;justify-content:center;height:28px;padding:0 12px;border-radius:4px;white-space:nowrap;text-decoration:none;
    font:400 15px/1 var(--label);letter-spacing:.04em;text-transform:uppercase;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.7);
    border:1px solid rgba(255,196,107,.75);background:linear-gradient(rgba(255,255,255,.14),transparent 46%),linear-gradient(#d13447,#8b1424)}
  .cta:hover,#update:hover{filter:brightness(1.14)} .cta:active{transform:translateY(1px)}
  #update,#resume{color:#2a1804;text-shadow:none;border-color:#fff0b8;background:linear-gradient(#ffe08a,#dc9a28)}

  #notice{position:fixed;width:min(344px,calc(100vw - 20px));padding:10px 14px;font-size:14px;animation:drop .18s ease-out}
  #notice:has(.cta){display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 14px}
  @keyframes drop{from{opacity:0;transform:translateY(-6px)}}

  #card{position:fixed;inset:auto;margin:0;width:min(364px,calc(100vw - 20px));padding:0;overflow:hidden;flex-direction:column}
  #card:popover-open{display:flex;animation:drop .16s ease-out}
  #now{padding:12px 16px 0;color:var(--soft);font-size:13.5px}
  #today{padding:8px 16px 12px;border-bottom:1px solid var(--faint)}
  #today header{display:flex;align-items:baseline;gap:9px}
  #power{font:400 34px/1.1 var(--title);color:var(--gold)} #grew{color:var(--soft);font-size:13.5px}
  #curve{display:block;width:100%;height:58px;margin-top:4px;overflow:visible;cursor:crosshair}
  #curve .area{fill:rgba(255,210,90,.1)} #curve .line{fill:none;stroke:var(--gold);stroke-width:2;stroke-linejoin:round;vector-effect:non-scaling-stroke}
  #curve .hair{stroke:var(--soft);stroke-width:1} #curve .dot{fill:var(--gold);stroke:#17112b;stroke-width:2}
  #sums{display:flex;gap:18px;list-style:none;padding:0;margin-top:10px;font-weight:600}
  #sums li{display:flex;align-items:center;gap:6px} #sums li:not(:has(img)){gap:4px}
  #sums img,.ev img{width:20px;height:20px;object-fit:contain;image-rendering:pixelated}
  #events{list-style:none;padding:6px 6px 8px;overflow:auto;scrollbar-width:thin;scrollbar-color:var(--faint) transparent;min-height:0;max-height:330px}
  .ev summary,.ev div{display:grid;grid-template-columns:20px 1fr auto;gap:10px;align-items:start;padding:7px 10px;border-radius:4px;font-size:13.5px;line-height:1.35}
  .ev summary{list-style:none;cursor:pointer} .ev summary::-webkit-details-marker{display:none} .ev summary:hover{background:rgba(255,210,120,.08)}
  .ev time{color:var(--soft);font-size:12.5px;font-variant-numeric:tabular-nums} .ev p{padding:0 10px 8px 40px;color:var(--soft);font-size:13px}
  #events:empty::before{content:"Ainda não fiz nada hoje.";display:block;padding:10px;color:var(--soft)}

  #options{margin:auto;width:min(990px,calc(100vw - 28px));max-width:none;max-height:calc(100vh - 44px);padding:0;overflow:visible;user-select:none}
  #options[open]{display:flex;flex-direction:column;animation:open .18s ease-out}
  @keyframes open{from{opacity:0;transform:scale(.98)}}
  #options::backdrop{background:rgba(5,3,12,.62)}
  /* O brasão das janelas do jogo, que ele guarda em uma variável de estilo. */
  #options::before{content:"";position:absolute;left:50%;top:-18px;width:62px;height:32px;transform:translateX(-50%);background:var(--ui-crest) center/100% 100% no-repeat;
    image-rendering:pixelated;pointer-events:none}
  #options>header{display:flex;align-items:baseline;gap:12px;padding:16px 26px 10px;cursor:grab;touch-action:none;user-select:none}
  #options h2{font:400 32px/1 var(--title);color:#ffeab5;letter-spacing:.02em;text-shadow:0 2px 0 #000}
  #log{color:var(--soft);font-size:12.5px;opacity:.75} #log:hover{opacity:1;color:var(--text)}
  #close{margin-left:auto;align-self:center;display:grid;place-items:center;width:34px;height:34px;border-radius:4px;color:#fff;border:1px solid rgba(255,196,107,.75);background:linear-gradient(#d13447,#8b1424)}
  #close:hover{filter:brightness(1.15)}
  #board{display:grid;grid-template-columns:minmax(300px,1.12fr) 1fr 1fr;grid-template-rows:auto 1fr;gap:0 26px;padding:6px 26px 22px;overflow:auto;min-height:0;scrollbar-width:thin;scrollbar-color:var(--faint) transparent}
  #board>div:first-child{grid-row:1/3}
  fieldset{border:0;padding:0;min-width:0} fieldset+fieldset{margin-top:14px}
  legend{display:flex;align-items:center;gap:8px;width:100%;height:32px;padding:0;font:400 23px/1 var(--title);color:var(--gold);letter-spacing:.01em}
  legend img{width:24px;height:24px;object-fit:contain;image-rendering:pixelated}
  legend::after{content:"";flex:1;height:1px;background:linear-gradient(90deg,var(--faint),transparent)}

  .opt{position:relative;display:flex;align-items:center;gap:10px;min-height:34px;padding:0 8px;border-radius:4px;cursor:pointer}
  .opt:hover,.opt:focus-within{background:rgba(255,210,120,.08)}
  .opt.off{opacity:.42;cursor:default} .opt .gem{margin-left:-3px} .opt.sub{padding-left:38px}
  input[type=checkbox]{appearance:none;flex:none;width:20px;height:20px;border:2px solid #8a5a1c;border-radius:2px;background:#101119;box-shadow:0 0 0 1px #000;cursor:inherit}
  input[type=checkbox]:checked{border-color:#e0a63c;background:#101119 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 6' shape-rendering='crispEdges'%3E%3Cpath fill='%233ee0c4' d='M7 0h1v2h-1v1h-1v1h-1v1h-1v1h-2v-1h-1v-1h-1v-2h1v1h1v1h2v-1h1v-1h1v-1h1z'/%3E%3C/svg%3E") center/14px 11px no-repeat}
  /* Ação de uma vez só no meio das opções: contorno dourado, para não competir com o Iniciar. */
  .now{gap:8px;margin-top:6px;cursor:default;white-space:nowrap} .now>select{margin-left:0} .now:hover,.now:focus-within{background:none} .now label{color:var(--soft)}
  .now button{height:29px;padding:0 14px;border:1px solid var(--edge);border-radius:4px;font:400 15px/1 var(--label);letter-spacing:.04em;text-transform:uppercase;color:var(--gold);background:rgba(255,210,120,.07)}
  .now button:hover{color:#fff2c9;background:rgba(255,210,120,.2)} .now button:active{transform:translateY(1px)}
  select{height:29px;margin-left:4px;padding:0 6px;border:1px solid var(--faint);border-radius:3px;background:var(--pit);color:var(--text);color-scheme:dark}
  .row label{display:flex;align-items:center;gap:9px;flex:1;min-width:0;white-space:nowrap;cursor:pointer} .row .chest,.row .egg{width:28px}
  .row b{margin-left:auto;color:var(--soft);font-weight:600;font-variant-numeric:tabular-nums} .row b.some{color:var(--gold)}
  .row input[type=number]{width:54px;height:26px;padding:0 6px;text-align:center;border-radius:3px;border:1px solid transparent;color:var(--text);font-size:13.5px;appearance:textfield}
  .row input[type=number]::-webkit-inner-spin-button{display:none} .row input::placeholder{color:var(--soft)}
  .row:hover input[type=number]:enabled,.row input[type=number]:focus,.row input[type=number]:not(:placeholder-shown){border-color:var(--faint);background:var(--pit)}
  .row input[type=number]:disabled{visibility:hidden}
  /* A alça mora na margem, fora da coluna, para as caixas ficarem alinhadas com as das outras seções. */
  .row{margin-left:-14px;padding-left:0;cursor:grab} .row label{cursor:inherit}
  button.grip{display:grid;place-items:center start;width:18px;height:34px;margin-right:-6px;padding-left:4px;color:var(--soft);opacity:.5;cursor:inherit;touch-action:none}
  .row:hover button.grip,button.grip:focus-visible{opacity:1;color:var(--gold)}
  .sorting .row:not(.held){transition:translate .14s} .row.held{z-index:1;cursor:grabbing;background:#2b2250;box-shadow:0 0 0 1px var(--edge),0 10px 22px rgba(0,0,0,.55)}

  #go{grid-column:3;place-self:end;height:46px;min-width:176px;padding:0 28px;font-size:19px}
  #tip{position:absolute;z-index:2;max-width:310px;padding:9px 13px;border:1px solid var(--faint);border-radius:4px;background:#0b0817;box-shadow:0 8px 24px rgba(0,0,0,.6);
    color:var(--text);font-size:13.5px;line-height:1.4;text-wrap:pretty;pointer-events:none}

  @media(max-width:900px){#board{grid-template-columns:1fr 1fr}#board>div:first-child{grid-row:1/4}#board>div:nth-child(3){grid-column:2;margin-top:14px}#go{grid-column:2}}
  @media(max-width:640px){#board{grid-template-columns:1fr;padding:4px 14px 14px;gap:14px 0}#board>div:first-child{grid-row:auto}#board>div:nth-child(3){grid-column:1;margin-top:0}
    #options>header{padding:14px 18px 8px}#go{grid-column:1;width:100%;position:sticky;bottom:0}.opt{min-height:40px}}
  @media(prefers-reduced-motion:reduce){*,::backdrop{animation:none!important;transition:none!important}}
`;
// O que aparece na tela: a plaquinha, sempre; o diário, ao clicar nela; e a janela de opções.
// Nada de texto parado: a explicação de cada opção só aparece com o mouse em cima dela.
function createPanel({ names, tasks, version, stock, enter, today, start, fuse, change, resume, stop, saveLog }) {
  // Três colunas de grupos: título, aba do jogo que empresta o ícone e opções (id, rótulo, ligada de
  // fábrica, explicação e marca: "gem" gasta diamantes, "sub" depende da opção de cima, "now" é um botão).
  const COLUMNS = [[
    ['Baús', 'baus', [
      ['continuous', 'Esperar novos baús e ovos', 1, 'Fico de guarda e abro tudo o que chegar. Desligado, abro só o que já existe e paro.']]],
    ['Espaço', 'itens', [
      ['forge', 'Combinar comuns na Forja', 1, 'Quando falta vaga, junto 4 itens, heróis ou pets comuns. Não toco no que está em uso, refinado, com cadeado ou com Selo de Valor.'],
      ['prepare', 'Abrir espaço para 30 baús', 1, 'Na Forja, abro vaga para até 30 baús de uma vez, em vez de parar a cada lote.', 'sub'],
      ['sell', 'Vender comuns que sobram', 1, 'Quando falta vaga, vendo ao jogo os comuns livres que não servem para combinar.'],
      ['uncommon', 'Incluir Incomuns', 0, 'Os Incomuns livres também entram nas combinações e nas vendas.', 'sub'],
      ['clean', 'Vender repetidos até Raro', 0, 'De hora em hora, vendo ao jogo heróis repetidos e peças soltas até Raro. Os que ainda servem para a equipe ficam.'],
      ['fuse', 'Forjar', 0, 'Só a Forja, na hora. Escolha o que juntar, tudo ou só itens, heróis ou pets, e até que raridade. Junto de 4 em 4 o que está livre. Não toco no que está em uso, refinado ou com cadeado, e guardo o melhor de cada peça e herói.', 'now']]]
  ], [
    ['Heróis', 'agentes', [
      ['team', 'Trocar por quem rende mais', 1, 'Tier maior entra primeiro. No mesmo tier, quem deve render mais em 14 dias. Itens e pet vão junto. Quem chega em nível baixo derruba o Poder por algumas horas. Para passar da fronteira, o curandeiro e o tanque treinados da reserva entram e depois saem.'],
      ['feed', 'Passar EXP de quem parou', 0, 'Uso as Transferências de EXP guardadas: consumo um herói treinado, até Épico, que não volta mais para a equipe, e o DPS que mais cresce recebe parte da EXP. Não toco em quem tem cadeado seu ou Selo de Valor.', 'sub'],
      ['lower', 'Aceitar raridade menor', 0, 'Comum e Incomum gastam bem menos EXP por nível: rendem mais no primeiro mês e perdem depois. Desligado, o tier maior entra sempre.'],
      ['helpers', 'Usar Amplificadores', 1, 'Elyon, Ellie e Seraphine no lugar de tanque e curandeiro, mesmo de tier menor. O bônus deles nos três DPS deu uns 40% a mais de EXP. O Poder cai um pouco no começo.'],
      ['builds', 'Aplicar a melhor build', 1, 'Uso a build pronta do jogo que mais rende em cada herói. Se você montou a sua, não mexo.'],
      ['gear', 'Equipar os melhores itens', 1, 'Depois de cada mudança, distribuo as peças do jeito que dá mais Poder à equipe inteira. Item fixado fica onde está.'],
      ['pets', 'Chocar ovos e equipar pets', 1, 'Choco os Ovos Raros e coloco os melhores pets em quem está na equipe.']]],
    ['Mercado', 'mercado', [
      ['market', 'Vender o que sobra', 0, 'Recebo as vendas e anuncio o que não melhora nenhum dos cinco, pelo preço de vendas parecidas. Peça refinada de +2 a +5, até Lendária, que sobra eu desmancho, para virar fragmento. Nada em uso, com cadeado ou com Selo de Valor.'],
      ['shop', 'Comprar melhorias', 0, 'Uso os diamantes da conta e o ouro parado no que mais fortalece a equipe. Sem fragmentos para o refino, compro com ouro peças refinadas baratas e desmancho. Se nada compensa, guardo. Nunca gasto dinheiro de verdade.', 'gem'],
      ['bids', 'Dar lances em leilões', 0, 'Entro perto do fim, com o lance mínimo, e só vou até o valor que compensa.', 'gem sub']]]
  ], [
    ['Aventura', 'jogar', [
      ['farm', 'Avançar a campanha', 1, 'Avanço enquanto a equipe vence e isso quase não corta a EXP. Depois repito o chefe que mais rende até ela crescer. Se você clicar na fronteira, sigo dali até travar.'],
      ['boosts', 'Usar boosts e chaves guardados', 1, 'Ligo 1 hora por vez, para nada ser gasto com o jogo fechado. A Chave do Portal aumenta a chance de aparecer um Baú Divino.'],
      ['dungeon', 'Masmorras', 1, 'Uso as entradas grátis do dia, no nível mais alto que der.'],
      ['tower', 'Torre', 1, 'Subo andar por andar até travar. Volto quando o Poder crescer 5%.'],
      ['gifts', 'Pegar prêmios grátis', 1, 'Presentes, passe, Correio, renda da Torre e a vaga na Hidra.']]],
    ['Gastos', 'forja', [
      ['refine', 'Refinar peças até +6', 1, 'Arma, peitoral, calça e bota que mais fortalecem a equipe, com os fragmentos e até 60% do ouro do dia. Acima de +3 pode falhar.'],
      ['abyss', 'Trocar na Loja do Abismo', 0, 'Troco fragmentos da Torre e da Hidra por boosts de EXP e baús. Deixe desligado se estiver juntando para uma skin.'],
      ['vip', 'Manter o VIP', 0, 'Só compro sem VIP ativo: 90 dias por 25 diamantes ou, com menos saldo, 30 dias por 10.', 'gem']]]
  ]];
  const QUEUE = 'Abro de cima para baixo e revejo a fila a cada lote. Segure e arraste para mudar a ordem. O número põe um limite.';
  const MARKED = { dungeon: ' São os baús com o símbolo M, de qualquer cor.', divino: ' Este vem de vencer um Portal Divino e costuma dar Lendário ou Mítico.' };
  const option = ([id, label, on, help, marks = '']) => marks === 'now' ? `<div class="opt now" data-help="${help}"><button id="${id}">${label}</button>
    <select id="what" aria-label="O que forjar">${[['', 'Tudo'], ['item', 'Itens'], ['hero', 'Heróis'], ['pet', 'Pets']].map(([kind, name]) => `<option value="${kind}">${name}</option>`).join('')}</select>
    <label>até <select id="upto">${['Comum', 'Incomum', 'Raro', 'Épico'].map((name, r) => `<option value="${r}"${r === 1 ? ' selected' : ''}>${name}</option>`).join('')}</select></label></div>` :
    `<label class="opt ${marks}" data-help="${help}"><input id="${id}" type="checkbox" aria-description="${help}"${on ? ' checked' : ''}>
    ${label}${marks.includes('gem') ? '<span title="Gasta diamantes">' + sprite('gem') + '</span>' : ''}</label>`;
  const group = ([title, tab, list]) => `<fieldset><legend><span data-tab="${tab}"></span>${title}</legend>${tab === 'baus' ? '<div id="list"></div>' : ''}${list.map(option).join('')}</fieldset>`;

  const host = document.createElement('div');
  host.id = 'vi-baus';
  host.style.cssText = 'all:initial;position:fixed;top:0;left:0;z-index:2147483647';
  const ui = host.attachShadow({ mode: 'open' });
  ui.innerHTML = `<style>${PANEL_STYLE}</style>
    <div id="bar" data-state="off">
      <button id="toggle" popovertarget="card" title="Ver o que eu fiz. Segure e arraste para mover.">${sprite('helm')}<span id="title"><span id="label">Sentinela</span><span id="clock"></span></span></button>
      <a id="update" target="_blank" rel="noopener" hidden>Atualizar</a>
      <button id="prefs" class="tool" title="Opções" aria-label="Opções">${sprite('gear')}</button>
      <button id="stop" class="tool" title="Parar" aria-label="Parar" hidden></button>
      <button id="resume" class="cta" hidden>Continuar</button>
      <button id="start" class="cta">Iniciar</button>
    </div>
    <div id="notice" role="status" hidden></div>
    <div id="card" popover role="dialog" aria-label="O que a Sentinela fez">
      <p id="now"></p>
      <div id="today"><header><strong id="power"></strong><span id="grew"></span></header><svg id="curve" role="img"></svg><ul id="sums"></ul></div>
      <ol id="events"></ol>
    </div>
    <dialog id="options" aria-labelledby="name" autofocus>
      <header><h2 id="name">Sentinela</h2><button id="log" title="Baixar o registro das últimas sessões, para análise">v${version}</button>
        <button id="close" title="Fechar" aria-label="Fechar">${sprite('close')}</button></header>
      <div id="board">${COLUMNS.map(groups => '<div>' + groups.map(group).join('') + '</div>').join('')}
        <button id="go" class="cta" title="Vendas e combinações não têm volta. Automação pode gerar punição no jogo.">Iniciar</button></div>
      <p id="tip" role="tooltip" hidden></p>
    </dialog>`;
  document.body.append(host);
  // Os atalhos do jogo não podem reagir ao que se digita aqui.
  host.addEventListener('keydown', event => event.stopPropagation());

  const get = selector => ui.querySelector(selector);
  const [bar, notice, card, events, options, board, list, tip] = ['bar', 'notice', 'card', 'events', 'options', 'board', 'list', 'tip'].map(id => get('#' + id));
  const boxes = [...board.querySelectorAll('.opt>input')];
  const running = () => bar.dataset.state !== 'off';
  // Os ícones são os do menu do jogo, que só aparece depois de entrar na conta.
  function dress(root) {
    for (const el of root.querySelectorAll('[data-tab]:empty')) {
      const source = document.querySelector('#tabs .nv[data-tab="' + el.dataset.tab + '"] img')?.src;
      if (source) el.append(Object.assign(new Image(), { src: source, alt: '' }));
    }
  }

  // Opções e fila, guardadas de uma vez para outra.
  // Baú que passou a existir depois entra ligado se vier ligado de fábrica.
  const FIRST = ['branco', 'ovo', 'divino'];
  let order = Object.keys(names), selected = FIRST, known = false, spot = null;
  const limits = {};
  const prefs = chrome.storage.local.get(['order', 'selected', 'options', 'spot', 'upto', 'what']).then(saved => {
    const { order: before = [] } = saved;
    if (Array.isArray(saved.selected)) selected = order.filter(key => (before.includes(key) ? saved.selected : FIRST).includes(key));
    order = [...new Set([...before.filter(key => order.includes(key)), ...order])];
    for (const input of boxes) if (typeof saved.options?.[input.id] === 'boolean') input.checked = saved.options[input.id];
    known = !!saved.options;
    if (saved.upto) get('#upto').value = saved.upto;
    if (saved.what) get('#what').value = saved.what;
    spot = saved.spot || null;
    place();
  });
  const plan = () => {
    const keys = order.filter(key => selected.includes(key));
    return [keys, Object.fromEntries(keys.map(key => [key, Number(limits[key]) || Infinity])), Object.fromEntries(boxes.map(input => [input.id, input.checked]))];
  };
  function save() {
    known = true;
    const [, , values] = plan();
    chrome.storage.local.set({ order, selected, options: values, upto: get('#upto').value, what: get('#what').value });
    // Com a sessão rodando, a mudança vale na hora.
    if (running()) change(...plan());
  }
  function link() {
    for (const [child, parent] of [['prepare', 'forge'], ['feed', 'team'], ['bids', 'shop']]) {
      get('#' + child).disabled = !get('#' + parent).checked;
      get('#' + child).parentElement.classList.toggle('off', !get('#' + parent).checked);
    }
  }
  // Cada baú é uma linha que se arrasta. Pelo teclado, as setas na alça fazem o mesmo.
  function queueRow(key) {
    const row = document.createElement('div'), label = key === 'dungeon' ? 'Masmorra (M)' : names[key];
    row.className = 'opt row';
    row.dataset.help = QUEUE + (MARKED[key] || '');
    row.innerHTML = `<button class="grip" aria-label="Mover ${label}" title="Segure e arraste">${sprite('grip')}</button>
      <label><input type="checkbox" aria-label="${label}">${sprite.chest(key)}${label}<b data-stock="${key}"></b></label>
      <input type="number" aria-label="Limite ${label}" min="1" step="1" placeholder="Todos">`;
    const [check, limit] = row.querySelectorAll('input'), grip = row.querySelector('.grip');
    limit.oninput = () => { limits[key] = limit.value; };
    check.onchange = () => {
      selected = check.checked ? [...selected, key] : selected.filter(k => k !== key);
      limit.disabled = !check.checked;
    };
    const move = to => {
      if (to === order.indexOf(key) || !order[to]) return;
      order = order.filter(k => k !== key).toSpliced(to, 0, key);
      save();
      renderQueue();
    };
    grip.onkeydown = event => {
      const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
      if (!step) return;
      event.preventDefault();
      move(order.indexOf(key) + step);
      grip.focus();
    };
    let to = 0;
    drag(row, () => {
      const from = to = order.indexOf(key), size = row.offsetHeight, last = order.length - 1;
      return (dx, dy) => {
        hint();
        list.className = 'sorting';
        to = within(Math.round(from + dy / size), last);
        row.style.translate = '0 ' + Math.max(-from * size, Math.min(dy, (last - from) * size)) + 'px';
        // Os outros abrem espaço para mostrar onde ele vai cair.
        order.forEach((other, i) => {
          if (other !== key) rows[other].style.translate = '0 ' + (i > from && i <= to ? -size : i < from && i >= to ? size : 0) + 'px';
        });
      };
    }, () => {
      list.className = '';
      for (const el of list.children) el.style.translate = '';
      move(to);
    });
    return row;
  }
  const rows = Object.fromEntries(order.map(key => [key, queueRow(key)]));
  function renderQueue() {
    for (const key of order) {
      const [check, limit] = rows[key].querySelectorAll('input');
      check.checked = selected.includes(key);
      limit.disabled = !check.checked;
    }
    list.append(...order.map(key => rows[key]));
    count();
  }
  function count() {
    for (const el of list.querySelectorAll('[data-stock]')) {
      const n = stock(el.dataset.stock);
      el.textContent = n;
      el.classList.toggle('some', n > 0);
    }
  }
  // Dica embaixo da linha, ou em cima dela quando não cabe.
  let over = null, later = 0;
  function hint(target, text = target?.dataset.help, wait = 350) {
    clearTimeout(later);
    tip.hidden = true;
    if (text) later = setTimeout(() => {
      Object.assign(tip, { textContent: text, hidden: false });
      const box = options.getBoundingClientRect(), row = target.getBoundingClientRect(), below = row.bottom - box.top + 5;
      tip.style.left = within(row.left - box.left + 6, box.width - tip.offsetWidth - 14) + 'px';
      tip.style.top = (below + tip.offsetHeight > box.height - 8 ? row.top - box.top - tip.offsetHeight - 6 : below) + 'px';
    }, wait);
  }
  function openOptions() {
    link();
    renderQueue();
    dress(options);
    get('#go').textContent = running() ? 'Pronto' : 'Iniciar';
    options.style.translate = '';
    if (!options.open) options.showModal();
  }
  board.onchange = () => { link(); save(); };
  board.onpointerover = event => {
    const row = event.target.closest('[data-help]');
    if (row !== over) hint(over = row);
  };
  board.onpointerleave = () => hint(over = null);
  board.addEventListener('focusin', event => { if (event.target.matches(':focus-visible')) hint(event.target.closest('[data-help]')); });
  options.onclose = () => hint(over = null);
  // Só o fundo escuro tem a própria janela como alvo.
  options.onpointerdown = event => { if (event.target === options) options.close(); };
  get('#prefs').onclick = async () => { await prefs; openOptions(); };
  get('#close').onclick = () => options.close();
  get('#log').onclick = saveLog;

  // Aviso que aparece embaixo da plaquinha e some sozinho.
  let hush = 0;
  function say(text, ms = 8000) {
    clearTimeout(hush);
    notice.textContent = text;
    notice.hidden = !text;
    place();
    if (text && ms) hush = setTimeout(() => { notice.hidden = true; }, ms);
  }
  // Recado de quem tentou iniciar: com a janela aberta, sai do próprio botão.
  const tell = (text, button = '#go') => { if (options.open) hint(get(button), text, 0); else say(text); };
  // Aviso que já traz a opção que resolve. Fica na tela até alguém responder.
  function offer(text, id) {
    say(text, 0);
    const button = Object.assign(document.createElement('button'), { className: 'cta', textContent: get('#' + id).parentElement.textContent.trim() });
    button.onclick = event => {
      if (!event.isTrusted) return;
      get('#' + id).checked = true;
      say('');
      save();
    };
    notice.append(button);
  }

  let since = 0;
  async function begin() {
    await prefs;
    for (const input of list.querySelectorAll('input[type=number]')) if (!input.reportValidity()) return;
    const [keys, counts, values] = plan(), busy = tasks.some(id => values[id]);
    if (!keys.length && !busy) return tell('Ligue ao menos um baú ou uma atividade.');
    if (!await enter()) return tell('Entre na sua conta do jogo para eu começar.');
    if (running()) return;
    if (!values.continuous && !keys.some(stock) && !busy) return tell('Não há baús para abrir agora.');
    options.close();
    save();
    launch(keys, counts, values);
  }
  function wake(from = Date.now()) {
    since = from;
    say('');
    mood('on');
  }
  function launch(keys, counts, values, from) {
    wake(from);
    start(keys, counts, values, since);
  }
  // Só a Forja: com a sessão rodando ela entra na próxima brecha, e parada ela trabalha e para sozinha.
  get('#fuse').onclick = async event => {
    if (!event.isTrusted) return;
    await prefs;
    if (!await enter()) return tell('Entre na sua conta do jogo para eu começar.', '#fuse');
    options.close();
    if (running()) say('Já vou para a Forja.');
    else wake();
    fuse(Number(get('#upto').value), get('#what').value, plan()[2]);
  };
  function mood(state, why) {
    bar.dataset.state = state;
    get('#start').hidden = state !== 'off';
    get('#stop').hidden = state === 'off';
    get('#resume').hidden = state !== 'alert';
    if (state === 'alert') say(why, 0);
  }
  // Na primeira vez, mostra o que ela vai fazer antes de começar.
  get('#start').onclick = async event => {
    if (!event.isTrusted) return;
    await prefs;
    known ? begin() : openOptions();
  };
  get('#go').onclick = event => { if (running()) options.close(); else if (event.isTrusted) begin(); };
  get('#resume').onclick = event => { if (event.isTrusted) resume(); };
  get('#stop').onclick = () => stop();
  get('#update').onclick = () => say('Instale na aba que abriu e recarregue o jogo. A sessão continua sozinha.', 25000);

  function tick() {
    const minutes = Math.floor((Date.now() - since) / 60000), hours = Math.floor(minutes / 60);
    get('#clock').textContent = !running() || get('#label').textContent !== 'Rodando' || !minutes ? '' :
      hours >= 24 ? Math.floor(hours / 24) + 'd ' + hours % 24 + 'h' : hours ? hours + 'h ' + minutes % 60 + 'min' : minutes + 'min';
  }
  setInterval(() => { tick(); if (card.matches(':popover-open')) draw(); }, 30000);

  // A primeira frase é o que aconteceu. O resto abre com um clique.
  const split = line => line.match(/^(.+?[.!?])\s+(?=[A-ZÀ-Ü])(.+)$/s)?.slice(1) || [line, ''];
  function entry({ t, line, tab }) {
    const item = document.createElement('li'), [head, more] = split(line), when = new Date(t);
    item.className = 'ev';
    item.dataset.message = line;
    item.innerHTML = (more ? '<details><summary>' : '<div>') + '<span data-tab="' + (tab || 'jogar') + '"></span><span></span><time></time>' + (more ? '</summary><p></p></details>' : '</div>');
    item.querySelector('span:last-of-type').textContent = head;
    Object.assign(item.querySelector('time'), { textContent: when.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }), title: when.toLocaleString('pt-BR') });
    if (more) item.querySelector('p').textContent = more;
    return item;
  }
  // A curva do Poder no dia. Passando o mouse, o número grande mostra o valor daquela hora.
  async function draw() {
    const { power, sums } = await today(), curve = get('#curve');
    get('#today').hidden = !power.length;
    if (!power.length) return;
    const first = power[0], last = power.at(-1), grew = last.v - first.v, width = curve.clientWidth || 332, top = Math.max(...power.map(p => p.v));
    const x = p => Math.round((p.t - first.t) / (last.t - first.t || 1) * (width - 6) * 10) / 10 + 1, y = p => Math.round((56 - p.v / top * 50) * 10) / 10;
    const line = power.map((p, i) => (i ? 'L' : 'M') + x(p) + ' ' + y(p)).join('');
    const show = p => {
      get('#power').textContent = short(p.v);
      get('#grew').textContent = p === last ? (grew < 0 ? '−' : '+') + short(Math.abs(grew)) + ' hoje' : 'às ' + new Date(p.t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      const mark = '<circle class="dot" cx="' + x(p) + '" cy="' + y(p) + '" r="4"/>';
      curve.querySelector('g').innerHTML = p === last ? mark : '<path class="hair" d="M' + x(p) + ' 2V56"/>' + mark;
    };
    curve.toggleAttribute('hidden', power.length < 3);
    curve.setAttribute('viewBox', '0 0 ' + width + ' 58');
    curve.setAttribute('aria-label', 'Poder da equipe hoje: de ' + short(first.v) + ' para ' + short(last.v));
    curve.innerHTML = '<path class="area" d="' + line + 'V56H1z"/><path class="line" d="' + line + '"/><g></g>';
    show(last);
    curve.onpointermove = event => {
      const at = event.clientX - curve.getBoundingClientRect().left;
      show(power.reduce((a, b) => Math.abs(x(b) - at) < Math.abs(x(a) - at) ? b : a));
    };
    curve.onpointerleave = () => show(last);
    get('#sums').replaceChildren(...sums.filter(([, n]) => n).map(([tab, n, what]) => {
      const item = document.createElement('li');
      item.title = what;
      item.innerHTML = '<span data-tab="' + tab + '"></span>' + n;
      return item;
    }));
    dress(card);
  }
  today(true).then(({ notes }) => events.append(...notes.map(entry)));
  card.addEventListener('beforetoggle', event => {
    if (event.newState !== 'open') return;
    notice.hidden = notice.hidden || bar.dataset.state !== 'alert';
    dress(card);
    place();
    draw();
  });

  // A plaquinha guarda o lugar como parte do espaço livre, de 0 a 1: encostada em um canto, continua nele em
  // qualquer tamanho de janela. Sem lugar escolhido, fica ao lado do logo, onde não tampa nada do jogo.
  const even = n => Math.round(n / 2) * 2, within = (n, max) => Math.max(0, Math.min(n, max));
  function place() {
    const { clientWidth: W, clientHeight: H } = document.documentElement, w = bar.offsetWidth, h = bar.offsetHeight;
    const logo = document.querySelector('.brand')?.getBoundingClientRect();
    const x = even(within(spot ? spot.x * (W - w) : logo?.width ? logo.right + 14 : (W - w) / 2, W - w));
    const y = even(within(spot ? spot.y * (H - h) : 6, H - h)), below = y + h / 2 < H / 2;
    Object.assign(bar.style, { left: x + 'px', top: y + 'px' });
    for (const [box, wide] of [[card, 364], [notice, 344]]) {
      Object.assign(box.style, { left: even(within(x, W - Math.min(wide, W - 20) - 10)) + 'px', top: below ? y + h + 12 + 'px' : 'auto',
        bottom: below ? 'auto' : H - y + 12 + 'px', maxHeight: (below ? H - y - h : y) - 26 + 'px' });
    }
  }
  // Segurar e arrastar. Sem sair do lugar, continua sendo um clique.
  function drag(handle, hold, drop) {
    handle.addEventListener('pointerdown', down => {
      if (down.button || down.target.closest('input[type=number]')) return;
      const move = hold();
      let held = false;
      const track = event => {
        const dx = event.clientX - down.clientX, dy = event.clientY - down.clientY;
        if (!held && Math.hypot(dx, dy) < 5) return;
        if (!held) { held = true; handle.setPointerCapture(down.pointerId); handle.classList.add('held'); }
        move(dx, dy);
      };
      const release = () => {
        removeEventListener('pointermove', track);
        for (const type of ['pointerup', 'pointercancel']) removeEventListener(type, release);
        handle.classList.remove('held');
        if (!held) return;
        drop?.();
        // Soltar também conta como clique para o navegador. Este não pode abrir nada.
        const swallow = event => { event.preventDefault(); event.stopPropagation(); };
        handle.addEventListener('click', swallow, { capture: true, once: true });
        setTimeout(() => handle.removeEventListener('click', swallow, true), 60);
      };
      addEventListener('pointermove', track);
      for (const type of ['pointerup', 'pointercancel']) addEventListener(type, release);
    });
  }
  drag(bar, () => {
    const { left, top } = bar.getBoundingClientRect(), { clientWidth: W, clientHeight: H } = document.documentElement;
    const room = [Math.max(1, W - bar.offsetWidth), Math.max(1, H - bar.offsetHeight)];
    return (dx, dy) => { spot = { x: within(left + dx, room[0]) / room[0], y: within(top + dy, room[1]) / room[1] }; place(); };
  }, () => chrome.storage.local.set({ spot }));
  drag(options.querySelector('header'), () => {
    const [x, y] = [0, 1].map(i => parseFloat(options.style.translate.split(' ')[i]) || 0);
    return (dx, dy) => { options.style.translate = x + dx + 'px ' + (y + dy) + 'px'; };
  });
  const resized = new ResizeObserver(place);
  for (const el of [bar, document.querySelector('.brand')]) if (el) resized.observe(el);
  addEventListener('resize', place);

  return {
    host,
    // Sessão que a recarga da página interrompeu: mesma fila, com as opções salvas no painel.
    // Volta com a lista da janela: um baú que só existe na versão nova já entra na sessão.
    async restore(counts, from) {
      await prefs;
      const [keys, limits, values] = plan();
      launch(keys, { ...limits, ...counts }, values, from);
    },
    update(next, url) {
      const button = get('#update'), told = !button.hidden && button.dataset.version === next;
      Object.assign(button, { href: url, title: 'Versão ' + next + ' disponível', hidden: false });
      button.dataset.version = next;
      if (!told) say('Versão ' + next + ' disponível.');
    },
    message(title, text) {
      get('#label').textContent = title;
      get('#now').textContent = text;
      tick();
      if (options.open) count();
    },
    mood,
    offer,
    note(line, tab, loud) {
      if (events.firstChild?.dataset.message === line) return;
      events.prepend(entry({ t: Date.now(), line, tab }));
      if (events.childElementCount > 60) events.lastChild.remove();
      if (card.matches(':popover-open')) { dress(card); draw(); } else if (loud) say(split(line)[0]);
    },
    finish(text) {
      mood('off');
      this.message('Sentinela', text);
      say(text, 12000);
    }
  };
}
// Registro da sessão para diagnóstico e para o diário do painel. Fica no armazenamento local da extensão e
// só sai do navegador quando alguém clica na versão, na janela de opções, que baixa um arquivo JSON.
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
  return { version, add, fail, touch, flush, read, download };
}
// A fórmula de Poder do próprio jogo (docs/03), para comparar peças, heróis e anúncios sem equipar
// nada. Só faz contas, não toca na página. testes/poder.cjs confere contra valores do jogo real.
function createPower() {
  const RARITY = ['Comum', 'Incomum', 'Raro', 'Épico', 'Lendário', 'Mítico', 'Supremo', 'Celestial', 'Divino'];
  const MULT = [1, 1.2, 1.4, 1.6, 1.8, 2, 3, 4, 5];
  const XP = [1, 1.2, 1.44, 1.728, 2.0736, 2.48832, 2.985984, 3.58, 4.3];
  const SLOTS = ['Arma', 'Capacete', 'Peitoral', 'Calça', 'Bota', 'Acessório'];
  const STATS = { Ataque: 'atk', Defesa: 'def', 'Vel. de Ataque': 'as', 'Vel. de Movimento': 'ms', Crítico: 'crit', Suporte: 'sup', Vida: 'hp' };
  const ROLES = {
    Tanque: { hp: 3, dmg: 0.6, pace: 1.4, weight: { dps: 0.09, ehp: 0.19 } },
    DPS: { hp: 1, dmg: 1.3, pace: 1.1, weight: { dps: 0.3, ehp: 0.03 } },
    Curandeiro: { hp: 1.15, dmg: 0.5, pace: 1.3, support: true, weight: { dps: 0.08, ehp: 0.05, cura: 0.18, forca: 0.05 } },
    Amplificador: { hp: 1.25, dmg: 0.75, pace: 1.2, support: true, weight: { dps: 0.1, ehp: 0.02, forca: 0.25, cura: 0.05 } },
    Supressor: { hp: 1.2, dmg: 0.8, pace: 1.2, support: true, weight: { dps: 0.14, ehp: 0.02, forca: 0.22 } }
  };
  // Bônus de conjunto com 2, 4 e 6 peças. Só o que entra na conta do Poder.
  const SETS = [
    [/Rúnic/, { 2: { abilPow: 0.12 }, 4: { abilPow: 0.25, cdr: 0.12 }, 6: { abilPow: 0.32, cdr: 0.15, extraHits: 1 } }],
    [/Bastião/, { 2: { def: 20 }, 4: { def: 45, dmgRed: 0.08 }, 6: { def: 60, dmgRed: 0.1, shieldPow: 0.15 } }],
    [/Andarilho/, { 2: { ms: 20, dodge: 0.05 }, 4: { ms: 20, as: 14, dodge: 0.12 }, 6: { ms: 25, as: 18, crit: 10, dodge: 0.14, bossDmg: 0.12 } }],
    [/Alad[ao]/, { 2: { crit: 10 }, 4: { crit: 20, critDmg: 0.12 }, 6: { crit: 24, atk: 4, critDmg: 0.18 } }],
    [/Sagrad[ao]/, { 2: { sup: 20 }, 4: { sup: 35, healPow: 0.15, shieldPow: 0.15 }, 6: { sup: 45, healPow: 0.22, shieldPow: 0.22, bossDmg: 0.1 } }],
    [/Sombri[ao]/, { 2: { as: 8 }, 4: { as: 14, critDmg: 0.1 }, 6: { as: 18, crit: 8, critDmg: 0.15 } }],
    [/da Hidra/, { 2: { atk: 6, def: 15 }, 4: { atk: 10, def: 30, crit: 10, bossDmg: 0.12 }, 6: { atk: 14, def: 40, crit: 15, bossDmg: 0.18, critDmg: 0.15 } }],
    [/do Infinito/, { 2: { sup: 10, def: 10 }, 4: { atk: 8, sup: 20, as: 8, cdr: 0.06, abilPow: 0.08 }, 6: { atk: 12, sup: 30, as: 12, cdr: 0.1, abilPow: 0.12 } }],
    [/do Guia/, { 2: { sup: 15, def: 8 }, 4: { sup: 26, def: 14, healPow: 0.1, shieldPow: 0.1, buffDur: 0.08 }, 6: { sup: 40, def: 20, healPow: 0.18, shieldPow: 0.18, buffDur: 0.12 } }],
    [/do Flagelo/, { 2: { sup: 15 }, 4: { sup: 28, as: 8, debDmg: 0.06, buffDur: 0.1 }, 6: { sup: 38, as: 12, debDmg: 0.09, buffDur: 0.15 } }],
    [/do Colosso/, { 2: { hp: 20 }, 4: { hp: 40, def: 15, dmgRed: 0.05, setTitan: 0.016 }, 6: { hp: 55, def: 20, dmgRed: 0.07, setTitan: 0.024 } }],
    [/do Arauto/, { 2: { sup: 15 }, 4: { sup: 28, buffDur: 0.12, cdr: 0.06 }, 6: { sup: 38, as: 10, buffDur: 0.18, cdr: 0.1 } }]
  ];
  const SCALE = [0.4, 0.5, 0.62, 0.78, 1, 1.15, 1.35, 1.55, 1.75];
  const FLAT = ['atk', 'def', 'as', 'ms', 'crit', 'sup', 'hp'];
  const LINES = [
    ['abilPow', /\+([\d,]+)% Poder das habilidades/], ['cdr', /-([\d,]+)% Recarga das habilidades/],
    ['buffDur', /\+([\d,]+)% Duração de efeitos/], ['healPow', /curas curam \+([\d,]+)%/],
    ['shieldPow', /escudos absorvem \+([\d,]+)%/], ['bossDmg', /\+([\d,]+)% de dano contra mini bosses e bosses/],
    ['dmgRed', /Recebe ([\d,]+)% a menos de dano/], ['dodge', /\+([\d,]+)% de chance de esquiva/],
    ['critDmg', /\+([\d,]+)% de dano crítico/], ['xpGain', /\+([\d,]+)% de EXP para a equipe/],
    ['goldGain', /\+([\d,]+)% de ouro para a equipe/], ['moveSpd', /\+([\d,]+)% de velocidade de movimento da equipe/], ['debDmg', /\+([\d,]+)% de dano em inimigos enfraquecidos/],
    ['debPow', /efeitos negativos ficam ([\d,]+)% mais fortes/], ['bufPow', /bônus de ataque para a equipe ficam ([\d,]+)% mais fortes/]
  ];
  const number = text => Number(text.replace(',', '.'));

  // As linhas da carta já vêm com o refino e a linha extra do +6 somados.
  function parseItem({ name, slot, rank, lines }) {
    const stats = {}, mods = {};
    for (const line of lines) {
      const flat = line.match(/\+(\d+) (Ataque|Defesa|Vel\. de Ataque|Vel\. de Movimento|Crítico|Suporte|Vida)\s*$/);
      if (flat) stats[STATS[flat[2]]] = (stats[STATS[flat[2]]] || 0) + Number(flat[1]);
      const hits = line.match(/\+(\d+) Golpes\/alvos extras/);
      if (hits) mods.extraHits = Number(hits[1]);
      for (const [key, pattern] of LINES) {
        const found = line.match(pattern);
        if (found) mods[key] = (mods[key] || 0) + number(found[1]) / 100;
      }
    }
    return { name, slot, rank, set: SETS.findIndex(([pattern]) => pattern.test(name)), stats, mods };
  }

  function bonusOf(items) {
    const groups = new Map(), stats = {}, mods = {};
    for (const item of items) if (item.set >= 0) groups.set(item.set, [...(groups.get(item.set) || []), item.rank]);
    for (const [set, ranks] of groups) {
      const pieces = [6, 4, 2].find(n => ranks.length >= n);
      if (!pieces) continue;
      const best = ranks.sort((a, b) => b - a).slice(0, pieces);
      const mean = best.reduce((a, b) => a + b, 0) / pieces, low = Math.floor(mean);
      const scale = low >= SCALE.length - 1 ? SCALE.at(-1) : Math.round((SCALE[low] + (SCALE[low + 1] - SCALE[low]) * (mean - low)) * 1000) / 1000;
      for (const [key, value] of Object.entries(SETS[set][1][pieces])) {
        if (FLAT.includes(key)) stats[key] = (stats[key] || 0) + Math.round(value * scale);
        else mods[key] = (mods[key] || 0) + (key === 'extraHits' ? value : Math.round(value * scale * 1000) / 1000);
      }
    }
    return { stats, mods };
  }

  const smin = (a, b, n) => (a ** -n + b ** -n) ** (-1 / n);
  const pace = level => (1 + 0.001 * (level - 1)) * (1 + 0.01 * 94) / (1 + 0.001 * 94);

  function core(role, mult, raw, level, mods) {
    const r = ROLES[role], growth = 1.025 ** (level - 1), slow = pace(level);
    const sup = raw.sup * growth, as = raw.as * slow, crit = raw.crit * slow;
    const atk = r.support ? (raw.atk * growth + 0.5 * sup) / 1.5 : raw.atk * growth;
    const hit = atk * mult * (1 + (mods.petDmg || 0)) * r.dmg;
    const interval = r.pace / smin(1 + as / 120, r.pace / 0.22, 4);
    const chance = smin(crit / (crit + 180), 1.5, 4), critical = 1.5 + smin(crit / 400, 5, 4) + (mods.critDmg || 0);
    const guard = raw.def * slow, reduction = smin(guard / (guard + 250), 0.55, 4);
    const extraLife = raw.hp ? 3 * raw.hp : 0, life = 80 + 2.4 * raw.def;
    const maxHp = (life + extraLife) * growth * mult * r.hp * (1 + (mods.petHp || 0));
    const titan = mods.setTitan ? maxHp * mods.setTitan : 0;
    return { dps: (hit + titan) / interval * (1 + chance * (critical - 1)), maxHp, reduction,
      titan: titan ? (hit + 0.3 * titan) / (hit + titan) : 1, lifeShare: extraLife ? (life + 0.3 * extraLife) / (life + extraLife) : 1,
      cure: sup * mult, force: smin(1 + raw.sup * slow / 170, 5, 4), dodge: Math.min(0.6, mods.dodge || 0) };
  }
  function parts(role, c, mods) {
    const skill = 0.6 + 0.4 * (1 + (mods.abilPow || 0)) / Math.max(0.5, 1 - (mods.cdr || 0));
    const effect = role === 'Amplificador' ? mods.bufPow || 0 : role === 'Supressor' ? mods.debPow || 0 : 0;
    return { dps: Math.max(1e-9, c.dps * c.titan * skill * (1 + ((mods.bossDmg || 0) + 0.5 * (mods.debDmg || 0)) * 0.5)),
      ehp: Math.max(1e-9, c.maxHp * c.lifeShare / (1 - c.reduction) / (1 - Math.min(0.75, c.dodge)) * (1 + Math.min(0.6, mods.dmgRed || 0))),
      cura: Math.max(1e-9, c.cure * (1 + (mods.abilPow || 0)) * (1 + (mods.healPow || 0) * 0.5 + (mods.shieldPow || 0) * 0.5)),
      forca: Math.max(1e-9, c.force * (1 + (mods.buffDur || 0) * 0.5) * (1 + effect)) };
  }
  const EVEN = { atk: 100, def: 100, sup: 100, as: 100, ms: 100, crit: 100 }, references = new Map();
  function reference(role, mult, level) {
    const key = role + mult + '|' + level;
    if (!references.has(key)) {
      const c = core(role, mult, EVEN, level, {});
      references.set(key, { power: c.dps * 2 + c.maxHp * 0.2 + (ROLES[role].support ? c.cure * 1.5 : 0), parts: parts(role, c, {}) });
    }
    return references.get(key);
  }

  // hero: { role, rank, level, base: { atk, def, as, ms, crit, sup }, pet }. Na comparação de peças e heróis
  // o pet fica de fora: ele muda pouco a ordem e troca de dono junto.
  const powerOf = (hero, items) => measure(hero, items).power;
  function measure(hero, items) {
    const raw = { hp: 0, ...hero.base }, mods = { ...hero.pet };
    const bonus = bonusOf(items);
    for (const { stats, mods: extra } of [...items, bonus]) {
      for (const key in stats) raw[key] = (raw[key] || 0) + stats[key];
      for (const key in extra) mods[key] = (mods[key] || 0) + extra[key];
    }
    mods.cdr = Math.min(0.5, mods.cdr || 0);
    const { weight } = ROLES[hero.role], ref = reference(hero.role, MULT[hero.rank], hero.level);
    const mine = parts(hero.role, core(hero.role, MULT[hero.rank], raw, hero.level, mods), mods);
    let sum = 0, total = 0;
    for (const key in weight) { sum += weight[key] * Math.log(mine[key] / ref.parts[key]); total += weight[key]; }
    return { power: ref.power * Math.exp(sum / total), raw };
  }

  // EXP somada do nível 1 até cada nível, sem o fator da raridade.
  const CURVE = [[1, 1], [2, 21], [5, 178], [10, 735], [20, 7528], [34, 55122], [50, 225541], [65, 579870], [86, 1580942],
    [105, 3177338], [120, 4972995], [150, 10204344], [200, 23997082], [250, 45189232], [300, 74281508], [400, 160166854], [456, 225932039]];
  const TAIL = 1291109;
  function between(points, x, from, to) {
    const i = Math.max(1, points.findIndex(p => p[from] >= x)), [a, b] = [points[i - 1], points[i]];
    return Math.exp(Math.log(a[to]) + (Math.log(x) - Math.log(a[from])) / (Math.log(b[from]) - Math.log(a[from])) * (Math.log(b[to]) - Math.log(a[to])));
  }
  const [top, all] = CURVE.at(-1), growth = 1.04;
  const spent = level => level >= top ? all + TAIL * (growth ** (level - top) - 1) / (growth - 1) : between(CURVE, Math.max(1, level), 0, 1);
  const expOf = hero => spent(hero.level) * XP[hero.rank];
  function levelAfter(hero, exp) {
    const sum = spent(hero.level) + exp / XP[hero.rank];
    return sum >= all ? top + Math.log(1 + (sum - all) * (growth - 1) / TAIL) / Math.log(growth) : between(CURVE, Math.max(1, sum), 1, 0);
  }

  // Distribui as peças para a equipe somar o máximo de Poder. O botão do jogo soma ganhos em %, e por
  // isso já deu a melhor arma ao tanque. Aqui 1% do herói mais forte vale mais que 1% do mais fraco.
  // O bônus de EXP vale só pelo maior anel da equipe, até 30%. Conta como Poder futuro: cada 1% de EXP vira
  // perto de 2% de Poder em 14 dias (expWorth). Poder a mais hoje também traz um pouco mais de EXP (perto de
  // 0,2% por 1%), então, na comparação com ele, o bônus de EXP vale 1,5.
  const XP_CAP = 0.3, FEW = 6, RING = 'Acessório', ahead = exp => (1 + exp) ** 1.5;
  const expBonus = item => Math.min(XP_CAP, item?.mods.xpGain || 0);
  // Por ponto, medido em sete dias no motor do jogo: o Suporte de um Amplificador fortalece os DPS, e a equipe
  // anda na média das cinco velocidades, então Movimento em qualquer herói vira EXP (docs/10).
  const SUPPORT = 0.0003, MOVE = 0.0002;
  // "Velocidade de movimento da equipe" soma entre todas as peças e encurta a caminhada, que é quase metade de
  // cada luta repetida. O ganho satura: 17% rendem perto de 4% de EXP, e os 15% seguintes, menos de 2%.
  const moveBonus = item => item?.mods.moveSpd || 0, stride = move => 1 + 0.1 * (1 - Math.exp(-5 * Math.min(0.5, move)));
  function workshop(heroes, items) {
    let strength = 0;
    const fixed = item => item.pinned && heroes.some(h => h.id === item.owner);
    const free = Object.fromEntries(SLOTS.map(slot => [slot, items.filter(i => i.slot === slot && !fixed(i))]));
    const locked = (h, slot) => items.find(i => i.slot === slot && i.owner === h.id && fixed(i));
    // Suporte e Movimento das peças entram como parte do Poder da equipe inteira.
    const wear = (h, kit) => {
      const { power, raw } = measure(h, Object.values(kit).filter(Boolean)), more = key => raw[key] - h.base[key];
      return power * (h.factor || 1) + strength * (MOVE * more('ms') + (h.role === 'Amplificador' ? SUPPORT * more('sup') : 0));
    };
    const moves = (kits, except) => kits.reduce((sum, kit) => sum + SLOTS.reduce((n, slot) => n + (slot === except ? 0 : moveBonus(kit[slot])), 0), 0);
    const total = kits => heroes.reduce((sum, h, i) => sum + wear(h, kits[i]), 0) *
      ahead(Math.max(0, ...kits.map(kit => expBonus(kit[RING])))) * stride(moves(kits));
    const ranked = list => list.sort((a, b) => b.value - a.value);

    // Com as outras vagas paradas, testa todas as combinações das melhores peças de uma vaga.
    const optionsOf = (kits, slot, h, i) => {
      const pin = locked(h, slot);
      return ranked((pin ? [pin] : [null, ...free[slot]]).map(item => ({ item, value: wear(h, { ...kits[i], [slot]: item }) })));
    };
    function settle(kits, slot, lists) {
      const choices = lists.map((options, i) => {
        const keep = options.slice(0, FEW);
        const ring = slot === RING && options.reduce((best, o) => expBonus(o.item) > expBonus(best?.item) ? o : best, null);
        const quick = options.filter(o => moveBonus(o.item)).sort((a, b) => moveBonus(b.item) - moveBonus(a.item)).slice(0, 3);
        for (const extra of [ring, ...quick, options.find(o => !o.item), options.find(o => o.item === kits[i][slot])]) if (extra && !keep.includes(extra)) keep.push(extra);
        return ranked(keep);
      });
      const others = slot === RING ? 0 : Math.max(0, ...kits.map(kit => expBonus(kit[RING])));
      // O que ainda dá para somar com os próximos heróis. Corta os caminhos que já não alcançam o melhor.
      const rest = choices.map((_, i) => choices.slice(i).reduce((sum, options) => sum + options[0].value, 0)).concat(0);
      const faster = choices.map((_, i) => choices.slice(i).reduce((sum, options) => sum + Math.max(...options.map(o => moveBonus(o.item))), 0)).concat(0);
      const cap = slot === RING ? Math.max(0, ...choices.flat().map(o => expBonus(o.item))) : others;
      const used = new Set();
      let best = null;
      (function walk(i, sum, exp, move, picked) {
        if (best && (sum + rest[i]) * ahead(cap) * stride(move + faster[i]) <= best.score * (1 + 1e-9)) return;
        if (i === heroes.length) {
          const score = sum * ahead(exp) * stride(move);
          if (!best || score > best.score * (1 + 1e-9)) best = { score, picked };
          return;
        }
        for (const { item, value } of choices[i]) {
          if (item && used.has(item)) continue;
          if (item) used.add(item);
          walk(i + 1, sum + value, Math.max(exp, slot === RING ? expBonus(item) : 0), move + moveBonus(item), [...picked, item]);
          if (item) used.delete(item);
        }
      })(0, 0, others, moves(kits, slot), []);
      return best;
    }
    function improve(start) {
      let kits = start.map(kit => ({ ...kit })), score = total(kits);
      for (let round = 0; round < 6; round++) {
        const before = score;
        for (const slot of SLOTS) {
          const { picked } = settle(kits, slot, heroes.map((h, i) => optionsOf(kits, slot, h, i)));
          kits = kits.map((kit, i) => ({ ...kit, [slot]: picked[i] }));
        }
        score = total(kits);
        if (!(score > before * 1.0005)) break;
      }
      return { kits, score };
    }
    const kitOf = pick => heroes.map(h => Object.fromEntries(SLOTS.map(slot => [slot, pick(h, slot) || null])));
    const now = kitOf((h, slot) => items.find(i => i.slot === slot && i.owner === h.id)), bare = kitOf(locked);
    strength = heroes.reduce((sum, h, i) => sum + powerOf(h, Object.values(now[i]).filter(Boolean)), 0);
    // O bônus de conjunto só aparece com a segunda peça, então cada conjunto também serve de ponto de partida.
    const starts = [now, bare];
    heroes.forEach((h, i) => {
      for (const set of new Set(items.filter(item => item.set >= 0 && !fixed(item)).map(item => item.set))) {
        const kit = { ...bare[i] };
        for (const slot of SLOTS) kit[slot] ||= free[slot].filter(item => item.set === set).sort((a, b) => b.rank - a.rank)[0] || null;
        if (Object.values(kit).filter(item => item?.set === set).length > 1) starts.push(bare.map((other, k) => k === i ? kit : other));
      }
    });
    let best = starts.map(improve).sort((a, b) => b.score - a.score)[0], lists = {};
    const listsOf = slot => lists[slot] ||= heroes.map((h, i) => optionsOf(best.kits, slot, h, i));
    return {
      now: total(now),
      get kits() { return best.kits; },
      get score() { return best.score; },
      get used() { return new Set(best.kits.flatMap(kit => Object.values(kit)).filter(Boolean).map(item => item.id)); },
      // Ganho em % (logaritmo) que uma peça de fora traria, já passando a antiga para outro herói.
      gain(item) {
        const tried = listsOf(item.slot).map((options, i) => locked(heroes[i], item.slot) ? options :
          ranked([...options, { item, value: wear(heroes[i], { ...best.kits[i], [item.slot]: item }) }]));
        return Math.log(settle(best.kits, item.slot, tried).score / best.score);
      },
      add(item) {
        free[item.slot].push(item);
        best = improve(best.kits);
        lists = {};
      }
    };
  }

  // Refino: bônus de cada nível, custo médio somado do +0 até ele, já com as falhas (docs/02, 4.2 e 4.3), e a
  // linha extra do +6 espalhada entre os seis atributos.
  const BONUS = [0, 0.03, 0.06, 0.09, 0.13, 0.17, 0.22], FRAGS = [0, 10, 30, 60, 116, 218, 417], COINS = [0, 1, 3, 7, 16.6, 37.6, 85.4];
  const COIN = { 4: 6000, 5: 15000, 6: 40000, 7: 100000, 8: 250000 }, EXTRA = { 4: 23, 5: 28, 6: 35.5, 7: 46, 8: 62 };
  function refined(item, level) {
    const factor = (1 + BONUS[level]) / (1 + BONUS[item.refine]), stats = {};
    for (const key in item.stats) stats[key] = item.stats[key] * factor;
    if (level === 6) for (const key of FLAT.slice(0, 6)) stats[key] = (stats[key] || 0) + EXTRA[item.rank] / 6;
    return { ...item, stats };
  }
  // Os refinos que mais fortalecem a equipe pelo que custam, até o ouro acabar. Primeiro cada peça até o +3,
  // que nunca falha, depois até o +6.
  // "least" é o tier mínimo que a Forja refina (rotinas.js): o que está abaixo logo será trocado.
  const REFINED = ['Arma', 'Peitoral', 'Calça', 'Bota'];
  function refinePlan(heroes, kits, gold, lower = false, price = 1 / 150, coin = 1 / 1.2e6) {
    const ranks = kits.flatMap(kit => REFINED.map(slot => kit[slot]?.rank).filter(rank => rank >= 0)).sort((a, b) => a - b), least = lower ? 4 : Math.min(5, ranks[ranks.length >> 1]);
    const strength = heroes.map((h, i) => powerOf(h, Object.values(kits[i]).filter(Boolean))), all = strength.reduce((a, b) => a + b, 0), steps = [];
    heroes.forEach((h, i) => {
      for (const slot of REFINED) {
        let item = kits[i][slot], before = strength[i];
        if (!COIN[item?.rank] || item.rank < least || !(item.refine >= 0)) continue;
        for (const level of [3, 6]) {
          if (item.refine >= level) continue;
          const next = { ...refined(item, level), refine: level }, after = powerOf(h, Object.values({ ...kits[i], [slot]: next }).filter(Boolean));
          const cost = { frags: FRAGS[level] - FRAGS[item.refine], gold: (COINS[level] - COINS[item.refine]) * COIN[item.rank] };
          steps.push({ ...cost, gain: (after - before) / all, worth: (after - before) / (cost.frags * price + cost.gold * coin) });
          item = next;
          before = after;
        }
      }
    });
    let left = gold;
    return steps.sort((a, b) => b.worth - a.worth).filter(step => step.gain > 0 && step.gold <= left && (left -= step.gold, true));
  }
  // Ganho e ouro gasto com os primeiros fragmentos do plano. O último passo entra pela metade que couber.
  function refineGain(plan, frags) {
    const sum = { gain: 0, gold: 0 };
    for (const step of plan) {
      const part = Math.min(1, frags / step.frags);
      if (!(part > 0)) break;
      sum.gain += step.gain * part;
      sum.gold += step.gold * part;
      frags -= step.frags;
    }
    return sum;
  }

  // Troca de herói. Quem chega em nível baixo alcança os outros em um ou dois dias, porque os primeiros
  // níveis custam pouco. Pesa os próximos 14 dias.
  const DAYS = [[0, 0.05], [1, 0.1], [3, 0.2], [7, 0.3], [14, 0.35]];
  // A EXP por minuto cresce junto com a equipe, perto de 10% ao dia.
  const over = (rate, value) => DAYS.reduce((sum, [day, weight]) => sum + weight * value(rate * 1440 * day * (1 + day / 10)), 0);
  // Peças trocam de dono entre os da mesma função, então quem for mais forte no dia fica com as melhores.
  const deal = table => {
    const pick = (i, used) => i === table.length ? 0 : Math.max(...table[i].map((value, k) => used.includes(k) ? -Infinity : value + pick(i + 1, [...used, k])));
    return pick(0, []);
  };
  // Amplificador vale pelo que soma aos outros, e o número Poder quase não mostra isso. Medido em sete dias no
  // motor do jogo: qualquer um no lugar do tanque ou do curandeiro dá perto de 1,7 vez o Poder. Entre eles contam
  // o Suporte, que é a força dos bônus, e a Velocidade de Movimento, porque a equipe anda na média das cinco. A
  // raridade pesa pouco: a menor sobe mais níveis (docs/10).
  const EASE = [0.04, 0.03, 0, 0.01, 0, 0.01, 0.09, 0.13, 0.18];
  const lift = h => h.role !== 'Amplificador' ? 0 :
    0.37 + 0.0021 * h.base.sup + 0.0016 * h.base.ms + EASE[h.rank] - (h.name === 'Seraphine' ? 0.07 : 0);
  // O Poder ignora as habilidades. Com atributos, nível e peças iguais, Raga e Rey rendem perto de 10% mais EXP no
  // chefe repetido que a Naja, e o Aeron, 4%. Na média destes 14 dias, 1% de EXP vale perto de 1% de Poder (docs/10).
  const CRAFT = { Raga: 0.04, Rey: 0.03, Aeron: -0.02, Naja: -0.06 };
  const craft = h => h.role === 'DPS' ? CRAFT[h.name] || 0 : 0;
  function swapGain(heroes, kits, out, hero, rate) {
    // Trocar um Amplificador treinado por um novato custa dano até ele alcançar o nível. Conta como estará amanhã.
    const soon = h => levelAfter(h, rate * 1440), both = hero.role === 'Amplificador' && heroes[out].role === hero.role;
    const delay = both ? 0.05 * Math.max(0, 1 - soon(hero) / soon(heroes[out])) : 0;
    const seats = heroes.map((_, i) => i).filter(i => i === out || heroes[i].role === hero.role);
    return over(rate, exp => {
      const later = h => {
        if (h.role === 'Amplificador') return () => 0;
        const grown = { ...h, level: levelAfter(h, exp) };
        return i => powerOf(grown, Object.values(kits[i]).filter(Boolean));
      };
      const rest = heroes.reduce((sum, h, i) => seats.includes(i) ? sum : sum + later(h)(i), 0);
      const table = seats.map(i => seats.map(later(heroes[i])));
      const now = rest + deal(table);
      table[seats.indexOf(out)] = seats.map(later(hero));
      return Math.log((rest + deal(table)) / now) + lift(hero) - lift(heroes[out]) + craft(hero) - craft(heroes[out]) - delay;
    });
  }
  // Quantas vezes o Poder de quem sai, com as mesmas peças, daqui a alguns dias.
  function ratioAfter(hero, out, kit, rate, day) {
    const exp = rate * 1440 * day * (1 + day / 10), pieces = Object.values(kit).filter(Boolean);
    return powerOf({ ...hero, level: levelAfter(hero, exp) }, pieces) / powerOf({ ...out, level: levelAfter(out, exp) }, pieces);
  }
  // Linhas de um pet (docs/08, 8.1.7). EXP, ouro e movimento valem para a equipe e só pelo maior.
  const PET = [['petDmg', /^Dano \+/], ['petHp', /^Vida \+/], ['dmgRed', /^Redução de dano/], ['healPow', /^Cura/], ['shieldPow', /^Escudo/],
    ['critDmg', /^Dano crítico/], ['bossDmg', /^Dano em chefes/], ['abilPow', /^Habilidades/], ['cdr', /^Recarga/], ['dodge', /^Esquiva/],
    ['buffDur', /^Duração de efeitos/], ['bufPow', /^Força de buff/], ['debPow', /^Força de debuff/], ['teamExp', /^EXP da equipe/]];
  function parsePet(lines) {
    const pet = {};
    for (const line of lines) {
      const key = PET.find(([, pattern]) => pattern.test(line))?.[0], value = line.match(/\+([\d,]+)%/);
      if (key && value) pet[key] = number(value[1]) / 100;
    }
    return pet;
  }
  // Quanto 1% a mais de EXP vira de Poder em 14 dias. Passa de 1 porque cada nível custa pouco perto do total.
  function expWorth(heroes, kits, rate) {
    const total = exp => heroes.reduce((sum, h, i) => sum + powerOf({ ...h, level: levelAfter(h, exp) }, Object.values(kits[i]).filter(Boolean)), 0);
    return over(rate, exp => Math.log(total(exp * 1.1) / total(exp))) / Math.log(1.1);
  }
  // Ganho de um pet a mais: o melhor dos cinco lugares, contando a EXP que a equipe ganha ou perde.
  function kennel(heroes, kits, pets, rate) {
    const ring = Math.max(0, ...kits.map(kit => expBonus(kit[RING]))), raw = expWorth(heroes, kits, rate), worth = raw / (1 + 0.2 * raw);
    const wear = (i, pet) => powerOf({ ...heroes[i], pet }, Object.values(kits[i]).filter(Boolean));
    const best = list => Math.max(0, ...list.map(pet => pet?.teamExp || 0));
    const place = pet => {
      const now = heroes.map((_, i) => wear(i, pets[i])), all = now.reduce((a, b) => a + b, 0), exp = best(pets);
      return heroes.map((_, i) => ({ i, gain: Math.log((all - now[i] + wear(i, pet)) / all) +
        worth * Math.log((1 + ring + best(pets.map((p, k) => k === i ? pet : p))) / (1 + ring + exp)) })).sort((a, b) => b.gain - a.gain)[0];
    };
    return { gain: pet => place(pet).gain, add(pet) { const { i } = place(pet); pets = pets.map((p, k) => k === i ? pet : p); } };
  }

  // A carta da reserva só mostra o Poder sem itens. Acha o atributo que, igual nos seis, daria o mesmo valor.
  function guessBase({ role, rank, level, bare }) {
    let low = 1, high = 200;
    const base = n => ({ atk: n, def: n, as: n, ms: n, crit: n, sup: n });
    for (let i = 0; i < 24; i++) {
      const middle = (low + high) / 2;
      if (powerOf({ role, rank, level, base: base(middle) }, []) < bare) low = middle; else high = middle;
    }
    return base(low);
  }

  // De 0 a 1: quanto as linhas da peça chegam perto das melhores da raridade, para a função que mais
  // a aproveita. Serve para pedir mais por uma peça boa do que pela mediana das vendas.
  const TOP = [5, 10, 15, 20, 25, 30, 40, 55, 75], LINES_MAX = [1, 2, 2, 3, 3, 4, 4, 5, 5];
  const MODS_MAX = { abilPow: [0.06, 0.1, 0.15, 0.22, 0.3, 0.4, 0.6, 0.78, 0.96], cdr: [0.03, 0.05, 0.07, 0.1, 0.13, 0.17, 0.25, 0.32, 0.4] };
  const WANTED = { xpGain: 1, bossDmg: 0.85, critDmg: 0.75, goldGain: 0.55, dmgRed: 0.5, lifesteal: 0.45, healPow: 0.4, dodge: 0.4 };
  function grade(item) {
    if (item.slot === RING) return Math.max(0.25, ...Object.keys(item.mods).map(key => WANTED[key] || 0));
    return Math.max(...['DPS', 'Curandeiro', 'Tanque'].map(role => {
      const hero = { role, rank: item.rank, level: 100, base: { atk: 75, def: 75, as: 75, ms: 75, crit: 75, sup: 75 } };
      const lift = piece => Math.log(powerOf(hero, [{ set: -1, stats: {}, mods: {}, ...piece }]) / powerOf(hero, []));
      if (item.slot === 'Capacete') return lift({ mods: item.mods }) / lift({ mods: { abilPow: MODS_MAX.abilPow[item.rank], cdr: MODS_MAX.cdr[item.rank] } });
      const single = ['atk', 'def', 'as', 'crit', 'sup'].map(key => ({ key, value: lift({ stats: { [key]: TOP[item.rank] } }) }))
        .sort((a, b) => b.value - a.value).slice(0, LINES_MAX[item.rank]);
      return lift({ stats: item.stats }) / lift({ stats: Object.fromEntries(single.map(({ key }) => [key, TOP[item.rank]])) });
    }));
  }

  return { RARITY, SLOTS, STATS, parseItem, powerOf, expOf, levelAfter, workshop, swapGain, ratioAfter, guessBase, grade, refinePlan, refineGain,
    parsePet, expWorth, kennel };
}
// Inventário, Forja e Coleção. Só interage pela interface do jogo.
// As regras vêm de docs/02-itens-forja.md e docs/01-herois.md.
function createRoutines({ $, all, text, ready, click, wait, until, go, modal, report, note, defer, progress, visible }) {
  const RARITY = ['Comum', 'Incomum', 'Raro', 'Épico'];
  const id = node => node?.dataset.id;
  const safeId = value => /^\d+$/.test(value || '');
  const byId = (root, action, key) => $(root + ' [data-act="' + action + '"][data-id="' + key + '"]');
  const rarity = node => Number(node?.className.match(/\br(\d+)\b/)?.[1]);
  const label = kind => ({ item: 'itens', hero: 'heróis', pet: 'pets' })[kind];
  const capacityTab = kind => ({ item: 'itens', hero: 'agentes', pet: 'pets' })[kind];
  const normalize = value => value.trim().toLowerCase().replace(/\s+\+\d+$/, '');
  const valueOf = (selector, root) => text($(selector, root));

  // Prêmio e entrega entram mesmo sem vaga (203/200). Aí a conta fica negativa.
  const COUNT = { item: '[data-act="invTab"][data-v="inv"] small', hero: '.ag-count b', pet: '.pt-tb[data-t="pets"] i' };
  function capacity(kind) {
    const match = valueOf('#panel ' + COUNT[kind]).match(/^(\d+)\s*\/\s*(\d+)$/);
    return match && +match[2] ? +match[2] - +match[1] : null;
  }

  // Não usa comandos em massa. Revalida a seleção antes dos dois cliques.
  async function confirmOne(button, check) {
    if (!ready(button) || !button.dataset.confirm || button.dataset.hold ||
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

  // A grade de pets da Forja usa outros nomes, e o jogo já deixa fora dela quem está com um herói e os Brilhantes.
  const gridOf = kind => kind === 'pet' ? { pick: 'fgPetPick', fuse: 'fgPetFuse', name: 'b' } : { pick: 'fgPick', fuse: 'fgFuse', name: 'span' };
  async function forgePool(kind, candidates, r) {
    const { pick, name } = gridOf(kind);
    await go('forja');
    await forgeTab('combinar');
    const type = $('#panel .fgp [data-act="fgKind"][data-v="' + kind + '"]');
    if (!ready(type)) defer('Tipo de combinação indisponível.');
    if (!type.matches('.on')) { click(type); await wait(350); }
    const tab = $('#panel .fg-fuse [data-act="fgR"][data-v="' + r + '"]');
    if (!ready(tab) || !valueOf('b', tab).startsWith(RARITY[r])) defer('Raridade não identificada na Forja.');
    click(tab);
    await wait(350);
    const allowed = candidates && new Map(candidates.filter(c => c.r === r).map(c => [c.id, c.name]));
    return all('#panel .fg-fuse .fg-grid .r' + r + '[data-act="' + pick + '"]').filter(el => !$('.rft,.vm-sb,em', el))
      .map(el => ({ r, id: id(el), name: normalize(valueOf(name, el)) })).filter(c => !allowed || allowed.get(c.id) === c.name);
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

  // Junta quatro e responde se o resultado subiu de raridade.
  async function combine(j, kind, four, r) {
    const { pick, fuse: act, name } = gridOf(kind), keys = new Set(four.map(x => x.id));
    const valid = () => !modal() && keys.size === 4 &&
      $('#panel .fg-fuse .on[data-act="fgKind"]')?.dataset.v === kind &&
      valueOf('#panel .fg-fuse .on[data-act="fgR"][data-v="' + r + '"] b').startsWith(RARITY[r]) &&
      all('#panel .fg-pick [data-act="' + pick + '"]').length === 4 &&
      four.every(c => {
        const chosen = byId('#panel .fg-pick', pick, c.id);
        return chosen?.matches('.on.r' + r) && !$('.rft,em,.vm-sb', chosen) &&
          normalize(valueOf(name, chosen)) === c.name &&
          (kind !== 'hero' || /^Nv 1$/.test(valueOf('.fg-rf.lv', chosen)));
      });
    for (const c of four) {
      const tile = byId('#panel .fg-fuse .fg-grid', pick, c.id);
      if (!tile?.matches('.r' + r + ':not(.on)')) defer('As peças da Forja mudaram. Nada foi consumido.', 60000, true);
      click(tile);
      await wait(120);
    }
    const chance = $('#panel .fg-fuse .fgg.full') ? 'garantida' : valueOf('#panel .fg-fuse .fg-out b');
    report('Forja · ' + chance, 'Combinando 4 ' + label(kind) + ' (' + RARITY[r] + ').');
    const known = new Set(all('#toasts .toast'));
    await confirmOne($('#panel .fg-fuse button[data-act="' + act + '"]'), valid);
    let upgraded;
    if (kind === 'pet') {
      // A animação é a do ovo. Quem desligou as animações no jogo recebe só o aviso.
      const told = () => all('#toasts .toast').filter(el => !known.has(el)).map(text).find(line => /^(Subiu de raridade|Não subiu)/.test(line));
      const born = await closeEgg(told);
      if (!born) defer('Forja sem resultado na tela. Releio os pets em 10 min.', 600000, true);
      upgraded = /Subiu/.test(born);
      if (upgraded) { j.petsAt = null; j.due.pets = Math.min(j.due.pets, Date.now() + 5000); }
    } else {
      const finished = () => $('#modal:not(.hidden) #fz.res #fzRes [data-act="closeModal"], #modal:not(.hidden) .fg-resm [data-act="closeModal"]');
      // O resultado já saiu do servidor. "Toque para pular" encurta só a animação.
      const scene = await until(() => finished() || $('#fz:not(.res) #fzSt', modal()), 20000);
      if (scene?.id === 'fzSt') { await wait(200); if (scene.isConnected && !finished()) click(scene); }
      const close = await until(finished, 26000);
      if (!close) defer('Forja sem resultado na tela. Releio o inventário em 10 min.', 600000, true);
      await wait(200);
      upgraded = !!$('#fz.up,.fg-resm.up', modal());
      click(close);
      j.rewards.add(kind);
    }
    j.fusions++;
    progress();
    await wait(250);
    return upgraded;
  }
  const tally = (n, up, kind) => 'Forja: ' + n + (n === 1 ? ' combinação' : ' combinações') + (kind ? ' de ' + label(kind) : '') + ', ' +
    (up ? up + (up === 1 ? ' subiu' : ' subiram') : 'nenhuma subiu') + ' de raridade.';

  // Espera o pet aparecer e fecha a animação, sem abrir outro ovo. Devolve o que ela mostrou, ou nada se ela
  // sumiu sem mostrar um pet. "told" cobre quem desligou as animações no jogo.
  async function closeEgg(told = () => '') {
    const end = Date.now() + 35000;
    let born = '', gone = 0;
    while (Date.now() < end) {
      const stage = $('.fu-stage.ph:not(.out)');
      if (!stage) {
        const line = born || told();
        if (line) return line;
        if (gone && Date.now() - gone > 4000) return '';
        await wait(300);
        continue;
      }
      gone = Date.now();
      const close = all('.ph-again', stage).find(el => /^Fechar$/i.test(text(el)));
      const prompt = /^toque para continuar$/i.test(valueOf('.ph-tip', stage));
      if ($('.fu-cap .fu-cn', stage)) born = valueOf('.fu-cap', stage) || 'pet';
      if (!born || (!close && !prompt)) { await wait(350); continue; }
      await wait(1200);
      if (stage.isConnected && !stage.matches('.out')) click(close || stage);
      await wait(600);
    }
    return '';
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

  const HIDDEN = 'Preciso da guia do jogo visível para usar a Forja.';
  // Cheio, e nada que as opções liberem: o aviso leva a opção que resolve, e um clique nele basta (baus.js).
  const FULL = { item: 'Inventário cheio', hero: 'Vagas de herói cheias', pet: 'Mochila de pets cheia' };
  function stuck(kind, { forge, uncommon, clean }) {
    const fix = !forge ? 'forge' : !uncommon ? 'uncommon' : !clean && kind !== 'pet' ? 'clean' : '';
    defer(FULL[kind] + (forge ? ', sem ' + (uncommon ? 'Comum nem Incomum' : 'Comum') + ' livre.' : '.') + (fix ? '' : ' Abra espaço no jogo.'), 600000, false, fix);
  }

  // Combina e vende o que sobra até abrir vaga. Pets só combinam.
  async function makeSpace(j, kind, target) {
    const { forge, uncommon } = j.options, pet = kind === 'pet', selling = j.options.sell && !pet;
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
    const goal = pet || start < 2 ? target : 2;
    let free = start, made = 0, up = 0;
    if (free < goal && (forge || selling)) {
      // As animações da Forja param com a guia escondida.
      if (forge && !visible()) defer(HIDDEN, 30000);
      const candidates = pet ? null : kind === 'hero' ? await heroCandidates(levels, Math.min(60, Math.ceil((goal - free) / 3) * 4 + 4))
        : await itemCandidates(levels);
      // Cada combinação libera três vagas. O resultado tem outro id e fica fora
      // da lista, então nunca é combinado de novo nesta limpeza.
      const used = new Set(), loose = [];
      for (const r of levels) {
        while (!candidates || candidates.some(c => c.r === r)) {
          const pool = await forgePool(kind, candidates?.filter(c => !used.has(c.id)), r);
          if (!forge || pool.length < 4 || free >= goal) { loose.push(...pool); break; }
          const four = chooseFour(pool);
          up += await combine(j, kind, four, r);
          for (const c of four) used.add(c.id);
          made++;
          free += 3;
          report('Forja', 'Cerca de ' + free + ' vagas livres · meta ' + goal);
        }
      }
      await go(capacityTab(kind));
      free = capacity(kind);
      if (free === null || (made && free <= start)) defer('Espaço não confirmado em ' + label(kind) + '.', 600000, true);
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
    }
    if (free < 2 && j.options.clean && !pet) {
      await bulk(j, kind);
      free = capacity(kind);
    }
    if (free < 2) stuck(kind, j.options);
    if (free > start) note((made ? tally(made, up, kind) + ' ' : '') + 'Vagas livres de ' + label(kind) + ': ' + free + '.');
    j.full = null;
  }

  // A pedido do jogador: junta tudo o que estiver livre até a raridade escolhida no painel. Relê a cada rodada,
  // porque o que volta da Forja pode formar outro grupo de quatro. Sempre fica o melhor de cada peça e herói.
  async function fuse(j) {
    const top = j.options.fuse - 1, sum = j.fused ||= { made: 0, up: 0 }, rooms = [];
    // O jogador escolhe no painel: tudo, ou só itens, heróis ou pets.
    const kinds = ['item', 'hero', 'pet'].filter(kind => (!j.forging || kind === j.forging) && (kind !== 'pet' || ready($('#tabs .nv[data-tab="pets"]'))));
    const spare = async (kind, r) => {
      if (kind === 'item') await go('itens');
      const candidates = kind === 'pet' ? null : kind === 'hero' ? await heroCandidates([r], Infinity) : await itemCandidates([r]);
      return candidates?.length < 4 ? [] : forgePool(kind, candidates, r);
    };
    for (const kind of kinds) {
      if (kind === 'pet' && (j.options.pets || j.dress)) {
        await go('pets');
        const best = await until(() => $('#panel [data-act="ptBest"]'), 5000);
        if (ready(best)) { click(best); await wait(700); }
      }
      for (let r = 0; r <= top; r++) {
        let pool = await spare(kind, r);
        while (pool.length >= 4) {
          if (!visible()) defer(HIDDEN, 30000);
          const four = chooseFour(pool);
          sum.up += await combine(j, kind, four, r);
          sum.made++;
          pool = pool.filter(c => !four.includes(c));
          // A lista de pets do jogo só se atualiza quando a raridade é clicada de novo.
          if (pool.length < 4 || kind === 'pet') pool = await spare(kind, r);
        }
      }
    }
    for (const kind of sum.made ? kinds : []) {
      await go(capacityTab(kind));
      rooms.push(Math.max(0, capacity(kind)) + ' de ' + label(kind));
    }
    j.done = sum.made ? tally(sum.made, sum.up) + ' Vagas livres: ' + rooms.join(', ').replace(/, ([^,]+)$/, ' e $1') + '.' :
      'Nada para combinar' + (j.forging ? ' em ' + label(j.forging) : '') + ' até ' + RARITY[top] + ': faltam quatro livres da mesma raridade.';
    j.options.fuse = 0;
    j.fused = null;
    note(j.done, true);
  }

  // Desmancha uma peça refinada: volta metade dos fragmentos e do ouro gastos nela, e a peça some.
  async function extract(item) {
    await go('forja');
    await forgeTab('extrair');
    const every = $('#panel .fg-slots [data-act="fgSlot"][data-v="all"]');
    if (ready(every) && !every.matches('.on')) { click(every); await wait(300); }
    const card = () => byId('#panel .fg-list', 'fgSel', item.id), pane = () => $('#panel .fg-side .fg-item'), button = () => $('[data-act="fgExtract"]', pane());
    // O cartão com <em> é de peça vestida. Selo de Valor e cadeado quem confere é o inventário, antes de chegar aqui.
    const loose = () => ready(card()) && !modal() && rarity(card()) === item.rank && !$('em', card()) && valueOf('.rft', card()) === '+' + item.refine &&
      normalize(valueOf('span:not(.rft)', card())) === normalize(item.name);
    if (!loose()) return 0;
    if (!card().matches('.on')) { click(card()); await wait(380); }
    const valid = () => loose() && card().matches('.on') && rarity(pane()) === item.rank && valueOf('.fg-rf.big', pane()) === '+' + item.refine &&
      !/equipado/i.test(valueOf('.fg-danger', pane())) && ready(button());
    if (!valid()) return 0;
    const frags = amount(valueOf('.fg-cost b', pane()).replace('+', ''));
    report('Extrair', item.name + ' +' + item.refine + ' vira ' + frags + ' fragmentos.');
    await confirmOne(button(), valid);
    if (!await until(() => !card(), 45000)) defer('Extração sem confirmação na tela. Releio a Forja em 1 h.', 3600000, true);
    progress();
    await wait(400);
    return frags;
  }

  // Venda em massa do próprio jogo. Ela já poupa o que está em uso, com cadeado ou refinado, e na
  // reserva deixa a melhor cópia de cada herói. O Selo de Valor só existe de Lendário para cima.
  async function bulk(j, kind, top = kind === 'hero' ? 2 : Math.min(3, j.gearFloor ?? 1)) {
    const hero = kind === 'hero';
    if (!(top >= 0) || top > 3) return;
    // Os melhores DPS de raridade menor ganham cadeado antes (evolucao.js). Sem ele, iriam junto.
    if (hero && j.options.team && j.options.lower && !j.queued) return;
    await go(capacityTab(kind));
    const select = () => $('#panel select[data-chg="' + (hero ? 'dupR' : 'sellItemR') + '"]');
    const button = () => $('#panel [data-act="' + (hero ? 'recycle' : 'sellItems') + '"]');
    if (!select() || !button()) return;
    if (select().value !== String(top)) {
      select().value = String(top);
      select().dispatchEvent(new Event('change', { bubbles: true }));
      await wait(500);
    }
    const count = Number(text(button()).match(/\d+/)?.[0]);
    // Depois do primeiro clique o botão mostra só a pergunta, sem a quantidade.
    const valid = () => !modal() && select()?.value === String(top) &&
      (button()?.dataset.armed === '1' || Number(text(button()).match(/\d+/)?.[0]) === count);
    if (!ready(button()) || !(count > 0)) return;
    const before = capacity(kind);
    report('Liberando espaço', 'Vendendo ' + count + (hero ? ' heróis repetidos' : ' peças') + ' até ' + RARITY[top] + '.');
    await confirmOne(button(), valid);
    if (!await until(() => capacity(kind) > before, 6000)) defer('Venda em massa sem confirmação na tela.', 600000, true);
    j.sales += count;
    progress();
    note('Vendi ao jogo ' + count + (hero ? ' heróis repetidos' : ' peças soltas') + ' até ' + RARITY[top] + '.');
  }
  // Baú que não acha vaga para. Mantém folga antes de faltar.
  const ROOM = 25;
  async function room(j, need = ROOM) {
    let least = Infinity;
    for (const kind of ['item', 'hero']) {
      await go(capacityTab(kind));
      await wait(300);
      const free = capacity(kind);
      if (free === null) continue;
      if (free < need && j.options.clean) {
        await bulk(j, kind);
        // Épico repetido só sai quando ainda falta vaga.
        if (kind === 'hero' && capacity(kind) < 10) await bulk(j, kind, 3);
      }
      least = Math.min(least, capacity(kind));
    }
    return least;
  }
  async function tidy(j) {
    await room(j);
    return j.options.team && !j.queued ? 300000 : 3600000;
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
  // Com as compras ligadas, todo o ouro trabalha e fica só um troco. Sem elas, 40% do que havia no começo do dia.
  const SPARE = 100000;
  const reserve = j => j.options.shop ? Math.min(SPARE, j.budget.keep) : j.budget.keep;

  // Pontos médios do item. Para cada nível, o que falta até o +3, que nunca falha, ou depois dele até o
  // +6: fragmentos, ouro e ganho em % dos pontos, na média, com as falhas e a linha extra (docs/02, 4.3).
  const POINTS = { 4: 69, 5: 112, 6: 142, 7: 160, 8: 180 };
  const BASE = { 4: 6000, 5: 15000, 6: 40000, 7: 100000, 8: 250000 };
  const STEPS = [[60, 7, 9], [50, 6, 6], [30, 4, 3], [357, 78, 40], [301, 69, 36], [199, 48, 32]];
  const WORTH = ['arma', 'mouse', 'mousepad', 'teclado'];
  // O mesmo refino vale mais em quem tem mais Poder. O custo pesa pelo que está mais curto no saldo.
  function worthOf(p) {
    const [frag, times, gain] = STEPS[p.level];
    return POINTS[p.rarity] * p.strength * gain / (frag / frags() + BASE[p.rarity] * times / gold());
  }

  async function refine(j) {
    const again = 600000;
    if (j.budget.today !== new Date().toDateString()) j.budget = budget();
    if (gold() - 6000 < reserve(j) || frags() < 10) return 1800000;
    const party = all('#partyBar .pcard[data-act="hero"]').filter(el => safeId(id(el)))
      .map(el => ({ key: id(el), strength: amount(el.title.match(/Poder (\d[\d,]*[KMBT]?)/)?.[1] || '') || 1 }));
    if (!party.length) return again;
    report('Refino', 'Conferindo as peças da equipe.');
    await go('agentes');
    const worn = new Map(), ranks = [];
    for (const { key, strength } of party) {
      const hero = byId('#panel .ag-team', 'agSel', key);
      if (!ready(hero)) continue;
      click(hero);
      await wait(250);
      for (const el of all('#panel .ag-detail .eqs[data-tip^="item:"]')) {
        const item = el.dataset.tip.slice(5);
        if (id(el) === key && WORTH.includes(el.dataset.slot)) ranks.push(rarity(el));
        if (id(el) === key && safeId(item) && POINTS[rarity(el)] && WORTH.includes(el.dataset.slot)) worn.set(item, strength);
      }
    }
    if (!worn.size) return 1800000;
    // Peça de tier menor que o comum da equipe logo será trocada: não gasta fragmento com ela.
    const least = j.options.lower ? 4 : Math.min(5, ranks.sort((a, b) => a - b)[ranks.length >> 1]);
    await go('forja');
    await forgeTab('refino');
    const level = el => Number(valueOf('.rft', el).replace('+', '') || 0);
    const pieces = all('#panel .fg-list .fg-ic[data-act="fgSel"]').filter(el =>
      worn.has(id(el)) && $('em', el) && POINTS[rarity(el)] && rarity(el) >= least && level(el) < STEPS.length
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
          !(cost[0] > 0 && cost[0] <= frags() && cost[1] > 0 && gold() - cost[1] >= reserve(j))) continue;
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

  return { makeSpace, fuse, room, tidy, refine, extract, budget, reserve, amount, confirmOne, closeEgg, capacity };
}
// Lê a equipe e todas as peças, calcula a melhor distribuição (poder.js) e equipa peça por peça.
// Só interage pela interface do jogo.
function createGear({ $, all, text, ready, click, wait, until, go, modal, report, note, defer, progress, amount, log }, power) {
  const valueOf = (selector, root) => text($(selector, root));
  const rankOf = el => Number(el?.className.match(/\br(\d)\b/)?.[1]);
  const slotKey = { Arma: 'arma', Capacete: 'habilidade', Peitoral: 'mouse', Calça: 'mousepad', Bota: 'teclado', Acessório: 'idolo' };
  const detail = () => $('#panel .ag-detail');
  // Os atributos base de um herói nunca mudam. Lê uma vez por sessão.
  const known = new Map();

  async function open(key) {
    const card = $('#panel .ag-grid [data-act="agSel"][data-id="' + key + '"], #panel .ag-team [data-act="agSel"][data-id="' + key + '"]');
    if (!ready(card)) return false;
    click(card);
    return !!await until(() => $('[data-act="unequipAll"][data-id="' + key + '"]', detail()), 3000);
  }
  function baseOf() {
    const base = {};
    for (const row of all('.agd-stats li[data-tip]', detail())) {
      const value = row.dataset.tipx?.match(/^Base (\d+)/)?.[1];
      if (value !== undefined) base[row.dataset.tip] = Number(value);
    }
    return Object.keys(base).length >= 6 ? base : null;
  }

  async function inspect(key) {
    if (!known.has(key) && await open(key)) { await wait(120); known.set(key, baseOf()); }
    return known.get(key) || null;
  }

  // Os cinco heróis do mapa, com atributos, nível e a peça de cada espaço.
  async function readTeam() {
    await go('agentes');
    if (!await until(() => $('#panel .ag-team [data-act="agSel"]'), 5000)) return null;
    const party = all('#partyBar .pcard').filter(el => el.dataset.id), team = [];
    for (const { dataset: { id: key }, title } of party) {
      const card = $('#panel .ag-team [data-act="agSel"][data-id="' + key + '"]');
      // "Brax · Mítico · Tanque · Nível 66"
      const [name, , role, level] = card?.title.match(/^(.+?) · (.+?) · (.+?) · Nível (\d+)$/)?.slice(1) || [];
      if (!(level > 0) || !await open(key)) return null;
      await wait(120);
      if (!known.has(key)) known.set(key, baseOf());
      const base = known.get(key);
      if (!base) { known.delete(key); return null; }
      const worn = {};
      for (const el of all('.agd-eqrow .eqs[data-slot]', detail())) {
        const item = el.dataset.tip?.match(/^item:(\d+)$/)?.[1];
        if (el.dataset.id === key && item) worn[el.dataset.slot] = { id: item, pinned: !!$('.pin-t.on', el) };
      }
      team.push({ id: key, name, role, rank: rankOf(card), level: Number(level), potential: Number(title.match(/Potencial (\d+)/)?.[1]) || 0, base, worn, shown: amount(title.match(/Poder (\d[\d,]*[KMBT]?)/)?.[1] || '') });
    }
    // Quem luta em outro lugar (Torre, Arena, expedição) fica com o que veste.
    const busy = new Set(all('#panel .ag-grid .agc[data-act="agSel"]').filter(el => $('.hu-tags', el)).map(el => el.title));
    return { team, busy };
  }

  // Todas as peças do Inventário. Um filtro ligado esconderia parte delas.
  async function readBag({ team, busy }) {
    await go('itens');
    const tab = $('#panel [data-act="invTab"][data-v="inv"]');
    if (tab && !tab.matches('.on')) { click(tab); await wait(350); }
    const whole = () => {
      const count = valueOf('#panel .ires-n').match(/(\d+)\D+(\d+)/);
      return count && count[1] === count[2];
    };
    if (!whole() && ready($('#panel [data-act="iClear"]'))) { click($('#panel [data-act="iClear"]')); await wait(500); }
    if (!whole()) return null;
    const owners = new Map(team.flatMap(h => Object.values(h.worn).map(w => [w.id, { owner: h.id, pinned: w.pinned }])));
    return all('#panel .grid.items .icard[data-act="item"]').map(card => {
      const [, slot] = valueOf('.hr', card).split(' · ');
      const refine = Number(valueOf('.rft', card).replace('+', '')) || 0;
      const item = power.parseItem({ name: valueOf('.in', card).replace(/\s*\+\d+$/, ''), slot, rank: rankOf(card), lines: all('.iln', card).map(text) });
      const wearer = $('.pk-eq', card)?.title.replace(/^Equipado em /, '');
      return { ...item, id: card.dataset.id, refine, sealed: !!$('.vm-sb', card), lock: !!$('.lk', card), worn: !!wearer,
        // Vestida por um herói da reserva que não está em uso: pode ir para a equipe.
        reach: owners.has(card.dataset.id) || !wearer || !busy.has(wearer), ...owners.get(card.dataset.id) };
    });
  }

  async function read() {
    const account = await readTeam();
    if (!account) return null;
    account.items = await readBag(account);
    if (!account.items) return null;
    account.at = Date.now();
    return account;
  }

  // Troca só o que muda de dono. Peça que sai de um herói vai direto para o outro.
  async function dress(hero, slot, item) {
    const key = slotKey[slot], place = () => $('.agd-eqrow .eqs[data-slot="' + key + '"][data-id="' + hero.id + '"]', detail());
    if (place()?.dataset.tip === 'item:' + item.id) return true;
    if (!ready(place())) return false;
    click(place());
    const give = await until(() => $('[data-act="equipTo"][data-id="' + item.id + '"][data-h="' + hero.id + '"]', modal() || null), 4000);
    if (!ready(give)) {
      const close = $('.mclose[data-act="closeModal"]', modal() || null);
      if (ready(close)) { click(close); await wait(300); }
      return false;
    }
    click(give);
    const done = await until(() => !modal() && place()?.dataset.tip === 'item:' + item.id, 4000);
    await wait(150);
    return !!done;
  }

  async function arrange(j) {
    report('Equipamentos', 'Calculando a melhor distribuição das peças.');
    const account = await read();
    if (!account || account.team.length < 2) return false;
    const usable = account.items.filter(item => item.reach && item.rank >= 0);
    // Para passar da fronteira, vale mais quem segura a equipe viva. Somando só o Poder, o tanque e o curandeiro ficavam com
    // as sobras: com o mesmo tanque, a equipe vencia o chefe em 21% das lutas, contra 84% assim (docs/10).
    const siege = j.siege && !j.siege.over, best = power.workshop(siege ? account.team.map(h => h.role === 'DPS' ? h : { ...h, factor: 3 }) : account.team, usable);
    // Peça duas raridades abaixo da pior em uso não muda nada: não vale reler tudo por ela, e pode ser vendida.
    // Espaço vazio não conta: se houvesse peça para ele, ela já estaria no plano.
    j.gearFloor = Math.max(0, Math.min(...best.kits.flatMap(kit => power.SLOTS.map(slot => kit[slot]?.rank ?? 9))) - 1);
    // Troca pequena demais não paga o tempo parado na tela.
    if (!(best.score > best.now * 1.003)) return true;
    const moves = account.team.flatMap((hero, i) => power.SLOTS.map(slot => ({ hero, slot, item: best.kits[i][slot] }))
      .filter(({ item }) => item && item.owner !== hero.id));
    if (!moves.length) return true;
    const before = valueOf('#partyBar #pbPow');
    await go('agentes');
    let done = 0;
    for (const hero of account.team) {
      const mine = moves.filter(m => m.hero === hero);
      if (!mine.length || !await open(hero.id)) continue;
      report('Equipamentos', 'Vestindo ' + hero.name + '.');
      for (const { slot, item } of mine) if (await dress(hero, slot, item)) done++;
    }
    if (!done) defer('As peças não mudaram de lugar na tela. Tento de novo em 10 min.', 600000, true);
    progress();
    await go('jogar');
    await wait(300);
    const after = valueOf('#partyBar #pbPow');
    log.add('gear', { moves: done, of: moves.length, before, after, plan: Math.round(best.score / best.now * 1000) / 1000 });
    note((done === 1 ? '1 peça trocada' : done + ' peças trocadas') + ' de lugar' + (before && after && before !== after ? ': Poder de ' + before + ' para ' + after + '.' : '.'));
    return true;
  }

  return { read, inspect, open, arrange };
}
// Builds, pets, presentes, masmorras e Torre. Só interage pela interface.
// Cada rotina devolve em quantos milissegundos quer ser chamada de novo.
function createActivities({ $, all, text, ready, click, wait, until, go, modal, active, report, note, defer,
  progress, visible, amount, closeEgg, capacity, account, log }) {
  const MIN = 60000, HOUR = 60 * MIN;
  const valueOf = (selector, root) => text($(selector, root));
  const badge = tab => $('#tabs .nv[data-tab="' + tab + '"] .tb');
  const power = () => amount(valueOf('#partyBar #pbPow'));
  // O dia do jogo vira à meia-noite de Brasília.
  const brt = options => new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', ...options }).format(new Date());
  const day = () => brt({ day: '2-digit', month: '2-digit' });

  // docs/01, "Builds recomendadas": as habilidades padrão perdem até 65% de dano no
  // mapa. Com a build ativa, "Equipar melhores" também passa a respeitar o conjunto.
  // Repetindo chefe, a build de Chefes rende de 2% a 7% mais nestes heróis. Para passar da fronteira, fica a de Mapa: em
  // 30/12, a mesma equipe venceu o chefe em 50% das lutas com ela, contra 12%. O Aeron de Chefes custa quase um mundo; com
  // Isa e Zora dá empate. O Elyon fica sempre na de Mapa: a de Chefes tira o "Mude o Passado", que anula golpe de chefe, e
  // não rende nem repetindo chefe (docs/10).
  const CHIEF = ['Aeron', 'Seraphine', 'Isa', 'Zora', 'Corrupt'], OURS = [...CHIEF, 'Elyon'];
  const styleOf = (name, j) => j.options.farm && !(j.siege && !j.siege.over) && CHIEF.includes(name) ? 'boss' : 'map';
  // O melhor par da Rey não está em nenhuma build do jogo. A Execução a faz parar 1 segundo a cada golpe, e a equipe
  // anda na média dos cinco. Repetindo chefe, trocar por Fome Sombria rende de 3% a 5% mais EXP até o nível 100 e de
  // 10% a 14% depois do 200 (docs/10). Só mexe no par que o próprio jogo monta: outro foi escolha do jogador.
  const PAIRS = { Rey: { stock: ['Execução', 'Pulso do Vazio'], best: ['Fome Sombria', 'Pulso do Vazio'] } };
  async function abilities(name, key) {
    const { stock, best } = PAIRS[name] || {}, mine = '[data-id="' + key + '"]';
    const worn = () => all('[data-act="abSlot"]' + mine, modal()).map(el => valueOf('b', el));
    if (!stock || worn().sort().join() !== stock.join()) return false;
    for (const slot of [1, 0]) {
      if (worn()[slot] === best[slot]) continue;
      const choice = all('[data-act="abPick"]' + mine, modal()).find(el => all('b', el).some(b => text(b) === best[slot]));
      if (!ready(choice)) return false;
      click(choice);
      await wait(300);
      click($('[data-act="abSlot"]' + mine + '[data-s="' + slot + '"]', modal()));
      if (!await until(() => worn()[slot] === best[slot], 4000)) defer('A habilidade de ' + name + ' não mudou na tela. Tento de novo em 10 min.', 10 * MIN);
    }
    return true;
  }
  async function builds(j) {
    await go('jogar');
    const party = all('#partyBar .pcard[data-act="hero"]').map(el => el.dataset.id).filter(Boolean);
    const applied = { map: 0, boss: 0 };
    for (const key of party) {
      const card = $('#partyBar .pcard[data-act="hero"][data-id="' + key + '"]'), name = card?.title.split(' · ')[0];
      const style = styleOf(name, j), other = style === 'boss' ? 'map' : 'boss';
      if (!ready(card) || j.built.has(key + style)) continue;
      report('Builds', 'Conferindo as habilidades da equipe.');
      click(card);
      const sheet = await until(() => $('.hm2', modal()), 4000);
      if (!sheet) defer('A ficha do herói não abriu.', 10 * MIN);
      await wait(350);
      const build = $('.rb-' + style, modal());
      // Outra build ativa foi escolha do jogador. Não troca. As de Mapa e de Chefes são as que a própria Sentinela aplica.
      const chosen = $('.rb-c.on', modal()), ours = chosen?.matches('.rb-' + other) && (style === 'boss' || (j.options.farm && OURS.includes(name)));
      const button = $('[data-act="bldUse"][data-k="' + style + '"][data-id="' + key + '"]', build);
      if (build && (!chosen || ours) && ready(button)) {
        click(button);
        if (!await until(() => $('.rb-' + style + '.on', modal()), 4000)) defer('Build sem confirmação na ficha.', 10 * MIN);
        applied[style]++;
      }
      if (await abilities(name, key)) {
        progress();
        note('Habilidades de ' + name + ': ' + PAIRS[name].best.join(' e ') + '. Nenhuma build do jogo usa esse par. A Execução a faz parar 1 segundo a cada golpe e segura a caminhada de todos. ' +
          'Repetindo chefe, a equipe rende até 14% mais EXP.', true);
      }
      j.built.add(key + style);
      j.built.delete(key + other);
      const close = $('.mclose[data-act="closeModal"]', modal());
      if (ready(close)) click(close);
      await wait(350);
    }
    if (applied.map + applied.boss) {
      // Itens e pets são escolhidos pela build ativa.
      j.rewards.add('item');
      j.petsAt = null;
      j.due.pets = Date.now();
      progress();
      note([['Mapa', applied.map], ['Chefes', applied.boss]].filter(([, n]) => n).map(([kind, n]) => 'Build de ' + kind + ' aplicada em ' + n + (n === 1 ? ' herói.' : ' heróis.')).join(' '));
    }
    return 6 * HOUR;
  }

  // docs/08: o Ovo Raro é a fonte real de pets fortes e choca em 12 h. Incubadora
  // vazia é tempo perdido. Nunca usa acelerador nem compra incubadora.
  async function pets(j) {
    await go('pets');
    if (!await until(() => $('#panel .pt-inc'), 6000)) return 10 * MIN;
    // Com a mochila cheia nenhum ovo choca. A Forja abre espaço um pouco antes disso (clearSpace, em baus.js).
    const room = capacity('pet') ?? 10;
    if (room < 10 && visible() && !(j.cool.ovo > Date.now())) j.full ||= 'pet';
    if (room < 1) return j.full ? MIN : 10 * MIN;
    let born = 0, placed = 0;
    while (visible() && born < Math.min(10, room)) {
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
    // Prêmios, vendas e o que não coube no inventário chegam pelo Correio e vencem em 30 dias.
    const mail = $('#postBtn');
    if (mail?.matches('.on') && ready(mail)) {
      report('Correio', 'Pegando as cartas.');
      click(mail);
      const letters = () => all('[data-act="postGet"]', modal() || mail);
      await until(() => letters().length, 6000);
      const take = $('[data-act="postAll"]', modal() || mail) || letters()[0];
      if (ready(take)) {
        const before = letters().length;
        click(take);
        await until(() => !letters().length, 25000);
        if (letters().length < before) got++;
      }
      const close = $('.mclose[data-act="closeModal"]', modal() || mail);
      if (ready(close)) { click(close); await wait(350); }
    }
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
    if (got) { progress(); note(got === 1 ? 'Peguei 1 prêmio grátis.' : 'Peguei ' + got + ' prêmios grátis.'); }
    // O jogo marca a aba com "!" enquanto a inscrição da Hidra está aberta, das 19h às 21h.
    if (badge('worldboss') && j.hydraDay !== day()) await hydra(j);
    return Number(brt({ hour: '2-digit', hourCycle: 'h23' })) === 18 ? 30 * MIN : HOUR;
  }

  // docs/06, 6.4: só participar já dá 5 Fragmentos da Hidra. Curandeiro pontua em Cura, Escudo e Apoio, e o
  // herói inscrito continua jogando normalmente. Pode ser alguém da reserva.
  const HEALERS = ['Isa', 'Mirelle', 'Zora'];
  async function hydra(j) {
    await go('worldboss');
    const pick = await until(() => $('#panel [data-act="abyPick"]'), 6000);
    if ($('#panel .aby-mine')) { j.hydraDay = day(); return; }
    if (!ready(pick)) return;
    report('Hidra', 'Inscrevendo um herói na luta das 21h.');
    click(pick);
    await until(() => $('[data-act="abyJoin"]', modal() || null), 5000);
    // "Isa nv. 94": o curandeiro de maior nível ou, sem nenhum, o herói de maior nível.
    const options = all('[data-act="abyJoin"]', modal() || document).filter(ready).map(el => {
      const [, name, level] = $('small', el)?.firstChild.textContent.match(/^(\S+) nv\. (\d+)/) || [];
      return { el, name, level: Number(level) || 0 };
    });
    const healer = options.sort((a, b) => HEALERS.includes(b.name) - HEALERS.includes(a.name) || b.level - a.level)[0], choice = healer?.el;
    if (!ready(choice)) {
      const close = $('[data-act="closeModal"]', modal() || null);
      if (ready(close)) click(close);
      return;
    }
    click(choice);
    if (!await until(() => $('#panel .aby-mine'), 30000)) defer('Inscrição na Hidra sem confirmação. Tento de novo em 10 min.', 10 * MIN, true);
    j.hydraDay = day();
    progress();
    note('Hidra: ' + healer.name + ' está na luta de hoje, às 21h05. O prêmio chega pelo Correio.');
  }

  // Loja do Abismo: moedas da Torre e da Hidra, que só servem ali. Primeiro os boosts de EXP do dia, que rendem
  // mais por fragmento, depois os baús de conjunto com o que passar de duas semanas de boosts.
  const ABYSS = [{ sub: 'tw', coin: 'Fragmentos do Infinito', boost: 'ibxp', chest: 'ic', price: 10 }, { sub: 'hy', coin: 'Fragmentos da Hidra', boost: 'bxp', chest: 'hc', price: 5 }];
  const SAVED = 42;
  async function abyss(j) {
    await go('abismo');
    let boosts = 0, chests = 0;
    for (const { sub, coin, boost, chest, price } of ABYSS) {
      const tab = await until(() => $('#panel [data-act="abySub"][data-k="' + sub + '"]'), 5000);
      if (!ready(tab)) continue;
      if (!tab.matches('.primary')) { click(tab); await wait(600); }
      const item = key => $('#panel [data-act="abyBuy"][data-k="' + key + '"]');
      const left = () => amount(valueOf('#panel .aby-wal[title="' + coin + '"] b'));
      if (!await until(() => left() >= 0, 8000)) continue;
      const buy = async (key, what) => {
        const before = left();
        report('Loja do Abismo', 'Trocando ' + coin + ' por ' + what + '.');
        click(item(key));
        const done = await until(() => left() < before, 30000);
        await wait(500);
        const close = $('.aby-rev [data-act="closeModal"]', modal() || null);
        if (ready(close)) { click(close); await wait(400); }
        if (!done) defer('Loja do Abismo sem confirmação na tela. Confiro de novo em 6 h.', 6 * HOUR, true);
        progress();
      };
      while (ready(item(boost)) && boosts < 6) { await buy(boost, 'boost de EXP'); boosts++; }
      while (ready(item(chest)) && left() - price >= SAVED && chests < 6) { await buy(chest, 'um baú de conjunto'); chests++; }
    }
    if (chests) j.rewards.add('item');
    if (boosts || chests) note('Loja do Abismo: ' + [boosts && boosts + ' h de boost de EXP', chests && chests + (chests === 1 ? ' baú' : ' baús') + ' de conjunto'].filter(Boolean).join(' e ') + '.');
    // Os limites viram à meia-noite de Brasília.
    return 24 * HOUR - (Date.now() - 3 * HOUR) % (24 * HOUR) + 5 * MIN;
  }

  // Perder não gasta entrada na masmorra nem na Torre (docs/04 e 06). Vale tentar um
  // pouco abaixo do recomendado e só repetir a derrota quando a equipe crescer.
  const REACH = 0.75;
  function odds(root) {
    const target = amount(valueOf('b', root));
    const ours = amount(valueOf('small', root).split(':').pop());
    return ours > 0 && target > 0 ? { target, ours } : null;
  }
  // Na Torre, o andar que já venceu a equipe costuma cair perto da mesma proporção do anterior: do 35 ao 39, em 30/12, de
  // 2,1 a 2,3 vezes o pedido. Tentar a cada 5% deu sete derrotas seguidas no 40.
  function worthTrying(j, key, o) {
    const before = j.lost.get(key), bar = key.startsWith('tower') && j.bar ? o.target * j.bar * 0.97 : 0;
    return o.ours >= o.target * REACH && !(o.ours < Math.min(before * 1.3, Math.max(before * 1.05, bar)));
  }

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

  // Reiniciar não muda a força da equipe: as derrotas valem de uma sessão para outra.
  async function losses(j) {
    if (j.recalled) return;
    j.recalled = true;
    const { lost } = await chrome.storage.local.get('lost');
    if (lost?.account === account()) j.bar = lost.bar;
    if (lost?.account === account()) for (const [key, ours] of lost.list) if (!j.lost.has(key)) j.lost.set(key, ours);
  }
  async function adventure(j, kind) {
    const tower = kind === 'tower';
    const name = tower ? 'Torre' : 'Masmorras';
    report(name, 'Verificando poder e entradas.');
    await losses(j);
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
    if (win && f.kind === 'tower' && j.lost.has(f.key)) j.bar = f.ours / f.target;
    else if (!win) j.lost.set(f.key, f.ours);
    chrome.storage.local.set({ lost: { account: account(), list: [...j.lost].slice(-40), bar: j.bar } });
    if (win) {
      // Os baús abrem durante a próxima luta, então ela pode começar logo.
      j.due[f.kind] = Date.now() + 4000;
      j.wins++;
      progress();
    } else {
      j.due[f.kind] = Date.now() + (f.kind === 'dungeon' ? 20000 : 10 * MIN);
    }
    note(f.name + ': ' + line, false, f.kind);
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
        note(f.name + ': a luta não começou. Tento de novo em 10 min.');
        return;
      }
      if (f.seen && !active()) f.ended ??= Date.now();
      if (!(f.ended && Date.now() - f.ended > 3000) && Date.now() < f.deadline) return wait(400);
      f.outcome = { win: await advanced(f) };
    }
    const { win } = f.outcome;
    const where = (f.level || '').replace(/^Enfrentar o Andar/i, 'andar');
    finish(j, win, (win ? 'venci' : 'perdi') + (where ? ' ' + where : '') + '.' + (win ? '' : ' Volto quando o Poder subir 5%.'));
  }

  // Aviso aberto sem ninguém por perto trava a noite toda. Pega o prêmio de login e
  // fecha avisos simples após dois minutos sem toque. O resultado de uma luta que a sessão
  // não começou só informa, então espera 15 segundos. Nunca confirma nada.
  function dismiss(j, lastTouch) {
    const box = modal();
    // Ficha do Mercado ou de peça que a sessão abriu e não fechou. Fechar não confirma nada.
    const own = $('.mclose[data-act="closeModal"]', $('.mkm,.picks', box)?.closest('#modal'));
    if (ready(own) && Date.now() - Math.max(lastTouch, j.pausedAt || 0) > 20000) {
      j.pausedAt = Date.now();
      return own.click();
    }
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

  return { builds, pets, gifts, abyss, adventure, observe, watchFight, dismiss };
}
// O que faz a conta crescer: quem luta, com que itens e pets, em qual fase e com que bônus.
// Só interage pela interface. As constantes foram medidas com as fórmulas e o simulador de
// fases do próprio jogo (docs/10, "Crescer mais rápido").
function createGrowth({ $, all, text, ready, click, wait, until, go, modal, report, note, defer, progress, log, account, amount, confirmOne }, formula, gear) {
  const MIN = 60000, HOUR = 60 * MIN;
  const valueOf = (selector, root) => text($(selector, root));
  const power = () => amount(valueOf('#partyBar #pbPow'));
  const sum = list => list.reduce((a, b) => a + b, 0);

  // Raridade maior multiplica o herói, mas também encarece cada nível. Com pouca EXP, em tanque, curandeiro e
  // apoio ela compensa. Com muita EXP, os de raridade menor passam (seat). CEILING é o maior atributo base.
  const { RARITY } = formula;
  const CEILING = [60, 70, 80, 90, 100, 100, 100, 120, 150];
  const EDGE = [0.8, 0.85, 0.9, 0.95, 0.98, 1, 1.25, 1.5, 1.7];
  const future = h => EDGE[h.rank] * (CEILING[h.rank] * h.potential / 100 + 30);
  // Sem a leitura das peças, ou com os Amplificadores desligados: tanque, curandeiro e três DPS. Vantagem mínima
  // para entrar: 15% vindo do nível 1, porque leva dias para alcançar o titular, e menos quanto mais perto do
  // Poder dele. Trocar a função mexe na equipe toda e pede mais 25%.
  const HELPER = ['Supressor', 'Amplificador'];
  const third = (hero, out) => hero.role === 'DPS' && HELPER.includes(out.role);
  const needed = (hero, out) => (hero.role === out.role ? 1 : third(hero, out) ? 0.75 : 1.25) *
    (hero.power > out.power * 1.05 ? 1 : 1.03 + 0.12 * Math.max(0, 1 - hero.power / out.power));
  // DPS se decide pela projeção de 14 dias no ritmo de EXP da conta. Quando a EXP é boa, raridade menor
  // passa na frente: gasta até 2,5 vezes menos por nível, e cada nível vale 2,5% de Poder (docs/10).
  // Entre DPS do mesmo tier, só por 5%: a troca derruba o Poder por horas, e a conta não é tão exata.
  const WORTH = 0.02, STEADY = 0.05, HORIZON = 14;
  // Troca aos poucos: a equipe fica com ao menos 65% do Poder e carrega os novatos em fases altas.
  const CARRY = 0.65, LEAST = 0.4;
  const BASIC = ['Tanque', 'DPS', 'Curandeiro'];
  const covered = (party, role) => party.some(m => m.role === role);
  // A equipe que mais cresce repetindo chefe: três DPS e dois Amplificadores, sem tanque nem curandeiro. Nos
  // chefes que mais rendem quase ninguém se machuca, e o bônus em % dos Amplificadores vale desde o nível 1.
  // Em sete dias no motor do jogo, com contas de 6 mil a 400 mil de Poder: de 1,8 a 3 vezes o Poder e a
  // fronteira mais longe. Torre e masmorra empatam em dois dias (docs/10).
  const GROW = ['DPS', 'Amplificador'], INSTEAD = { Tanque: 'um tanque', Curandeiro: 'um curandeiro', Supressor: 'um Supressor' };
  const boosted = j => !!j.options.helpers && !!j.scene;
  const replaces = (j, hero, out) => boosted(j) && GROW.includes(hero.role) && !GROW.includes(out.role);
  const rankOf = el => Number(el.className.match(/\br(\d)\b/)?.[1]);
  // Sem "Aceitar raridade menor", vale o longo prazo: raridade maior entra mesmo levando semanas para alcançar.
  // Em 90 dias no motor do jogo, raridade menor rendeu mais só no primeiro mês; no fim, ficou 13% atrás.
  // O potencial ainda conta: um Mítico de potencial muito baixo nunca passaria o Lendário que está na vaga.
  // Amplificador vale pelo Suporte e pela Velocidade de Movimento: um Mítico com Suporte 30 perderia 14% para a Lendária da vaga.
  const climbs = (j, hero, out) => !j.options.lower && hero.rank > out.rank && hero.role === out.role && future(hero) >= future(out) &&
    (hero.role !== 'Amplificador' || !boosted(j) || forecast(j, hero, out) >= 0);
  // A equipe aguenta carregar o novato? Raridade maior pode derrubar mais, porque entra para ficar.
  const holds = (j, hero, out, after, full) => after >= full * (climbs(j, hero, out) ? LEAST : CARRY);
  const label = h => h.name + ' ' + RARITY[h.rank] + ' (potencial ' + h.potential + (h.level > 20 ? ', nível ' + h.level : '') + ')';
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
        level: Number(el.title.match(/Nv (\d+)$/)?.[1]) || 1, potential: Number(valueOf('.agc-pot', el)),
        power: amount(valueOf('.agc-pw', el)), busy: !!$('.hu-tags', el), lock: !!$('.lkc', el),
        kept: !!$('.vm-sb,[data-bri],.br', el) }));
  }
  // O Poder quase não mostra o que um Amplificador vale (Suporte e Velocidade de Movimento), e a estimativa pela carta
  // erra. Em 30/12 três Ellies compradas entraram e saíram no minuto seguinte por causa dela. Lê a ficha dos de
  // tier igual ou maior que o da equipe, uma vez por sessão.
  async function scout(j, party, reserve) {
    if (!boosted(j)) return reserve;
    const least = j.options.lower ? 0 : Math.min(...party.filter(m => m.role === 'Amplificador').map(m => m.rank), 4);
    for (const hero of reserve.filter(h => h.role === 'Amplificador' && h.rank >= least).sort((a, b) => b.rank - a.rank || b.potential - a.potential).slice(0, 12)) {
      hero.base = await gear.inspect(hero.id) || undefined;
      hero.sure = !!hero.base;
    }
    return reserve;
  }
  // Ganho de Poder da equipe em 14 dias se o herói entrar no lugar de alguém, com as peças que ela tem hoje.
  function forecast(j, hero, out) {
    const { crew, kits, rate } = j.scene, i = crew.findIndex(h => h.id === out.id);
    if (i < 0) return -1;
    hero.base ||= formula.guessBase({ ...hero, bare: hero.power });
    // A mesma dupla é comparada várias vezes na visita.
    const seen = j.scene.seen ||= new Map(), key = [hero.id, !!hero.sure, out.id].join();
    if (!seen.has(key)) seen.set(key, formula.swapGain(crew, kits, i, hero, rate));
    return seen.get(key);
  }

  // Quantas vezes o Poder de quem está na vaga o herói terá daqui a alguns dias, com os mesmos itens.
  function seat(j, hero, out, days) {
    const { crew, kits, rate } = j.scene, i = crew.findIndex(h => h.id === out.id);
    if (i < 0) return 0;
    hero.base ||= formula.guessBase({ ...hero, bare: hero.power });
    return formula.ratioAfter(hero, crew[i], kits[i], rate, days);
  }
  // Tanque ou curandeiro novato só entra com a campanha folgada, um por vez, e se passar bem o titular em três
  // dias. No simulador do jogo, os dois Comuns empatam com os Míticos em dois dias e, em sete, a equipe vence
  // quatro mundos e vários andares da Torre a mais.
  const EASY = 0.35, SOON = 1.3;
  const easy = () => !!wall && wall.share <= EASY;
  const seasoned = list => { const top = Math.max(...list.map(m => m.level || 0)); return list.every(m => GROW.includes(m.role) || (m.level || 0) >= top * 0.6); };

  // A equipe não repete personagem e mantém ao menos um de cada função básica.
  function nextMove(j, party, reserve) {
    const free = boosted(j), basic = free ? ['DPS'] : BASIC, count = role => party.filter(m => m.role === role).length;
    const short = h => free && GROW.includes(h.role) && count(h.role) < (h.role === 'DPS' ? 3 : 2);
    const strongest = m => Math.max(m.power, ...reserve.filter(h => h.role === m.role && h.power > 0).map(h => h.power));
    const full = sum(party.map(strongest)), now = sum(party.map(m => m.power));
    const lacking = h => basic.includes(h.role) && !covered(party, h.role);
    const fresh = reserve.filter(h => !party.some(m => m.name === h.name))
      .sort((a, b) => lacking(b) - lacking(a) || short(b) - short(a) || b.rank - a.rank || future(b) - future(a));
    if (party.length < 5 && fresh.length) return { hero: fresh[0] };
    const moves = [];
    for (const out of party.filter(m => !j.chosen.has(m.id))) {
      const others = party.filter(m => m !== out);
      for (const hero of reserve) {
        if (others.some(m => m.name === hero.name) || (basic.includes(out.role) && !covered([...others, hero], out.role))) continue;
        const same = hero.role === out.role, fills = short(hero) || lacking(hero);
        // Entre DPS e Amplificador, só troca de função o que passa de três DPS ou falta para chegar neles.
        if (free ? !same && !replaces(j, hero, out) && (!GROW.includes(hero.role) || (hero.role === 'DPS') === (count('DPS') >= 3) || (hero.role !== 'DPS' && count('DPS') < 4)) :
          out.role === 'DPS' && hero.role !== 'DPS' && !lacking(hero)) continue;
        const climb = climbs(j, hero, out), carried = holds(j, hero, out, now - out.power + hero.power, full);
        const shooter = free ? GROW.includes(hero.role) : hero.role === 'DPS' && (same || third(hero, out));
        let gain, better, cheap = false;
        if (j.scene && shooter) {
          // Raridade menor não tira ninguém da mesma função, mas completa os três DPS e os dois Amplificadores.
          if (!carried || (!j.options.lower && hero.rank < out.rank && (same || !fills))) continue;
          gain = forecast(j, hero, out);
          better = climb || gain >= (same && hero.role === 'DPS' && hero.rank === out.rank ? STEADY : WORTH);
        } else {
          gain = future(hero) / future(out);
          better = carried && (climb || (hero.rank >= out.rank - third(hero, out) && gain >= needed(hero, out)));
          if (j.scene && j.options.lower && hero.role === out.role) {
            if (hero.rank < out.rank) {
              gain = easy() && seasoned(others) && carried ? seat(j, hero, out, 3) : 0;
              better = gain >= SOON;
              cheap = true;
            // Quem já subiu muito não sai para um novato que levaria mais de uma semana para alcançar.
            } else if (better) better = seat(j, hero, out, 7) >= 1;
          }
        }
        if (!lacking(hero) && !better) continue;
        // Primeiro a função que falta, depois os DPS, depois as trocas na mesma função. Entre os DPS, começa
        // por quem faz menos falta hoje: os outros carregam o novato.
        const missed = j.scene && shooter ? 0.6 * Math.max(0, out.power - hero.power) / now : 0;
        const order = gain - missed + (lacking(hero) ? 300 : j.scene && shooter ? 200 : hero.role === out.role ? 100 : 0);
        moves.push({ hero, out, order, gain, fills, shooter: cheap || (!!j.scene && shooter) });
      }
    }
    // Direto à formação final, sem escala. Para a mesma vaga, quem completa os três DPS e os dois Amplificadores
    // passa na frente dos outros, e o tier maior passa na frente do menor.
    const beaten = m => moves.some(o => o.out === m.out && ((o.fills && !m.fills) || climbs(j, o.hero, m.hero)));
    return moves.filter(m => !beaten(m)).sort((a, b) => b.order - a.order)[0] || null;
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
    if (j.siege && !j.siege.over && j.options.farm) return 10 * MIN;
    const swaps = j.siege?.swaps || [];
    await go('jogar');
    if (slots().length !== 5) return 10 * MIN;
    // A projeção depende do ritmo de EXP, que o jogo leva uns minutos para medir. Só perdendo na fronteira, ele nem
    // mede: vale o ritmo da última sessão. Quem entrou só para passar da fronteira sai sem esperar por isso.
    await loaded;
    const pace = amount(valueOf('.xpm b')), unsure = /medindo/i.test(valueOf('.xpm b')) && !(j.rate ||= wall?.rate);
    if (unsure && !swaps.length) return 3 * MIN;
    // As habilidades voltam às de repetir chefe, mesmo que ninguém mude de lugar.
    if (j.siege) j.due.builds = 0;
    j.siege = undefined;
    j.rate = pace || j.rate;
    if (pace > 0 && wall) setWall({ ...wall, rate: pace });
    let party = lineup();
    const seen = await gear.read(), shop = seen && formula.workshop(seen.team, seen.items.filter(item => item.reach));
    j.scene = shop ? { crew: seen.team, kits: shop.kits, rate: j.rate || 1000 } : null;
    // Peças mal distribuídas, como depois de uma compra feita à mão: arruma sem esperar o próximo baú.
    if (shop && j.options.gear && shop.score > shop.now * 1.01) j.rewards.add('item');
    // Quem sair da equipe volta à reserva com os atributos de verdade, e não com um palpite pelo Poder com itens.
    for (const m of party) {
      const { level, base } = j.scene?.crew.find(h => h.id === m.id) || {};
      Object.assign(m, { level, base });
    }
    await go('agentes');
    if (!await until(() => $('#panel .ag-team'), 5000)) return 10 * MIN;
    await wait(300);
    // Quem entrou só para passar da fronteira devolve a vaga a quem estava nela.
    const returning = () => {
      const { came, left } = swaps.pop() || {}, hero = reserve.find(h => h.id === left), out = party.find(m => m.id === came);
      return hero && out ? { hero, out, back: true } : swaps.length ? returning() : null;
    };
    let reserve = await scout(j, party, bench()), moves = 0, checks = 0, move = await hired(j, party, reserve);
    j.teamAt = Date.now();
    while (moves < 5 && !(moves && j.scene && j.scene.crew.length !== party.length) && (move ||= returning() || (unsure ? null : nextMove(j, party, reserve)))) {
      const { hero, out, shooter, back } = move;
      move = null;
      // A escolha usou o atributo estimado pela carta. Confere os de verdade antes de trocar.
      if (!hero.sure) {
        hero.sure = true;
        hero.base = await gear.inspect(hero.id) || hero.base;
        if (shooter && checks++ < 12) continue;
      }
      const line = label(hero) + (out ? ' no lugar de ' + label(out) : ' na vaga livre') + '.';
      const later = shooter && hero.role === out.role && hero.role !== 'Amplificador' && formula.ratioAfter(hero, j.scene.crew.find(h => h.id === out.id), j.scene.kits[j.scene.crew.findIndex(h => h.id === out.id)], j.scene.rate, HORIZON);
      report('Equipe', line);
      await enlist(hero, out);
      const slot = out ? out.slot : [0, 1, 2, 3, 4].find(i => !party.some(m => m.slot === i));
      party = [...party.filter(m => m !== out), { ...hero, slot }];
      if (j.scene && out) {
        hero.base ||= formula.guessBase({ ...hero, bare: hero.power });
        j.scene.crew = j.scene.crew.map(h => h.id === out.id ? { ...hero } : h);
        j.scene.seen = null;
      }
      reserve = [...reserve.filter(h => h !== hero), ...(out ? [out] : [])];
      j.lineup = ids(party);
      moves++;
      progress();
      changed(j);
      // Quem abre o jogo e vê um Épico na vaga de um Mítico quer saber o porquê já na primeira linha.
      const helps = hero.role === 'Amplificador' && INSTEAD[out?.role];
      if (back) note((hero.name === out.name ? hero.name + ' nível ' + hero.level + ' volta no lugar da cópia nível ' + out.level : hero.name + ' volta no lugar de ' + out.name) +
        '. A campanha travou, e repetindo chefe esta equipe cresce mais.', true);
      else note(hero.name + ' ' + RARITY[hero.rank] + (out ? ' no lugar de ' + out.name + ' ' + RARITY[out.rank] : ' na vaga livre') + (helps ? ', para a equipe crescer mais rápido' : '') +
        '. Potencial ' + hero.potential + ', nível ' + (hero.level || 1) +
        (out ? ', contra potencial ' + out.potential + ', nível ' + (out.level || 1) : '') + '.' + (hero.power < out?.power ? ' O Poder cai até ele subir de nível.' : '') +
        (later > 1 ? ' Em ' + HORIZON + ' dias deve ter ' + later.toFixed(1).replace('.', ',') + ' vezes o Poder de quem saiu' +
          (hero.rank < out.rank ? ', porque raridade menor gasta menos EXP por nível.' : '.') : '') +
        (helps ? ' Os bônus dele valem para a equipe toda e, nos chefes repetidos, rendem mais que ' + helps + '.' : ''), true);
    }
    if (unsure) {
      if (moves) await passPets(j);
      return 3 * MIN;
    }
    // Vaga preenchida muda a conta inteira: relê tudo antes de seguir.
    const again = j.scene && j.scene.crew.length !== party.length;
    if (!again) await guard(j, party, reserve);
    if (!moves) explain(j, party, reserve);
    if (j.options.tower && j.options.gear) await release(j);
    if (moves) await passPets(j);
    else if (!again && await feed(j, party, reserve)) return MIN;
    // Com a equipe em troca, a transferência de EXP fica para a próxima visita, que vem logo.
    return again ? MIN : moves && j.options.feed ? 5 * MIN : HOUR;
  }
  // Herói comprado para o lugar de alguém: a conta já foi feita antes de pagar.
  async function recruit(j, { name, rank, level, potential, out }) {
    await chrome.storage.local.set({ recruit: { name, rank, level, potential, out: out.id, at: Date.now() } });
    j.due.team = Date.now() + 1500;
  }
  async function hired(j, party, reserve) {
    const { recruit: wanted } = await chrome.storage.local.get('recruit');
    if (!wanted) return null;
    const hero = reserve.find(h => ['name', 'rank', 'potential'].every(key => h[key] === wanted[key]) && h.level >= wanted.level);
    const out = party.find(m => m.id === wanted.out);
    // Se a equipe ainda não aguenta a troca, ele espera na reserva, com cadeado (guard).
    const now = sum(party.map(m => m.power)), early = hero && out && (!holds(j, hero, out, now - out.power + hero.power, now) ||
      (!GROW.includes(hero.role) && !seasoned(party.filter(m => m !== out))));
    if ((hero && !early) || Date.now() - wanted.at > 72 * HOUR) await chrome.storage.local.remove('recruit');
    return hero && out && !early && !party.some(m => m !== out && m.name === hero.name) ? { hero, out } : null;
  }
  // O melhor que a reserva já oferece de graça para cada função. Uma compra só vale pelo que passa disso.
  async function atHome(j, { team: crew, shop, rate }) {
    await go('agentes');
    if (!await until(() => $('#panel .ag-team'), 5000)) return {};
    await wait(300);
    j.scene = { crew, kits: shop.kits, rate };
    const best = {}, names = crew.map(h => h.name);
    for (const hero of (await scout(j, crew, bench())).filter(h => !h.busy)) {
      for (const out of crew) {
        const same = hero.role === out.role;
        if (!(same || replaces(j, hero, out)) || (names.includes(hero.name) && hero.name !== out.name)) continue;
        if (same && hero.rank < out.rank && !(j.options.lower && ((boosted(j) ? GROW : ['DPS']).includes(hero.role) || easy()))) continue;
        best[hero.role] = Math.max(best[hero.role] || 0, forecast(j, hero, out));
      }
    }
    return best;
  }
  // Os próximos DPS da fila ganham cadeado, para a Forja e as vendas em massa não levarem os melhores.
  // Só tira o cadeado que ela mesma colocou.
  const QUEUE = 4;
  async function guard(j, party, reserve) {
    // A venda de heróis repetidos espera por aqui (rotinas.js). Sem a leitura das peças não dá para saber
    // quem proteger: tenta mais uma vez antes de liberar.
    if (!j.scene) { j.queued = j.queued === false; return; }
    j.queued = true;
    const { guarded = [] } = await chrome.storage.local.get('guarded');
    const shooters = party.filter(m => m.role === 'DPS');
    if (!shooters.length) return;
    const names = new Set(), queue = [];
    const lowest = Math.min(...shooters.map(m => m.rank));
    // Vale o lugar do DPS que mais ganharia com a troca. O mais fraco pode ser um novato que acabou de entrar.
    const gainOf = h => Math.max(...shooters.map(m => forecast(j, h, m)));
    const ranked = reserve.filter(h => h.role === 'DPS' && !h.busy && (j.options.lower || h.rank >= lowest))
      .map(h => ({ h, gain: gainOf(h) })).sort((a, b) => b.gain - a.gain);
    for (const h of ranked) {
      if (queue.length >= QUEUE || h.gain < WORTH / 2) break;
      if (!names.has(h.h.name)) { names.add(h.h.name); queue.push(h.h); }
    }
    // E o melhor de cada função de apoio que um dia passaria o titular.
    if (j.options.lower) for (const out of party.filter(m => m.role !== 'DPS')) {
      const passes = h => boosted(j) && h.role === 'Amplificador' ? forecast(j, h, out) >= WORTH : seat(j, h, out, 3) >= SOON;
      const worth = h => boosted(j) && h.role === 'Amplificador' ? forecast(j, h, out) : seat(j, h, out, 7);
      const next = reserve.filter(h => h.role === out.role && !h.busy && !party.some(m => m !== out && m.name === h.name) && passes(h))
        .sort((a, b) => worth(b) - worth(a))[0];
      if (next) queue.push(next);
    }
    // Quem já foi treinado também: a venda em massa olha só a raridade.
    queue.push(...reserve.filter(h => h.rank < 3 && h.level >= 50 && !h.busy));
    const wanted = new Set(queue.map(h => h.id)), mine = new Set(guarded);
    for (const h of reserve) {
      const lock = wanted.has(h.id);
      if (lock === h.lock || (!lock && !mine.has(h.id))) continue;
      if (!await gear.open(h.id)) continue;
      const button = $('#panel .ag-detail [data-act="lockHero"][data-id="' + h.id + '"]');
      if (!ready(button)) continue;
      click(button);
      await until(() => !!$('.lkc', card(h.id)) === lock, 3000);
      if (lock) mine.add(h.id); else mine.delete(h.id);
      h.lock = lock;
    }
    await chrome.storage.local.set({ guarded: [...mine].filter(id => reserve.some(h => h.id === id)) });
  }
  // Transferência de EXP: um herói é consumido e passa parte da EXP dele a outro. Só com as que a conta já tem, porque
  // o preço em ouro não compensa. Quem fica na reserva não ganha EXP e vale menos a cada dia, então usa logo.
  // Doa quem foi treinado e não volta mais, até Épico: um Lendário vale mais no Mercado. Recebe o DPS que ganha mais Poder
  // com isso, e perto do empate, o de nível mais baixo (docs/10).
  const DONOR = 40;
  async function feed(j, party, reserve) {
    const open = id => $('#panel .ag-detail [data-act="xferOpen"]' + (id ? '[data-id="' + id + '"]' : ''));
    if (!j.options.feed || !j.scene || !ready(open())) return false;
    const { guarded = [] } = await chrome.storage.local.get('guarded'), { crew, kits } = j.scene, useful = keeper(j, party, reserve);
    const donor = reserve.filter(h => h.rank <= 3 && h.level >= DONOR && !h.busy && !h.kept && (!h.lock || guarded.includes(h.id)) && !useful(h) &&
      // Até Raro, outra cópia sempre aparece nos baús, e a venda de repetidos leva as que sobram.
      (h.rank < 3 || [...party, ...reserve].some(o => o !== h && o.name === h.name))).sort((a, b) => formula.expOf(b) - formula.expOf(a))[0];
    const grown = (h, i) => { const now = level => formula.powerOf({ ...h, level }, Object.values(kits[i]).filter(Boolean)); return now(formula.levelAfter(h, formula.expOf(donor) * 0.2)) - now(h.level); };
    if (!donor) return false;
    const gains = crew.map((h, i) => ({ h, gain: h.role === 'DPS' ? grown(h, i) : 0 })), most = Math.max(...gains.map(g => g.gain));
    const taker = gains.filter(g => g.gain > 0 && g.gain >= most * 0.6).sort((a, b) => a.h.level - b.h.level)[0]?.h;
    if (!taker) return false;
    report('Equipe', taker.name + ' vai receber EXP de ' + donor.name + '.');
    // O cadeado é da própria Sentinela (guard): o do jogador nunca sai.
    if (donor.lock) {
      const lock = () => $('#panel .ag-detail [data-act="lockHero"][data-id="' + donor.id + '"]');
      if (!await gear.open(donor.id) || !ready(lock())) return false;
      click(lock());
      if (!await until(() => !$('.lkc', card(donor.id)), 3000)) return false;
      await chrome.storage.local.set({ guarded: guarded.filter(id => id !== donor.id) });
    }
    if (!await gear.open(taker.id) || !ready(open(taker.id))) return false;
    click(open(taker.id));
    const kind = () => $('#xferKind', modal() || null)?.selectedOptions[0], row = () => $('li.pick.r' + donor.rank + '[data-pid="' + donor.id + '"]', modal() || null);
    await until(row, 4000);
    const share = text(kind()).match(/^(\d+)% \(você tem [1-9]/)?.[1], button = $('button[data-act="xferDo"][data-id="' + taker.id + '"][data-src="' + donor.id + '"]', row());
    const same = () => share && text(kind()).startsWith(share + '%') && valueOf('h2', modal()).startsWith(taker.name + ' ') && valueOf('b', row()) === donor.name &&
      new RegExp('^Nv ' + donor.level + ' ').test(valueOf('small', row()));
    const level = row() && text(row()).match(new RegExp(share + '% leva ao nível (\\d+)'))?.[1];
    const close = async () => { const x = $('.mclose[data-act="closeModal"]', modal() || null); if (ready(x)) { click(x); await wait(300); } };
    if (!same()) { await close(); return false; }
    await confirmOne(button, same);
    const gone = await until(() => !card(donor.id), 10000);
    await close();
    if (!gone) defer('A transferência de EXP não apareceu na tela. Confira a ficha de ' + taker.name + '.', 6 * HOUR, true);
    progress();
    log.add('feed', { from: donor.name, rank: donor.rank, level: donor.level, to: taker.name, share });
    note(taker.name + ' recebeu ' + share + '% da EXP de ' + donor.name + ' ' + RARITY[donor.rank] + ' nível ' + donor.level + (level ? ' e foi do nível ' + taker.level + ' para o ' + level : '') +
      '. A transferência consome quem doa, e ' + donor.name + ' não voltaria mais para a equipe.', true);
    return true;
  }
  // Quem ainda pode render mais que alguém da equipe, ou é o mais forte de uma função que ela não tem hoje.
  function keeper(j, party, reserve) {
    // DPS que renderia mais que um titular fica, a não ser que três melhores já esperem na fila.
    const gainOf = h => Math.max(-1, ...party.filter(m => m.role === 'DPS' && (j.options.lower || h.rank >= m.rank)).map(m => forecast(j, h, m)));
    // Sem ninguém da função na equipe, o mais forte dela também fica, para o dia em que fizer falta. Dos
    // Amplificadores ficam dois personagens: a equipe usa os dois juntos, e novatos custam dias.
    const spare = h => reserve.some(o => o.name === h.name && o.power > h.power) ||
      new Set(reserve.filter(o => o.role === h.role && o.name !== h.name && o.power > h.power).map(o => o.name)).size >= (h.role === 'Amplificador' ? 2 : 1);
    return h => party.some(m => climbs(j, h, m)) ? true :
      j.scene && h.role === 'DPS' ? gainOf(h) >= WORTH && reserve.filter(o => o.lock && o.role === 'DPS' && gainOf(o) > gainOf(h)).length < 3 :
      h.role !== 'Supressor' && !covered(party, h.role) ? !spare(h) :
      party.some(m => m.role === h.role && (boosted(j) && h.role === 'Amplificador' ? forecast(j, h, m) >= WORTH :
        h.rank >= m.rank && future(h) >= future(m) && (!j.scene || seat(j, h, m, 7) >= 1)));
  }
  // Quem pode ir para o Mercado: não está em uso, não tem cadeado, selo nem brilho, não é a única cópia
  // do personagem e não renderia mais que ninguém da mesma função.
  async function spares(j) {
    await go('agentes');
    if (!await until(() => $('#panel .ag-team'), 5000)) return [];
    await wait(300);
    const party = lineup(), reserve = await scout(j, party, bench());
    const copies = name => [...party, ...reserve].filter(h => h.name === name).length;
    const useful = keeper(j, party, reserve), taken = new Map();
    return reserve.filter(h => h.rank >= 3 && !h.busy && !h.kept && !h.lock && !useful(h)).sort((a, b) => a.rank - b.rank || a.power - b.power)
      .filter(h => {
        const gone = taken.get(h.name) || 0;
        if (copies(h.name) - gone < 2) return false;
        taken.set(h.name, gone + 1);
        return true;
      });
  }
  // Herói novo entra com habilidades padrão. Itens e pets são redistribuídos entre os cinco, antes
  // das outras atividades.
  function changed(j) {
    j.rewards.add('item');
    j.petsAt = null;
    j.due.builds = j.due.pets = 0;
  }
  // Troca feita pelo jogador: a escolha dele fica até o fim da sessão, e o resto se ajusta a ela. O botão
  // "Montar melhor equipe" escolhe pelo Poder de agora, então o que ele monta passa pela regra de sempre.
  function watch(j) {
    const party = lineup(), now = ids(party);
    if (!now || now === j.lineup) return;
    if (j.lineup) {
      const before = j.lineup.split(','), came = party.filter(m => !before.includes(m.id)), shuffled = Date.now() - j.shuffled < 3 * MIN;
      // Quem mandou avançar e remontou a equipe quer lutar com ela.
      if (shuffled && j.push && j.options.team && came.some(m => STEPS.some(step => step.role === m.role))) j.siege ||= { swaps: [] };
      if (!shuffled) for (const m of came) j.chosen.add(m.id);
      if (j.options.team && came.length) {
        const who = came.map(m => m.name + ' ' + RARITY[m.rank]).join(', ').replace(/, ([^,]+)$/, ' e $1');
        note(shuffled ? 'O jogo remontou a equipe pelo Poder de agora. ' + (j.siege ? 'Fica assim até a campanha travar.' : 'Vou conferir se ficou a melhor.') :
          who + (came.length > 1 ? ' entraram por escolha sua e ficam' : ' entrou por escolha sua e fica') + ' até a sessão acabar.', true);
      }
      changed(j);
      j.due.team = Math.min(j.due.team, Date.now() + 5000);
    }
    j.lineup = now;
  }
  // Diz por que um herói mais raro ficou na reserva, uma vez por sessão.
  function explain(j, party, reserve) {
    const kept = party.filter(out => !j.scene || !(boosted(j) ? GROW : ['DPS']).includes(out.role)).flatMap(out => reserve.filter(h => h.role === out.role && h.rank > out.rank &&
      !party.some(m => m !== out && m.name === h.name)).map(hero => ({ hero, out, gain: future(hero) / future(out) })))
      .filter(k => k.gain < needed(k.hero, k.out)).sort((a, b) => b.hero.rank - a.hero.rank || b.gain - a.gain)[0];
    if (!kept || j.kept === kept.hero.id) return;
    j.kept = kept.hero.id;
    note('Mantive ' + kept.out.name + ' ' + RARITY[kept.out.rank] + ' na equipe. ' + label(kept.hero) + ', da reserva, ' +
      (kept.gain < 1 ? 'seria mais fraco até no longo prazo.' : 'não rende o bastante para recomeçar do nível baixo.'));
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
    j.due.team = Math.min(j.due.team, Math.max(Date.now(), (j.teamAt || 0) + (reward && rankOf(reward) < 3 ? 30 : 5) * MIN));
  }

  // Repetir um chefe rende de 30% a 60% mais EXP que as outras fases. Qual deles, medido no simulador do jogo
  // com equipes de 50 mil a 38 milhões de Poder: a EXP da luta cresce em linha reta com o mundo, e a luta dura
  // uns 17 s mais um tanto por ponto do Poder que o chefe pede. Pedindo mais de 80%, uma equipe com novatos perde,
  // e sem "Avançar sozinho" o jogo repete a mesma derrota sem parar.
  const FIT = 0.8, STRETCH = 1.2, WALK = 17, PACE = 50;
  const lasts = (share, slope = wall?.slope || PACE) => WALK + slope * share;
  // Chefe que pede ao menos 65% do Poder ainda dá Baú Dourado, Vermelho e fragmentos. A folga cobre o
  // crescimento até a próxima conferida.
  const LOOT = 1.4, pays = (need, strength) => strength * 1.03 <= need * 2 / 1.3;
  // A mais de 30 fases da fronteira o jogo corta a EXP. Por isso avançar tudo o que dá deixa a conta mais lenta:
  // em 14 dias, indo até onde a equipe vence, ela ficou com um quarto do Poder.
  const faded = far => far <= 30 ? 1 : Math.max(0.3, 1 - 0.7 * (far - 30) / 120);
  // Avança enquanto isso custar até 5% da EXP. Exigir custo zero deixava a campanha parada por mais de um dia e só
  // rendia 5% a mais de Poder em sete dias. Aceitar 8% já dava 17% a menos (docs/10).
  const GO = 0.95, HALT = 0.94;
  // Quanto pede o chefe de cada mundo, do Normal ao Inferno, em milhares (CAL no código do jogo). Poupa abrir
  // o mapa mundo a mundo e mostra o que vem depois da fronteira.
  const ASKS = ('1.91 3.06 4.57 5.62 6.73 8 9.44 11.1 12.9 15.1 17.2 19.6 22.2 25.2 28.4 32.1 36.1 40.5 64.3 102 108 ' +
    '116 125 136 148 161 175 189 204 220 238 257 278 301 325 351 379 411 528 677 728 794 875 969 1080 ' +
    '1210 1350 1520 1710 1930 2180 2460 2780 3150 3560 4030 4560 5160 6910 9240 10200 11400 12900 14700 ' +
    '16900 19500 22500 26200 30500 36300 43300 51600 61700 73800 88300 106000 127000 152000 207000 282000 ' +
    '316000 361000 418000 490000 579000 689000 825000 993000 1.2e6 1.46e6 1.78e6 2.18e6 2.68e6 3.29e6 ' +
    '4.06e6 5e6 6.17e6 7.63e6 9.43e6 1.17e7').split(' ').map(n => n * 1000);
  const charted = () => {
    const node = $('#panel .m2-node.boss');
    return Math.abs(amount(valueOf('small', node)) / ASKS[(Number(node?.dataset.s) - 9) / 10] - 1) < 0.06;
  };
  // As equipes costumam vencer a fronteira com uns 60% do Poder pedido. Abaixo de 50%, nem vale tentar.
  const REACH = 0.6, HOPELESS = 0.5;
  // Fronteira que já venceu esta equipe ganha uma luta só de teste, que leva cerca de um minuto.
  const STUCK = 8 * MIN, QUICK = 1.6 * MIN, GROWTH = 1.05, RETRY = 3 * HOUR, TRIAL = 4 * MIN;
  // Poder para voltar à fronteira: um pouco acima do que ela já venceu, e o que o último chefe perdido indica.
  const enough = (tried, need, limit) => Math.max(tried * GROWTH, need * REACH, limit?.need ? need / limit.need * limit.power * GROWTH : 0);
  let wall = null;
  const loaded = chrome.storage.local.get('farm').then(saved => { wall = saved.farm || null; });
  function setWall(value) {
    wall = { rate: wall?.rate, ...value };
    chrome.storage.local.set({ farm: wall });
  }
  const autoBox = () => $('#panel input[data-chg="auto"]');
  const repeating = () => !!wall && autoBox()?.checked === false;
  const stageOf = front => (Number(all('#panel .m2-dt:not(.locked)').pop()?.dataset.v || 0) * 20 + Number(front.match(/^M(\d+)/)[1]) - 1) * 10 +
    Number(front.match(/-F(\d+)/)[1]) - 1;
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
  // Se o jogo mudar os números, a tabela deixa de bater com a tela, e o mapa é lido uma vez por sessão.
  const needs = {};
  async function bosses(stage) {
    const top = Math.floor(stage / 10), list = [];
    if (charted() && ASKS[top]) return ASKS.map((need, world) => ({ world, need })).slice(Math.max(0, top - 13), top).reverse();
    let moved = false;
    for (let world = top - 1; world >= Math.max(0, top - 13); world--) {
      if (!(needs[world] > 0)) {
        const boss = await bossOf(world);
        needs[world] = ready(boss) ? amount(valueOf('small', boss)) : NaN;
        moved = true;
      }
      if (needs[world] > 0) list.push({ world, need: needs[world] });
    }
    // Deixa o mapa no mundo em que a equipe está.
    if (moved) await bossOf(repeating() ? wall.world : top);
    return list;
  }
  const yieldOf = ({ world, need }, strength, stage) => (world + 2.3) / lasts(need / strength) * faded(stage - world * 10 - 9) * (pays(need, strength) ? LOOT : 1);
  const richest = (list, strength, stage) => list.reduce((best, boss) => {
    const value = yieldOf(boss, strength, stage);
    return best?.value >= value ? best : { ...boss, value };
  }, null);
  // Quem perdeu para um chefe que pedia 55% do Poder perde também para outro que peça 60%. A parte aceita recomeça
  // abaixo da que venceu a equipe, 3% se ela quase ganhou e 15% se perdeu todas, e sobe 3% por hora, enquanto os
  // novatos ganham nível. Em 29/12, sem isso, a equipe pulou do Mundo 10 para o 15 e passou minutos só perdendo.
  function bold() {
    const { need, power, at, beaten = 0 } = wall?.limit || {};
    return need ? Math.min(FIT, need / power * (0.97 - 0.12 * beaten + 0.03 * (Date.now() - at) / HOUR)) : FIT;
  }
  // Chefe que já derrotou esta equipe só volta a ser opção com 10% mais Poder.
  const beatable = (list, strength) => list.filter(b => b.need <= strength * bold() &&
    !(wall?.limit && b.world >= wall.limit.world && strength < wall.limit.power * 1.1));
  async function bestBoss(stage, strength) {
    const list = await bosses(stage), best = richest(beatable(list, strength), strength, stage);
    return best || list.filter(b => b.need <= strength * STRETCH).pop() || null;
  }
  // O melhor chefe depois da fronteira, entre os que a equipe já deve vencer. No fim de cada dificuldade os
  // chefes ficam duas vezes mais fortes, e sem olhar adiante a campanha pararia nesse degrau por dias.
  function beyond(stage, strength) {
    if (!charted()) return 0;
    const top = Math.floor(stage / 10), reach = Math.min(0.5, wall?.limit?.need ? 0.9 * wall.limit.need / wall.limit.power : 0.5);
    return richest(ASKS.map((need, world) => ({ world, need })).slice(top, top + 15).filter(b => b.need <= strength * reach), strength, 0)?.value || 0;
  }
  // Parte da EXP que sobraria com a fronteira um mundo à frente, contra o melhor chefe sem corte nenhum.
  async function keeps(stage, strength) {
    const list = beatable(await bosses(stage), strength);
    if (!list.length) return 1;
    const free = richest(list, strength, 0).value;
    return beyond(stage, strength) >= free ? 1 : richest(list, strength, stage + 10).value / free;
  }
  // Com quanto Poder a fronteira deixa de custar EXP.
  async function freed(stage, strength) {
    for (let p = strength; p < strength * 8; p *= 1.04) if (await keeps(stage, p) >= GO) return p;
    return 0;
  }
  // O jogador foi para a fronteira com a mão: a campanha anda dali até a equipe travar, mesmo cortando a EXP.
  function push(j) {
    if (!j.push) {
      note('Combinado: avanço daqui até a equipe travar.', true, 'farm');
      j.front = null;
    }
    j.push = true;
    if (j.siege) j.siege.over = false;
    j.due.farm = Math.min(j.due.farm, Date.now() + 2500);
  }
  // O jogador desligou "Avançar sozinho" com a mão: a campanha para aqui, como se tivesse travado, e volta a repetir chefe.
  function halt(j) {
    const front = valueOf('#panel [data-act="goFront"] b');
    j.push = false;
    if (wall && front) setWall({ ...wall, front, since: Date.now(), power: Math.max(tested(j, power()), wall.front === front && wall.power || 0) });
    j.due.farm = Math.min(j.due.farm, Date.now() + 2500);
  }
  // Para passar da fronteira, o curandeiro entra no lugar do DPS mais fraco. Se ainda perder, o tanque entra no lugar de um
  // Amplificador, mesmo na metade do nível dos DPS. O Elyon nunca sai: sem o "Mude o Passado", que anula golpe de chefe,
  // ela perde 2,6 mundos. "most" é quanto o chefe pode pedir do Poder da equipe do momento para o passo ainda vencer uma
  // luta em dez. É só de passagem: quem sai não ganha EXP na reserva, e um dia inteiro fora já custa um quarto do Poder
  // da semana (docs/10).
  const STEPS = [{ role: 'Curandeiro', instead: 'DPS', least: 2, trained: 0.6, most: 1.5 }, { role: 'Tanque', instead: 'Amplificador', least: 1, trained: 0.5, most: 1.7 }];
  const LIGHT = 0.5, STRONGER = 1.15, VETERAN = 1.4, LOSSES = 3;
  const EVEN = { atk: 80, def: 80, as: 80, ms: 80, crit: 80, sup: 80 };
  const might = ({ role, rank, level }) => formula.powerOf({ role, rank, level, base: EVEN }, []);
  async function siege(j, need, strength, stuck) {
    if (!j.options.team || !j.options.helpers || j.siege?.over || (j.siege && !stuck) || (!stuck && need < strength * LIGHT)) return false;
    // Sem o jogador pedir, só tenta outra vez com a equipe mais forte.
    if (!j.push && !j.siege && strength < j.tried * STRONGER) return false;
    let party = lineup();
    const step = STEPS.find(({ role }) => !covered(party, role)), team = role => party.filter(m => m.role === role);
    if (!step || need > strength * step.most || team(step.instead).length <= step.least || Date.now() < j.absent?.[step.role]) return false;
    const out = team(step.instead).filter(m => !j.chosen.has(m.id) && m.name !== 'Elyon').sort((a, b) => (step.least > 1 ? 0 : a.rank - b.rank) || a.power - b.power)[0];
    if (!out) return false;
    // Logo que a sessão começa, a equipe ainda não foi lida, porque espera o jogo medir a EXP (team). Aqui não espera.
    const crew = j.scene?.crew || (await gear.read())?.team || [], level = Math.max(...crew.filter(h => h.role === 'DPS').map(h => h.level)) * step.trained;
    await go('agentes');
    const reserve = await until(() => $('#panel .ag-team'), 5000) ? bench() : [];
    const hero = crew.length && reserve.filter(h => h.role === step.role && h.level >= level).sort((a, b) => b.power - a.power)[0];
    if (!hero) {
      // Ninguém treinado agora. Se foi a tela que não abriu, tenta de novo logo.
      (j.absent ||= {})[step.role] = Date.now() + (crew.length && reserve.length ? 30 : 2) * MIN;
      await go('jogar');
      return false;
    }
    const swap = async (hero, out) => {
      report('Equipe', hero.name + ' entra para passar da fronteira.');
      await enlist(hero, out);
      party = party.map(m => m === out ? { ...hero, slot: out.slot } : m);
      j.lineup = ids(party);
      // Quem sai já tinha entrado agora há pouco: na volta, a vaga vai direto para o dono dela.
      const { swaps } = j.siege ||= { swaps: [], from: strength }, passing = swaps.find(s => s.came === out.id);
      if (passing) passing.came = hero.id;
      else swaps.push({ came: hero.id, left: out.id });
      progress();
    };
    await swap(hero, out);
    // Um novato que ainda está subindo de nível dá a vez à cópia já treinada, se ela continua na reserva.
    const trained = [];
    for (const m of party.filter(m => m.id !== hero.id && !j.chosen.has(m.id))) {
      const now = crew.find(h => h.id === m.id), old = now && reserve.filter(h => h.name === m.name && h.id !== m.id).sort((a, b) => might(b) - might(a))[0];
      if (!old || might(old) < might(now) * VETERAN) continue;
      await swap(old, m);
      trained.push(old.name + ' nível ' + old.level + ' no lugar da cópia nível ' + now.level);
    }
    changed(j);
    note(hero.name + ' no lugar de ' + out.name + ' para passar da fronteira. ' + (trained.length ? 'Também ' + trained.join(' e ') + '. ' : '') + out.name + ' volta quando a campanha travar' +
      (step.role === 'Tanque' ? '.' : ', porque na reserva não ganha EXP.'), true, 'farm');
    return true;
  }
  // A equipe de sempre tem uns 15% mais Poder que a de passar da fronteira. Sem contar isso, ela pareceria mais forte ao
  // voltar, e a campanha tentaria tudo outra vez em seguida.
  const tested = (j, strength) => Math.max(strength, j.siege?.from || 0);
  // A campanha parou de avançar: a equipe de sempre volta na próxima conferida (team).
  function retreat(j, strength) {
    if (!j.siege || j.siege.over) return;
    j.siege.over = true;
    j.tried = tested(j, strength);
    j.due.team = Date.now() + 1500;
  }
  // O próprio jogo conta vitórias e derrotas de cada fase: Relatório > Rendimento por fase.
  async function tally() {
    const open = $('[data-act="repOpen"]');
    if (!ready(open)) return null;
    click(open);
    // Cada aba redesenha a janela, então o botão é procurado de novo.
    const tab = v => $('[data-act="repView"][data-v="' + v + '"]', modal() || null);
    const show = async v => { if (ready(tab(v)) && !tab(v).matches('.on')) { click(tab(v)); await wait(400); } };
    const view = await until(() => tab(1), 4000);
    // A lista das últimas lutas mostra quanto cada uma durou.
    await show(0);
    const label = 'M' + (wall?.world % 20 + 1) + '-F10';
    const times = all('[data-act="repSel"][title="Vitória"]', modal() || document).filter(el => text(el).startsWith(label))
      .map(el => valueOf('small', el)).map(time => (Number(time.match(/(\d+)\s*min/)?.[1]) || 0) * 60 + (Number(time.match(/(\d+)\s*s/)?.[1]) || 0)).filter(Boolean);
    await show(1);
    const line = valueOf('.rd-r.on .rd-h small', modal() || null);
    const count = word => Number(line.match(new RegExp('(\\d+) ' + word))?.[1] || 0);
    const close = $('.mclose[data-act="closeModal"]', modal() || null);
    if (ready(close)) { click(close); await wait(300); }
    return view && { wins: count('vitória'), losses: count('derrota'), time: times.length > 2 ? sum(times) / times.length : 0 };
  }
  const atBoss = async world => !!(await bossOf(world))?.matches('.here');
  async function settle(j, front, strength, need, held) {
    const best = await bestBoss(stageOf(front), strength), world = best?.world;
    if (!best) {
      await setAuto(true);
      j.front = { text: front, since: Date.now() };
      note('Campanha travada em ' + front + ', sem um chefe ao alcance para repetir. Sigo tentando avançar.');
      return HOUR;
    }
    const known = wall?.front === front ? wall : null, again = repeating() && known;
    const next = { front, need, limit: wall?.limit, slope: wall?.slope, used: wall?.slope, loot: pays(best.need, strength), asks: best.need, share: best.need / strength, at: strength, world,
      since: again ? known.since : Date.now(), power: again ? known.power : Math.max(tested(j, strength), known?.power || 0) };
    next.back = Math.max(enough(next.power, need, next.limit), held ? await freed(stageOf(front), strength) : 0);
    // Fora do chefe, quem mudou de fase foi o jogador. Com "Avançar sozinho" desligado, a equipe ficaria parada lá.
    if (again && known.world === world && await atBoss(world)) { setWall(next); return 5 * MIN; }
    const before = valueOf('.xpm b');
    await setAuto(false);
    const target = await bossOf(world);
    if (!ready(target)) { await setAuto(true); return 10 * MIN; }
    click(target);
    setWall(next);
    j.due.boosts = Date.now();
    note((held ? 'Fronteira segurada em ' + front : 'Campanha travada em ' + front) + ' até uns ' + short(next.back) + ' de Poder. ' + (held ? 'Antes disso, avançar cortaria a EXP. ' : '') +
      'Repetindo o chefe do ' + worldName(world) + ', que dá mais EXP' + (next.loot ? ', baús e fragmentos.' : '.'));
    await wait(900);
    j.trial = { world, before, fresh: true, since: Date.now(), ...await tally() };
    return TRIAL / 2;
  }
  async function farm(j) {
    await loaded;
    if (wall?.limit) wall.limit.at ||= Date.now();
    await go('jogar');
    const front = valueOf('#panel [data-act="goFront"] b');
    const strength = power();
    if (!autoBox() || !/^M\d+-F\d+/.test(front) || !(strength > 0)) return 10 * MIN;
    const auto = autoBox().checked, first = !j.front;
    if (!auto && !j.push) retreat(j, strength);
    // Avanço desligado pelo jogador: a fase é escolha dele.
    if (!auto && !wall && !j.push) return 10 * MIN;
    const known = wall?.front === front ? wall : null;
    const need = amount(valueOf('#panel .m2-node.front small')) || known?.need || 0;
    const chance = strength >= need * HOPELESS;
    const { limit, slope } = wall || {}, stage = stageOf(front);
    const ripe = !known || strength >= enough(known.power, need, limit) || (chance && Date.now() - known.since >= RETRY);
    // Quem decide se a equipe passa é o chefe do mundo da fronteira.
    const gate = charted() ? ASKS[Math.floor(stage / 10)] : need;
    if (j.push && await siege(j, gate, strength)) {
      // Quem ligou "Avançar sozinho" longe da fronteira ainda vai pular para ela na próxima conferida.
      j.front = null;
      return MIN / 4;
    }
    if (auto) {
      if (j.front?.text !== front) j.front = { text: front, since: Date.now() };
      // Fronteira fora de alcance, ou que venceu esta equipe há pouco, não precisa de outra espera. Pedido do jogador
      // tem todas as tentativas.
      const held = !j.push && await keeps(stage, strength) < HALT, quick = known && !j.siege && !j.push;
      // Na derrota, o jogo volta uma fase e vence três lutas antes de tentar outra vez. Voltar para a fronteira na hora dá
      // umas três vezes mais tentativas no mesmo tempo. Mais longe que uma fase, foi o jogador que escolheu.
      const here = $('#panel .m2-node.here'), at = here ? Number(here.dataset.s) : NaN, again = $('#panel [data-act="goFront"]');
      if (at !== stage && !held && chance && ready(again) && (at === stage - 1 || (first && j.push))) {
        // Só conta derrota de quem já estava na fronteira com esta equipe.
        if (j.front.met) j.front.lost = (j.front.lost || 0) + 1;
        click(again);
        await wait(400);
        j.front.met = true;
      }
      if (at === stage) j.front.met = true;
      const { lost = 0, asked } = j.front, tired = Date.now() - j.front.since >= (quick ? QUICK : STUCK) || lost >= (quick ? 2 : 2 * LOSSES);
      if (!held && (tired || (lost >= LOSSES && !asked))) {
        if (await siege(j, gate, strength, true)) {
          j.front = { text: front, since: Date.now() };
          return MIN / 4;
        }
        j.front.asked = true;
      }
      if (!held && chance && !tired && (j.push || !first || ripe)) return j.push || j.siege || need > strength * LIGHT ? MIN / 3 : 2 * MIN;
      j.push = false;
      retreat(j, strength);
      return settle(j, front, strength, need, held);
    }
    const held = !j.push && await keeps(stage, strength) < GO;
    if (j.push || (ripe && !held)) {
      await setAuto(true);
      const advance = $('#panel [data-act="goFront"]');
      if (ready(advance)) click(advance);
      setWall({ front, need, limit, slope, power: known?.power || 0, since: Date.now() });
      j.front = { text: front, since: Date.now() };
      note('Campanha: avançando de ' + front + '.');
      return MIN / 3;
    }
    j.front ||= { text: front, since: Date.now() };
    // O melhor chefe muda junto com o Poder da equipe e com o ritmo das lutas.
    if (first || !await atBoss(wall.world) || !(Math.abs(strength / wall.at - 1) < 0.04) || Math.abs((wall.slope || PACE) / (wall.used || PACE) - 1) > 0.15) return settle(j, front, strength, need, held);
    if (j.trial?.world !== wall.world || j.trial.wins === undefined) {
      j.trial = { world: wall.world, since: Date.now(), ...await tally() };
      return TRIAL;
    }
    // Chefe novo é conferido também no meio do teste: duas derrotas já bastam para descer.
    const early = Date.now() - j.trial.since < TRIAL;
    if (early && !j.trial.fresh) return TRIAL;
    const result = await tally();
    if (!result) return 30 * MIN;
    const wins = result.wins - j.trial.wins, losses = result.losses - j.trial.losses, rate = valueOf('.xpm b');
    // O jogo zerou o Relatório: a contagem recomeça daqui.
    if (wins < 0 || losses < 0) { j.trial = { ...j.trial, ...result, since: Date.now() }; return TRIAL; }
    if (early && !(losses > 1 && wins < losses * 20)) return TRIAL / 2;
    log.add('boss', { world: wall.world + 1, wins, losses, exp: rate, power: valueOf('#partyBar #pbPow'), time: Math.round(result.time), pace: Math.round(wall.slope || PACE), held });
    // Em chefe muito fácil sobra só a caminhada, e a conta não diz nada sobre a equipe.
    if (result.time && wall.asks >= strength * 0.1) {
      const slope = Math.min(150, Math.max(20, (result.time - WALK) / (wall.asks / strength)));
      setWall({ ...wall, slope: wall.slope ? (wall.slope + slope) / 2 : slope });
    }
    if (wins + losses < 2) return TRIAL;
    // Um mundo abaixo rende só uns 3% menos. Perder uma luta em cinco custa 25%, então qualquer sinal de derrota já desce.
    if (losses && wins < losses * 20) {
      note('O chefe do ' + worldName(wall.world) + ' venceu ' + losses + ' de ' + (wins + losses) + ' lutas. Desço para um mais fácil.');
      setWall({ ...wall, limit: { world: wall.world, power: strength, need: amount(valueOf('#panel .m2-node.boss.here small')) || wall.asks, at: Date.now(), beaten: losses / (wins + losses) } });
      return settle(j, front, strength, need, held);
    }
    if (j.trial.before !== undefined) {
      note('Chefe do ' + worldName(wall.world) + ': ' + wins + (wins === 1 ? ' vitória, ' : ' vitórias, ') + (losses || 'nenhuma') + (losses > 1 ? ' derrotas.' : ' derrota.') +
        (amount(rate) > 0 ? ' Rende ' + rate + ' de EXP por minuto' + (amount(j.trial.before) > 0 ? ', contra ' + j.trial.before + ' antes.' : '.') : ''));
    }
    j.trial = { world: wall.world, ...result, since: Date.now() + 8 * MIN };
    return 5 * MIN;
  }

  // Boost guardado não rende. Liga uma hora por vez, para não gastar com o jogo fechado.
  const BOOSTS = { xp: 'EXP', gold: 'ouro', frag: 'fragmentos' };
  const minutes = line => sum([[/(\d+)h/, 60], [/(\d+)m/, 1], [/(\d+)s/, 1 / 60]].map(([unit, factor]) => (Number(line.match(unit)?.[1]) || 0) * factor));
  async function boosts(j) {
    await loaded;
    await go('jogar');
    const open = $('#pbBuffs [data-act="buffOpen"]');
    if (!ready(open) || !$('.bag', open)) return Math.min(30, await portal(j)) * MIN;
    // Só os chefes repetidos dão fragmentos em quantidade, e só os que ainda estão à altura da equipe.
    const wanted = Object.keys(BOOSTS).filter(key => key !== 'frag' || (repeating() && wall.loot !== false));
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
    return Math.min(next, await portal(j)) * MIN + 5000;
  }
  // Cada vitória tem 0,07% de chance de abrir um Portal Divino, e uma Chave guardada leva isso a 0,57% ou mais
  // por 1 hora. A equipe entra sozinha e, se vencer, ganha um Baú Divino. A chance cai longe da fronteira.
  const NEAR = 60;
  async function portal(j) {
    const door = $('#hudDv'), front = valueOf('#panel [data-act="goFront"] b');
    if (!ready(door) || door.matches('.on') || Date.now() < j.keysAt) return 60;
    if (repeating() && /^M\d+-F\d+/.test(front) && stageOf(front) - wall.world * 10 - 9 > NEAR) return 60;
    click(door);
    if (!await until(() => $('#modal:not(.hidden) .dv-key'), 4000)) defer('A janela dos Encontros Divinos não abriu.', 30 * MIN);
    await wait(300);
    // A mais forte primeiro. Elas não somam.
    const button = all('#modal:not(.hidden) [data-act="dvUse"]').filter(ready).pop(), name = valueOf('b', button?.closest('.dv-key'));
    if (button) {
      report('Portal Divino', 'Ligando a ' + name + '.');
      click(button);
      if (await until(() => door.matches('.on'), 12000)) { note(name + ' ligada por 1 hora.'); progress(); }
    } else j.keysAt = Date.now() + 6 * HOUR;
    const close = $('#modal:not(.hidden) .mclose[data-act="closeModal"]') || all('#modal:not(.hidden) [data-act="closeModal"]').pop();
    if (ready(close)) { click(close); await wait(300); }
    return 60;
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

  // Por que a equipe está naquele chefe, para quem abrir o diário.
  const plan = () => repeating() ? 'Repetindo o chefe do ' + worldName(wall.world) + '.' + (wall.back ? ' Volto a avançar com uns ' + short(wall.back) + ' de Poder.' : '') : '';

  return { team, watch, arrived, petOffer, passPets, farm, push, halt, boosts, vip, recruit, spares, atHome, easy, holds, plan };
}
// Mercado entre jogadores: recebe as vendas, anuncia o que sobra, compra e dá lances no que mais
// fortalece a equipe. Só interage pela interface. Regras e preços em docs/05 e docs/10.
// Nunca entra no Mercado Real e nunca anuncia nem vende peça ou herói com Selo de Valor.
function createMarket({ $, all, text, ready, click, wait, until, go, modal, report, note, defer, progress, visible,
  account, log }, power, gear, growth, routines) {
  const MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR;
  const valueOf = (selector, root) => text($(selector, root));
  const rankOf = el => Number(el?.className.match(/\br(\d)\b/)?.[1]);
  const sheet = selector => $(selector, modal() || null);
  // Os mesmos itens custam 1 diamante ou perto de 1,2 milhão de ouro.
  const GOLD = 1.2e6;
  const currency = cur => cur === 'dia' ? 'diamantes' : 'de ouro';
  // Valor escrito na tela, sem margem: "1,1M" → 1100000.
  function figure(str) {
    const m = (str || '').trim().match(/^(\d+(?:,\d+)?)\s*([KMBT]?)$/);
    return m ? Number(m[1].replace(',', '.')) * 1000 ** ' KMBT'.indexOf(m[2] || ' ') : NaN;
  }
  const show = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + 'M' : n >= 1e4 ? Math.round(n / 1000) + 'K' : String(n);
  const wallet = cur => figure(valueOf('#wallet .cur.' + (cur === 'dia' ? 'dia' : 'gold'))) || 0;

  // O que o script aprendeu: preços vistos, anúncios que voltaram sem venda e limites dos lances.
  let memory = null;
  async function recall() {
    const { market } = await chrome.storage.local.get('market');
    if (!memory) memory = market?.account === account() ? market : { account: account() };
    for (const key of ['tries', 'quotes', 'bids']) memory[key] ||= {};
    for (const key of ['tries', 'quotes', 'bids']) {
      for (const [id, record] of Object.entries(memory[key])) if (Date.now() - record.at > 5 * DAY) delete memory[key][id];
    }
    // Até a 2.8.1, o preço guardado de herói treinado seguia o menor anúncio de qualquer nível.
    if (memory.fair !== 2) for (const key of Object.keys(memory.quotes)) if (key.startsWith('h.')) delete memory.quotes[key];
    memory.fair = 2;
    return memory;
  }
  const keep = () => chrome.storage.local.set({ market: memory });

  // Faz uma ação e espera o aviso do jogo dizer se ela valeu. O jogo não repete um aviso igual ao que
  // ainda está na tela, então cada ação também tem uma prova própria: saldo menor, peça que saiu da lista.
  const REFUSED = /Alguém comprou|não existe mais|venceu|já acabou|preço mudou|insuficiente|não pode ser|muito baixo|limite|Espere|Tente de novo|Não deu|inválid|já está anunciado|servidor|precisa/i;
  async function act(run, success, proof = () => false, timeout = 30000) {
    // O jogo mostra só quatro avisos por vez. O observador guarda também os que já saíram da tela.
    const lines = [], watcher = new MutationObserver(changes => {
      for (const change of changes) for (const node of change.addedNodes) lines.push(text(node));
    });
    watcher.observe($('#toasts'), { childList: true });
    try {
      await run();
      return await until(() => {
        const good = lines.find(line => success.test(line));
        if (good) return { ok: true, line: good };
        const bad = lines.find(line => REFUSED.test(line));
        if (bad) return { ok: false, line: bad };
        return proof() && { ok: true, line: '' };
      }, timeout) || { ok: false, line: '', heard: lines };
    } finally { watcher.disconnect(); }
  }

  // Cada anúncio e cada filtro pede outra leitura ao servidor, e elas entram em fila. Uma só pode levar 25 s.
  const refresh = () => $('#panel [data-act="mkRefresh"]');
  const free = async (ms = 75000) => { await wait(350); return until(() => refresh() && !refresh().disabled, ms); };
  // O jogo redesenha o painel quando a resposta chega. Até lá, a lista na tela ainda é a do filtro anterior.
  const PAUSE = MIN / 30;
  let drawn = 0, observed = null;
  async function settled(asked) {
    const answered = () => drawn > asked + 60 || Date.now() - asked > PAUSE * 5;
    await until(() => answered() && Date.now() - Math.max(drawn, asked) > PAUSE, 60000);
    return free();
  }
  const locked = () => !!$('#panel .mkp .mk-cert');
  async function enter(tab) {
    await go('mercado');
    const button = await until(() => $('#panel [data-act="mkTab"][data-v="' + tab + '"]'), 9000);
    if (observed !== $('#panel')) {
      observed = $('#panel');
      new MutationObserver(() => { drawn = Date.now(); }).observe(observed, { childList: true });
    }
    if (!ready(button)) defer('O Mercado não abriu. Tento de novo em 30 min.', 30 * MIN);
    if (!button.matches('.on')) { click(button); await wait(400); }
    // Moeda, tipo de venda e "Limpar" ficam escondidos atrás de "+ Mais filtros".
    const more = $('#panel .rp-more');
    if (ready(more) && !ready(refresh()) && !refresh()?.disabled) { click(more); await wait(300); }
    if (!await free()) defer('O Mercado está demorando para responder. Tento de novo em 5 min.', 5 * MIN);
  }
  async function closeSheet() {
    const close = $('.mclose[data-act="closeModal"]', modal() || null) || $('[data-act="closeModal"]', modal() || null);
    if (ready(close)) { click(close); await wait(350); }
  }

  // Vendas pagas ficam esperando em "Meus anúncios".
  async function receive() {
    const got = [];
    for (let i = 0; i < 12; i++) {
      const row = all('#panel .mk-recv .mkr-rv').find(el => $('button', el));
      const button = $('#panel [data-act="mkRecvAll"]') || $('button', row || null);
      if (!row || !ready(button)) break;
      const lines = all('#panel .mk-recv .mkr-rv').filter(el => $('button', el))
        .map(el => ({ why: valueOf('span', el), value: figure(valueOf('.mk-cur', el)), cur: $('.mk-cur.dia', el) ? 'dia' : 'gold' }));
      report('Mercado', 'Recebendo ' + lines.length + (lines.length === 1 ? ' venda.' : ' vendas.'));
      click(button);
      if (!await until(() => !row.isConnected && refresh() && !refresh().disabled, 75000)) break;
      got.push(...(button.dataset.act === 'mkRecvAll' ? lines : lines.slice(0, 1)));
      await wait(500);
    }
    if (!got.length) return;
    progress();
    const sum = cur => got.filter(g => g.cur === cur).reduce((total, g) => total + (g.value || 0), 0);
    for (const g of got) log.add('sold', g);
    note('Vendi no Mercado: +' + [sum('dia') && sum('dia') + (sum('dia') === 1 ? ' diamante' : ' diamantes'), sum('gold') && show(sum('gold')) + ' de ouro'].filter(Boolean).join(' e ') +
      (got.length > 1 ? ', de ' + got.length + ' vendas.' : '.'), true);
  }

  // Tudo que não melhora nenhum dos cinco. O Selo de Valor fica: um dia ele vale dinheiro de verdade.
  const signature = g => [g.kind, g.name, g.rank, g.refine || 0, g.level || 0, g.potential || 0, (g.lines || []).join()].join('|');
  const group = g => g.kind === 'hero' ? ['h', g.name, g.rank, g.potential >= 80 ? 8 : g.potential >= 60 ? 6 : 0, Math.floor(g.level / 50)].join('.') :
    ['i', g.name, g.rank, g.refine >= 6 ? 6 : g.refine >= 3 ? 3 : 0].join('.');
  // Palpite em diamantes até consultar o preço de verdade.
  const guess = g => g.kind === 'hero' ? (g.rank >= 6 ? 50 : g.rank === 5 ? 4 + g.level / 25 : g.rank === 4 ? 1 + g.level / 50 : g.level >= 50 ? 3 : 0.05) :
    (g.rank >= 6 ? 20 : g.rank === 5 ? 2 : g.rank === 4 ? 1 : 0.03) * (0.5 + g.grade) * (1 + g.refine / 10);
  const worthOf = q => q ? Math.max(q.dia || 0, (q.gold || 0) / GOLD) : 0;
  async function surplus(j) {
    const snapshot = await gear.read();
    if (!snapshot) return [];
    const { used } = power.workshop(snapshot.team, snapshot.items.filter(item => item.reach));
    const items = snapshot.items.filter(i => !used.has(i.id) && !i.sealed && !i.lock && !i.worn && i.rank >= 3 && !meltable(j, i))
      .map(i => ({ ...i, kind: 'item', grade: power.grade(i) }));
    const heroes = (await growth.spares(j)).map(h => ({ ...h, kind: 'hero', grade: 0.7 }));
    return [...items, ...heroes].map(g => {
      const tried = memory.tries[signature(g)], quote = memory.quotes[group(g)];
      const fresh = quote && Date.now() - quote.at < DAY;
      return { ...g, tried, fresh, value: fresh ? worthOf(quote) * (0.6 + g.grade * 0.5) : guess(g) };
    }).filter(g => !(g.tried?.done) && g.value >= 0.05).sort((a, b) => b.value - a.value);
  }

  // Extrair devolve metade do gasto mínimo do nível. O fragmento custa o mesmo em qualquer raridade.
  const SPENT = [0, 10, 30, 60, 100, 150, 210, 280, 360, 450], COINED = [0, 1, 3, 7, 14, 25, 41, 64, 96, 141];
  const BASE = [100, 400, 1000, 2500, 6000, 15000, 40000, 100000, 250000];
  const melted = o => ({ frags: SPENT[o.refine] >> 1, back: COINED[o.refine] * BASE[o.rank] / 2 });
  const scrapKey = o => [o.name, o.rank, o.refine].join('|');
  // Peça refinada que sobra vira fragmento em vez de anúncio: de 10 a 14 anúncios, vende perto de um por dia, e um
  // Lendário +4 dá 50 fragmentos na hora. Do Mítico em diante e do +6 para cima, o Mercado paga bem mais.
  // O jogo numera cada peça que chega acima de todas as anteriores (stInvAdd). A comprada para desmanchar é só a que veio
  // depois da compra: a do jogador, mesmo idêntica, tem número menor.
  const forScrap = i => { const { n, after } = memory.scrap?.[scrapKey(i)] || {}; return n > 0 && Number(i.id) > after; };
  const meltable = (j, i) => j.options.refine && (forScrap(i) || (j.options.market && i.rank <= 4 && i.refine >= 2 && i.refine < 6));
  async function melt(j, items, used) {
    let frags = 0, count = 0;
    for (const i of items.filter(i => i.refine > 0 && !used.has(i.id) && !i.sealed && !i.lock && !i.worn && !i.pinned)) {
      // Confere a cada peça: a conta de compradas diminui enquanto elas são desmanchadas.
      if (!meltable(j, i)) continue;
      const planned = forScrap(i), got = await routines.extract(i);
      if (!got) continue;
      frags += got;
      count++;
      const key = scrapKey(i);
      if (planned && !--memory.scrap[key].n) delete memory.scrap[key];
      keep();
    }
    if (!count) return;
    j.due.refine = Date.now() + 1000;
    log.add('melt', { count, frags });
    note('Desmanchei ' + (count === 1 ? '1 peça refinada que sobrava' : count + ' peças refinadas que sobravam') + ': +' + frags + ' fragmentos para o refino.');
  }

  // Abre a ficha de anúncio pela própria peça ou herói, onde o selo e o cadeado aparecem.
  async function openSale(g) {
    const hero = g.kind === 'hero';
    await go(hero ? 'agentes' : 'itens');
    // A lista de heróis é redesenhada a cada clique, então a carta é sempre procurada de novo.
    const card = () => $(hero ? '#panel .ag-grid .agc[data-act="agSel"][data-id="' + g.id + '"]' :
      '#panel .grid.items .icard[data-act="item"][data-id="' + g.id + '"]');
    const loose = () => ready(card()) && rankOf(card()) === g.rank && !$('.vm-sb,.lk,.lkc,.pk-eq,.hu-tags,[data-bri],.br', card()) && !card().matches('.eqd,.tm,.msel');
    if (!await until(loose, 3000)) return false;
    click(card());
    const button = await until(() => $('[data-act="listOpen"][data-kind="' + g.kind + '"][data-id="' + g.id + '"]', hero ? $('#panel .ag-detail') : modal() || null), 4000);
    await wait(250);
    if (!ready(button) || (!hero && $('.im-top', modal())?.dataset.pid !== g.id) || (hero && !loose())) { await closeSheet(); return false; }
    click(button);
    if (!await until(() => sheet('#mkP') && sheet('[data-act="mkSellGo"]'), 5000)) { await closeSheet(); return false; }
    return rankOf($('.mkm-top', modal())) === g.rank;
  }
  // "Preço sugerido" é a mediana das vendas parecidas; "À venda agora" é o menor anúncio aberto.
  async function readQuote(cur) {
    const chip = () => sheet('[data-act="mkSet"][data-k="cur"][data-v="' + (cur === 'dia' ? 'dia' : 'gold') + '"]');
    if (!chip()) return null;
    if (!chip().matches('.on')) { click(chip()); await until(() => chip()?.matches('.on'), 3000); }
    const box = await until(() => { const el = sheet('#mkSug'); return el && !/Consultando/.test(text(el)) && el; }, 10000);
    if (!box || /Não deu para consultar/.test(text(box))) return null;
    const line = text(box), price = sheet('[data-act="mkSugUse"]'), range = line.match(/Faixa normal: ([\d,]+[KMBT]?) a ([\d,]+[KMBT]?)/);
    const ask = line.match(/a partir de\s*([\d,]+[KMBT]?)\s*·\s*(\d+) anúncio/), count = line.match(/meio de (\d+) vendas? \((\d+) vendedor/);
    return { ask: ask && { min: figure(ask[1]), n: Number(ask[2]) },
      sold: price && range && { med: Number(price.dataset.v), lo: figure(range[1]), hi: figure(range[2]), n: Number(count?.[1]), near: /nível parecidos|peça/.test(line) } };
  }
  // O que os outros pedem hoje por heróis da mesma raridade e faixa de nível: um dos anúncios mais baratos.
  const BANDS = [200, 150, 100, 70, 30, 1];
  const classOf = h => h.rank + '.' + BANDS.find(band => h.level >= band);
  const usual = (h, cur) => memory.refs?.[cur]?.[classOf(h)] || 0;
  function learn(cur, list) {
    const classes = {};
    for (const o of list) if (o.cur === cur && !o.auction) (classes[classOf(o)] ||= []).push(o.price);
    memory.refs = { ...memory.refs, at: Date.now(), [cur]: Object.fromEntries(Object.entries(classes).filter(([, prices]) => prices.length >= 5)
      .map(([key, prices]) => [key, prices.sort((a, b) => a - b)[Math.floor(prices.length * 0.2)]])) };
    keep();
  }
  // Sem venda de herói no mesmo nível, o jogo mostra a mediana de qualquer nível, que não serve para um nível 1.
  // Aí vale o que os outros pedem hoje. Se ninguém vende parecido, só herói já treinado vale a vaga.
  function heroPrice(h, cur, med) {
    const half = Math.ceil((med || 0) / 2), going = usual(h, cur), inGold = usual(h, 'gold');
    // Quem sai por uns 35 mil de ouro não vende por diamante, mesmo que outros também peçam.
    if (cur === 'dia' && inGold && inGold < GOLD / 10) return 0;
    return going ? Math.max(going, half) : cur === 'dia' && !inGold && h.level >= 60 ? half : 0;
  }
  // Peça boa pede o topo da faixa. As outras acompanham o menor anúncio, porque a faixa olha 30 dias e os
  // preços caem. Um anúncio só pode ser engano: fica no meio do caminho. Cada volta sem venda baixa 25%.
  function priceOf(quote, g, cur) {
    const { sold, ask } = quote || {}, cut = 0.75 ** (g.tried?.n || 0);
    // O "à venda agora" separa herói por potencial, e não por nível: um nível 1 por 1 diamante não compete com um 74
    // que vendeu por 16. As vendas olham 30 dias de preços caindo, então o treinado fica no meio do caminho entre elas
    // e o que pedem hoje no nível dele.
    const trained = g.kind === 'hero' && g.level >= 30;
    if (trained && sold?.near) {
      const today = usual(g, cur) || ask?.min;
      return Math.min(sold.med, today ? Math.sqrt(today * sold.med) : sold.med) * cut;
    }
    if (g.kind === 'hero' && !sold?.near) return (ask?.n >= 3 && !trained ? ask.min : heroPrice(g, cur, sold?.med)) * cut;
    if (!sold && !(ask?.n >= 3)) return 0;
    let price = !sold ? ask.min : g.grade > 0.85 ? sold.hi : g.grade < 0.6 ? Math.min(sold.med, sold.lo * 1.2) : sold.med;
    if (ask && ask.min < price) price = ask.n >= 3 && g.grade <= 0.85 ? ask.min : Math.sqrt(price * ask.min);
    return price * cut;
  }
  // Mítico ou melhor pede para segurar o botão. O teclado do jogo faz o mesmo.
  async function press(button) {
    if (!button.dataset.hold) return click(button);
    const key = type => new KeyboardEvent(type, { key: 'Enter', bubbles: true, cancelable: true });
    button.focus();
    log.touch(button);
    button.dispatchEvent(key('keydown'));
    await until(() => $('.fu-hfill', button), 1500);
    await until(() => !$('.fu-hfill', button), 8000);
    document.dispatchEvent(key('keyup'));
  }

  // Chance de vender em um dia: muitas vendas recentes ajudam, muitos anúncios parecidos atrapalham.
  const odds = ({ sold, ask } = {}) => sold?.near ? (sold.n + 1) / (sold.n + (ask?.n || 0) / 2 + 1) : 0.15;
  async function offer(g, floor) {
    report('Mercado', 'Consultando o preço de ' + g.name + ' (' + power.RARITY[g.rank] + ').');
    if (!await openSale(g)) return false;
    const npc = figure(valueOf('#mkInfo', modal()).match(/renderia ([\d,]+[KMBT]?) ouro/)?.[1]) || 0;
    const inDia = await readQuote('dia'), dia = Math.floor(priceOf(inDia, g, 'dia'));
    const inGold = dia >= 1 ? null : await readQuote('gold'), gold = priceOf(inGold, g, 'gold');
    if (!inDia && !inGold) { await closeSheet(); return false; }
    log.add('quote', { name: g.name, rank: g.rank, refine: g.refine, level: g.level, grade: Math.round(g.grade * 100) / 100, dia: inDia, gold: inGold, npc });
    const quote = memory.quotes[group(g)] = { at: Date.now(), dia: dia * odds(inDia), gold: gold * odds(inGold || undefined) };
    // As vagas são poucas: se outra peça da lista promete mais, esta espera.
    g.value = worthOf(quote) * (0.6 + g.grade * 0.5);
    if (g.value > 0 && g.value < floor * 0.8) { keep(); await closeSheet(); return 'later'; }
    // Em ouro, só vale a vaga se pagar bem mais que o jogo.
    const cur = dia >= 1 ? 'dia' : 'gold', price = cur === 'dia' ? dia : Math.floor(gold);
    const sign = signature(g), tried = memory.tries[sign] || { n: 0 };
    if (cur === 'gold' && price < Math.max(60000, npc * 2.5)) {
      memory.tries[sign] = { ...tried, at: Date.now(), done: true };
      keep();
      await closeSheet();
      return false;
    }
    // Volta para a moeda escolhida, confere e anuncia.
    const chip = sheet('[data-act="mkSet"][data-k="cur"][data-v="' + cur + '"]');
    if (!chip?.matches('.on')) { click(chip); await wait(450); }
    const field = sheet('#mkP'), go = () => sheet('[data-act="mkSellGo"]');
    if (!field || !sheet('[data-act="mkSet"][data-k="mode"][data-v="fix"]')?.matches('.on')) { await closeSheet(); return false; }
    field.value = String(price);
    field.dispatchEvent(new Event('input', { bubbles: true }));
    await wait(250);
    // Bem abaixo das vendas parecidas, o jogo pede outra confirmação. É sinal de que o preço já não compensa.
    if ($('.mk-low', modal())) { memory.tries[sign] = { ...tried, at: Date.now(), done: true }; keep(); }
    if (field.value !== String(price) || $('.mk-low', modal()) || !ready(go()) || (go().dataset.hold && !visible())) { await closeSheet(); return false; }
    report('Mercado', 'Anunciando ' + g.name + ' por ' + show(price) + ' ' + currency(cur) + '.');
    const list = g.kind === 'hero' ? '#panel .ag-grid .agc' : '#panel .grid.items .icard';
    const result = await act(() => press(go()), /anunciado!/, () => !modal() && $(list) && !$(list + '[data-id="' + g.id + '"]'));
    await wait(400);
    await closeSheet();
    if (!result.ok) {
      log.fail('list', result.line || 'sem confirmação', { name: g.name, price, cur });
      memory.tries[sign] = { ...tried, at: Date.now(), n: tried.n + 1, done: tried.n > 2 };
      keep();
      if (/limite|máximo|vagas/i.test(result.line)) return 'full';
      return false;
    }
    // Se voltar sem venda, a próxima tentativa pede menos. Depois de quatro, desiste.
    memory.tries[sign] = { at: Date.now(), n: tried.n + 1, price, cur, done: tried.n >= 3, fair: 2 };
    keep();
    progress();
    log.add('list', { kind: g.kind, name: g.name, rank: g.rank, refine: g.refine, level: g.level, price, cur });
    note('Anunciei ' + g.name + ' ' + power.RARITY[g.rank] + (g.refine ? ' +' + g.refine : '') + (g.level ? ' nível ' + g.level : '') +
      ' por ' + show(price) + ' ' + currency(cur) + '.');
    return true;
  }

  // Os próprios anúncios de preço fixo, com o que o script lembra de cada um.
  function shelf() {
    const known = Object.entries(memory.tries).map(([key, tried]) => {
      const [kind, name, rank, refine, level, potential] = key.split('|');
      return { key, tried, kind, name, rank: Number(rank), refine: Number(refine), level: Number(level), potential: Number(potential) };
    });
    return all('#panel .mkr:not(.bid)').filter(row => $('[data-act="mkPrice"]', row)).map(row => {
      const cur = $('.mkr-in small .mk-cur.dia', row) ? 'dia' : 'gold', price = figure(valueOf('.mkr-in small .mk-cur', row)), title = valueOf('.mkr-nm b', row);
      const left = valueOf('.mkr-in small', row).match(/termina em (\d+) (min|h)/);
      return { id: $('[data-act="mkPrice"]', row).dataset.id, title, cur, price, age: left ? 24 - Number(left[1]) / (left[2] === 'min' ? 60 : 1) : 0,
        ...known.find(k => k.name + (k.refine ? ' +' + k.refine : '') === title && k.rank === rankOf(row) && k.tried.price === price && k.tried.cur === cur) };
    });
  }
  const rowOf = ad => $('#panel [data-act="mkPrice"][data-id="' + ad.id + '"]')?.closest('.mkr');
  async function withdraw(ad) {
    const button = () => $('[data-act="mkCancel"]', rowOf(ad) || null);
    if (!ready(button())) return false;
    click(button());
    await wait(450);
    if (button()?.dataset.armed !== '1') return false;
    const result = await act(() => click(button()), /Anúncio cancelado/, () => !rowOf(ad) && refresh() && !refresh().disabled);
    await free();
    if (!result.ok) { log.fail('cancel', result.line || 'sem confirmação', { name: ad.title }); return false; }
    // A volta não conta como anúncio que ninguém quis.
    if (ad.key) memory.tries[ad.key] = { ...ad.tried, n: Math.max(0, ad.tried.n - 1), at: Date.now() };
    log.add('cancel', { name: ad.title, price: ad.price, cur: ad.cur });
    return true;
  }
  async function reprice(ad, price) {
    const button = $('[data-act="mkPrice"]', rowOf(ad) || null);
    if (!ready(button)) return false;
    click(button);
    const field = await until(() => sheet('#mkNP'), 4000), save = sheet('[data-act="mkPriceGo"][data-id="' + ad.id + '"]');
    if (!field || !ready(save)) { await closeSheet(); return false; }
    field.value = String(price);
    // Duas mudanças seguidas têm o mesmo aviso, e o jogo não o repete. O preço novo na lista também confirma.
    const result = await act(() => click(save), /Valor atualizado/, () => !modal() && figure(valueOf('.mkr-in small .mk-cur', rowOf(ad) || null)) === price);
    await free();
    await closeSheet();
    if (!result.ok) { log.fail('price', result.line || 'sem confirmação', { name: ad.title, price }); return false; }
    if (ad.key) memory.tries[ad.key] = { ...ad.tried, price, at: Date.now(), fair: 2 };
    log.add('price', { name: ad.title, from: ad.price, price, cur: ad.cur });
    note('Baixei ' + ad.title + ' ' + power.RARITY[ad.rank] + ' de ' + ad.price + ' para ' + price + ' ' + currency(ad.cur) + '.');
    return true;
  }
  // Herói anunciado por um preço que só vale para nível alto: corrige, ou devolve à reserva se não vale a vaga.
  async function review(ads) {
    let freed = 0;
    for (const ad of ads.filter(ad => ad.kind === 'hero' && ad.cur === 'dia' && ad.tried.fair !== 2)) {
      const price = Math.floor(heroPrice(ad, 'dia', ad.price));
      if (price >= ad.price) { memory.tries[ad.key] = { ...ad.tried, fair: 2 }; continue; }
      if (price >= 1) await reprice(ad, price);
      else if (await withdraw(ad)) {
        freed++;
        memory.tries[ad.key].done = true;
        note('Tirei ' + ad.title + ' ' + power.RARITY[ad.rank] + ' do Mercado. Outros vendem por bem menos, e a vaga vale mais com outra peça.');
      }
    }
    keep();
    return freed;
  }
  // Vagas cheias com uma peça bem mais valiosa esperando: ela entra no lugar do anúncio mais fraco.
  async function evict(ads, goods) {
    // Um anúncio vale o preço vezes a chance de vender, a mesma conta de quem espera pela vaga.
    const hope = ad => worthOf(memory.quotes[group(ad)]) || 0.6 * (ad.cur === 'dia' ? ad.price : ad.price / GOLD);
    const weak = ads.filter(ad => ad.key && ad.age >= 4).map(ad => ({ ...ad, value: hope(ad) })).sort((a, b) => a.value - b.value);
    let freed = 0;
    for (const good of goods.slice(0, 3)) {
      if (!(good.value >= 2 * weak[0]?.value)) break;
      const ad = weak.shift();
      if (!await withdraw(ad)) break;
      note('Tirei ' + ad.title + ' ' + power.RARITY[ad.rank] + ' do Mercado. A vaga vai para ' + good.name + ' ' + power.RARITY[good.rank] + ', que vale mais.');
      freed++;
    }
    return freed;
  }

  // Duas passadas: a primeira consulta os preços e já anuncia o que com certeza merece a vaga. A segunda
  // preenche o que sobrou, da mais valiosa para a menos.
  async function sell(j) {
    await recall();
    await enter('mine');
    if (locked()) return 6 * HOUR;
    await receive();
    const [used, limit] = valueOf('#panel .rkp-h .mk-slots b').split('/').map(Number);
    let room = limit - used;
    // Segurar o botão de anunciar depende da animação, que para com a guia escondida.
    if (!visible()) return 10 * MIN;
    if (!(room > 0) && Date.now() - (j.shelfAt || 0) < 3 * HOUR) return HOUR;
    j.shelfAt = Date.now();
    let ads = shelf();
    if (Date.now() - (memory.refs?.at || 0) > 12 * HOUR) {
      for (const [cur, pages] of [['dia', 5], ['gold', 4]]) learn(cur, await scan({ kind: 'hero', mode: 'fix', cur, rank: '', pages }));
      if (ready($('#panel [data-act="mkClear"]'))) click($('#panel [data-act="mkClear"]'));
      await enter('mine');
    }
    room += await review(ads);
    const goods = (await surplus(j)).slice(0, 18), waiting = [];
    if (!(room > 0) && goods.length) {
      // Sem preço recente, o palpite esconde um herói treinado que vale várias vezes o anúncio mais fraco. Só consulta.
      for (const g of goods.filter(g => g.kind === 'hero' && g.level >= 50 && !g.fresh).slice(0, 3)) await offer(g, Infinity);
      goods.sort((a, b) => b.value - a.value);
      await enter('mine');
      ads = shelf();
      room += await evict(ads, goods);
    }
    if (!(room > 0)) return HOUR;
    const announce = async (g, floor) => {
      const result = await offer(g, floor);
      if (result === true) room--;
      if (result === 'full') room = 0;
      return result;
    };
    for (const [i, g] of goods.entries()) {
      if (room <= 0) break;
      if (await announce(g, goods[i + room]?.value || 0) === 'later') waiting.push(g);
    }
    waiting.sort((a, b) => b.value - a.value);
    for (const g of waiting) if (room > 0) await announce(g, 0);
    return HOUR;
  }

  // Lê os anúncios com os filtros do próprio Mercado. "Ver mais anúncios" busca outra página no servidor.
  const cards = () => all('#panel .mk-grid .mkc[data-act="mkOpen"]');
  async function filter(key, value) {
    const select = $('#panel select[data-chg="mkF"][data-k="' + key + '"]');
    if (!select || select.value === String(value)) return;
    select.value = String(value);
    select.dispatchEvent(new Event('change', { bubbles: true }));
    await wait(120);
  }
  async function scan({ kind, mode, cur, rank, pages, name }) {
    await enter('buy');
    const extra = ['slot', 'role', 'stat', 'pot', 'lv'].some(key => $('#panel select[data-chg="mkF"][data-k="' + key + '"]')?.value);
    if (extra || $('#panel input[data-inp="mkq"]')?.value) { click($('#panel [data-act="mkClear"]')); await free(); }
    const chip = $('#panel [data-act="mkKind"][data-v="' + kind + '"]');
    if (!chip) return [];
    // Muda tudo de uma vez e pede uma leitura só, com a lista de agora.
    const asked = Date.now();
    if (!chip.matches('.on')) { click(chip); await wait(120); }
    await filter('r', rank);
    await filter('cur', cur);
    await filter('mode', mode);
    await filter('sort', kind === 'frag' ? 'pf' : mode === 'auc' ? 'end' : name ? 'pa' : 'new');
    // A busca por nome é a única que traz do servidor todos os anúncios de um herói.
    if (name) {
      const field = $('#panel input[data-inp="mkq"]');
      field.value = name;
      field.dispatchEvent(new Event('input', { bubbles: true }));
      await wait(250);
    }
    if (ready(refresh())) click(refresh());
    await settled(asked + 400);
    for (let i = 0; i < pages; i++) {
      const more = $('#panel [data-act="mkMore"]'), n = cards().length;
      if (!ready(more)) break;
      report('Mercado', 'Comparando ' + n + ' anúncios.');
      click(more);
      await until(() => cards().length > n || !$('#panel [data-act="mkMore"]'), 15000);
      await free();
    }
    return cards().map(parseOffer).filter(Boolean);
  }
  function linesOf(el) {
    const lines = [''];
    (function walk(node) {
      for (const child of node?.childNodes || []) {
        if (child.nodeName === 'BR') lines.push('');
        else if (child.nodeType === 3) lines[lines.length - 1] += child.textContent;
        else walk(child);
      }
    })(el);
    return lines.map(line => line.trim()).filter(Boolean);
  }
  const SHORT = { ATQ: 'atk', DEF: 'def', VAT: 'as', VMO: 'ms', CRT: 'crit', SUP: 'sup' };
  function parseOffer(card) {
    const price = $('.mkc-p .mk-cur', card), title = valueOf('.mkc-n b', card), small = valueOf('.mkc-n small', card);
    if (card.matches('.mine') || !price) return null;
    // "2K fragmentos" é arredondado. A quantidade por diamante é mais exata.
    const each = figure(valueOf('.mkc-l', card).match(/^([\d,]+[KMBT]?) fragmentos por diamante/)?.[1]);
    if (card.matches('.mkc-fr')) return each > 0 ? { id: card.dataset.id, kind: 'frag', title, cur: 'dia', price: figure(text(price)), count: each * figure(text(price)) } : null;
    const found = { id: card.dataset.id, rank: rankOf(card), title, name: title.replace(/\s*\+\d+$/, ''), sealed: card.dataset.vs === '1',
      cur: price.matches('.dia') ? 'dia' : 'gold', price: figure(text(price)) };
    if (!(found.price > 0) || !(found.rank >= 0)) return null;
    const auction = $('.mkc-auc', card), left = text(auction).match(/· (\d+) (min|h|d)$/);
    if (auction) Object.assign(found, { auction: true, bids: Number(text(auction).match(/(\d+) lance/)?.[1]), top: /maior lance/.test(valueOf('.mkc-p', card)),
      left: left ? Number(left[1]) * { min: 1, h: 60, d: 1440 }[left[2]] : Infinity });
    const hero = small.match(/^(\S+) · Nv (\d+)$/);
    if (hero) {
      const base = Object.fromEntries(all('.mkc-b i', card).map(el => text(el).split(' ')).map(([key, value]) => [SHORT[key], Number(value)]));
      return { ...found, kind: 'hero', role: hero[1], level: Number(hero[2]), potential: Number(valueOf('.mkc-pot b', card)), base };
    }
    if (small === 'Pet') return { ...found, kind: 'pet', pet: power.parsePet(linesOf($('.mkc-l', card))) };
    if (!power.SLOTS.includes(small)) return null;
    return { ...found, ...power.parseItem({ name: found.name, slot: small, rank: found.rank, lines: linesOf($('.mkc-l', card)) }), kind: 'item',
      refine: Number(title.match(/\+(\d+)$/)?.[1]) || 0 };
  }

  // Cada diamante precisa render ao menos 0,5% do Poder da equipe, contando os próximos 14 dias. Abaixo
  // disso, guardar para uma oferta melhor rende mais. Ouro parado segue a mesma régua.
  // OTHER é o que o mesmo diamante renderia em fragmentos.
  const WORTH = 0.005, SMALL = 0.0025, OTHER = 0.015;
  // Ouro que não acaba vale menos: com mais de quatro horas de renda paradas, o preço em ouro pesa até cinco vezes menos.
  let coin = GOLD;
  const cost = (o, price = o.price) => o.cur === 'dia' ? price : price / coin;
  const GROW = ['DPS', 'Amplificador'], AMPS = ['Elyon', 'Ellie', 'Seraphine'];
  // O ouro entra o dia todo, então a ordem das compras é pelo que cada uma rende por ouro, caiba no bolso agora ou
  // não. Em 29/12, sete peças de +0,3% comeram 870 mil e adiaram por horas uma Ellie de +6% que custava 1 milhão.
  // Espera no máximo doze horas pela melhor.
  const PATIENCE = 12;
  let goal = null;
  const plan = () => goal ? 'Juntando ouro para ' + label(goal) + ' (' + show(goal.price) + ').' : '';
  // Ouro por hora, medido entre uma visita e outra. Na primeira, um palpite: o que está guardado levou três horas.
  function earning(gold) {
    const { at = 0, gold: before = 0, rate = 0 } = memory.flow || {}, hours = (Date.now() - at) / HOUR, now = (gold - before) / hours;
    return hours > 0.2 && hours < 24 && now > 0 ? (rate ? (rate + now) / 2 : now) : rate || gold / 3;
  }
  function gainOf(o, { team, shop, rate, lower, amps, easy, pets, home = {}, holds = () => true }) {
    if (o.kind === 'item') return { gain: shop.gain(o) };
    if (o.kind === 'pet') return { gain: pets.gain(o.pet) };
    // Personagem repetido só entra no lugar da própria cópia.
    const twin = team.findIndex(h => h.name === o.name);
    // Raridade menor cresce mais (evolucao.js). Tanque e curandeiro novatos só com a campanha folgada.
    // Com os Amplificadores ligados, eles e os DPS também entram no lugar de tanque, curandeiro e Supressor.
    const outs = team.map((h, i) => i).filter(i => (twin < 0 || i === twin) && (team[i].role === o.role ?
      (lower && (o.role === 'DPS' || (amps && o.role === 'Amplificador') || easy)) || o.rank >= team[i].rank : amps && GROW.includes(o.role) && !GROW.includes(team[i].role)) &&
      // Herói que derrubaria demais a equipe ficaria na reserva, e o preço seria perdido.
      holds(o, i));
    const best = outs.map(i => ({ gain: power.swapGain(team, shop.kits, i, o, rate), out: team[i] })).sort((a, b) => b.gain - a.gain)[0];
    return best ? { ...best, gain: best.gain - (home[o.role] || 0) } : { gain: -1 };
  }
  const label = o => o.title + (o.kind === 'frag' ? ' de refino' : ' ' + power.RARITY[o.rank]) + (o.level ? ' nível ' + o.level : '');

  // Reserva para renovar o VIP quando ele estiver perto do fim.
  async function budget(j) {
    const { bought } = await chrome.storage.local.get('bought');
    const vip = j.options.vip && bought?.account === account() && bought.until - Date.now() < 12 * DAY ? 25 : 0;
    return { dia: Math.max(0, wallet('dia') - vip), gold: Math.max(0, wallet('gold') * 0.99 - routines.reserve(j)) };
  }

  async function openOffer(o) {
    const card = $('#panel .mk-grid .mkc[data-act="mkOpen"][data-id="' + o.id + '"]');
    if (!ready(card)) return false;
    click(card);
    const top = await until(() => sheet(o.kind === 'frag' ? '.mkm-top' : '.mkm-top.r' + o.rank), 5000);
    await wait(250);
    if (top && valueOf('b', top) === o.title + (o.kind === 'frag' ? ' de refino' : '')) return true;
    await closeSheet();
    return false;
  }
  async function buyOne(o) {
    if (!await openOffer(o)) return false;
    const button = () => sheet('[data-act="mkBuy"][data-id="' + o.id + '"]');
    // O preço da pergunta precisa ser o mesmo que decidiu a compra. A de fragmentos só mostra o preço na ficha.
    const asked = o.kind === 'frag' ? [0, valueOf('.mkm-buy .mk-cur.dia', modal()), 'diamantes'] :
      button()?.dataset.confirm?.match(/ por ([\d,]+[KMBT]?) (diamantes|de ouro)\?$/);
    if (!ready(button()) || !asked || figure(asked[1]) !== o.price || asked[2] !== currency(o.cur)) { await closeSheet(); return false; }
    report('Mercado', 'Comprando ' + label(o) + ' por ' + show(o.price) + ' ' + currency(o.cur) + '.');
    click(button());
    await wait(450);
    if (button()?.dataset.armed !== '1') { await closeSheet(); return false; }
    const before = wallet(o.cur);
    const result = await act(() => click(button()), /Compra feita|^Compra no mercado/, () => wallet(o.cur) <= before - o.price * 0.97);
    await wait(900);
    await free();
    if (!result.ok) { log.fail('buy', result.line || 'sem confirmação', { name: o.title, price: o.price, cur: o.cur, heard: result.heard }); await closeSheet(); }
    // Sem resposta clara, para por aqui: repetir poderia comprar duas vezes.
    if (!result.ok && !result.line) defer('Compra sem confirmação na tela. Confira o Histórico do Mercado.', 6 * HOUR, true);
    return result.ok;
  }

  // Os pets que os cinco heróis usam hoje, para saber o que outro acrescenta.
  async function petsOf({ team, shop, rate }) {
    await go('pets');
    if (!await until(() => $('#panel .pt-card'), 6000)) return null;
    const cards = all('#panel .pt-card').map(card => ({ owner: $('.pt-eq', card)?.title.replace(/^Equipado em /, ''), pet: power.parsePet(all('li', card).map(text)) }));
    return power.kennel(team, shop.kits, team.map(h => cards.find(c => c.owner === h.name)?.pet), rate);
  }

  // Com ouro sobrando, fragmento de refino costuma ser o que mais rende por diamante. O plano de refino da
  // equipe diz quanto o ouro de hoje e o de amanhã conseguem usar. O que passa disso não conta no preço.
  async function fragments(j, place, money, least) {
    const { team, shop } = place, plan = power.refinePlan(team, shop.kits, money.gold * 2, j.options.lower), all = plan.reduce((sum, step) => sum + step.frags, 0);
    // O saldo pode demorar a mostrar os que acabaram de ser comprados.
    const shown = figure(valueOf('#wallet .cur.frag')) || 0;
    place.frags ??= shown;
    let have = Math.max(shown, place.frags), lots = null;
    const got = [];
    while (j.options.refine && money.dia >= 1 && all > have + 50 && got.length < 6) {
      lots ||= await scan({ kind: 'frag', cur: '', rank: '', mode: '', pages: 1 });
      const now = power.refineGain(plan, have);
      const seen = lots.filter(o => o.kind === 'frag').map(o => {
        const { gain, gold } = power.refineGain(plan, have + o.count);
        return { ...o, gain: gain - now.gain, ratio: (gain - now.gain) / (o.price + (gold - now.gold) / coin) };
      }).sort((a, b) => b.ratio - a.ratio);
      if (!got.length) log.add('scan', { kind: 'frag', seen: seen.length, have, need: Math.round(all), top: seen[0] && { name: seen[0].title, price: seen[0].price, gain: Math.round(seen[0].gain * 1e4) / 1e4 } });
      const pick = seen.find(o => o.price <= money.dia && o.ratio >= least && o.gain >= SMALL);
      if (!pick) break;
      lots = lots.filter(o => o.id !== pick.id);
      if (!await buyOne(pick)) continue;
      money.dia -= pick.price;
      have += pick.count;
      place.frags = have;
      got.push(pick);
      progress();
      log.add('buy', { key: label(pick), price: pick.price, cur: 'dia', gain: Math.round(pick.gain * 1e4) / 1e4 });
      note('Comprei ' + label(pick) + ' por ' + pick.price + (pick.price === 1 ? ' diamante' : ' diamantes') + '. Usam o ouro que está sobrando.', true);
      // Chegam pelo Correio e vão direto para a Forja.
      j.due.gifts = Date.now() + 1000;
      j.due.refine = Date.now() + 20000;
    }
    return got;
  }

  // Sem diamante, o fragmento vem do ouro: compra a peça refinada mais barata, de qualquer raridade, e a próxima visita
  // desmancha (melt). Em 30/12 a conta tinha 5,9 milhões parados e 3 fragmentos.
  async function scrap(j, place, money) {
    const { team, shop } = place, plan = power.refinePlan(team, shop.kits, money.gold * 2, j.options.lower), all = plan.reduce((sum, step) => sum + step.frags, 0), got = [];
    let have = Math.max(figure(valueOf('#wallet .cur.frag')) || 0, place.frags || 0), spent = 0, frags = 0;
    if (!j.options.refine || money.gold < 100000 || all <= have + 20) return got;
    const ads = (await scan({ kind: 'item', cur: 'gold', rank: '', mode: 'fix', pages: 6 })).filter(o => o.kind === 'item' && o.cur === 'gold' && o.refine > 1 && SPENT[o.refine] && !o.sealed);
    const priced = o => {
      const { frags, back } = melted(o), now = power.refineGain(plan, have), then = power.refineGain(plan, have + frags);
      return { ...o, frags, gain: then.gain - now.gain, ratio: (then.gain - now.gain) / Math.max(0.001, (o.price - back + then.gold - now.gold) / coin) };
    };
    // Um diamante compra perto de 150 fragmentos. Acima de 10 mil de ouro por fragmento, ou de 20 mil com ouro sobrando, espera.
    const dear = Math.min(coin, GOLD * 2) / 120, fair = o => o.price - melted(o).back <= dear * melted(o).frags;
    let list = ads.filter(fair).map(priced).sort((a, b) => b.ratio - a.ratio);
    log.add('scan', { kind: 'scrap', seen: ads.length, fair: list.length, have, need: Math.round(all), top: ads.sort((a, b) => a.price / melted(a).frags - b.price / melted(b).frags).slice(0, 12).map(o => [o.title, o.rank, o.price, melted(o).frags]) });
    while (got.length < 6 && have < all) {
      const pick = list.find(o => o.price <= money.gold && o.ratio >= WORTH && !(goal?.ratio > o.ratio));
      if (!pick) break;
      list = list.filter(o => o !== pick);
      if (!await buyOne(pick)) continue;
      money.gold -= pick.price;
      spent += pick.price;
      frags += pick.frags;
      have += pick.frags;
      const planned = (memory.scrap ||= {})[scrapKey(pick)] ||= { n: 0, after: place.newest };
      planned.n++;
      keep();
      progress();
      got.push(pick);
      log.add('buy', { key: label(pick) + ' para extrair', price: pick.price, cur: 'gold', frags: pick.frags });
      list = list.map(priced).sort((a, b) => b.ratio - a.ratio);
    }
    if (got.length) {
      j.due.gifts = Date.now() + 1000;
      note('Comprei ' + (got.length === 1 ? '1 peça refinada' : got.length + ' peças refinadas') + ' por ' + show(spent) + ' de ouro para desmanchar. Devem virar ' + frags + ' fragmentos de refino.', true);
    }
    return got;
  }
  async function shopping(j) {
    await recall();
    const money = await budget(j), income = earning(wallet('gold'));
    if (money.dia < 1 && money.gold < 100000) return 2 * HOUR;
    coin = GOLD * Math.max(1, Math.min(5, money.gold / Math.max(1e6, (income || 0) * 4)));
    goal = null;
    // Sem vaga, a compra ficaria presa no Mercado.
    await routines.room(j, 6);
    const snapshot = await gear.read();
    if (!snapshot) return 30 * MIN;
    // Sem o ritmo de EXP, a projeção escolheria o herói errado.
    const rate = j.rate = figure(valueOf('.xpm b')) || j.rate || 0;
    if (!rate && $('.xpm b')) return 5 * MIN;
    const { team } = snapshot, shop = power.workshop(team, snapshot.items.filter(item => item.reach));
    const place = { team, shop, rate: rate || 1000, lower: j.options.lower, amps: j.options.helpers, easy: growth.easy() };
    place.newest = Math.max(0, ...snapshot.items.map(i => Number(i.id) || 0));
    await melt(j, snapshot.items, shop.used);
    const pieces = i => Object.values(shop.kits[i]).filter(Boolean), strength = team.map((h, i) => power.powerOf(h, pieces(i))), full = strength.reduce((a, b) => a + b, 0);
    place.holds = (o, i) => growth.holds(j, o, team[i], full - strength[i] + power.powerOf(o, pieces(i)), full);
    if (j.options.team) place.home = await growth.atHome(j, place);
    if (j.options.pets) place.pets = await petsOf(place);
    await enter('buy');
    if (locked()) return 6 * HOUR;
    // Peças abaixo da pior que a equipe usa não entram na conta. O filtro do jogo é "a partir de". Por diamante, nem
    // as de tier menor que o comum entre os DPS: o preço mínimo é 1, e uma Mítica custa o mesmo. Por ouro, a Mítica sai
    // de 1,2 a 3 milhões e rende até 0,2%, então quem compensa é a Lendária de uns 120 mil.
    const ranks = shop.kits.map(kit => power.SLOTS.map(slot => kit[slot]?.rank ?? 0)), worst = Math.min(...ranks.flat());
    const shooters = ranks.filter((_, i) => team[i].role === 'DPS').flat().sort((a, b) => a - b), usual = shooters[shooters.length >> 1] || 0;
    const from = least => Math.min(5, Math.max(least, worst + 1)), rounds = [];
    if (money.dia >= 1) rounds.push({ kind: 'item', cur: 'dia', rank: from(Math.max(4, usual)), pages: 7 }, { kind: 'hero', cur: 'dia', rank: '', pages: 5 });
    // Heróis antes das peças: o melhor deles pode valer mais que todas e merecer que o ouro espere.
    if (money.gold >= 100000) rounds.push({ kind: 'hero', cur: 'gold', rank: '', pages: 4 }, { kind: 'item', cur: 'gold', rank: from(3), pages: 4 }, { kind: 'pet', cur: 'gold', rank: 3, pages: 3 });
    if (money.dia >= 1) rounds.push({ kind: 'pet', cur: 'dia', rank: 3, pages: 3 });
    // Amplificador bom rende mais que qualquer outra compra e custa pouco, então vem primeiro.
    if (place.amps) rounds.unshift({ kind: 'hero', cur: money.dia < 1 ? 'gold' : money.gold < 100000 ? 'dia' : '', rank: '', pages: 1, names: AMPS });
    const bought = [], scraps = [], allowed = kind => ({ hero: j.options.team, item: j.options.gear, pet: place.pets })[kind];
    let best = null, fragged = false;
    for (const round of rounds) {
      // Herói novo muda a conta de tudo. O resto espera a próxima visita, já com ele na equipe.
      if (bought.some(o => o.kind === 'hero')) break;
      // Fragmento que rende o dobro do mínimo vem antes do resto. Os outros só com o que sobrar.
      if (!round.names && !fragged) { fragged = true; bought.push(...await fragments(j, place, money, WORTH * 2)); }
      if (round.kind === 'item' && round.cur === 'gold') scraps.push(...await scrap(j, place, money));
      if (!allowed(round.kind)) continue;
      const { names, ...where } = round, look = name => scan({ ...where, name, mode: 'fix' }), seen = [];
      for (const name of names || ['']) seen.push(...await look(name));
      let shown = names?.at(-1);
      if (round.kind === 'hero' && !names) learn(round.cur, seen);
      const priced = o => {
        const { gain, out } = gainOf(o, place);
        return { ...o, gain, out, rent: OTHER * cost(o), ratio: gain / cost(o) * (o.sealed ? 1.15 : 1) };
      };
      let list = seen.map(priced).filter(o => o.gain > 0).sort((a, b) => b.ratio - a.ratio).slice(0, 80);
      if (list[0] && !(best?.ratio >= list[0].ratio)) best = list[0];
      log.add('scan', { ...round, seen: seen.length, top: list[0] && { name: label(list[0]), price: list[0].price, gain: Math.round(list[0].gain * 1e4) / 1e4 } });
      const wish = list.find(o => o.cur === 'gold' && o.price > money.gold && o.price - money.gold <= income * PATIENCE && o.ratio >= WORTH && o.gain >= SMALL);
      if (wish && !(goal?.ratio >= wish.ratio)) goal = wish;
      for (let i = 0; i < 12 && list.length; i++) {
        const fits = list.filter(o => o.price <= money[o.cur] && o.ratio >= WORTH && o.gain >= SMALL && !(o.cur === 'gold' && goal?.ratio > o.ratio));
        // Só um herói ocupa a vaga, então vale o maior ganho já descontado o preço, e não o mais barato.
        const pick = round.kind === 'hero' ? fits.sort((a, b) => b.gain - b.rent - (a.gain - a.rent))[0] : fits[0];
        if (!pick) break;
        list = list.filter(o => o !== pick);
        if (names && pick.name !== shown) { await look(pick.name); shown = pick.name; }
        const before = wallet(pick.cur);
        if (!await buyOne(pick)) continue;
        money[pick.cur] -= pick.price;
        progress();
        log.add('buy', { key: label(pick), price: pick.price, cur: pick.cur, gain: Math.round(pick.gain * 1e4) / 1e4, before, after: wallet(pick.cur) });
        note('Comprei ' + (pick.kind === 'pet' ? 'o pet ' : '') + label(pick) + ' por ' + show(pick.price) + ' ' + (pick.price === 1 ? 'diamante' : currency(pick.cur)) +
          '. Deve dar +' + (pick.gain * 100).toFixed(1).replace('.', ',') + '% de Poder' + (pick.pet?.teamExp ? ' em 14 dias.' : pick.kind === 'hero' ? ' nos próximos dias.' : '.'), true);
        bought.push(pick);
        if (pick.kind === 'hero') { goal = null; await growth.recruit(j, pick); break; }
        if (pick.kind === 'pet') {
          place.pets.add(pick.pet);
          j.petsAt = null;
          j.due.pets = Date.now() + 3000;
        } else {
          j.rewards.add('item');
          shop.add({ ...pick, id: 'novo' + bought.length });
        }
        list = list.map(priced).filter(o => o.gain > 0).sort((a, b) => b.ratio - a.ratio);
      }
    }
    bought.push(...await fragments(j, place, money, WORTH));
    if (j.options.bids && !bought.some(o => o.kind === 'hero')) await bidding(j, place, { ...money, gold: goal ? 0 : money.gold });
    // Deixa os filtros como o jogador costuma encontrar.
    if (ready($('#panel [data-act="mkClear"]'))) click($('#panel [data-act="mkClear"]'));
    memory.flow = { at: Date.now(), gold: wallet('gold'), rate: income };
    keep();
    if (goal) {
      const missing = goal.price - money.gold, hours = missing / income;
      log.add('goal', { name: label(goal), price: goal.price, gain: Math.round(goal.gain * 1e4) / 1e4, missing, income: Math.round(income) });
      if (j.goal !== label(goal)) {
        j.goal = label(goal);
        note('Juntando ouro para ' + label(goal) + ', de ' + show(goal.price) + '. Deve dar +' + (goal.gain * 100).toFixed(1).replace('.', ',') + '% de Poder. Faltam ' + short(missing) + ', perto de ' + (hours < 1 ? Math.ceil(hours * 60) + ' min.' : Math.round(hours) + ' h.'), true);
      }
      // Volta na hora em que o ouro deve dar. Em 29/12 faltavam 6 mil, dois minutos, e a visita seguinte era em meia hora.
      return scraps.length ? 4 * MIN : Math.min(3, Math.max(0.05, hours * 1.1 + 0.03)) * HOUR;
    }
    // As peças para desmanchar chegam pelo Correio: volta logo para extrair e comprar mais.
    if (scraps.length) return 4 * MIN;
    if (bought.length) return 30 * MIN;
    if (best && !j.saving) {
      j.saving = true;
      note('Nada valia a pena no Mercado. A melhor oferta era ' + label(best) + ' por ' + show(best.price) + ' ' + currency(best.cur) + ', e guardar rende mais.');
    }
    return 2 * HOUR;
  }

  // Lances só no fim do leilão, sempre o mínimo, até o valor que a peça tem para a equipe.
  const NEAR = 60;
  async function placeBid(j, o, limit, slot) {
    if (!await openOffer(o)) return false;
    const field = sheet('#mkB'), button = () => sheet('[data-act="mkBid"][data-id="' + o.id + '"]');
    const least = Number(field?.min);
    if (!field || !ready(button()) || !(least > 0) || least > limit) { await closeSheet(); return false; }
    field.value = String(least);
    report('Mercado', 'Lance de ' + show(least) + ' ' + currency(o.cur) + ' em ' + label(o) + '.');
    // Lance alto pede outra confirmação do jogo. Como sempre damos o mínimo, ela não aparece.
    const result = await act(() => click(button()), /Lance registrado/, () => !modal() && !!$('#panel .mkc[data-id="' + o.id + '"] .mkc-my.top'));
    await wait(600);
    await closeSheet();
    if (!result.ok) { log.fail('bid', result.line || 'sem confirmação', { name: o.title, price: least }); return false; }
    memory.bids[o.id] = { at: Date.now(), limit, price: least, cur: o.cur, name: label(o), slot,
      hero: o.kind === 'hero' && { name: o.name, rank: o.rank, level: o.level, potential: o.potential, out: o.out } };
    keep();
    progress();
    log.add('bid', { key: label(o), price: least, cur: o.cur, limit });
    note('Lance de ' + show(least) + ' ' + currency(o.cur) + ' em ' + label(o) + '. Vou até ' + show(limit) + '.', true);
    return least;
  }
  async function bidding(j, place, money) {
    // Um lance por espaço ou função: ganhar todos não pode sobrar peça.
    const taken = new Set(Object.values(memory.bids).map(bid => bid.slot));
    let placed = 0;
    for (const kind of ['item', 'hero'].filter(kind => kind === 'hero' ? j.options.team : j.options.gear)) {
      const seen = await scan({ kind, cur: '', rank: 5, mode: 'auc', pages: 5 });
      const open = seen.filter(o => o.left <= NEAR).map(o => {
        const { gain, out } = gainOf(o, place), next = o.top ? Math.max(o.price + 1, Math.ceil(o.price * 1.05)) : o.price;
        // O teto deixa 20% de folga sobre o que a mesma melhora valeria em compra direta. Amplificador bom sempre
        // aparece barato, então não entra em disputa.
        const worth = Math.min(gain / (WORTH * 1.2), o.role === 'Amplificador' ? 4 : Infinity) * (o.cur === 'dia' ? 1 : o.role === 'Amplificador' ? GOLD / 8 : GOLD);
        return { ...o, gain, out, next, worth };
      }).filter(o => o.gain >= SMALL * 2 && o.next <= Math.min(o.worth, money[o.cur])).sort((a, b) => b.gain / cost(b, b.next) - a.gain / cost(a, a.next));
      log.add('scan', { kind: 'auc ' + kind, seen: seen.length, open: open.length, top: open[0] && { name: label(open[0]), next: open[0].next, gain: Math.round(open[0].gain * 1e4) / 1e4 } });
      for (const o of open.slice(0, 8)) {
        const slot = o.slot || o.role;
        if (taken.has(slot) || taken.size >= 4) continue;
        const paid = await placeBid(j, o, Math.floor(Math.min(o.worth, money[o.cur])), slot);
        if (paid) { taken.add(slot); money[o.cur] -= paid; placed++; }
      }
    }
    if (placed) j.due.bids = Date.now() + 12 * MIN;
  }
  // Se alguém passou o lance, cobre de novo pelo mínimo enquanto couber no teto.
  async function bids(j) {
    await recall();
    if (!Object.keys(memory.bids).length) return 6 * HOUR;
    await enter('bids');
    const money = await budget(j), rows = all('#panel .mkr.bid');
    for (const [id, bid] of Object.entries(memory.bids)) {
      const row = rows.find(el => $('[data-act="mkOpen"][data-id="' + id + '"]', el));
      if (!row) {
        // Acabou. Se ganhou, a peça já chegou ao inventário e o herói à reserva.
        delete memory.bids[id];
        if (bid.hero) await growth.recruit(j, bid.hero);
        else j.rewards.add('item');
        continue;
      }
      const passed = figure(text($('i.bad', row)).match(/([\d,]+[KMBT]?)$/)?.[1]);
      if (!(passed > 0) || passed * 1.05 > bid.limit) continue;
      const open = $('button[data-act="mkOpen"][data-id="' + id + '"]', row);
      if (!ready(open)) continue;
      click(open);
      await until(() => sheet('#mkB'), 5000);
      await wait(250);
      const field = sheet('#mkB'), least = Number(field?.min), button = sheet('[data-act="mkBid"][data-id="' + id + '"]');
      if (field && ready(button) && least > 0 && least <= bid.limit && least - bid.price <= money[bid.cur]) {
        field.value = String(least);
        const result = await act(() => click(button), /Lance registrado/, () => !modal() &&
          all('#panel .mkr.bid').some(el => $('[data-act="mkOpen"][data-id="' + id + '"]', el) && $('i.ok', el)));
        if (result.ok) {
          bid.price = least;
          log.add('bid', { key: bid.name, price: least, cur: bid.cur, limit: bid.limit, again: true });
          note('Cobri o lance em ' + bid.name + ' com ' + show(least) + ' ' + currency(bid.cur) + '.');
        }
        await wait(500);
      }
      await closeSheet();
    }
    keep();
    return Object.keys(memory.bids).length ? 8 * MIN : 6 * HOUR;
  }

  return { sell, shopping, bids, plan };
}
(() => {
  'use strict';
  const $ = (selector, root = document) => root?.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const text = node => node?.textContent.trim() ?? '';
  if (!$('#app #panel') || !$('#hudTray') || $('#vi-baus')) return;

  const names = { branco: 'Branco', azul: 'Azul', dourado: 'Dourado', vermelho: 'Vermelho',
    ovo: 'Ovo Comum', dungeon: 'Masmorra', divino: 'Divino' };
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
  // Os avisos vão para o diário. Só os importantes ("loud") aparecem também embaixo da plaquinha.
  const note = (line, loud = false, phase = job.phase) => {
    if (job.notice !== line) log.add('note', { line, phase });
    job.notice = line;
    ui.note(line, tabOf(phase), loud);
  };
  const visible = () => document.visibilityState !== 'hidden';
  let job = null, lastTouch = 0;
  // Atividades com horário próprio. Rodam entre lotes, a mais atrasada primeiro.
  const TASKS = {
    // Só existe a pedido, pelo botão do painel (fuse).
    fuse: { tab: 'forja', first: 0, run: async j => {
      await routines.fuse(j);
      if (j.rewards.delete('hero')) growth.arrived(j);
    } },
    team: { tab: 'agentes', first: 500, run: j => growth.team(j) },
    builds: { tab: 'jogar', first: 1000, run: j => activities.builds(j) },
    boosts: { tab: 'jogar', first: 8000, run: j => growth.boosts(j) },
    pets: { tab: 'pets', first: 15000, run: j => activities.pets(j) },
    farm: { tab: 'jogar', first: 18000, run: j => growth.farm(j) },
    dungeon: { tab: 'masmorras', first: 20000, run: j => activities.adventure(j, 'dungeon') },
    gifts: { tab: 'loja', first: 30000, run: j => activities.gifts(j) },
    tower: { tab: 'torre', first: 35000, run: j => activities.adventure(j, 'tower') },
    abyss: { tab: 'abismo', first: 40000, run: j => activities.abyss(j) },
    vip: { tab: 'loja', first: 45000, run: j => growth.vip(j) },
    refine: { tab: 'forja', first: 60000, run: j => routines.refine(j) },
    clean: { tab: 'itens', first: 75000, run: j => routines.tidy(j) },
    bids: { tab: 'mercado', first: 90000, run: j => market.bids(j) },
    market: { tab: 'mercado', first: 100000, run: j => market.sell(j) },
    shop: { tab: 'mercado', first: 120000, run: j => market.shopping(j) }
  };
  // A aba do jogo que empresta o ícone a cada aviso do diário.
  const ICONS = { 'baús': 'baus', 'espaço': 'itens', equipe: 'itens', luta: 'torre', builds: 'agentes', boosts: 'jogar' };
  const tabOf = phase => ICONS[phase] || TASKS[phase]?.tab;
  const ui = createPanel({ names, tasks: Object.keys(TASKS), version: log.version, stock, enter, today, start, fuse, change, resume, stop,
    saveLog: () => { snapshot('snap'); log.download(); } });
  // Só existe no Tampermonkey (tampermonkey/adaptador.js). Na extensão, esta linha não faz nada.
  chrome.runtime.onUpdateAvailable?.addListener(({ version, url }) => ui.update(version, url));
  const tray = key => $('#hudTray button' + (key === 'ovo' ? '[data-act="etrOpen"][data-n="1"]' :
    key === 'dungeon' ? '[data-act="trayOpenD"]' : key === 'divino' ? '[data-act="dvbOpen"]' : '[data-act="trayOpen"][data-k="' + key + '"]'));
  const row = key => $('#panel .bxc-btns [data-act="openChest"][data-k="' + key + '"]')?.closest('.bxc-btns');

  function stock(key) {
    const n = tray(key)?.title.match(/:\s*(\d+)\s+para abrir/i);
    if (n) return Number(n[1]);
    if (key === 'dungeon') return all('#panel .dchest .count').reduce((s, el) => s + (Number(text(el).slice(1)) || 0), 0);
    const count = text($('.bxc-n', row(key)?.closest('.chest-card')));
    return /^x\d+$/i.test(count) ? Number(count.slice(1)) : 0;
  }

  // O dia para o diário: a curva do Poder, as somas e, na primeira vez, os avisos já guardados.
  async function today(notes) {
    const all = await log.read(), from = new Date().setHours(0, 0, 0, 0), day = all.filter(e => e.t >= from);
    const sum = (kinds, count) => day.reduce((n, e) => n + (kinds.includes(e.k) ? count(e) : 0), 0);
    const power = [...day, { t: Date.now(), power: text($('#partyBar #pbPow')) }].map(e => ({ t: e.t, v: routines.amount(e.power || '') }));
    return {
      notes: notes ? all.filter(e => e.k === 'note').slice(-60).reverse().map(e => ({ ...e, tab: tabOf(e.phase) })) : [],
      power: power.filter(p => p.v > 0),
      sums: [['baus', sum(['open'], e => e.ok ? e.n : 0), 'Baús e ovos abertos hoje'],
        ['torre', sum(['fight'], e => e.win ? 1 : 0), 'Vitórias na Torre e nas masmorras hoje'],
        ['mercado', sum(['buy', 'sold'], () => 1), 'Compras e vendas no Mercado hoje']]
    };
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
    ui.mood(auto ? 'wait' : 'alert', reason);
    report(auto ? 'Aguardando o jogo' : 'Preciso de você', reason);
  }
  function hold(reason) {
    log.fail('hold', reason, { phase: job.phase });
    pause(reason);
    throw interrupted;
  }
  // Adia só a atividade atual. O resto da sessão continua sem esperar o jogador.
  // Com "strike", três resultados sem confirmação seguidos pedem revisão. "fix" é a opção do painel que resolve.
  function defer(line, ms = 600000, strike = false, fix = '') {
    if (strike && ++job.strikes >= 3) hold(line);
    log.fail('defer', line, { phase: job.phase, ms });
    throw { defer: true, line, ms, fix };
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
      return ui.mood('alert', 'Feche o aviso do jogo e clique em Continuar.');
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
    ui.mood('on');
    report('Retomando', 'Conferindo a tela do jogo.');
  }
  // O jogo recarrega a página sozinho quando sai uma versão nova, e isso não é um Parar. A sessão
  // que rodava há menos de 10 minutos, na mesma conta, volta assim que a equipe aparecer.
  const CLOSED = 'Página fechada.';
  const account = () => text($('#acctChip')).replace(/\d+/g, '').trim();
  function remember(j) {
    j.savedAt = Date.now();
    chrome.storage.local.set({ session: { at: j.savedAt, since: j.startedAt, account: account(), keys: j.keys,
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
      await ui.restore(Object.fromEntries(session.keys.map((key, n) => [key, session.remaining[n] ?? Infinity])), session.since);
      return note('A página recarregou. Sessão retomada sozinha.');
    }
  }
  function stop(reason = 'Parado.') {
    const j = job;
    if (!j) return;
    snapshot('stop', { reason });
    log.flush();
    if (reason === CLOSED && !j.once) remember(j);
    else chrome.storage.local.remove('session');
    job = null;
    const done = reason === j.done ? '' : [[j.opened, 'baú aberto', 'baús abertos'], [j.unverified, 'sem confirmação', 'sem confirmação'], [j.wins, 'vitória', 'vitórias'],
      [j.fusions, 'combinação', 'combinações'], [j.sales, 'venda', 'vendas'], [j.refines, 'refino', 'refinos']]
      .filter(([n]) => n).map(([n, one, many]) => n + ' ' + (n === 1 ? one : many)).join(', ');
    ui.finish(reason + (done && ' ' + done + '.') + (j.pending || j.fight ? ' O jogo pode terminar a ação em andamento.' : ''));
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
  const tools = { ...kit, amount: routines.amount, confirmOne: routines.confirmOne, closeEgg: routines.closeEgg, capacity: routines.capacity };
  const power = createPower();
  const gear = createGear(tools, power);
  const activities = createActivities(tools);
  const growth = createGrowth(tools, power, gear);
  const market = createMarket(tools, power, gear, growth, routines);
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

  // O Baú Divino vem de vencer um Portal: 80% Lendário, 19% Mítico. Tem tela própria, e o prêmio chega pelo Correio.
  async function openDivine(j) {
    await closeResult();
    await go('jogar');
    const chest = tray('divino'), at = Date.now();
    // Se algo der errado, a cor descansa em vez de insistir.
    j.cool.divino = at + 600000;
    if (!ready(chest)) return;
    report('Baú Divino', 'Abrindo.');
    click(chest);
    const card = await until(() => $('.dvb-ov .dvb-card'), 25000);
    if (!card) {
      if (ready($('.dvb-ov'))) click($('.dvb-ov'));
      return note('O Baú Divino está demorando para abrir. Confiro de novo em 10 min.');
    }
    const prize = [text($('.dvb-what', card)), text($('.dvb-gold', card)).replace('+ ', 'e ')].filter(Boolean).join(' ');
    j.pending = { key: 'divino', size: 1, at };
    debit(j, 1);
    await wait(1500);
    click($('[data-act="dvbClose"]', card));
    await wait(500);
    delete j.cool.divino;
    note('Baú Divino: ' + prize + '.', true);
    j.due.gifts = Math.min(j.due.gifts, Date.now() + 2000);
    j.rewards.add('item');
    growth.arrived(j);
  }

  async function openNext(j, key, left) {
    if (key === 'divino') return openDivine(j);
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
    if (job.options.pets) note('Pet novo. Coloco os melhores na próxima brecha.');
    else if (n) note('Pet novo e ' + n + (n === 1 ? ' vaga livre.' : ' vagas livres.') + ' Use Equipar pet.');
    else note('Pet novo. Confira a aba Pets.');
  }
  async function checkEgg(j, p) {
    const stage = $('.fu-stage.ph:not(.out)');
    const gotPet = stage && $('.fu-cap .fu-cn', stage);
    const changed = stock('ovo') < p.before;
    const fresh = all('#toasts .toast').filter(t => !p.toasts.has(t)).map(text);
    if (!gotPet && fresh.some(line => fullKind(line) === 'pet')) {
      j.pending = null;
      j.full = 'pet';
      return wait(500);
    }
    const toast = fresh.some(line => /^Nasc(?:eu|eram) |^Ovo aberto/i.test(line));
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
    if (/pets estão no limite/i.test(message)) return 'pet';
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
      else if (reward.dataset.act === 'item' && !(Number(reward.className.match(/\br(\d)\b/)?.[1]) < j.gearFloor)) j.rewards.add('item');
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
    j.rewards.clear();
    j.sinceUpdate = 0;
    if (j.options.gear) {
      await closeResult();
      if (await gear.arrange(j)) return;
      // Sem os atributos na tela, fica com o botão do jogo.
      await go('jogar');
      const now = () => text($('#partyBar #pbPow'));
      const initial = now();
      report('Equipamentos', 'Aplicando os melhores itens por função.');
      click($('#partyBar .pb-acts button[data-act="bestItems"]'));
      await wait(900);
      if (modal()) waitForScreen();
      if (initial && now() && now() !== initial) note('Poder da equipe: ' + initial + ' → ' + now());
    }
  }

  function nextCycle(j) {
    j.batch = Object.fromEntries(j.keys.map(key => [key, Math.min(j.remaining[key], stock(key))]));
  }

  function firstInQueue(j) {
    return j.keys.find(key => waiting(j, key) && !(j.cool[key] > Date.now()) && (key !== 'ovo' || visible()));
  }
  const waiting = (j, key) => (j.options.continuous ? j.remaining[key] : j.batch[key]) > 0 && stock(key) > 0;
  // Com tanque e curandeiro só de passagem (siege, em evolucao.js), compras e vendas olhariam para a equipe errada.
  const dueTasks = j => Object.keys(TASKS).filter(k => j.options[k] && Date.now() >= j.due[k] && hasTab(TASKS[k].tab) && !(j.siege && ['mercado', 'itens'].includes(TASKS[k].tab)))
    .sort((a, b) => j.due[a] - j.due[b]);

  // Um adiamento encerra só esta atividade e fecha as fichas que ela abriu.
  async function attempt(run, deferred, loud) {
    try { await run(); } catch (error) {
      if (!error?.defer) throw error;
      deferred(Date.now() + error.ms);
      if (error.line) note(error.line, loud);
      if (error.fix) ui.offer(error.line, error.fix);
      const close = $('.mclose[data-act="closeModal"]', $('.item-modal,.hm2,.mkm,.picks', modal())?.closest('#modal'));
      if (ready(close)) click(close);
    }
  }
  async function clearSpace(j) {
    const kind = j.full, eggs = kind === 'pet';
    await closeResult();
    const backlog = Object.entries(j.batch).reduce((n, [key, count]) =>
      n + (key === 'ovo' || (kind === 'hero' && key === 'dungeon') ? 0 : Math.min(count, stock(key))), 0);
    const target = eggs ? 20 : j.options.prepare && j.options.forge ? Math.max(2, Math.min(30, backlog) + 1) : 2;
    await attempt(() => routines.makeSpace(j, kind, target), until => {
      j.full = null;
      for (const key of eggs ? ['ovo'] : j.keys) if (eggs || (key !== 'ovo' && (kind === 'item' || key !== 'dungeon'))) j.cool[key] = until;
    }, true);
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
      return stop(j.once ? j.done : left.length ? 'Parei com ' + left.map(nameOf).join(', ') + ' na fila.' : 'Concluído!');
    }
    j.phase = 'ocioso';
    await closeResult();
    await go(j.home);
    j.retries = 0;
    nextCycle(j);
    if (firstInQueue(j)) return;
    const resting = j.keys.filter(key => waiting(j, key)).map(nameOf);
    report('Rodando', resting.length ? 'Em espera: ' + resting.join(', ') + '.' : [growth.plan(), market.plan()].filter(Boolean).join(' ') || 'De guarda, à espera de baús, ovos e aventuras.');
    await wait(2500);
  }

  // A fila funciona em Jogar e em Baús. De outra aba, vai para Jogar.
  async function enter() {
    const here = () => !!(playing() || panel() || result());
    if (!here()) $('#tabs .nv[data-tab="jogar"]')?.click();
    for (let i = 0; i < 20 && !here(); i++) await delay(200);
    return here();
  }
  // Mudança feita no painel com a sessão rodando.
  function change(keys, limits, options) {
    const j = job;
    if (!j || j.once) return;
    for (const key of keys) if (limits[key] !== j.limits[key]) j.remaining[key] = limits[key];
    // Ligou algo que abre espaço: os baús que esperavam por vaga voltam já.
    if (['forge', 'sell', 'uncommon', 'clean'].some(id => options[id] && !j.options[id])) j.cool = {};
    const fed = j.options.feed;
    Object.assign(j, { keys, limits, options: { ...options, fuse: j.options.fuse } });
    if (!options.team) j.siege = undefined;
    else if (j.siege && !options.farm) j.due.team = 0;
    // Transferência de EXP ligada agora: a próxima conferida da equipe já usa.
    if (options.feed && !fed) j.due.team = 0;
    nextCycle(j);
    log.add('change', { keys, options });
  }
  // O botão da Forja. Com a sessão rodando, ela entra na próxima brecha. Parada, abre uma só para isso, que
  // termina sozinha. As melhores peças e pets vão para a equipe antes, para não virarem material.
  function fuse(top, kind, { gear, pets }) {
    if (!job) {
      start([], {}, { continuous: true, gear });
      Object.assign(job, { once: true, dress: pets });
      if (!kind || kind === 'item') job.rewards.add('item');
    }
    job.options.fuse = top + 1;
    job.forging = kind;
    job.due.fuse = 0;
  }
  function start(keys, remaining, options, since = Date.now()) {
    if (job) return;
    const home = playing() ? 'jogar' : 'baus';
    const j = job = { home, options, keys, remaining, limits: { ...remaining }, epoch: 0, opened: 0, unverified: 0, totals: {},
      rewards: new Set(), sinceUpdate: 0, full: null, wins: 0, fusions: 0, sales: 0, refines: 0,
      strikes: 0, retries: 0, refusals: 0, cool: {}, built: new Set(), chosen: new Set(), lost: new Map(), budget: routines.budget(),
      startedAt: since, phase: 'ocioso', time: {} };
    nextCycle(j);
    const idle = !keys.some(key => j.batch[key]);
    j.due = Object.fromEntries(Object.entries(TASKS).map(([k, task]) => [k, Date.now() + (idle ? 0 : task.first)]));
    report('Começando', 'Conferindo a fila.');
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
        ui.mood('wait');
      }
      if (j.paused && j.autoResume) {
        if ((!modal() || (j.pending && result())) && !$('.fu-stage') && (!active() || j.fight)) resume();
        else activities.dismiss(j, lastTouch);
      }
      if (!j.once && Date.now() - (j.savedAt || 0) > 20000) remember(j);
      if (j.paused || Date.now() < j.resumeAt) continue;
      try {
        await step(j);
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
    if (!job || !event.isTrusted || event.target === ui.host) return;
    // "Montar melhor equipe" não é a escolha de um herói: a equipe volta a ser conferida em seguida (evolucao.js).
    if (event.target.closest?.('[data-act="bestTeam"]')) job.shuffled = Date.now();
    // Ir para a fronteira ou ligar "Avançar sozinho" com a mão é pedir para a campanha andar. O clique que a própria
    // Sentinela dá na caixa também chega aqui como se fosse da pessoa, mas sem um toque de verdade antes.
    if (job.options.farm && (event.target.closest?.('[data-act="goFront"],.m2-node.front') ||
      (event.target.matches?.('[data-chg="auto"]') && event.target.checked && Date.now() - lastTouch < 1000))) growth.push(job);
    if (job.options.farm && event.target.matches?.('[data-chg="auto"]') && !event.target.checked && Date.now() - lastTouch < 1000) growth.halt(job);
    if (job.paused || !event.target.closest?.('[data-act],#modal,.fu-stage')) return;
    job.epoch++;
    job.resumeAt = Date.now() + 850;
  }, true);
  document.addEventListener('visibilitychange', () => { if (job) log.add('guia', { visivel: visible() }); });
  window.addEventListener('pagehide', () => stop(CLOSED));
  restore();
})();
})();
