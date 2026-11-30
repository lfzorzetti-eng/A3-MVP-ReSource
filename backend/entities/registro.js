/**
 * Registro de resíduo pedido no chat. O agente só monta o rascunho; quem
 * grava é a pessoa, ao confirmar (POST /residuos com a permissão dela).
 * Funções puras, iguais às do front (public/js/entities/registro.js); um
 * teste compara as duas.
 *
 * A leitura por regras abaixo funciona sem LLM (fallback e mock). Com o Groq
 * disponível, o que o modelo extrair tem prioridade (ver mesclarExtracao).
 */

const { recebe, certificadoAceito } = require('./valoracao');

const CATEGORIAS = ['Plástico', 'Papel', 'Metal', 'Químico', 'Orgânico', 'Vidro'];
const PERIGOSO = 'Perigoso - classe I';
const NAO_PERIGOSO = 'Não perigoso';
const CLASSES = [NAO_PERIGOSO, PERIGOSO];

/** Palavra (sem acento) → categoria. A ordem importa: "aparas de madeira" é Orgânico, não Papel. */
const PISTAS = [
  [/quimic|solvente|tinta|oleo|acido|reagente|graxa/, 'Químico'],
  [/organic|serragem|madeira|casca|aliment|compost|podas?\b/, 'Orgânico'],
  [/vidro/, 'Vidro'],
  [/metal|alumini|\baco\b|ferro|cobre|latao|lata/, 'Metal'],
  [/plastic|pead|\bpet\b|polietileno|polipropileno|pvc|isopor|filme stretch/, 'Plástico'],
  [/papel|papelao|kraft|caixa/, 'Papel'],
];

const VERBO_REGISTRO = /\b(registr|cadastr|lanc|anot|adicion|inclu|grav)\w*/;
const QUANTIDADE = /(\d+(?:[.,]\d+)?)\s*(kg|quilos?|%)/g;
const PISTA_REAPROVEITADO = /reaprove|reutiliz|reus|volta|vira(m)? produto|producao|linha/;
const FIM_DO_NOME = /,|;|\?|!|\.(?!\d)|\s(com|sendo|sendo que|para|pelo|pela|via|e|que|onde|dos quais|das quais)\s|\(/;

const normalizar = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const numero = (s) => Number(String(s).replace(',', '.'));
const maiuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** A mensagem pede para registrar um resíduo com quantidade (ex.: "registre 50 kg de sucata"). */
function pedeRegistro(texto) {
  const t = normalizar(texto);
  return VERBO_REGISTRO.test(t) && /\d\s*(kg|quilo)/.test(t);
}

/** Tira os nomes dos parceiros do texto: "MetalForte" não deve virar categoria Metal. */
function semParceiros(t, parceiros) {
  let out = t;
  for (const p of parceiros) out = out.split(normalizar(p.nome)).join(' ');
  return out;
}

/**
 * Leitura por regras: quantidade gerada, parte reaproveitada (kg ou %),
 * categoria, classe, parceiro citado e nome. Campos não achados ficam vazios.
 */
function extrairResiduo(texto, parceiros = []) {
  const original = String(texto || '');
  const t = normalizar(original);
  const achados = [...t.matchAll(QUANTIDADE)];

  let quantidade = null;
  let reaproveitado = null;
  let pct = null;
  achados.forEach((m, i) => {
    const antes = t.slice(i ? achados[i - 1].index + achados[i - 1][0].length : 0, m.index).slice(-25);
    const depois = t.slice(m.index + m[0].length, achados[i + 1]?.index ?? t.length).slice(0, 40);
    const ehReaproveitado = PISTA_REAPROVEITADO.test(antes) || PISTA_REAPROVEITADO.test(depois);
    if (m[2] === '%') {
      if (ehReaproveitado) pct = numero(m[1]);
    } else if (ehReaproveitado && reaproveitado === null) reaproveitado = numero(m[1]);
    else if (quantidade === null) quantidade = numero(m[1]);
  });
  if (reaproveitado === null && pct !== null && quantidade !== null) reaproveitado = Math.round(quantidade * pct) / 100;

  const citado = parceiros.find((p) => t.includes(normalizar(p.nome)));
  const semNomes = semParceiros(t, parceiros);
  const categoria = PISTAS.find(([re]) => re.test(semNomes))?.[1] || '';
  const classe = /nao perigos/.test(t) ? NAO_PERIGOSO : /perigos|classe i\b/.test(t) || categoria === 'Químico' ? PERIGOSO : NAO_PERIGOSO;

  // nome: o que vem depois de "<n> kg de", até a primeira vírgula ou conectivo
  let nome = '';
  const primeiro = achados.find((m) => m[2] !== '%' && numero(m[1]) === quantidade);
  if (primeiro) {
    const inicio = primeiro.index + primeiro[0].length;
    const resto = original.slice(inicio).replace(/^\s*(de|do|da)\s+/i, '');
    const corte = normalizar(resto).search(FIM_DO_NOME);
    nome = (corte === -1 ? resto : resto.slice(0, corte)).trim().slice(0, 60);
    for (const p of parceiros) nome = nome.replace(new RegExp(`\\s*(para|pela|pelo|via|com)?\\s*${p.nome}`, 'i'), '').trim();
  }

  return {
    nome: nome ? maiuscula(nome) : '',
    categoria,
    classe,
    quantidade_kg: quantidade,
    reaproveitado_kg: reaproveitado,
    parceiro: citado?.nome || '',
  };
}

/**
 * Junta a extração do LLM com a por regras: vale o campo do LLM quando ele é
 * válido, senão o das regras. Assim um JSON incompleto do modelo não estraga
 * o que as regras já acharam.
 */
function mesclarExtracao(regras, ia) {
  if (!ia || typeof ia !== 'object') return regras;
  const num = (v) => (typeof v === 'number' && v >= 0 ? v : null);
  const texto = (v) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 60) : '');
  return {
    nome: maiuscula(texto(ia.nome)) || regras.nome,
    categoria: CATEGORIAS.includes(ia.categoria) ? ia.categoria : regras.categoria,
    classe: CLASSES.includes(ia.classe) ? ia.classe : regras.classe,
    quantidade_kg: num(ia.quantidade_kg) ?? regras.quantidade_kg,
    reaproveitado_kg: num(ia.reaproveitado_kg) ?? regras.reaproveitado_kg,
    parceiro: texto(ia.parceiro) || regras.parceiro,
  };
}

