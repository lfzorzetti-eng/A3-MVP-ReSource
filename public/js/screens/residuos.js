/** Resíduos, parceiros certificados e destinações. */

import { $, esc, fmtBRL, fmtNum, mostrar, dataBR } from '../components/ui/index.js';
import { residuosController, mensagemErro } from '../controllers/index.js';
import { atualizarStatus } from './topo.js';

const selo = (s) => `<span class="tag ${s.tom}">${esc(s.texto)}</span>`;
const precoTexto = (preco) => preco ? `${preco.tipo === 'receita' ? 'compra' : 'cobra'} ${fmtBRL(preco.valor_kg, 2)}/kg` : '—';

/** Valor da destinação: receita em verde, custo em vermelho. */
function valorDestino(r) {
  if (r.receita_brl) return `<span class="valor-pos">+ ${fmtBRL(r.receita_brl, 2)}</span> venda (${fmtBRL(r.preco_kg, 2)}/kg)`;
  if (r.custo_brl) return `<span class="valor-neg">− ${fmtBRL(r.custo_brl, 2)}</span> descarte (${fmtBRL(r.preco_kg, 2)}/kg)`;
  return '—';
}

const cartao = (r) => {
  const perigoso = r.classe.includes('Perigoso');
  const p = r.parceiro;
  return `
    <div class="res-card ${perigoso ? 'danger' : ''}">
      <h3>${esc(r.nome)}</h3>
      <div class="kg">${fmtNum(r.destinado_kg)} kg <span class="sub sub-xs">saem da fábrica</span></div>
      <div class="meta">
        Gerado: <strong>${fmtNum(r.quantidade_kg)} kg</strong> · volta para a produção: <strong>${fmtNum(r.reaproveitado_kg)} kg</strong><br>
        Categoria: <strong>${esc(r.categoria)}</strong><br>
        Classe: <span class="tag ${perigoso ? 'high' : 'low'}">${esc(r.classe)}</span><br>
        Destino: <strong>${esc(r.destino_atual)}</strong><br>
        Parceiro: ${p ? `<strong>${esc(p.nome)}</strong> ${selo(residuosController.selo(p.certificado))}` : esc(r.fornecedor_destino || '—')}<br>
        Valor: ${valorDestino(r)}<br>
        ${r.economia_brl ? `Economia com reaproveitamento: <span class="valor-pos">${fmtBRL(r.economia_brl, 2)}</span><br>` : ''}
        Gerado em: ${dataBR(r.gerado_em)}
      </div>
      ${p ? `<button class="btn sm ghost" data-cert="${esc(p._id)}">Ver certificado<span class="sr-only"> de ${esc(p.nome)}</span></button>` : ''}
    </div>`;
};

const linhaParceiro = (p) => `
  <tr>
    <td><strong>${esc(p.nome)}</strong><div class="sub sub-xs">${esc(p.cidade)}</div></td>
    <td>${esc(p.servico)}</td>
    <td>${esc(Object.keys(p.precos).join(', '))}<div class="sub sub-xs">${esc(p.classes.join(', '))}</div></td>
    <td>${Object.entries(p.precos).map(([cat, pr]) => `${esc(cat)}: ${precoTexto(pr)}`).join('<br>')}</td>
    <td>${selo(residuosController.selo(p.certificado_situacao))}</td>
    <td><button class="btn sm ghost" data-cert="${esc(p._id)}">Ver certificado<span class="sr-only"> de ${esc(p.nome)}</span></button></td>
  </tr>`;

/** Janela com o certificado do parceiro. */
function abrirCertificado(id) {
  const p = residuosController.parceiro(id);
  if (!p) return;
  const c = p.certificado || {};
  $('#certConteudo').innerHTML = `
    <div class="cert-doc">
      <div class="cert-topo">
        <span class="sub sub-xs">${esc(c.orgao)}</span>
        ${selo(residuosController.selo(p.certificado_situacao))}
      </div>
      <h2 id="certTitulo">${esc(c.tipo)}</h2>
      <div class="cert-numero">${esc(c.numero)}</div>
      <dl class="cert-campos">
        <dt>Parceiro</dt><dd>${esc(p.nome)}</dd>
        <dt>CNPJ</dt><dd>${esc(p.cnpj)}</dd>
        <dt>Cidade</dt><dd>${esc(p.cidade)}</dd>
        <dt>Serviço</dt><dd>${esc(p.servico)}</dd>
        <dt>Emitido em</dt><dd>${dataBR(c.emitido_em)}</dd>
        <dt>Válido até</dt><dd>${dataBR(c.valido_ate)}</dd>
        <dt>Recebe</dt><dd>${esc(Object.keys(p.precos).join(', '))} · ${esc(p.classes.join(', '))}</dd>
        <dt>Escopo</dt><dd>${esc(c.escopo)}</dd>
      </dl>
    </div>`;
  $('#dlgCertificado').showModal();
}

