/** Resíduos, parceiros certificados e destinações. */

import { $, esc, fmtBRL, fmtNum, mostrar, dataBR, dataHora, toast, imprimir } from '../components/ui/index.js';
import { residuosController, sessaoController, mensagemErro } from '../controllers/index.js';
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
  // linhas "extra" ficam escondidas no celular até tocar em "Detalhes e ações"
  const linhas = [
    ['extra', `Gerado: <strong>${fmtNum(r.quantidade_kg)} kg</strong> · volta para a produção: <strong>${fmtNum(r.reaproveitado_kg)} kg</strong>`],
    ['extra', `Categoria: <strong>${esc(r.categoria)}</strong>`],
    ['extra', `Classe: <span class="tag ${perigoso ? 'high' : 'low'}">${esc(r.classe)}</span>`],
    ['extra', `Destino: <strong>${esc(r.destino_atual)}</strong>`],
    ['', `Parceiro: ${p ? `<strong>${esc(p.nome)}</strong> ${selo(residuosController.selo(p.certificado))}` : esc(r.fornecedor_destino || '—')}`],
    ['', `Valor: ${valorDestino(r)}`],
    r.economia_brl && ['extra', `Economia com reaproveitamento: <span class="valor-pos">${fmtBRL(r.economia_brl, 2)}</span>`],
    ['extra', `Gerado em: ${dataBR(r.gerado_em)}`],
    r.mtr && ['extra', `MTR: <strong>${esc(r.mtr.numero)}</strong>`],
  ].filter(Boolean);
  return `
    <div class="res-card ${perigoso ? 'danger' : ''}">
      <h3>${esc(r.nome)}</h3>
      <div class="kg">${fmtNum(r.destinado_kg)} kg <span class="sub sub-xs">saem da fábrica</span></div>
      <div class="meta">${linhas.map(([classe, html]) => `<div${classe ? ` class="${classe}"` : ''}>${html}</div>`).join('')}</div>
      <button type="button" class="btn sm ghost res-detalhes" data-detalhes aria-expanded="false">Detalhes e ações<span class="sr-only"> de ${esc(r.nome)}</span></button>
      <div class="res-acoes">${acoesDoCartao(r)}</div>
    </div>`;
};

/** Botões do cartão conforme a permissão e o estado (resíduo com MTR não muda mais). */
function acoesDoCartao(r) {
  const p = r.parceiro;
  const escreve = sessaoController.pode('residuos:write');
  const sr = `<span class="sr-only"> de ${esc(r.nome)}</span>`;
  const docs = [];
  const edicao = [];
  if (p) docs.push(`<button class="btn sm ghost" data-cert="${esc(p._id)}">Certificado${sr}</button>`);
  if (r.mtr) docs.push(`<button class="btn sm ghost" data-mtr="${esc(r._id)}">Ver MTR${sr}</button>`);
  else if (escreve && p && r.destinado_kg > 0 && p.certificado.status !== 'vencido') docs.push(`<button class="btn sm ghost" data-mtr="${esc(r._id)}">Emitir MTR${sr}</button>`);
  if (escreve && !r.mtr) {
    edicao.push(`<button class="btn sm ghost" data-editar="${esc(r._id)}">Editar${sr}</button>`);
    edicao.push(`<button class="btn sm ghost perigo" data-excluir="${esc(r._id)}">Excluir${sr}</button>`);
  }
  // documentos à esquerda, edição à direita: quando quebra linha, cada grupo fica junto
  return [docs, edicao].filter((g) => g.length).map((g) => `<span class="grupo">${g.join('')}</span>`).join('');
}

/** Documento do MTR (demonstração) para conferir e imprimir. */
function htmlMtr(m) {
  return `
    <header class="doc-cabeca">
      <div><span class="doc-rotulo">Manifesto de Transporte de Resíduos</span><h2 id="mtrTitulo">${esc(m.numero)}</h2>
        <p>Emitido em ${dataHora(m.emitido_em)} por ${esc(m.emitido_por)}</p></div>
      <div class="doc-meta"><span>Documento de demonstração</span><strong>O MTR oficial é emitido no SINIR</strong></div>
    </header>
    <section class="doc-grade">
      <div><h3>Gerador</h3><p><strong>${esc(m.gerador.nome)}</strong><br>CNPJ ${esc(m.gerador.cnpj)}<br>${esc(m.gerador.endereco)}</p></div>
      <div><h3>Transportador e destinador</h3><p><strong>${esc(m.destinador.nome)}</strong><br>CNPJ ${esc(m.destinador.cnpj)} · ${esc(m.destinador.cidade)}<br>${esc(m.destinador.licenca)} (${esc(m.destinador.orgao)})${m.destinador.validade ? `, válida até ${dataBR(m.destinador.validade)}` : ''}</p></div>
    </section>
    <section><h3>Resíduo</h3>
      <table class="doc-tabela"><thead><tr><th scope="col">Descrição</th><th scope="col">Classe</th><th scope="col">Quantidade</th><th scope="col">Tratamento</th></tr></thead>
      <tbody><tr><td>${esc(m.residuo.descricao)}<br><small>${esc(m.residuo.categoria)} · gerado em ${dataBR(m.residuo.gerado_em)}</small></td><td>${esc(m.residuo.classe)}</td><td>${fmtNum(m.residuo.quantidade_kg)} kg</td><td>${esc(m.residuo.tratamento)}</td></tr></tbody></table>
    </section>
    <section class="doc-assinaturas">
      <div><span></span>Gerador</div><div><span></span>Transportador</div><div><span></span>Destinador (recebimento)</div>
    </section>`;
}

