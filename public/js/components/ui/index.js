/**
 * Peças de interface sem regra de negócio: acesso ao DOM, escape de HTML,
 * formatação, aviso flutuante e markdown simples.
 */

export const $ = (s) => document.querySelector(s);
export const $$ = (s) => document.querySelectorAll(s);

/** Escapa texto para entrar em HTML. */
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** 18750 → "R$ 18.750"; com `casas` = 2, 1.8 → "R$ 1,80". */
export const fmtBRL = (v, casas = 0) => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: casas, maximumFractionDigits: casas });
/** 2450 → "2.450". */
export const fmtNum = (v) => Number(v).toLocaleString('pt-BR');

/** ISO → "18/11/2026, 14:32:00", ou "—" se vazio/inválido. */
export function dataHora(value) {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('pt-BR');
}

/** "2026-10-15" → "15/10/2026", ou "—" se vazio. */
export const dataBR = (iso) => (iso ? String(iso).slice(0, 10).split('-').reverse().join('/') : '—');

/** ISO → "18/11 14:32". */
export const dataCurta = (value) => new Date(value).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

/** "Marina Alves" → "MA". */
export function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '??';
  return (parts[0][0] + (parts[1] ? parts[1][0] : '')).toUpperCase();
}

/** Markdown mínimo do relatório: títulos, negrito e listas. Escapa antes. */
export function renderMd(text) {
  let t = esc(text);
  t = t.replace(/^### (.*)$/gm, '<h3>$1</h3>').replace(/^## (.*)$/gm, '<h3>$1</h3>').replace(/^# (.*)$/gm, '<h3>$1</h3>');
  t = t.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  t = t.replace(/^[-•] (.*)$/gm, '• $1');
  return t;
}

/** Tag colorida do risco do material. */
export const riskTag = (r) => `<span class="tag ${r === 'Alto' ? 'high' : r === 'Médio' ? 'mid' : 'low'}">${esc(r)}</span>`;

const TOAST_MS = 4500;

/** Aviso flutuante no canto da tela. */
export function toast(message, type = 'error') {
  let box = document.getElementById('toastBox');
  if (!box) {
    box = document.createElement('div');
    box.id = 'toastBox';
    box.className = 'toast-box';
    box.setAttribute('aria-live', 'polite');
    document.body.appendChild(box);
  }
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  if (type === 'error') el.setAttribute('role', 'alert');
  el.textContent = message;
  box.appendChild(el);
  setTimeout(() => {
    el.classList.add('saindo');
    el.addEventListener('animationend', () => el.remove(), { once: true });
    setTimeout(() => el.remove(), 400); // garante a saída se a animação não rodar
  }, TOAST_MS);
}

/**
 * No celular as tabelas viram cartões e cada célula mostra o nome da coluna
 * (`data-label`, lido pelo CSS). Copia o título do cabeçalho para as células
 * sempre que o corpo da tabela é redesenhado.
 */
export function rotularTabelas(raiz = document) {
  raiz.querySelectorAll('table.table').forEach((tabela) => {
    const tbody = tabela.tBodies[0];
    if (!tbody) return;
    const rotular = () => {
      const titulos = [...tabela.querySelectorAll('thead th:not(.hidden)')].map((th) => (th.querySelector('.sr-only') ? '' : th.textContent.trim()));
      tbody.querySelectorAll('tr').forEach((tr) => {
        let col = 0;
        [...tr.cells].forEach((td) => {
          if (td.colSpan === 1 && titulos[col]) td.dataset.label = titulos[col];
          col += td.colSpan;
        });
      });
    };
    rotular();
    new MutationObserver(rotular).observe(tbody, { childList: true });
  });
}

/** Baixa um texto como arquivo (planilha, por exemplo). */
export function baixarArquivo(nome, conteudo, tipo = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const a = Object.assign(document.createElement('a'), { href: url, download: nome });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Imprime só o documento aberto (MTR ou relatório). No diálogo de impressão
 * a pessoa escolhe "Salvar como PDF".
 */
export function imprimir() {
  document.body.classList.add('imprimindo');
  window.addEventListener('afterprint', () => document.body.classList.remove('imprimindo'), { once: true });
  window.print();
}

/** Mostra ou esconde um elemento pela classe `hidden`. */
export const mostrar = (el, visivel = true) => el?.classList.toggle('hidden', !visivel);

/** Mesmo limite do CSS (bloco CELULAR). */
export const noCelular = () => window.matchMedia('(max-width: 640px)').matches;

/**
 * Botão que abre e fecha um painel (classe `aberto` no alvo, `aria-expanded`
 * no botão). Tocar fora ou apertar Esc fecha; com `fecharAoEscolher`, tocar
 * num botão de dentro também fecha. Devolve a função que abre/fecha.
 */
export function abreFecha(botao, alvo, { fecharAoEscolher = false } = {}) {
  const definir = (aberto) => {
    alvo.classList.toggle('aberto', aberto);
    botao.setAttribute('aria-expanded', String(aberto));
  };
  botao.addEventListener('click', (e) => {
    e.stopPropagation();
    definir(!alvo.classList.contains('aberto'));
  });
  document.addEventListener('click', (e) => {
    if (!alvo.contains(e.target)) definir(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && alvo.classList.contains('aberto')) {
      definir(false);
      botao.focus();
    }
  });
  if (fecharAoEscolher) alvo.addEventListener('click', (e) => { if (e.target.closest('button')) definir(false); });
  return definir;
}

/** Preenche cada `<select data-opcoes="nome">` com a lista `listas[nome]`. */
export function preencherOpcoes(listas) {
  $$('select[data-opcoes]').forEach((sel) => {
    sel.innerHTML = (listas[sel.dataset.opcoes] || []).map((o) => `<option>${esc(o)}</option>`).join('');
  });
}
