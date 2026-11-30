import { http, qs } from '../client.js';

export const painel = {
  empresa: () => http.get('/empresa'),
  /** `periodo` = { de, ate } em AAAA-MM-DD; vazio = tudo. */
  dashboard: ({ de = '', ate = '' } = {}) => http.get(`/dashboard${qs({ de, ate })}`),
  /** Relatório executivo do agente (RF01). Pode levar até ~60 s com o LLM. */
  analisarEstoque: () => http.post('/estoque/analise'),
  /** @returns {Promise<import('../../models/tipos.js').Auditoria[]>} */
  auditorias: () => http.get('/auditorias'),
  /** Apaga os registros escolhidos. Em produção exige o token de administrador. */
  excluirAuditorias: (ids, tokenAdmin = '') => http.post('/auditorias/excluir', { ids }, {
    cabecalhos: tokenAdmin ? { 'x-admin-token': tokenAdmin } : {},
  }),
};
