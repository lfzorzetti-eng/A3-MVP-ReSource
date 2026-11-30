/** Dados da empresa, materiais (RF04), parceiros, resíduos e movimentações. */

const db = require('../infrastructure/db');
const vetores = require('../infrastructure/vetores');
const auditoria = require('../infrastructure/auditoria');
const { situacaoCertificado, custoReferencia, valorarResiduo, validarResiduo } = require('../entities/valoracao');

const CAMPOS_MATERIAL = ['nome', 'categoria', 'unidade', 'saldo', 'custo_unitario', 'fornecedor', 'localizacao', 'risco', 'descricao'];

// ------------------------------------------------------------ empresa

const empresa = async (req, res) => res.json(await db.config('empresa'));
const indicadores = async (req, res) => res.json(await db.config('indicadores'));
const politicas = async (req, res) => res.json(await db.collection('politicas').all());

// ------------------------------------------------------------ materiais

/** Filtro da listagem: categoria exata e busca livre em nome, código e descrição. */
function filtrarMateriais(rows, { categoria, q } = {}) {
  let out = rows;
  if (categoria) out = out.filter((r) => r.categoria.toLowerCase() === categoria.toLowerCase());
  if (q) out = out.filter((r) => `${r.nome} ${r.codigo} ${r.descricao}`.toLowerCase().includes(q.toLowerCase()));
  return out;
}

async function listarMateriais(req, res) {
  res.json(filtrarMateriais(await db.collection('materiais').all(), req.query));
}

async function criarMaterial(req, res) {
  const { nome, categoria, unidade, saldo, custo_unitario, fornecedor, localizacao, risco, descricao } = req.body || {};
  if (!nome || !categoria) return res.status(400).json({ error: 'nome e categoria são obrigatórios' });
  const total = await db.collection('materiais').count();
  const doc = await db.collection('materiais').insertOne({
    codigo: `INS-${String(total + 1).padStart(3, '0')}`,
    nome, categoria, unidade: unidade || 'un', saldo: Number(saldo) || 0,
    custo_unitario: Number(custo_unitario) || 0, fornecedor: fornecedor || '',
    localizacao: localizacao || '', risco: risco || 'Baixo', descricao: descricao || '',
  });
  await vetores.rebuild();
  await auditoria.registrar('Cadastro de material', `Novo material ${doc.codigo} - ${nome}`, req.user);
  res.status(201).json(doc);
}

async function atualizarMaterial(req, res) {
  const $set = {};
  for (const k of CAMPOS_MATERIAL) if (req.body[k] !== undefined) $set[k] = req.body[k];
  const doc = await db.collection('materiais').updateOne({ _id: req.params.id }, { $set });
  if (!doc) return res.status(404).json({ error: 'material não encontrado' });
  await vetores.rebuild();
  await auditoria.registrar('Atualização de material', `${doc.codigo} atualizado`, req.user);
  res.json(doc);
}

async function excluirMaterial(req, res) {
  const ok = await db.collection('materiais').deleteOne({ _id: req.params.id });
  if (!ok) return res.status(404).json({ error: 'material não encontrado' });
  await vetores.rebuild();
  await auditoria.registrar('Exclusão de material', `id ${req.params.id}`, req.user);
  res.json({ ok: true });
}

// ------------------------------------------------------------ parceiros

/** Parceiros de destinação com a situação do certificado hoje. */
async function listarParceiros(req, res) {
  const rows = await db.collection('parceiros').all();
  res.json(rows.map((p) => ({ ...p, certificado_situacao: situacaoCertificado(p.certificado) })));
}

// ------------------------------------------------------------ resíduos

/** Resíduos com parceiro, preço e ganho calculados (o banco guarda só as quantidades). */
async function residuosValorados() {
  const [residuos, parceiros, materiais] = await Promise.all([
    db.collection('residuos').all(), db.collection('parceiros').all(), db.collection('materiais').all(),
  ]);
  const referencia = custoReferencia(materiais);
  return residuos.map((r) => valorarResiduo(r, { parceiros, referencia }));
}

const listarResiduos = async (req, res) => res.json(await residuosValorados());

async function criarResiduo(req, res) {
  const { nome, categoria, quantidade_kg, reaproveitado_kg, classe, destino_atual, parceiro_id, origem } = req.body || {};
  if (!nome) return res.status(400).json({ error: 'nome é obrigatório' });
  const dados = {
    nome, categoria: categoria || 'Geral', classe: classe || 'Não perigoso',
    quantidade_kg: Number(quantidade_kg) || 0, reaproveitado_kg: Number(reaproveitado_kg) || 0,
    parceiro_id: parceiro_id || '',
  };
  const parceiros = await db.collection('parceiros').all();
  const erro = validarResiduo(dados, parceiros);
  if (erro) return res.status(400).json({ error: erro });

  const parceiro = parceiros.find((p) => p._id === dados.parceiro_id);
  const tudoReaproveitado = dados.quantidade_kg > 0 && dados.reaproveitado_kg === dados.quantidade_kg;
  const doc = await db.collection('residuos').insertOne({
    ...dados,
    destino_atual: destino_atual || (tudoReaproveitado ? 'Reaproveitamento interno' : parceiro?.servico || 'Triagem pendente'),
    gerado_em: new Date().toISOString().slice(0, 10),
    fornecedor_destino: parceiro?.nome || '',
  });
  await vetores.rebuild();
  await auditoria.registrar('Registro de resíduo', `${nome} (${doc.quantidade_kg} kg, ${doc.reaproveitado_kg} kg reaproveitados${parceiro ? `, parceiro ${parceiro.nome}` : ''})${origem === 'agente' ? ' via agente IA' : ''}`, req.user);
  const materiais = await db.collection('materiais').all();
  res.status(201).json(valorarResiduo(doc, { parceiros, referencia: custoReferencia(materiais) }));
}

// ------------------------------------------------------------ movimentações

async function listarMovimentacoes(req, res) {
  const materiais = await db.collection('materiais').all();
  const porId = new Map(materiais.map((m) => [m._id, m]));
  const rows = (await db.collection('movimentacoes').all()).map((mv) => {
    const mat = porId.get(mv.material_id);
    return { ...mv, material_nome: mat?.nome || '—', material_codigo: mat?.codigo || '—' };
  });
  res.json(rows.sort((a, b) => b.data.localeCompare(a.data)));
}

module.exports = {
  empresa, indicadores, politicas,
  filtrarMateriais, listarMateriais, criarMaterial, atualizarMaterial, excluirMaterial,
  listarParceiros, residuosValorados, listarResiduos, criarResiduo, listarMovimentacoes,
};
