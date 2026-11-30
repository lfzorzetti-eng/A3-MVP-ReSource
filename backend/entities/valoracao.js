/**
 * Valor dos resíduos: parceiro certificado, preço por kg, parte reaproveitada
 * na produção e ganho por fonte. Funções puras, iguais às do front
 * (public/js/entities/valoracao.js); um teste compara as duas.
 *
 * Preço do parceiro: `receita` quando ele compra o resíduo, `custo` quando a
 * EcoNova paga pelo descarte. O preço é lido na hora (não fica gravado no
 * resíduo), assim os registros antigos do banco legado também ganham valor.
 */

/** Certificado que vence em até tantos dias aparece como "vencendo". */
const DIAS_AVISO_CERTIFICADO = 60;
const DIA_MS = 24 * 60 * 60 * 1000;

const hojeISO = () => new Date().toISOString().slice(0, 10);
const dinheiro = (v) => Math.round(v * 100) / 100;
const kg = (v) => Math.max(Number(v) || 0, 0);

/** Situação do certificado em `hoje` (AAAA-MM-DD): valido, vencendo, vencido ou sem. */
function situacaoCertificado(certificado, hoje = hojeISO()) {
  if (!certificado?.valido_ate) return { status: 'sem', dias: null };
  const dias = Math.round((Date.parse(certificado.valido_ate) - Date.parse(hoje)) / DIA_MS);
  if (dias < 0) return { status: 'vencido', dias };
  return { status: dias <= DIAS_AVISO_CERTIFICADO ? 'vencendo' : 'valido', dias };
}

const certificadoAceito = (parceiro, hoje) => ['valido', 'vencendo'].includes(situacaoCertificado(parceiro?.certificado, hoje).status);

/** Preço do parceiro para a categoria ({ tipo, valor_kg }) ou null se ele não recebe. */
const precoDoParceiro = (parceiro, categoria) => parceiro?.precos?.[categoria] || null;

/** Parceiro recebe essa categoria e essa classe de resíduo. */
const recebe = (parceiro, categoria, classe) => !!precoDoParceiro(parceiro, categoria) && (parceiro.classes || []).includes(classe);

/** Parceiro do resíduo: pelo id ou, nos registros antigos, pelo nome gravado. */
function parceiroDoResiduo(residuo, parceiros) {
  const porId = parceiros.find((p) => p._id === residuo.parceiro_id);
  if (porId) return porId;
  const nome = String(residuo.fornecedor_destino || '').trim().toLowerCase();
  return nome ? parceiros.find((p) => p.nome.toLowerCase() === nome) || null : null;
}

/**
 * Custo médio por kg da matéria-prima de cada categoria no estoque. É quanto
 * a fábrica deixa de comprar quando um kg de resíduo volta para a produção.
 */
function custoReferencia(materiais) {
  const soma = {};
  for (const m of materiais) {
    if (m.unidade !== 'kg' || !(m.custo_unitario > 0)) continue;
    const s = (soma[m.categoria] ||= { total: 0, n: 0 });
    s.total += m.custo_unitario;
    s.n += 1;
  }
  return Object.fromEntries(Object.entries(soma).map(([cat, s]) => [cat, dinheiro(s.total / s.n)]));
}

/**
 * Resíduo com as contas: quanto foi gerado, quanto volta para a produção,
 * quanto sai da fábrica e quanto isso rende ou custa.
 */
function valorarResiduo(residuo, { parceiros = [], referencia = {}, hoje } = {}) {
  const gerado = kg(residuo.quantidade_kg);
  const reaproveitado = Math.min(kg(residuo.reaproveitado_kg), gerado);
  const destinado = gerado - reaproveitado;
  const parceiro = parceiroDoResiduo(residuo, parceiros);
  const preco = precoDoParceiro(parceiro, residuo.categoria);
  const valor = preco && destinado ? dinheiro(destinado * preco.valor_kg) : 0;
  return {
    ...residuo,
    quantidade_kg: gerado,
    reaproveitado_kg: reaproveitado,
    destinado_kg: destinado,
    parceiro: parceiro ? { _id: parceiro._id, nome: parceiro.nome, certificado: situacaoCertificado(parceiro.certificado, hoje) } : null,
    tipo_preco: preco?.tipo || null,
    preco_kg: preco?.valor_kg || 0,
    receita_brl: preco?.tipo === 'receita' ? valor : 0,
    custo_brl: preco?.tipo === 'custo' ? valor : 0,
    economia_brl: dinheiro(reaproveitado * (referencia[residuo.categoria] || 0)),
  };
}

/**
 * Ganho por fonte (reaproveitamento interno e venda a parceiros) contra o
 * custo de descarte, no total e por categoria. Recebe resíduos já valorados.
 */
function resumirGanhos(valorados) {
  const vazio = () => ({ gerado_kg: 0, reaproveitado_kg: 0, destinado_kg: 0, economia_brl: 0, receita_brl: 0, custo_brl: 0 });
  const somar = (acc, r) => {
    for (const k of Object.keys(acc)) acc[k] = dinheiro(acc[k] + (k === 'gerado_kg' ? r.quantidade_kg : r[k]));
    return acc;
  };
  const comSaldo = (s) => ({ ...s, saldo_brl: dinheiro(s.economia_brl + s.receita_brl - s.custo_brl) });

  const total = valorados.reduce(somar, vazio());
  const porCategoria = {};
  for (const r of valorados) somar((porCategoria[r.categoria] ||= vazio()), r);

  return {
    fontes: comSaldo(total),
    por_categoria: Object.entries(porCategoria)
      .map(([categoria, s]) => ({ categoria, ...comSaldo(s) }))
      .sort((a, b) => b.saldo_brl - a.saldo_brl),
  };
}

