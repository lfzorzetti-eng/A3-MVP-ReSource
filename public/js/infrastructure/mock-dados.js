/** Gerado por scripts/gerar-mock.js. Não edite à mão: rode `npm run mock:dados`. */

export const SEED = {
  "empresa": {
    "nome": "EcoNova Indústria Ltda.",
    "setor": "Manufatura de embalagens",
    "cnpj": "12.345.678/0001-90",
    "colaboradores": 148,
    "unidade": "Plantagem 1 - Joinville/SC"
  },
  "materiais": [
    {
      "_id": "m001",
      "codigo": "INS-001",
      "nome": "Polietileno de alta densidade (PEAD)",
      "categoria": "Plástico",
      "unidade": "kg",
      "saldo": 1250,
      "custo_unitario": 8.4,
      "fornecedor": "Plastiquim",
      "localizacao": "Galpão A - Prateleira 1",
      "risco": "Baixo",
      "descricao": "Resina virgem para produção de garrafas. Reciclável termicamente."
    },
    {
      "_id": "m002",
      "codigo": "INS-002",
      "nome": "Papel kraft 90g",
      "categoria": "Papel",
      "unidade": "kg",
      "saldo": 840,
      "custo_unitario": 5.1,
      "fornecedor": "Papelaria Sul",
      "localizacao": "Galpão B - Prateleira 3",
      "risco": "Baixo",
      "descricao": "Papel kraft para sacolas e forros. Origem florestal certificada FSC."
    },
    {
      "_id": "m003",
      "codigo": "INS-003",
      "nome": "Tinta solvente à base de tolueno",
      "categoria": "Químico",
      "unidade": "L",
      "saldo": 95,
      "custo_unitario": 42,
      "fornecedor": "ChemColor",
      "localizacao": "Sala química - Estante 2",
      "risco": "Alto",
      "descricao": "Solvente orgânico volátil. Resíduo perigoso classe I. Requer destinação em incinerador licenciado."
    },
    {
      "_id": "m004",
      "codigo": "INS-004",
      "nome": "Alumínio em folhas",
      "categoria": "Metal",
      "unidade": "kg",
      "saldo": 430,
      "custo_unitario": 19.9,
      "fornecedor": "MetalForte",
      "localizacao": "Galpão A - Prateleira 5",
      "risco": "Baixo",
      "descricao": "Folhas de alumínio 0,2mm para selagem. Alta demanda de reciclagem."
    },
    {
      "_id": "m005",
      "codigo": "INS-005",
      "nome": "Aço carbono estrutural",
      "categoria": "Metal",
      "unidade": "kg",
      "saldo": 2100,
      "custo_unitario": 11.2,
      "fornecedor": "SiderBrasil",
      "localizacao": "Pátio externo - Rack 1",
      "risco": "Baixo",
      "descricao": "Perfis para estrutura de esteiras."
    },
    {
      "_id": "m006",
      "codigo": "INS-006",
      "nome": "Resíduo de corte de madeira",
      "categoria": "Orgânico",
      "unidade": "kg",
      "saldo": 320,
      "custo_unitario": 0,
      "fornecedor": "Interno",
      "localizacao": "Área de resíduos - Bunker 1",
      "risco": "Baixo",
      "descricao": "Serragem e aparas. Destino potencial: compostagem ou briquetes."
    },
    {
      "_id": "m007",
      "codigo": "INS-007",
      "nome": "Ácido sulfúrico 98%",
      "categoria": "Químico",
      "unidade": "L",
      "saldo": 40,
      "custo_unitario": 65.5,
      "fornecedor": "ChemColor",
      "localizacao": "Sala química - Estante 1",
      "risco": "Alto",
      "descricao": "Uso em processo de limpeza de tanques. Resíduo perigoso."
    },
    {
      "_id": "m008",
      "codigo": "INS-008",
      "nome": "PET transparente granulado",
      "categoria": "Plástico",
      "unidade": "kg",
      "saldo": 760,
      "custo_unitario": 7.8,
      "fornecedor": "ReciclaPlast",
      "localizacao": "Galpão A - Prateleira 2",
      "risco": "Baixo",
      "descricao": "Granulado de PET virgem para embalagens rígidas."
    },
    {
      "_id": "m009",
      "codigo": "INS-009",
      "nome": "Casca de coco seca",
      "categoria": "Orgânico",
      "unidade": "un",
      "saldo": 1500,
      "custo_unitario": 0.4,
      "fornecedor": "Cooperativa Local",
      "localizacao": "Área externa - Tenda 2",
      "risco": "Baixo",
      "descricao": "Subproduto para briquetes e insumo de compostagem."
    },
    {
      "_id": "m010",
      "codigo": "INS-010",
      "nome": "Óleo queimado de hidráulica",
      "categoria": "Químico",
      "unidade": "L",
      "saldo": 75,
      "custo_unitario": 0,
      "fornecedor": "Interno",
      "localizacao": "Sala química - Estante 3",
      "risco": "Alto",
      "descricao": "Óleo lubrificante usado. Resíduo perigoso - coleta por empresa licenciada CETESB."
    },
    {
      "_id": "m011",
      "codigo": "INS-011",
      "nome": "Espanador de poliuretano",
      "categoria": "Plástico",
      "unidade": "m²",
      "saldo": 210,
      "custo_unitario": 32,
      "fornecedor": "Espumas SA",
      "localizacao": "Galpão B - Prateleira 1",
      "risco": "Médio",
      "descricao": "Espuma técnica para revestimento. Combustível - não descartar em aterro comum."
    },
    {
      "_id": "m012",
      "codigo": "INS-012",
      "nome": "Vidro borossilicato quebrado",
      "categoria": "Vidro",
      "unidade": "kg",
      "saldo": 90,
      "custo_unitario": 3.2,
      "fornecedor": "Vidraçaria Oeste",
      "localizacao": "Área de resíduos - Bunker 3",
      "risco": "Médio",
      "descricao": "Resíduo de quebra de vidros de teste. Triagem manual."
    }
  ],
  "residuos": [
    {
      "_id": "r001",
      "nome": "Sucata de PEAD",
      "categoria": "Plástico",
      "quantidade_kg": 180,
      "reaproveitado_kg": 60,
      "classe": "Não perigoso",
      "destino_atual": "Reciclagem externa",
      "gerado_em": "2026-10-01",
      "fornecedor_destino": "ReciclaPlast",
      "parceiro_id": "par01"
    },
    {
      "_id": "r002",
      "nome": "Resíduo de tinta solvente",
      "categoria": "Químico",
      "quantidade_kg": 35,
      "reaproveitado_kg": 0,
      "classe": "Perigoso - classe I",
      "destino_atual": "Incinerador licenciado",
      "gerado_em": "2026-10-03",
      "fornecedor_destino": "EcoTermo",
      "parceiro_id": "par02"
    },
    {
      "_id": "r003",
      "nome": "Serragem e aparas de madeira",
      "categoria": "Orgânico",
      "quantidade_kg": 420,
      "reaproveitado_kg": 0,
      "classe": "Não perigoso",
      "destino_atual": "Compostagem",
      "gerado_em": "2026-10-05",
      "fornecedor_destino": "Cooperativa Local",
      "parceiro_id": "par03"
    },
    {
      "_id": "r004",
      "nome": "Sucata de alumínio",
      "categoria": "Metal",
      "quantidade_kg": 95,
      "reaproveitado_kg": 0,
      "classe": "Não perigoso",
      "destino_atual": "Reciclagem externa",
      "gerado_em": "2026-10-07",
      "fornecedor_destino": "MetalForte",
      "parceiro_id": "par04"
    },
    {
      "_id": "r005",
      "nome": "Óleo queimado hidráulico",
      "categoria": "Químico",
      "quantidade_kg": 60,
      "reaproveitado_kg": 0,
      "classe": "Perigoso - classe I",
      "destino_atual": "Transportadora licenciada",
      "gerado_em": "2026-10-10",
      "fornecedor_destino": "ÓleoVerde",
      "parceiro_id": "par05"
    },
    {
      "_id": "r006",
      "nome": "Retalhos de papel kraft",
      "categoria": "Papel",
      "quantidade_kg": 250,
      "reaproveitado_kg": 100,
      "classe": "Não perigoso",
      "destino_atual": "Reciclagem de aparas",
      "gerado_em": "2026-10-12",
      "fornecedor_destino": "Papelaria Sul",
      "parceiro_id": "par06"
    },
    {
      "_id": "r007",
      "nome": "Vidro quebrado de teste",
      "categoria": "Vidro",
      "quantidade_kg": 40,
      "reaproveitado_kg": 0,
      "classe": "Não perigoso",
      "destino_atual": "Triagem manual",
      "gerado_em": "2026-10-14",
      "fornecedor_destino": "Vidraçaria Oeste",
      "parceiro_id": "par07"
    },
    {
      "_id": "r008",
      "nome": "Resíduo de ácido sulfúrico",
      "categoria": "Químico",
      "quantidade_kg": 20,
      "reaproveitado_kg": 0,
      "classe": "Perigoso - classe I",
      "destino_atual": "Neutralização externa",
      "gerado_em": "2026-10-15",
      "fornecedor_destino": "EcoTermo",
      "parceiro_id": "par02"
    },
    {
      "_id": "r009",
      "nome": "Sucata de PEAD",
      "categoria": "Plástico",
      "quantidade_kg": 150,
      "reaproveitado_kg": 30,
      "classe": "Não perigoso",
      "destino_atual": "Reciclagem externa",
      "gerado_em": "2026-06-08",
      "fornecedor_destino": "ReciclaPlast",
      "parceiro_id": "par01"
    },
    {
      "_id": "r010",
      "nome": "Resíduo de tinta solvente",
      "categoria": "Químico",
      "quantidade_kg": 40,
      "reaproveitado_kg": 0,
      "classe": "Perigoso - classe I",
      "destino_atual": "Incineração licenciada",
      "gerado_em": "2026-06-20",
      "fornecedor_destino": "EcoTermo",
      "parceiro_id": "par02"
    },
    {
      "_id": "r011",
      "nome": "Retalhos de papel kraft",
      "categoria": "Papel",
      "quantidade_kg": 220,
      "reaproveitado_kg": 60,
      "classe": "Não perigoso",
      "destino_atual": "Reciclagem de aparas",
      "gerado_em": "2026-07-06",
      "fornecedor_destino": "Papelaria Sul",
      "parceiro_id": "par06"
    },
    {
      "_id": "r012",
      "nome": "Sucata de alumínio",
      "categoria": "Metal",
      "quantidade_kg": 80,
      "reaproveitado_kg": 10,
      "classe": "Não perigoso",
      "destino_atual": "Reciclagem de metais",
      "gerado_em": "2026-07-18",
      "fornecedor_destino": "MetalForte",
      "parceiro_id": "par04"
    },
    {
      "_id": "r013",
      "nome": "Serragem e aparas de madeira",
      "categoria": "Orgânico",
      "quantidade_kg": 380,
      "reaproveitado_kg": 0,
      "classe": "Não perigoso",
      "destino_atual": "Compostagem e triagem",
      "gerado_em": "2026-08-04",
      "fornecedor_destino": "Cooperativa Local",
      "parceiro_id": "par03"
    },
    {
      "_id": "r014",
      "nome": "Óleo queimado hidráulico",
      "categoria": "Químico",
      "quantidade_kg": 55,
      "reaproveitado_kg": 0,
      "classe": "Perigoso - classe I",
      "destino_atual": "Rerrefino de óleo",
      "gerado_em": "2026-08-21",
      "fornecedor_destino": "ÓleoVerde",
      "parceiro_id": "par05"
    },
    {
      "_id": "r015",
      "nome": "Sucata de PEAD",
      "categoria": "Plástico",
      "quantidade_kg": 170,
      "reaproveitado_kg": 50,
      "classe": "Não perigoso",
      "destino_atual": "Reciclagem externa",
      "gerado_em": "2026-09-09",
      "fornecedor_destino": "ReciclaPlast",
      "parceiro_id": "par01"
    },
    {
      "_id": "r016",
      "nome": "Retalhos de papel kraft",
      "categoria": "Papel",
      "quantidade_kg": 240,
      "reaproveitado_kg": 90,
      "classe": "Não perigoso",
      "destino_atual": "Reciclagem de aparas",
      "gerado_em": "2026-09-25",
      "fornecedor_destino": "Papelaria Sul",
      "parceiro_id": "par06"
    }
  ],
  "parceiros": [
    {
      "_id": "par01",
      "nome": "ReciclaPlast",
      "cnpj": "23.456.789/0001-10",
      "cidade": "Joinville/SC",
      "servico": "Reciclagem externa",
      "classes": [
        "Não perigoso"
      ],
      "precos": {
        "Plástico": {
          "tipo": "receita",
          "valor_kg": 1.8
        }
      },
      "certificado": {
        "tipo": "Licença Ambiental de Operação (LAO)",
        "numero": "LAO 4512/2025",
        "orgao": "IMA/SC",
        "emitido_em": "2025-03-10",
        "valido_ate": "2028-03-10",
        "escopo": "Recebimento, triagem e reciclagem de plásticos pós-industriais (PEAD, PET, PP)."
      }
    },
    {
      "_id": "par02",
      "nome": "EcoTermo",
      "cnpj": "34.567.890/0001-21",
      "cidade": "Blumenau/SC",
      "servico": "Incineração licenciada",
      "classes": [
        "Perigoso - classe I"
      ],
      "precos": {
        "Químico": {
          "tipo": "custo",
          "valor_kg": 4.8
        }
      },
      "certificado": {
        "tipo": "Licença Ambiental de Operação (LAO)",
        "numero": "LAO 1187/2024",
        "orgao": "IMA/SC",
        "emitido_em": "2024-08-20",
        "valido_ate": "2027-08-20",
        "escopo": "Tratamento térmico e neutralização de resíduos perigosos classe I (solventes, tintas, ácidos)."
      }
    },
    {
      "_id": "par03",
      "nome": "Cooperativa Local",
      "cnpj": "45.678.901/0001-32",
      "cidade": "Joinville/SC",
      "servico": "Compostagem e triagem",
      "classes": [
        "Não perigoso"
      ],
      "precos": {
        "Orgânico": {
          "tipo": "custo",
          "valor_kg": 0.12
        },
        "Papel": {
          "tipo": "receita",
          "valor_kg": 0.45
        }
      },
      "certificado": {
        "tipo": "Licença Ambiental de Operação (LAO)",
        "numero": "LAO 0932/2023",
        "orgao": "Secretaria de Meio Ambiente de Joinville",
        "emitido_em": "2023-01-10",
        "valido_ate": "2027-01-10",
        "escopo": "Compostagem de resíduos orgânicos e triagem de papel e papelão."
      }
    },
    {
      "_id": "par04",
      "nome": "MetalForte",
      "cnpj": "56.789.012/0001-43",
      "cidade": "Jaraguá do Sul/SC",
      "servico": "Reciclagem de metais",
      "classes": [
        "Não perigoso"
      ],
      "precos": {
        "Metal": {
          "tipo": "receita",
          "valor_kg": 5.2
        }
      },
      "certificado": {
        "tipo": "Licença Ambiental de Operação (LAO)",
        "numero": "LAO 2290/2025",
        "orgao": "IMA/SC",
        "emitido_em": "2025-05-30",
        "valido_ate": "2028-05-30",
        "escopo": "Compra, separação e fundição de sucata ferrosa e não ferrosa (alumínio, aço)."
      }
    },
    {
      "_id": "par05",
      "nome": "ÓleoVerde",
      "cnpj": "67.890.123/0001-54",
      "cidade": "Itajaí/SC",
      "servico": "Rerrefino de óleo",
      "classes": [
        "Perigoso - classe I"
      ],
      "precos": {
        "Químico": {
          "tipo": "custo",
          "valor_kg": 2.1
        }
      },
      "certificado": {
        "tipo": "Autorização de coleta de óleo lubrificante usado (OLUC)",
        "numero": "ANP 778/2024",
        "orgao": "ANP",
        "emitido_em": "2024-11-30",
        "valido_ate": "2027-11-30",
        "escopo": "Coleta e rerrefino de óleo lubrificante usado ou contaminado."
      }
    },
    {
      "_id": "par06",
      "nome": "Papelaria Sul",
      "cnpj": "78.901.234/0001-65",
      "cidade": "Curitiba/PR",
      "servico": "Reciclagem de aparas",
      "classes": [
        "Não perigoso"
      ],
      "precos": {
        "Papel": {
          "tipo": "receita",
          "valor_kg": 0.6
        }
      },
      "certificado": {
        "tipo": "Licença Ambiental de Operação (LAO)",
        "numero": "LAO 55120/2025",
        "orgao": "IAT/PR",
        "emitido_em": "2025-06-15",
        "valido_ate": "2027-06-15",
        "escopo": "Reciclagem de aparas de papel kraft e papelão ondulado."
      }
    },
    {
      "_id": "par07",
      "nome": "Vidraçaria Oeste",
      "cnpj": "89.012.345/0001-76",
      "cidade": "Chapecó/SC",
      "servico": "Reciclagem de vidro",
      "classes": [
        "Não perigoso"
      ],
      "precos": {
        "Vidro": {
          "tipo": "receita",
          "valor_kg": 0.15
        }
      },
      "certificado": {
        "tipo": "Licença Ambiental de Operação (LAO)",
        "numero": "LAO 3301/2022",
        "orgao": "IMA/SC",
        "emitido_em": "2022-09-30",
        "valido_ate": "2026-09-30",
        "escopo": "Triagem e moagem de vidro para reciclagem."
      }
    }
  ],
  "movimentacoes": [
    {
      "_id": "mov001",
      "material_id": "m001",
      "tipo": "saida",
      "quantidade": 320,
      "unidade": "kg",
      "motivo": "Produção linha 1",
      "data": "2026-10-02"
    },
    {
      "_id": "mov002",
      "material_id": "m003",
      "tipo": "saida",
      "quantidade": 55,
      "unidade": "L",
      "motivo": "Aplicação em selagem",
      "data": "2026-10-04"
    },
    {
      "_id": "mov003",
      "material_id": "m002",
      "tipo": "entrada",
      "quantidade": 500,
      "unidade": "kg",
      "motivo": "Pedido 8841 - Papelaria Sul",
      "data": "2026-10-06"
    },
    {
      "_id": "mov004",
      "material_id": "m010",
      "tipo": "saida",
      "quantidade": 60,
      "unidade": "L",
      "motivo": "Troca de óleo da prensa 3",
      "data": "2026-10-10"
    },
    {
      "_id": "mov005",
      "material_id": "m004",
      "tipo": "saida",
      "quantidade": 95,
      "unidade": "kg",
      "motivo": "Lote 229 - produção",
      "data": "2026-10-11"
    },
    {
      "_id": "mov006",
      "material_id": "m007",
      "tipo": "saida",
      "quantidade": 20,
      "unidade": "L",
      "motivo": "Limpeza de tanque T-02",
      "data": "2026-10-13"
    },
    {
      "_id": "mov007",
      "material_id": "m008",
      "tipo": "entrada",
      "quantidade": 400,
      "unidade": "kg",
      "motivo": "Pedido 8903 - ReciclaPlast",
      "data": "2026-10-14"
    },
    {
      "_id": "mov008",
      "material_id": "m005",
      "tipo": "saida",
      "quantidade": 150,
      "unidade": "kg",
      "motivo": "Manutenção esteira 2",
      "data": "2026-10-15"
    }
  ],
  "indicadores": {
    "meta_zero_waste_pct": 85,
    "taxa_reciclagem_atual_pct": 72,
    "co2_evitado_kg_mes": 2450,
    "economia_mensal_brl": 18750,
    "residuos_gerados_mes_kg": 1100,
    "residuos_destinados_corretamente_pct": 94
  },
  "politicas": [
    {
      "id": "p1",
      "titulo": "Política de destinação de resíduos perigosos",
      "texto": "Resíduos classe I (químicos, óleos, solventes) devem ser armazenados em área coberta com dreno de contenção, identificados com rótulo laranja e coletados exclusivamente por transportadora licenciada. Proibido descarte em aterro comum."
    },
    {
      "id": "p2",
      "titulo": "Meta Zero Waste 2027",
      "texto": "A empresa compromete-se a reduzir 15% a cada ano o volume de resíduos enviados a aterro, priorizando reuso interno, compostagem e reciclagem. Meta final: 85% de aproveitamento até 2027."
    },
    {
      "id": "p3",
      "titulo": "Boas práticas de separação na origem",
      "texto": "Todos os postos de trabalho possuem triagem em 4 categorias: plástico, papel, metal e orgânico. Resíduos perigosos seguem fluxo separado com ficha de movimentação obrigatória."
    },
    {
      "id": "p4",
      "titulo": "Fornecedor preferencial de destinação",
      "texto": "Priorizar parceiros com certificação ISO 14001. Para resíduos de alumínio e PET, usar sempre parceiros já homologados (MetalForte e ReciclaPlast) para manter rastreabilidade de laudos."
    }
  ],
  "auditorias": [
    {
      "_id": "a001",
      "evento": "Análise de estoque",
      "detalhe": "Agent verificou 12 materiais",
      "data": "2026-10-15T14:32:00.000Z",
      "usuario": "sistema"
    },
    {
      "_id": "a002",
      "evento": "Consulta RAG",
      "detalhe": "Pergunta sobre destinação de solvente",
      "data": "2026-10-15T15:10:00.000Z",
      "usuario": "operador1"
    }
  ]
};

