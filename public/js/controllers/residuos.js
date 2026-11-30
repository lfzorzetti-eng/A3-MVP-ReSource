/** Resíduos: parceiros certificados, parte que volta para a produção e preço da destinação. */

import { api } from '../infrastructure/index.js';
import { recebe, certificadoAceito, precoDoParceiro, custoReferencia, valorarResiduo, validarResiduo } from '../entities/valoracao.js';
import { numeros } from './estoque.js';

const CAMPOS_KG = ['quantidade_kg', 'reaproveitado_kg'];

let parceiros = [];
let referencia = {};
let residuos = [];
let editandoId = null;

const CAMPOS_FORM = ['nome', 'categoria', 'classe', 'quantidade_kg', 'reaproveitado_kg', 'parceiro_id', 'destino_atual'];

/** Classe do resíduo como a norma ABNT NBR 10004 escreve (vai no MTR). */
export function classeNbr(classe) {
  return String(classe).includes('Perigoso') ? 'Classe I – Perigoso (ABNT NBR 10004)' : 'Classe II A – Não perigoso, não inerte (ABNT NBR 10004)';
}

/** Campos do MTR montados a partir do resíduo valorado, do parceiro e da empresa. */
export function dadosMtr(r, parceiro, empresa) {
  const c = parceiro?.certificado || {};
  return {
    numero: r.mtr.numero,
    emitido_em: r.mtr.emitido_em,
    emitido_por: r.mtr.emitido_por,
    gerador: { nome: empresa.nome, cnpj: empresa.cnpj, endereco: empresa.unidade },
    destinador: { nome: parceiro?.nome || r.fornecedor_destino, cnpj: parceiro?.cnpj || '—', cidade: parceiro?.cidade || '—', licenca: `${c.tipo || '—'} nº ${c.numero || '—'}`, orgao: c.orgao || '—', validade: c.valido_ate || '' },
    residuo: { descricao: r.nome, categoria: r.categoria, classe: classeNbr(r.classe), quantidade_kg: r.destinado_kg, tratamento: parceiro?.servico || r.destino_atual, gerado_em: r.gerado_em },
  };
}

/** Selo da situação do certificado: texto e tom (classe da tag). */
export function seloCertificado(situacao) {
  const { status, dias } = situacao || {};
  if (status === 'valido') return { texto: 'Certificado válido', tom: 'low' };
  if (status === 'vencendo') return { texto: `Vence em ${dias} ${dias === 1 ? 'dia' : 'dias'}`, tom: 'mid' };
  if (status === 'vencido') return { texto: 'Certificado vencido', tom: 'high' };
  return { texto: 'Sem certificado', tom: 'high' };
}

/** Parceiros que recebem a categoria e a classe. Certificado vencido vem marcado para ficar desabilitado. */
export function opcoesParceiro(lista, categoria, classe) {
  return lista
    .filter((p) => recebe(p, categoria, classe))
    .map((p) => ({ id: p._id, nome: p.nome, preco: precoDoParceiro(p, categoria), aceito: certificadoAceito(p), selo: seloCertificado(p.certificado_situacao) }));
}

export const residuosController = {
  /** Resíduos já com parceiro, preço e ganho, e a lista de parceiros. */
  async carregar() {
    const [rows, lista] = await Promise.all([api.residuos.listar(), api.parceiros.listar()]);
    parceiros = lista;
    residuos = rows;
    return { residuos: rows, parceiros: lista };
  },

  /** Abre o formulário vazio (cadastro). */
  novo() {
    editandoId = null;
  },

  /** Marca o resíduo como em edição e devolve os campos do formulário (null se não achou). */
  editar(id) {
    const r = residuos.find((x) => x._id === id);
    if (!r) return null;
    editandoId = r._id;
    return Object.fromEntries(CAMPOS_FORM.map((k) => [k, k === 'parceiro_id' ? r.parceiro?._id || '' : r[k] ?? '']));
  },

  editando: () => editandoId,
  residuo: (id) => residuos.find((x) => x._id === id) || null,
  excluir: (id) => api.residuos.excluir(id),

  /**
   * Dados do MTR para imprimir. Se ainda não existe, emite (precisa de
   * permissão de escrita); se já existe, só monta: quem só lê também consegue ver.
   */
  async mtr(id) {
    const local = residuos.find((x) => x._id === id);
    const [r, empresa] = await Promise.all([local?.mtr ? local : api.residuos.emitirMtr(id), api.painel.empresa()]);
    const i = residuos.findIndex((x) => x._id === r._id);
    if (i !== -1) residuos[i] = r;
    return dadosMtr(r, parceiros.find((p) => p._id === r.parceiro?._id), empresa);
  },

  /** Parceiros e custo da matéria-prima, para a conta ao vivo do formulário. */
  async prepararFormulario() {
    const [lista, materiais] = await Promise.all([api.parceiros.listar(), api.materiais.listar()]);
    parceiros = lista;
    referencia = custoReferencia(materiais);
  },

  selo: seloCertificado,
  opcoes: (categoria, classe) => opcoesParceiro(parceiros, categoria, classe),
  parceiro: (id) => parceiros.find((p) => p._id === id) || null,

  /** Conta do formulário antes de salvar: kg que saem da fábrica, valor com o parceiro e erro, se houver. */
  previa(dados) {
    const d = numeros(dados, CAMPOS_KG);
    return { ...valorarResiduo(d, { parceiros, referencia }), erro: validarResiduo(d, parceiros) };
  },

  /** Cadastra ou, se houver um em edição, atualiza. */
  async salvar(dados) {
    const corpo = numeros(dados, CAMPOS_KG);
    const r = editandoId ? await api.residuos.atualizar(editandoId, corpo) : await api.residuos.registrar(corpo);
    editandoId = null;
    return r;
  },
};