/** Atualiza a lista de parceiros, o certificado escolhido e a conta da destinação. */
function atualizarFormulario({ trocouTipo = false } = {}) {
  const form = $('#formRes');
  const sel = $('#selParceiro');
  const { categoria, classe } = Object.fromEntries(new FormData(form).entries());
  const opcoes = residuosController.opcoes(categoria, classe);

  if (trocouTipo) {
    const atual = sel.value;
    sel.innerHTML = '<option value="">Sem parceiro (triagem pendente)</option>' + opcoes.map((o) =>
      `<option value="${esc(o.id)}" ${o.aceito ? '' : 'disabled'}>${esc(o.nome)} · ${precoTexto(o.preco)} · ${esc(o.selo.texto)}</option>`).join('');
    const manter = opcoes.find((o) => o.id === atual && o.aceito);
    sel.value = manter ? atual : opcoes.find((o) => o.aceito)?.id || '';
    if (!opcoes.length) sel.options[0].textContent = 'Nenhum parceiro certificado recebe este resíduo';
  }

  const r = residuosController.previa(Object.fromEntries(new FormData(form).entries()));
  $('#resSaida').innerHTML = `Resíduo que sai da fábrica: <strong>${fmtNum(r.destinado_kg)} kg</strong>
    <span class="sub sub-xs">(${fmtNum(r.quantidade_kg)} kg gerados − ${fmtNum(r.reaproveitado_kg)} kg que viram produto)</span>`;

  const p = residuosController.parceiro(sel.value);
  mostrar($('#resCertificado'), !!p);
  if (p) {
    $('#resCertificado').innerHTML = `${selo(residuosController.selo(p.certificado_situacao))}
      <span>${esc(p.certificado.tipo)} · <strong>${esc(p.certificado.numero)}</strong> · ${esc(p.certificado.orgao)} · válido até ${dataBR(p.certificado.valido_ate)}</span>
      <button type="button" class="btn sm ghost" data-cert="${esc(p._id)}">Ver certificado</button>`;
  }

  const partes = [];
  const vencidos = opcoes.filter((o) => !o.aceito).map((o) => o.nome);
  if (r.destinado_kg && !p) partes.push('Sem parceiro: o resíduo fica em triagem pendente.');
  if (!p && vencidos.length) partes.push(`<span class="valor-neg">Certificado vencido: ${esc(vencidos.join(', '))}. Não pode receber até renovar.</span>`);
  if (r.destinado_kg && p) partes.push(`Destinação: ${valorDestino(r)}`);
  if (r.economia_brl) partes.push(`Economia com reaproveitamento: <span class="valor-pos">${fmtBRL(r.economia_brl, 2)}</span>`);
  if (r.erro) partes.push(`<span class="valor-neg">${esc(r.erro)}</span>`);
  $('#resPrevia').innerHTML = partes.join('<br>');
  $('#btnSalvarRes').disabled = !!r.erro;
}

export async function carregarResiduos() {
  const { residuos, parceiros } = await residuosController.carregar();
  $('#gridResiduos').innerHTML = residuos.map(cartao).join('') || '<div class="empty"><strong>Nenhum resíduo por aqui ainda.</strong>Use "Registrar resíduo" ou peça ao Assistente IA.</div>';
  $('#tblParceiros tbody').innerHTML = parceiros.map(linhaParceiro).join('') || '<tr><td colspan="6" class="empty">Nenhum parceiro cadastrado.</td></tr>';
}

export function montarResiduos() {
  $('#btnNovoResiduo').addEventListener('click', async () => {
    $('#formRes').reset();
    await residuosController.prepararFormulario();
    atualizarFormulario({ trocouTipo: true });
    mostrar($('#formResiduo'), true);
  });
  $('#btnCancelRes').addEventListener('click', () => mostrar($('#formResiduo'), false));
  $('#formRes').addEventListener('input', (e) => atualizarFormulario({ trocouTipo: ['categoria', 'classe'].includes(e.target.name) }));
  $('#formRes').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await residuosController.registrar(Object.fromEntries(new FormData(e.target).entries()));
    } catch (err) {
      $('#resPrevia').innerHTML = `<span class="valor-neg">${esc(mensagemErro(err))}</span>`;
      return;
    }
    mostrar($('#formResiduo'), false);
    carregarResiduos();
    atualizarStatus();
  });
  // um ouvinte só para todos os botões "Ver certificado" da tela
  $('#view-residuos').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cert]');
    if (b) abrirCertificado(b.dataset.cert);
  });
}

export function limparResiduos() {
  $('#gridResiduos').innerHTML = '';
  $('#tblParceiros tbody').innerHTML = '';
  mostrar($('#formResiduo'), false);
  $('#formRes').reset();
}