/**
 * Rascunho pronto para o POST /residuos. Se o parceiro citado não serve (ou
 * nenhum foi citado), sugere o primeiro que recebe o resíduo com certificado
 * em dia. `faltando` lista o que impede o registro.
 */
function montarRascunho(extraido, parceiros, hoje) {
  const categoria = extraido.categoria || '';
  const classe = extraido.classe || NAO_PERIGOSO;
  const serve = (p) => p && recebe(p, categoria, classe) && certificadoAceito(p, hoje);
  const citado = parceiros.find((p) => normalizar(p.nome) === normalizar(extraido.parceiro));
  const parceiro = serve(citado) ? citado : parceiros.find(serve) || null;

  const faltando = [];
  if (!(extraido.quantidade_kg > 0)) faltando.push('a quantidade em kg');
  if (!categoria) faltando.push('a categoria (plástico, papel, metal, químico, orgânico ou vidro)');

  return {
    dados: {
      nome: extraido.nome || (categoria ? `Resíduo de ${categoria.toLowerCase()}` : 'Resíduo'),
      categoria,
      classe,
      quantidade_kg: extraido.quantidade_kg || 0,
      reaproveitado_kg: extraido.reaproveitado_kg || 0,
      parceiro_id: parceiro?._id || '',
    },
    parceiro_citado: extraido.parceiro || '',
    parceiro_trocado: !!citado && parceiro !== citado,
    parceiro_sugerido: !citado && !!parceiro,
    faltando,
  };
}

/** Texto que o agente responde junto com o cartão de confirmação. */
function respostaRegistro(rascunho, erro) {
  if (rascunho.faltando.length) {
    return `Para registrar preciso de ${rascunho.faltando.join(' e ')}. Exemplo: "Registre 50 kg de sucata de alumínio, 10 kg voltam para a produção".`;
  }
  if (erro) return `Não consigo registrar assim: ${erro}. Me diga o que corrigir.`;
  const p = rascunho.dados.parceiro_id;
  const linhas = ['Preparei o registro abaixo. Nada foi gravado ainda: confira e clique em "Confirmar registro".'];
  if (rascunho.parceiro_trocado) linhas.push(`${rascunho.parceiro_citado} não pode receber este resíduo (categoria, classe ou certificado), então sugeri outro parceiro certificado.`);
  else if (rascunho.parceiro_sugerido) linhas.push('Você não citou parceiro; sugeri um que recebe este resíduo com certificado em dia.');
  if (!p) linhas.push('Nenhum parceiro certificado recebe este resíduo agora; ele fica em triagem pendente.');
  return linhas.join('\n');
}

module.exports = { CATEGORIAS, CLASSES, pedeRegistro, extrairResiduo, mesclarExtracao, montarRascunho, respostaRegistro };