// ------------------------------------------------------------ período

const DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Período { de, ate } (AAAA-MM-DD, vazio = sem limite) ou null se a data vier errada. */
function lerPeriodo({ de = '', ate = '' } = {}) {
  const ok = (d) => d === '' || (typeof d === 'string' && DATA_ISO.test(d));
  if (!ok(de) || !ok(ate) || (de && ate && de > ate)) return null;
  return { de, ate };
}

/** Data (AAAA-MM-DD) dentro do período, com as pontas incluídas. */
function noPeriodo(data, { de = '', ate = '' } = {}) {
  const d = String(data || '').slice(0, 10);
  return (!de || d >= de) && (!ate || d <= ate);
}

/**
 * Os `meses` meses que terminam no mês de `ate`, cada um com kg e saldo.
 * Mês sem registro entra zerado, para o gráfico não pular meses.
 */
function evolucaoMensal(valorados, ate = hojeISO(), meses = 6) {
  const [ano, mes] = ate.slice(0, 7).split('-').map(Number);
  const chaves = Array.from({ length: meses }, (_, i) => new Date(Date.UTC(ano, mes - meses + i, 1)).toISOString().slice(0, 7));
  const porMes = Object.fromEntries(chaves.map((m) => [m, { mes: m, gerado_kg: 0, reaproveitado_kg: 0, destinado_kg: 0, saldo_brl: 0 }]));
  for (const r of valorados) {
    const m = porMes[String(r.gerado_em || '').slice(0, 7)];
    if (!m) continue;
    m.gerado_kg = dinheiro(m.gerado_kg + r.quantidade_kg);
    m.reaproveitado_kg = dinheiro(m.reaproveitado_kg + r.reaproveitado_kg);
    m.destinado_kg = dinheiro(m.destinado_kg + r.destinado_kg);
    m.saldo_brl = dinheiro(m.saldo_brl + r.economia_brl + r.receita_brl - r.custo_brl);
  }
  return chaves.map((m) => porMes[m]);
}

// ------------------------------------------------------------ cadastro

/** Erro do cadastro de resíduo (texto) ou null se estiver tudo certo. */
function validarResiduo(dados, parceiros, hoje) {
  const gerado = Number(dados.quantidade_kg) || 0;
  const reaproveitado = Number(dados.reaproveitado_kg) || 0;
  if (gerado < 0 || reaproveitado < 0) return 'quantidades não podem ser negativas';
  if (reaproveitado > gerado) return 'a parte reaproveitada não pode passar da quantidade gerada';
  if (!dados.parceiro_id) return null;
  const parceiro = parceiros.find((p) => p._id === dados.parceiro_id);
  if (!parceiro) return 'parceiro não encontrado';
  if (!recebe(parceiro, dados.categoria, dados.classe)) return `${parceiro.nome} não recebe ${dados.categoria} (${dados.classe})`;
  if (!certificadoAceito(parceiro, hoje)) return `certificado de ${parceiro.nome} está vencido`;
  return null;
}

// ------------------------------------------------------------ textos para o assistente

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const reais = (v) => `R$ ${v.toFixed(2).replace('.', ',')}`;
const linhaValores = (s) => `gerado ${s.gerado_kg} kg, reaproveitado na produção ${s.reaproveitado_kg} kg, destinado a parceiros ${s.destinado_kg} kg; ` +
  `economia com reaproveitamento ${reais(s.economia_brl)}, receita com venda ${reais(s.receita_brl)}, custo de descarte ${reais(s.custo_brl)}, saldo ${reais(s.saldo_brl)}`;

/**
 * Resumos de ganho e custo em texto (total, por categoria e por mês), para o
 * assistente responder "quanto ganhamos com plástico?" ou "quanto gastamos em outubro?".
 */
function resumosFinanceiros(valorados) {
  const g = resumirGanhos(valorados);
  const docs = [{ id: 'total', titulo: 'Ganho por fonte e custos (todos os resíduos)', texto: `Valor financeiro dos resíduos, ganho e gasto: ${linhaValores(g.fontes)}.` }];
  for (const c of g.por_categoria) {
    docs.push({ id: `categoria:${c.categoria}`, titulo: `Ganho e custo com ${c.categoria}`, texto: `Resíduos de ${c.categoria}, valor financeiro, quanto ganhou e gastou: ${linhaValores(c)}.` });
  }
  const meses = [...new Set(valorados.map((r) => String(r.gerado_em || '').slice(0, 7)).filter(Boolean))].sort();
  for (const m of meses) {
    const [ano, mes] = m.split('-').map(Number);
    const doMes = resumirGanhos(valorados.filter((r) => String(r.gerado_em).startsWith(m)));
    docs.push({ id: `mes:${m}`, titulo: `Resíduos de ${MESES[mes - 1]} de ${ano}`, texto: `Mês ${MESES[mes - 1]} ${ano} (${m}), ganho e gasto no mês: ${linhaValores(doMes.fontes)}.` });
  }
  return docs;
}

module.exports = {
  DIAS_AVISO_CERTIFICADO,
  situacaoCertificado, certificadoAceito, precoDoParceiro, recebe, parceiroDoResiduo,
  custoReferencia, valorarResiduo, resumirGanhos, validarResiduo,
  lerPeriodo, noPeriodo, evolucaoMensal, resumosFinanceiros,
};
