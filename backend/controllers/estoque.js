/** Dados da empresa, materiais (RF04), parceiros, resíduos e movimentações. */

const db = require('../infrastructure/db');
const vetores = require('../infrastructure/vetores');
const auditoria = require('../infrastructure/auditoria');
const { situacaoCertificado, custoReferencia, valorarResiduo, validarResiduo } = require('../entities/valoracao');
const { numeroMtr, proximaSequencia, erroMtr, travadoPorMtr } = require('../entities/mtr');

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

const CAMPOS_RESIDUO = ['nome', 'categoria', 'classe', 'quantidade_kg', 'reaproveitado_kg', 'parceiro_id', 'destino_atual'];

/**
 * Campos do resíduo a gravar, já conferidos (cadastro e edição usam a mesma
 * regra). `atual` é o registro antes da edição. Devolve { erro } ou { doc, parceiro }.
 */
function prepararResiduo(corpo, parceiros, atual = {}) {
  const b = { ...atual, ...Object.fromEntries(CAMPOS_RESIDUO.filter((k) => corpo[k] !== undefined).map((k) => [k, corpo[k]])) };
  if (!b.nome) return { erro: 'nome é obrigatório' };
  const dados = {
    nome: b.nome, categoria: b.categoria || 'Geral', classe: b.classe || 'Não perigoso',
    quantidade_kg: Number(b.quantidade_kg) || 0, reaproveitado_kg: Number(b.reaproveitado_kg) || 0,
    parceiro_id: b.parceiro_id || '',
  };
  const erro = validarResiduo(dados, parceiros);
  if (erro) return { erro };
  const parceiro = parceiros.find((p) => p._id === dados.parceiro_id);
  const tudoReaproveitado = dados.quantidade_kg > 0 && dados.reaproveitado_kg === dados.quantidade_kg;
  // destino digitado vale; em branco, segue o parceiro (na edição, o destino antigo só fica se o parceiro não mudou)
  const destinoDigitado = corpo.destino_atual !== undefined ? corpo.destino_atual : (dados.parceiro_id === atual.parceiro_id ? atual.destino_atual : '');
  return {
    parceiro,
    doc: {
      ...dados,
      destino_atual: destinoDigitado || (tudoReaproveitado ? 'Reaproveitamento interno' : parceiro?.servico || 'Triagem pendente'),
      fornecedor_destino: parceiro?.nome || '',
    },
  };
}

async function valorarUm(doc, parceiros) {
  const materiais = await db.collection('materiais').all();
  return valorarResiduo(doc, { parceiros, referencia: custoReferencia(materiais) });
}

async function criarResiduo(req, res) {
  const corpo = req.body || {};
  const parceiros = await db.collection('parceiros').all();
  const { erro, doc: dados, parceiro } = prepararResiduo(corpo, parceiros);
  if (erro) return res.status(400).json({ error: erro });
  const doc = await db.collection('residuos').insertOne({ ...dados, gerado_em: new Date().toISOString().slice(0, 10) });
  await vetores.rebuild();
  await auditoria.registrar('Registro de resíduo', `${doc.nome} (${doc.quantidade_kg} kg, ${doc.reaproveitado_kg} kg reaproveitados${parceiro ? `, parceiro ${parceiro.nome}` : ''})${corpo.origem === 'agente' ? ' via agente IA' : ''}`, req.user);
  res.status(201).json(await valorarUm(doc, parceiros));
}

/** Busca o resíduo e já responde 404 (não existe) ou 409 (tem MTR); devolve null nesses casos. */
async function residuoEditavel(req, res) {
  const atual = await db.collection('residuos').findOne({ _id: req.params.id });
  if (!atual) {
    res.status(404).json({ error: 'resíduo não encontrado' });
    return null;
  }
  const travado = travadoPorMtr(atual);
  if (travado) {
    res.status(409).json({ error: travado });
    return null;
  }
  return atual;
}

async function atualizarResiduo(req, res) {
  const atual = await residuoEditavel(req, res);
  if (!atual) return;
  const parceiros = await db.collection('parceiros').all();
  const { erro, doc: dados } = prepararResiduo(req.body || {}, parceiros, atual);
  if (erro) return res.status(400).json({ error: erro });
  const doc = await db.collection('residuos').updateOne({ _id: atual._id }, { $set: dados });
  await vetores.rebuild();
  await auditoria.registrar('Edição de resíduo', `${doc.nome} (${doc.quantidade_kg} kg, ${doc.reaproveitado_kg} kg reaproveitados)`, req.user);
  res.json(await valorarUm(doc, parceiros));
}

async function excluirResiduo(req, res) {
  const atual = await residuoEditavel(req, res);
  if (!atual) return;
  await db.collection('residuos').deleteOne({ _id: atual._id });
  await vetores.rebuild();
  await auditoria.registrar('Exclusão de resíduo', `${atual.nome} (${atual.quantidade_kg} kg, gerado em ${atual.gerado_em})`, req.user);
  res.json({ ok: true });
}

/** Emite o MTR do resíduo (ou devolve o que já existe: um por resíduo). */
async function emitirMtr(req, res) {
  const todos = await db.collection('residuos').all();
  const atual = todos.find((r) => r._id === req.params.id);
  if (!atual) return res.status(404).json({ error: 'resíduo não encontrado' });
  const parceiros = await db.collection('parceiros').all();
  const valorado = await valorarUm(atual, parceiros);
  const erro = erroMtr(valorado);
  if (erro) return res.status(400).json({ error: erro });
  if (atual.mtr) return res.json(valorado);

  const agora = new Date();
  const ano = agora.getUTCFullYear();
  const sequencia = proximaSequencia(todos, ano);
  const mtr = { numero: numeroMtr(ano, sequencia), sequencia, emitido_em: agora.toISOString(), emitido_por: req.user?.name || 'sistema' };
  const doc = await db.collection('residuos').updateOne({ _id: atual._id }, { $set: { mtr } });
  await auditoria.registrar('Emissão de MTR', `${mtr.numero} · ${doc.nome} (${valorado.destinado_kg} kg para ${valorado.parceiro.nome})`, req.user);
  res.status(201).json(await valorarUm(doc, parceiros));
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
  listarParceiros, residuosValorados, listarResiduos, prepararResiduo,
  criarResiduo, atualizarResiduo, excluirResiduo, emitirMtr, listarMovimentacoes,
};
