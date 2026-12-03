/** Topo da plataforma: pílulas de status, usuário logado e ações por permissão. */

import { $, initials, mostrar, abreFecha } from '../components/ui/index.js';
import { sessaoController, statusController, temaController, MODO_API } from '../controllers/index.js';
import { STATUS_INTERVALO_MS } from '../entities/catalogo.js';

let timer = null;

const pilula = (el, on, titulo) => {
  el.className = on ? 'pill on' : 'pill off';
  if (titulo) el.title = titulo;
  // a cor da bolinha não chega ao leitor de tela; o rótulo diz a situação
  el.setAttribute('aria-label', `${el.textContent.trim()}: ${on ? 'funcionando' : 'fora do ar'}`);
};

const sistemaEscuro = () => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;

const TRANSICAO_TEMA_MS = 350;

/** Aplica o tema; o botão mostra o modo atual (sol/claro, lua/escuro) e diz para qual vai trocar. */
function aplicarTema(tema, { suave = false } = {}) {
  const raiz = document.documentElement;
  if (suave) {
    // só durante a troca: as cores mudam devagar em vez de piscar
    raiz.classList.add('tema-trocando');
    setTimeout(() => raiz.classList.remove('tema-trocando'), TRANSICAO_TEMA_MS);
  }
  raiz.dataset.theme = tema;
  const escuro = tema === 'dark';
  document.querySelectorAll('[data-tema-toggle]').forEach((b) => {
    b.querySelector('.theme-label').textContent = escuro ? 'Modo escuro' : 'Modo claro';
    b.querySelector('.theme-acao').textContent = `, trocar para o modo ${escuro ? 'claro' : 'escuro'}`;
    b.title = `Trocar para o modo ${escuro ? 'claro' : 'escuro'}`;
  });
}

/** Botões de tema (topo e login). Começa pelo tema salvo ou o do sistema. */
export function montarTema() {
  aplicarTema(temaController.atual(sistemaEscuro()));
  document.querySelectorAll('[data-tema-toggle]').forEach((b) => b.addEventListener('click', () => {
    aplicarTema(temaController.alternar(sistemaEscuro()), { suave: true });
  }));
}

/** No celular, status, tema e usuário ficam num menu aberto pela bolinha do usuário. */
export function montarMenuTopo() {
  abreFecha($('#btnMenuTopo'), $('#topoMenu'), { fecharAoEscolher: true });
}

export async function atualizarStatus() {
  const s = await statusController.carregar();
  if (!s) {
    pilula($('#pillMongo'), false);
    pilula($('#pillVector'), false);
    pilula($('#pillLlm'), false);
    return;
  }
  pilula($('#pillMongo'), s.banco.on, s.banco.titulo);
  pilula($('#pillVector'), s.vetor.on, s.vetor.titulo);
  pilula($('#pillLlm'), s.llm.on, s.llm.titulo);
  const st = $('#llmStatus');
  st.textContent = s.llm.texto;
  st.classList.toggle('on', s.llm.on);
  const idx = $('#badgeIndex');
  if (idx) idx.textContent = s.indice;
}

export function iniciarStatus() {
  atualizarStatus();
  if (!timer) timer = setInterval(atualizarStatus, STATUS_INTERVALO_MS);
}

export function pararStatus() {
  clearInterval(timer);
  timer = null;
}

/** Nome, perfil e botões visíveis conforme as permissões do usuário. */
export function aplicarUsuario() {
  const u = sessaoController.usuario();
  if (!u) return;
  const pode = sessaoController.pode;
  $('#userAvatar').textContent = u.initials || initials(u.name);
  $('#userAvatar').className = `user-avatar role-${u.role}`;
  $('#menuAvatar').textContent = $('#userAvatar').textContent;
  $('#menuAvatar').className = $('#userAvatar').className;
  $('#userName').textContent = u.name;
  $('#userRole').textContent = `${u.roleLabel} · ${u.sector}`;

  mostrar($('#readonlyChip'), !pode('materiais:write') && !pode('residuos:write'));
  mostrar($('#mockChip'), MODO_API === 'mock');
  mostrar($('#btnNovoMaterial'), pode('materiais:write'));
  mostrar($('#btnReindex'), pode('rag:reindex'));
  mostrar($('#btnNovoResiduo'), pode('residuos:write'));
  mostrar($('#btnReset'), pode('demo:reset'));
  mostrar($('#btnExcluirAudit'), pode('auditoria:delete'));
  mostrar($('#colAuditTodos'), pode('auditoria:delete'));

  if (!pode('materiais:write')) mostrar($('#formMaterial'), false);
  if (!pode('residuos:write')) mostrar($('#formResiduo'), false);
}
