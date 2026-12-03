/** Dashboard ambiental (RF05) e relatório executivo com IA (RF01). */

import { $, esc, fmtBRL, fmtNum, renderMd, mostrar, toast, dataBR, dataHora, baixarArquivo, imprimir, abreFecha } from '../components/ui/index.js';
import { dashboardController, sessaoController, mensagemErro } from '../controllers/index.js';
import { saudacao } from '../controllers/dashboard.js';
import { atualizarStatus } from './topo.js';

const PERIGOSOS_ALERTA = 3;

const kpi = (label, valor, dica, tom = '') =>
  `<div class="kpi ${tom}"><div class="label">${label}</div><div class="value">${valor}</div><div class="hint">${dica}</div></div>`;

const brl = (v) => fmtBRL(v, 2);
const sinal = (v) => (v < 0 ? `− ${brl(-v)}` : brl(v));

const linhaGanho = (c) => `
  <tr><td>${esc(c.categoria)}</td><td>${fmtNum(c.gerado_kg)} kg</td><td>${fmtNum(c.reaproveitado_kg)} kg</td><td>${fmtNum(c.destinado_kg)} kg</td>
  <td class="valor-pos">${brl(c.economia_brl + c.receita_brl)}</td><td class="${c.custo_brl ? 'valor-neg' : ''}">${c.custo_brl ? `− ${brl(c.custo_brl)}` : '—'}</td>
  <td class="${c.saldo_brl < 0 ? 'valor-neg' : 'valor-pos'}"><strong>${sinal(c.saldo_brl)}</strong></td></tr>`;

/** Coluna do mês: parte de baixo volta para a produção, parte de cima sai da fábrica. */
const coluna = (c, i) => `
  <div class="coluna" tabindex="0" data-i="${i}"
       aria-label="${esc(c.rotuloLongo)}: ${fmtNum(c.gerado_kg)} kg gerados, ${fmtNum(c.reaproveitado_kg)} kg voltaram para a produção, ${fmtNum(c.destinado_kg)} kg saíram, saldo ${sinal(c.saldo_brl)}">
    <span class="coluna-total">${c.gerado_kg ? fmtNum(c.gerado_kg) : ''}</span>
    <div class="coluna-pilha">
      ${c.destinado_kg ? `<span class="seg serie-destinado" style="height:${c.pctDestinado}%"></span>` : ''}
      ${c.reaproveitado_kg ? `<span class="seg serie-reaproveitado" style="height:${c.pctReaproveitado}%"></span>` : ''}
    </div>
    <span class="coluna-mes">${esc(c.rotulo)}</span>
  </div>`;

let colunasAtuais = [];

function desenharGrafico(colunas) {
  colunasAtuais = colunas;
  $('#graficoMensal').innerHTML = colunas.some((c) => c.gerado_kg)
    ? colunas.map(coluna).join('')
    : '<div class="empty">Sem resíduos nos últimos 6 meses.</div>';
  $('#tblMensal tbody').innerHTML = colunas.map((c) => `
    <tr><td>${esc(c.rotuloLongo)}</td><td>${fmtNum(c.gerado_kg)} kg</td><td>${fmtNum(c.reaproveitado_kg)} kg</td><td>${fmtNum(c.destinado_kg)} kg</td>
    <td class="${c.saldo_brl < 0 ? 'valor-neg' : ''}">${sinal(c.saldo_brl)}</td></tr>`).join('');
}

/** Dica sobre a coluna (mouse ou teclado). */
function mostrarDica(el) {
  const c = colunasAtuais[Number(el.dataset.i)];
  const dica = $('#graficoDica');
  if (!c) return;
  dica.innerHTML = `<strong>${esc(c.rotuloLongo)}</strong>
    <span><i class="amostra serie-reaproveitado"></i>Volta para a produção: ${fmtNum(c.reaproveitado_kg)} kg</span>
    <span><i class="amostra serie-destinado"></i>Sai da fábrica: ${fmtNum(c.destinado_kg)} kg</span>
    <span>Saldo: ${sinal(c.saldo_brl)}</span>`;
  // posição vem da coluna (como a altura das barras, é dado, não estilo)
  const cartao = $('#graficoMensal').closest('.card').getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const meio = r.left - cartao.left + r.width / 2;
  dica.style.left = `${Math.max(110, Math.min(meio, cartao.width - 110))}px`;
  dica.style.top = `${r.top - cartao.top + 4}px`;
  mostrar(dica, true);
}

