/**
 * Formato dos dados da API, só como tipos (JSDoc). Nenhum código roda aqui.
 * Os nomes de campo ficam como o back manda (`custo_unitario`, `latency_ms`).
 */

/**
 * @typedef {object} UsuarioPublico
 * @property {string} email
 * @property {string} name
 * @property {string} firstName
 * @property {'admin'|'gestor'|'estoque'|'residuos'|'auditor'} role
 * @property {string} roleLabel
 * @property {string} roleDescription
 * @property {string} sector
 * @property {string} title
 * @property {string} initials
 * @property {string[]} permissions  `*` concede tudo
 */

/**
 * @typedef {object} Material
 * @property {string} _id
 * @property {string} codigo        ex.: "INS-001"
 * @property {string} nome
 * @property {string} categoria
 * @property {string} unidade
 * @property {number} saldo
 * @property {number} custo_unitario
 * @property {string} fornecedor
 * @property {string} localizacao
 * @property {'Baixo'|'Médio'|'Alto'} risco
 * @property {string} descricao
 */

/**
 * @typedef {object} Certificado
 * @property {string} tipo          ex.: "Licença Ambiental de Operação (LAO)"
 * @property {string} numero
 * @property {string} orgao
 * @property {string} emitido_em    AAAA-MM-DD
 * @property {string} valido_ate    AAAA-MM-DD
 * @property {string} escopo
 */

/**
 * @typedef {object} SituacaoCertificado
 * @property {'valido'|'vencendo'|'vencido'|'sem'} status
 * @property {number|null} dias     dias até vencer (negativo se já venceu)
 */

/**
 * @typedef {object} Parceiro
 * @property {string} _id
 * @property {string} nome
 * @property {string} cnpj
 * @property {string} cidade
 * @property {string} servico
 * @property {string[]} classes     classes de resíduo que recebe
 * @property {Object<string, {tipo: 'receita'|'custo', valor_kg: number}>} precos  por categoria
 * @property {Certificado} certificado
 * @property {SituacaoCertificado} certificado_situacao
 */

/**
 * @typedef {object} Residuo
 * @property {string} _id
 * @property {string} nome
 * @property {string} categoria
 * @property {number} quantidade_kg     total gerado
 * @property {number} reaproveitado_kg  parte que vira produto na própria indústria
 * @property {number} destinado_kg      calculado: gerado − reaproveitado
 * @property {string} classe        "Não perigoso" ou "Perigoso - classe I"
 * @property {string} destino_atual
 * @property {string} gerado_em     AAAA-MM-DD
 * @property {string} fornecedor_destino  nome do parceiro
 * @property {string} [parceiro_id]
 * @property {{_id: string, nome: string, certificado: SituacaoCertificado}|null} parceiro  calculado
 * @property {'receita'|'custo'|null} tipo_preco
 * @property {number} preco_kg
 * @property {number} receita_brl   venda ao parceiro
 * @property {number} custo_brl     descarte pago
 * @property {number} economia_brl  matéria-prima que deixa de ser comprada
 * @property {{numero: string, sequencia: number, emitido_em: string, emitido_por: string}} [mtr]  depois de emitido, o resíduo não muda mais
 */

/**
 * @typedef {object} Movimentacao
 * @property {string} _id
 * @property {string} material_id
 * @property {'entrada'|'saida'} tipo
 * @property {number} quantidade
 * @property {string} unidade
 * @property {string} motivo
 * @property {string} data
 */

/**
 * @typedef {object} Auditoria
 * @property {string} _id
 * @property {string} evento
 * @property {string} detalhe
 * @property {string} data          ISO
 * @property {string} usuario
 * @property {string} [usuario_email]
 * @property {string} [usuario_setor]
 * @property {string} [usuario_role]
 */

/**
 * @typedef {object} FonteRag
 * @property {string} collection
 * @property {number} score
 * @property {string} label
 */

/**
 * @typedef {object} MetaResposta
 * @property {'groq'|'fallback'|'mock'} source
 * @property {string} model
 * @property {number} latency_ms
 * @property {FonteRag[]} sources
 */

/**
 * @typedef {object} Mensagem
 * @property {'user'|'assistant'} role
 * @property {string} content
 * @property {MetaResposta} [meta]
 */

/**
 * @typedef {object} ResumoConversa
 * @property {string} _id
 * @property {string} titulo
 * @property {number} mensagens     quantidade
 * @property {string} updated_at
 * @property {string} usuario_nome
 * @property {string} usuario_email
 */

/**
 * @typedef {object} RespostaChat
 * @property {string} reply
 * @property {'groq'|'fallback'|'mock'} source
 * @property {string} model
 * @property {number} latency_ms
 * @property {string} chatId
 * @property {FonteRag[]} sources
 */

export {};
