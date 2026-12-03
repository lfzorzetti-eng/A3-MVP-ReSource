/** Consultor RAG (RF03): lista de conversas, mensagens e envio. */

import { $, $$, esc, initials, dataCurta, fmtBRL, fmtNum, renderMd, toast, abreFecha } from '../components/ui/index.js';
import { chatController, residuosController, sessaoController, mensagemErro } from '../controllers/index.js';
import { atualizarStatus } from './topo.js';

const ALTURA_MAX_INPUT = 120;
const VAZIO_LISTA = '<li class="empty side-empty">Nenhuma conversa ainda.</li>';

function saudacao() {
  const nome = sessaoController.usuario()?.firstName;
  return `Como posso ajudar${nome ? `, ${nome}` : ''}?`;
}

/** No celular a lista de conversas abre e fecha pelo botão "Conversas" (ligado em montarChat). */
let mostrarLista = () => {};

function nomeFonte(meta) {
  if (meta.source === 'groq') return 'Groq · ' + esc(meta.model || '');
  if (meta.source === 'mock') return 'modo mock (sem servidor)';
  return 'fallback local (Groq offline)';
}

/** Rascunhos de registro ainda não confirmados, por número do cartão. */
const rascunhos = new Map();
let proximoCartao = 0;

/**
 * Cartão do registro que o agente preparou. `ativo` = resposta desta sessão,
 * com botões; no histórico aparece só como consulta.
 */
function cartaoRegistro(acao, ativo) {
  const d = acao.dados;
  const p = acao.previa;
  const valor = p.receita_brl ? `<span class="valor-pos">+ ${fmtBRL(p.receita_brl, 2)}</span> venda`
    : p.custo_brl ? `<span class="valor-neg">− ${fmtBRL(p.custo_brl, 2)}</span> descarte` : '—';
  const selo = p.parceiro ? residuosController.selo(p.parceiro.certificado) : null;
  let rodape = '<div class="sub sub-xs">Rascunho de outra sessão: para registrar, peça de novo.</div>';
  if (ativo) {
    const id = String(++proximoCartao);
    rascunhos.set(id, d);
    rodape = `<div class="actions" data-rascunho="${id}">
      <button class="btn sm primary" data-confirmar="${id}">Confirmar registro</button>
      <button class="btn sm ghost" data-descartar="${id}">Descartar</button></div>`;
  }
  return `<div class="registro-card">
    <div class="registro-titulo">Registro de resíduo</div>
    <dl class="cert-campos">
      <dt>Resíduo</dt><dd>${esc(d.nome)}</dd>
      <dt>Categoria</dt><dd>${esc(d.categoria)} · ${esc(d.classe)}</dd>
      <dt>Gerado</dt><dd>${fmtNum(d.quantidade_kg)} kg</dd>
      <dt>Volta à produção</dt><dd>${fmtNum(d.reaproveitado_kg)} kg</dd>
      <dt>Sai da fábrica</dt><dd><strong>${fmtNum(p.destinado_kg)} kg</strong></dd>
      <dt>Parceiro</dt><dd>${p.parceiro ? `${esc(p.parceiro.nome)} <span class="tag ${selo.tom}">${esc(selo.texto)}</span>` : 'Triagem pendente'}</dd>
      <dt>Valor</dt><dd>${valor}${p.economia_brl ? ` · economia <span class="valor-pos">${fmtBRL(p.economia_brl, 2)}</span>` : ''}</dd>
    </dl>
    ${rodape}
  </div>`;
}

async function confirmar(id, caixa) {
  const dados = rascunhos.get(id);
  if (!dados) return;
  caixa.querySelectorAll('button').forEach((b) => { b.disabled = true; });
  try {
    const r = await chatController.confirmarRegistro(dados);
    rascunhos.delete(id);
    caixa.innerHTML = `<span class="valor-pos">Registrado</span> <span class="sub sub-xs">${esc(r.nome)} · veja na aba Resíduos</span>`;
    atualizarStatus();
  } catch (e) {
    caixa.querySelectorAll('button').forEach((b) => { b.disabled = false; });
    caixa.insertAdjacentHTML('beforeend', `<div class="valor-neg sub-sm">${esc(mensagemErro(e))}</div>`);
  }
}

function metaHtml(meta) {
  const fontes = (meta.sources || []).map((s) => `<span class="src-chip">${esc(s.collection)} · ${Number(s.score).toFixed(2)} ${esc(s.label || '')}</span>`).join('');
  return (fontes ? `<div class="sources">${fontes}</div>` : '') + `<div class="latency">${nomeFonte(meta)} · ${meta.latency_ms ?? '—'} ms</div>`;
}

/** A conversa rola com a página (a caixa de texto fica presa no pé da tela). */
function rolarFim() {
  if ($('#view-chat').classList.contains('active')) $('#chatMsgs').lastElementChild?.scrollIntoView({ block: 'end' });
}

function addMsg(role, html, meta) {
  $('#chatCard').classList.remove('vazia');
  const el = document.createElement('div');
  el.className = 'msg ' + role;
  const avatar = role === 'user' ? esc(initials(sessaoController.usuario()?.name)) : 'IA';
  const quem = role === 'user' ? 'Você' : 'Assistente';
  el.innerHTML = `<div class="avatar" aria-hidden="true">${avatar}</div><div class="msg-body"><span class="sr-only">${quem}: </span>${html}${meta ? metaHtml(meta) : ''}</div>`;
  $('#chatMsgs').appendChild(el);
  rolarFim();
  return el;
}