export async function carregarDashboard() {
  try {
    const d = await dashboardController.carregar();
    const i = d.indicadores;
    const t = d.totais;
    $('#empresaNome').textContent = `${d.empresa} · ${d.periodoRotulo}`;
    desenharGrafico(d.colunas);
    $('#saudacao').textContent = saudacao(new Date().getHours(), sessaoController.usuario()?.firstName);

    $('#kpis').innerHTML = [
      kpi('Taxa de reciclagem', `${i.taxa_reciclagem_atual_pct}%`, `Meta zero waste: ${i.meta_zero_waste_pct}%`),
      kpi('CO₂ evitado / mês', `${fmtNum(i.co2_evitado_kg_mes)} kg`, 'Cálculo sobre destinações corretas'),
      kpi('Economia mensal', fmtBRL(i.economia_mensal_brl), 'Com redução de descarte'),
      kpi('Risco alto', t.materiais_risco_alto, 'materiais químicos em estoque', 'warn'),
      kpi('Resíduos perigosos', t.residuos_perigosos, `${fmtNum(t.kg_residuos)} kg gerados no período`, t.residuos_perigosos > PERIGOSOS_ALERTA ? 'danger' : 'warn'),
    ].join('');

    $('#ganhosFontes').innerHTML = d.fontes.map((f) => kpi(f.label, sinal(f.valor), esc(f.dica), f.tom)).join('');
    $('#tblGanhos tbody').innerHTML = d.ganhosPorCategoria.map(linhaGanho).join('') || '<tr><td colspan="7" class="empty">Nenhum resíduo registrado ainda. Quando houver, o ganho de cada um aparece aqui.</td></tr>';

    $('#barsResiduos').innerHTML = d.barras.length
      ? d.barras.map((b) => `<div class="bar-row"><span>${esc(b.categoria)}</span><div class="bar-track"><div class="bar-fill" style="width:${b.pct}%"></div></div><span class="bar-val">${fmtNum(b.kg)}</span></div>`).join('')
      : '<div class="empty">Nenhum resíduo registrado ainda.</div>';

    $('#tblMov tbody').innerHTML = d.movimentacoes.map((m) => `
      <tr><td>${dataBR(m.data)}</td><td>${esc(m.material_nome || '—')}</td>
      <td><span class="tag ${m.tipo === 'entrada' ? 'in' : 'out'}">${m.tipo === 'entrada' ? 'entrada' : 'saída'}</span></td>
      <td class="nowrap">${fmtNum(m.quantidade)} ${esc(m.unidade)}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">Nenhuma movimentação recente.</td></tr>';
  } catch (e) {
    toast('Não consegui carregar o painel: ' + mensagemErro(e));
  }
}

async function analisar() {
  const btn = $('#btnAnalise');
  btn.disabled = true;
  btn.textContent = 'Analisando, um instante…';
  mostrar($('#analiseSpinner'), true);
  mostrar($('#analiseReport'), false);
  try {
    const r = await dashboardController.analisar();
    const report = $('#analiseReport');
    report.innerHTML = renderMd(r.report) +
      `<div class="meta-line">Fonte: <strong>${esc(r.fonte)}</strong> · ${r.latency_ms} ms · ${r.resumo.materiais} materiais · ${r.resumo.risco_alto} risco alto · ${r.resumo.residuos_perigosos} resíduos perigosos</div>`;
    mostrar(report, true);
    atualizarStatus();
  } catch (e) {
    toast('A análise não deu certo agora: ' + mensagemErro(e));
  } finally {
    btn.disabled = false;
    btn.textContent = 'Analisar com IA';
    mostrar($('#analiseSpinner'), false);
  }
}

// ------------------------------------------------------------ relatórios

const tabelaDoc = (cabecalho, linhas) => `<table class="doc-tabela"><thead><tr>${cabecalho.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${linhas.join('')}</tbody></table>`;

function htmlRelatorio(d) {
  const f = d.ganhos.fontes;
  return `
    <header class="doc-cabeca">
      <div><span class="doc-rotulo">Relatório de resíduos</span><h2 id="relTitulo">${esc(d.empresa)}</h2>
        <p>CNPJ ${esc(d.cnpj)} · ${esc(d.unidade)}</p></div>
      <div class="doc-meta"><span>Período</span><strong>${esc(d.periodo)}</strong><span>Gerado em ${dataHora(new Date().toISOString())}</span></div>
    </header>
    <section><h3>Ganho por fonte</h3>
      ${tabelaDoc(['Fonte', 'Valor'], [
        `<tr><td>Reaproveitamento interno (${fmtNum(f.reaproveitado_kg)} kg)</td><td>${brl(f.economia_brl)}</td></tr>`,
        `<tr><td>Venda a parceiros</td><td>${brl(f.receita_brl)}</td></tr>`,
        `<tr><td>Custo de descarte</td><td>− ${brl(f.custo_brl)}</td></tr>`,
        `<tr class="doc-total"><td>Saldo</td><td>${sinal(f.saldo_brl)}</td></tr>`])}
    </section>
    <section><h3>Por categoria</h3>
      ${tabelaDoc(['Categoria', 'Gerado', 'Reaproveitado', 'Destinado', 'Saldo'], d.ganhos.por_categoria.map((c) =>
        `<tr><td>${esc(c.categoria)}</td><td>${fmtNum(c.gerado_kg)} kg</td><td>${fmtNum(c.reaproveitado_kg)} kg</td><td>${fmtNum(c.destinado_kg)} kg</td><td>${sinal(c.saldo_brl)}</td></tr>`))}
    </section>
    <section><h3>Destinações (${d.residuos.length})</h3>
      ${d.residuos.length ? tabelaDoc(['Data', 'Resíduo', 'Destinado', 'Parceiro', 'MTR'], d.residuos.map((r) =>
        `<tr><td>${dataBR(r.gerado_em)}</td><td>${esc(r.nome)}<br><small>${esc(r.classe)}</small></td><td>${fmtNum(r.destinado_kg)} kg</td><td>${esc(r.parceiro?.nome || 'Triagem pendente')}</td><td>${esc(r.mtr?.numero || '—')}</td></tr>`)) : '<p>Nenhum resíduo no período.</p>'}
    </section>
    <footer class="doc-rodape">ReSource · documento gerado pelo sistema a partir dos registros do período.</footer>`;
}

async function abrirRelatorio() {
  try {
    $('#relConteudo').innerHTML = htmlRelatorio(await dashboardController.dadosRelatorio());
    $('#dlgRelatorio').showModal();
  } catch (e) {
    toast('Não consegui montar o relatório: ' + mensagemErro(e));
  }
}

async function baixarPlanilha() {
  try {
    const { nome, conteudo } = await dashboardController.planilha();
    baixarArquivo(nome, conteudo);
    toast('Planilha baixada. Ela abre direto no Excel.', 'success');
  } catch (e) {
    toast('Não consegui gerar a planilha: ' + mensagemErro(e));
  }
}

export function montarDashboard() {
  $('#btnRefreshDash').addEventListener('click', carregarDashboard);
  $('#selPeriodo').addEventListener('change', (e) => {
    dashboardController.escolherPeriodo(e.target.value);
    carregarDashboard();
  });
  $('#btnPlanilha').addEventListener('click', baixarPlanilha);
  $('#btnRelatorio').addEventListener('click', abrirRelatorio);
  $('#dlgRelatorio [data-imprimir]').addEventListener('click', imprimir);
  const grafico = $('#graficoMensal');
  ['mouseover', 'focusin'].forEach((ev) => grafico.addEventListener(ev, (e) => {
    const col = e.target.closest('.coluna');
    if (col) mostrarDica(col);
  }));
  ['mouseleave', 'focusout'].forEach((ev) => grafico.addEventListener(ev, () => mostrar($('#graficoDica'), false)));
  $('#btnAnalise').addEventListener('click', analisar);

  // celular: as ações ficam no "⋯" e a tabela por categoria começa fechada
  abreFecha($('#btnPainelMais'), $('#painelMenu'), { fecharAoEscolher: true });
  $('#btnGanhosCategorias').addEventListener('click', (e) => {
    const aberto = $('#ganhosTabela').classList.toggle('aberto');
    e.currentTarget.setAttribute('aria-expanded', String(aberto));
    e.currentTarget.textContent = aberto ? 'Esconder categorias' : 'Ver por categoria';
  });
}

export function limparDashboard() {
  $('#kpis').innerHTML = '';
  $('#graficoMensal').innerHTML = '';
  $('#ganhosFontes').innerHTML = '';
  $('#tblGanhos tbody').innerHTML = '';
  $('#tblMov tbody').innerHTML = '';
  mostrar($('#analiseReport'), false);
  mostrar($('#analiseSpinner'), false);
}