export const USUARIOS = [
  {
    "email": "gestor@econova.com",
    "name": "Marina Alves",
    "firstName": "Marina",
    "role": "gestor",
    "roleLabel": "Gestor Ambiental",
    "roleDescription": "Visão completa: relatórios, estoque, resíduos, auditoria e reindexação.",
    "sector": "Sustentabilidade",
    "title": "Gestora Ambiental",
    "initials": "MA",
    "permissions": [
      "dashboard:read",
      "empresa:read",
      "materiais:read",
      "materiais:write",
      "residuos:read",
      "residuos:write",
      "movimentacoes:read",
      "auditoria:read",
      "chat:use",
      "analise:run",
      "rag:read",
      "rag:reindex"
    ],
    "password": "demo123"
  },
  {
    "email": "estoque@econova.com",
    "name": "Rafael Souza",
    "firstName": "Rafael",
    "role": "estoque",
    "roleLabel": "Operador de Estoque",
    "roleDescription": "Cadastro, edição e baixa de insumos no almoxarifado.",
    "sector": "Almoxarifado",
    "title": "Operador de Estoque",
    "initials": "RS",
    "permissions": [
      "dashboard:read",
      "empresa:read",
      "materiais:read",
      "materiais:write",
      "residuos:read",
      "movimentacoes:read",
      "auditoria:read",
      "chat:use",
      "analise:run",
      "rag:read"
    ],
    "password": "demo123"
  },
  {
    "email": "residuos@econova.com",
    "name": "Bianca Lima",
    "firstName": "Bianca",
    "role": "residuos",
    "roleLabel": "Analista de Resíduos",
    "roleDescription": "Registro de resíduos, destinações e acompanhamento operacional.",
    "sector": "Produção",
    "title": "Analista de Resíduos",
    "initials": "BL",
    "permissions": [
      "dashboard:read",
      "empresa:read",
      "materiais:read",
      "residuos:read",
      "residuos:write",
      "movimentacoes:read",
      "auditoria:read",
      "chat:use",
      "analise:run",
      "rag:read"
    ],
    "password": "demo123"
  },
  {
    "email": "auditor@econova.com",
    "name": "Carlos Menezes",
    "firstName": "Carlos",
    "role": "auditor",
    "roleLabel": "Auditor",
    "roleDescription": "Somente leitura: consultas, relatórios e trilha de auditoria.",
    "sector": "Compliance",
    "title": "Auditor Interno",
    "initials": "CM",
    "permissions": [
      "dashboard:read",
      "empresa:read",
      "materiais:read",
      "residuos:read",
      "movimentacoes:read",
      "auditoria:read",
      "chat:use",
      "analise:run",
      "rag:read"
    ],
    "password": "demo123"
  },
  {
    "email": "admin@econova.com",
    "name": "TI ReSource",
    "firstName": "TI",
    "role": "admin",
    "roleLabel": "Administrador",
    "roleDescription": "Acesso total, incluindo operação e restauração da demo.",
    "sector": "Plataforma",
    "title": "Administrador da Demo",
    "initials": "TR",
    "permissions": [
      "*"
    ],
    "password": "demo123"
  }
];

export const SENHA_DEMO = "demo123";
