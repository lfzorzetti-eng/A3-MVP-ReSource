import { http, qs, exigir } from '../client.js';

export const materiais = {
  /** @returns {Promise<import('../../models/tipos.js').Material[]>} */
  listar: ({ q = '', categoria = '' } = {}) => http.get(`/materiais${qs({ q, categoria })}`),
  criar(dados) {
    exigir(dados?.nome, 'o nome');
    exigir(dados?.categoria, 'a categoria');
    return http.post('/materiais', dados);
  },
  atualizar: (id, dados) => http.put(`/materiais/${encodeURIComponent(exigir(id, 'o material'))}`, dados),
  excluir: (id) => http.delete(`/materiais/${encodeURIComponent(exigir(id, 'o material'))}`),
};

export const parceiros = {
  /** Parceiros de destinação com certificado e `certificado_situacao`. */
  listar: () => http.get('/parceiros'),
};

export const residuos = {
  /** @returns {Promise<import('../../models/tipos.js').Residuo[]>} */
  listar: () => http.get('/residuos'),
  registrar(dados) {
    exigir(dados?.nome, 'o nome');
    return http.post('/residuos', dados);
  },
  atualizar: (id, dados) => http.put(`/residuos/${encodeURIComponent(exigir(id, 'o resíduo'))}`, dados),
  excluir: (id) => http.delete(`/residuos/${encodeURIComponent(exigir(id, 'o resíduo'))}`),
  /** Emite (ou devolve o já emitido) MTR do resíduo; responde o resíduo com `mtr`. */
  emitirMtr: (id) => http.post(`/residuos/${encodeURIComponent(exigir(id, 'o resíduo'))}/mtr`),
};