async function abrirMtr(id) {
  try {
    $('#mtrConteudo').innerHTML = htmlMtr(await residuosController.mtr(id));
    $('#dlgMtr').showModal();
    carregarResiduos();
  } catch (e) {
    toast('Não consegui emitir o MTR: ' + mensagemErro(e));
  }
}

function abrirFormulario({ titulo, botao }) {
  $('#formResiduoTitulo').textContent = titulo;
  $('#btnSalvarRes').textContent = botao;
  mostrar($('#formResiduo'), true);
  $('#formRes [name=nome]').focus();
}

async function editar(id) {
  await residuosController.prepararFormulario();
  const campos = residuosController.editar(id);
  if (!campos) return;
  const form = $('#formRes');
  form.reset();
  for (const [k, v] of Object.entries(campos)) if (form.elements[k] && k !== 'parceiro_id') form.elements[k].value = v;
  atualizarFormulario({ trocouTipo: true, preferido: campos.parceiro_id });
  abrirFormulario({ titulo: `Editar resíduo: ${campos.nome}`, botao: 'Salvar alterações' });
}

async function excluir(id) {
  const r = residuosController.residuo(id);
  if (!r || !confirm(`Excluir "${r.nome}"? Não dá para desfazer.`)) return;
  try {
    await residuosController.excluir(id);
    toast('Resíduo excluído.', 'success');
    carregarResiduos();
    atualizarStatus();
  } catch (e) {
    toast('Não consegui excluir: ' + mensagemErro(e));
  }
}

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
function atualizarFormulario({ trocouTipo = false, preferido } = {}) {
  const form = $('#formRes');
  const sel = $('#selParceiro');
  const { categoria, classe } = Object.fromEntries(new FormData(form).entries());
  const opcoes = residuosController.opcoes(categoria, classe);

  if (trocouTipo) {
    const atual = sel.value;
    sel.innerHTML = '<option value="">Sem parceiro (triagem pendente)</option>' + opcoes.map((o) =>
      `<option value="${esc(o.id)}" ${o.aceito ? '' : 'disabled'}>${esc(o.nome)} · ${precoTexto(o.preco)} · ${esc(o.selo.texto)}</option>`).join('');
    if (preferido !== undefined) {
      // edição: mantém o parceiro gravado (mesmo vencido, para a pessoa ver e trocar)
      sel.value = opcoes.some((o) => o.id === preferido) ? preferido : '';
    } else {
      const manter = opcoes.find((o) => o.id === atual && o.aceito);
      sel.value = manter ? atual : opcoes.find((o) => o.aceito)?.id || '';
    }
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
  const recentes = [...residuos].sort((a, b) => String(b.gerado_em).localeCompare(String(a.gerado_em)));
  $('#gridResiduos').innerHTML = recentes.map(cartao).join('') || '<div class="empty"><strong>Nenhum resíduo por aqui ainda.</strong>Use "Registrar resíduo" ou peça ao Assistente IA.</div>';
  $('#tblParceiros tbody').innerHTML = parceiros.map(linhaParceiro).join('') || '<tr><td colspan="6" class="empty">Nenhum parceiro cadastrado.</td></tr>';
}

export function montarResiduos() {
  $('#btnNovoResiduo').addEventListener('click', async () => {
    $('#formRes').reset();
    residuosController.novo();
    await residuosController.prepararFormulario();
    atualizarFormulario({ trocouTipo: true });
    abrirFormulario({ titulo: 'Registrar resíduo', botao: 'Registrar' });
  });
  $('#btnCancelRes').addEventListener('click', () => {
    residuosController.novo();
    mostrar($('#formResiduo'), false);
  });
  $('#dlgMtr [data-imprimir]').addEventListener('click', imprimir);
  $('#formRes').addEventListener('input', (e) => atualizarFormulario({ trocouTipo: ['categoria', 'classe'].includes(e.target.name) }));
  $('#formRes').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const editando = residuosController.editando();
      await residuosController.salvar(Object.fromEntries(new FormData(e.target).entries()));
      toast(editando ? 'Alterações salvas.' : 'Resíduo registrado.', 'success');
    } catch (err) {
      $('#resPrevia').innerHTML = `<span class="valor-neg">${esc(mensagemErro(err))}</span>`;
      return;
    }
    mostrar($('#formResiduo'), false);
    carregarResiduos();
    atualizarStatus();
  });
  // um ouvinte só para os botões dos cartões e da tabela de parceiros
  $('#view-residuos').addEventListener('click', (e) => {
    const det = e.target.closest('[data-detalhes]');
    if (det) {
      const aberto = det.closest('.res-card').classList.toggle('aberto');
      det.setAttribute('aria-expanded', String(aberto));
      det.firstChild.textContent = aberto ? 'Fechar detalhes' : 'Detalhes e ações';
      return;
    }
    const b = e.target.closest('[data-cert], [data-mtr], [data-editar], [data-excluir]');
    if (!b) return;
    if (b.dataset.cert) abrirCertificado(b.dataset.cert);
    if (b.dataset.mtr) abrirMtr(b.dataset.mtr);
    if (b.dataset.editar) editar(b.dataset.editar);
    if (b.dataset.excluir) excluir(b.dataset.excluir);
  });
}

export function limparResiduos() {
  $('#gridResiduos').innerHTML = '';
  $('#tblParceiros tbody').innerHTML = '';
  mostrar($('#formResiduo'), false);
  $('#formRes').reset();
}