function desenharConversa(msgs) {
  $('#chatMsgs').innerHTML = '';
  if (!msgs.length) {
    // conversa nova: saudação no meio da tela e sugestões, como tela inicial
    $('#chatSaudacao').textContent = saudacao();
    $('#chatCard').classList.add('vazia');
    return;
  }
  for (const m of msgs) addMsg(m.role === 'user' ? 'user' : 'bot', (m.role === 'user' ? esc(m.content) : renderMd(m.content)) + (m.meta?.acao ? cartaoRegistro(m.meta.acao, false) : ''), m.meta);
}

function itemConversa(c, usuario) {
  const outroDono = usuario?.role === 'admin' && c.usuario_email && c.usuario_email !== usuario.email;
  const ativa = c._id === chatController.conversaAtual();
  return `
    <li class="chat-item ${ativa ? 'active' : ''}">
      <button type="button" class="chat-item-main" data-chat="${esc(c._id)}" ${ativa ? 'aria-current="true"' : ''}>
        <span class="chat-item-title">${esc(c.titulo)}</span>
        <span class="chat-item-meta">${dataCurta(c.updated_at)} · ${c.mensagens} msg${c.mensagens === 1 ? '' : 's'}${outroDono ? ` · ${esc(c.usuario_nome || c.usuario_email)}` : ''}</span>
      </button>
      <button type="button" class="chat-item-del" data-del-chat="${esc(c._id)}" aria-label="Excluir conversa ${esc(c.titulo)}" title="Excluir conversa">×</button>
    </li>`;
}

export async function carregarConversas() {
  try {
    const rows = await chatController.conversas();
    const usuario = sessaoController.usuario();
    const list = $('#chatList');
    list.innerHTML = rows.length ? rows.map((c) => itemConversa(c, usuario)).join('') : VAZIO_LISTA;
    $$('#chatList [data-chat]').forEach((el) => el.addEventListener('click', () => abrir(el.dataset.chat)));
    $$('#chatList [data-del-chat]').forEach((b) => b.addEventListener('click', (ev) => {
      ev.stopPropagation();
      excluir(b.dataset.delChat);
    }));
  } catch (e) {
    console.error(e);
  }
}

async function abrir(id) {
  try {
    const msgs = await chatController.abrir(id);
    if (!msgs) return;
    mostrarLista(false);
    desenharConversa(msgs);
    $$('#chatList [data-chat]').forEach((el) => {
      el.closest('.chat-item').classList.toggle('active', el.dataset.chat === id);
      el.toggleAttribute('aria-current', el.dataset.chat === id);
    });
  } catch (e) {
    toast('Não consegui abrir a conversa: ' + mensagemErro(e));
  }
}

async function excluir(id) {
  if (!confirm('Excluir esta conversa?')) return;
  try {
    if (await chatController.excluir(id)) desenharConversa([]);
    carregarConversas();
  } catch (e) {
    toast('Não consegui excluir a conversa: ' + mensagemErro(e));
  }
}

async function enviar(texto) {
  if (!texto.trim()) return;
  addMsg('user', esc(texto));
  const digitando = addMsg('bot', '<span class="typing"><i></i><i></i><i></i></span>');
  try {
    const r = await chatController.enviar(texto);
    digitando.querySelector('.msg-body').innerHTML = renderMd(r.reply) + (r.acao ? cartaoRegistro(r.acao, true) : '') + metaHtml(r);
    rolarFim();
    carregarConversas();
    atualizarStatus();
  } catch (e) {
    digitando.querySelector('.msg-body').textContent = 'Não consegui responder agora: ' + mensagemErro(e);
  }
}

export function novaConversa() {
  chatController.nova();
  rascunhos.clear();
  desenharConversa([]);
}

export function montarChat() {
  mostrarLista = abreFecha($('#btnConversas'), $('#chatSide'));
  $('#btnNewChat').addEventListener('click', () => {
    mostrarLista(false);
    novaConversa();
    carregarConversas();
  });

  $('#chatForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#chatInput');
    enviar(input.value);
    input.value = '';
    input.style.height = 'auto';
  });
  // a caixa cresce com o texto até um limite
  $('#chatInput').addEventListener('input', (e) => {
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, ALTURA_MAX_INPUT) + 'px';
  });
  $('#chatInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      $('#chatForm').requestSubmit();
    }
  });
  $$('#suggestions .chip').forEach((c) => c.addEventListener('click', () => enviar(c.textContent)));
  // botões dos cartões de registro (criados a cada resposta)
  $('#chatMsgs').addEventListener('click', (e) => {
    const sim = e.target.closest('[data-confirmar]');
    const nao = e.target.closest('[data-descartar]');
    if (sim) confirmar(sim.dataset.confirmar, sim.parentElement);
    if (nao) {
      rascunhos.delete(nao.dataset.descartar);
      nao.parentElement.innerHTML = '<span class="sub sub-xs">Descartado. Nada foi gravado.</span>';
    }
  });
}

export function limparChat() {
  novaConversa();
  $('#chatList').innerHTML = VAZIO_LISTA;
}
