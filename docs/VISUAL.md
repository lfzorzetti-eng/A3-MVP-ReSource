# Guia visual

## Ideia

Painel de operação que conversa com gente: claro e acolhedor por padrão, escuro quando o sistema da pessoa pede ou quando ela escolhe no botão "Tema escuro" (fica salvo no navegador). Uma cor de marca (verde-água), folha como símbolo, e cores de alerta só onde há risco.

## Cores (`public/css/tema.css`)

Todos os tokens existem nos dois temas. Texto normal tem contraste de pelo menos 4,5:1 sobre `--bg`, `--surface` e `--surface-2` (conferido com axe-core, WCAG 2 AA).

| Token | Uso |
|---|---|
| `--bg`, `--surface`, `--surface-2`, `--field` | fundo da página, cartões, áreas internas, campos |
| `--ink`, `--muted` | texto principal e secundário |
| `--line`, `--line-strong` | bordas leves e borda de campos |
| `--brand`, `--brand-hover`, `--on-brand` | botão principal e o texto sobre ele |
| `--brand-text`, `--brand-soft`, `--brand-line` | links e números de destaque, fundo e borda de destaque |
| `--focus` | contorno de foco do teclado |
| `--accent`, `--warn`, `--danger` | ganho/ok, atenção, risco/custo |
| `--ok-*`, `--warn-*`, `--danger-*`, `--info-*`, `--out-*` (`-bg`/`-ink`) | tags e avisos |
| `--top-1..3`, `--on-top`, `--top-glass` | topo e apresentação do login (verde-escuro nos dois temas) |
| `--role-color`, `--on-role` | cor de cada perfil (forte no claro, clara no escuro) |

## Gráfico mensal

- Colunas empilhadas: embaixo "Volta para a produção" (`--serie-reaproveitado`), em cima "Sai da fábrica" (`--serie-destinado`), com 2px de folga entre as partes e topo arredondado.
- As duas cores passaram no validador de daltonismo nos dois temas. No claro, o verde tem contraste abaixo de 3:1 com o fundo; por isso o gráfico sempre tem legenda, total escrito em cima de cada coluna, dica com os números e "Ver como tabela".
- Um eixo só (kg). O saldo em R$ fica na dica e na tabela, nunca num segundo eixo.

## Tipografia

Plus Jakarta Sans (400 a 800), corpo em 15px. Títulos de tela em 26px; texto de apoio (`.sub`) em 14px; menor tamanho usado é 12px (`.sub-xs`).

## Forma e movimento

- Raio de 16px em cartões (`--radius`), 10px em campos e botões; pílulas e tags arredondadas.
- Botões e campos com pelo menos 40–44px de altura (toque confortável).
- Movimento curto e suave, só para mostrar o que mudou (bloco "MOVIMENTO" no fim do `style.css`):
  - botões e chips respondem em 0,15s; sublinhado da aba ativa desliza em 0,25s;
  - cartões (KPIs, resíduos) sobem 8px com fade em 0,4s, em sequência de no máximo 0,25s; linhas de tabela só aparecem;
  - barras crescem da esquerda em 0,7s; mensagens do chat e o cartão de registro sobem com fade em 0,3s;
  - formulários, janela do certificado e avisos abrem e fecham com fade de 0,25–0,3s;
  - troca de tema: as cores mudam em 0,35s; no botão, sol e lua giram e trocam de lugar.
- Com "reduzir movimento" ligado no sistema, nada se move (só as cores trocam).
- Botão de tema mostra o modo atual: sol + "Modo claro" ou lua + "Modo escuro"; o leitor de tela também ouve para qual modo ele troca.

## Acessibilidade

- Link "Pular para o conteúdo" no início da página.
- Abas no padrão WAI-ARIA (`tablist`/`tab`/`tabpanel`), trocadas também por setas, Home e End.
- Foco sempre visível (`--focus`, 3px).
- Mensagens do chat em `role="log"`; avisos (`toast`) e contas ao vivo do formulário em `aria-live`; erro com `role="alert"`.
- Toda tabela tem nome (`aria-label`) e cabeçalhos com `scope`; botões só com ícone ou "×" têm `aria-label`.
- Situação dos serviços (bolinhas do topo) também em texto para leitor de tela.
- Sem `alert()`: avisos usam `toast`. `confirm()` continua só para exclusões.

## Comunicação

- Português, frases curtas e em tom de conversa ("Que bom ter você aqui", "Boa tarde, Bianca!"). Erro diz o que aconteceu e o que fazer ("Sessão expirada. Entre novamente.").
- Códigos dos requisitos (RF01…) aparecem como selo discreto (`.req`), depois do texto humano.
- Toda resposta do agente mostra a fonte (Groq, fallback ou mock), o tempo e os documentos usados.

## O que não entra

- Cor ou tamanho escrito direto no JS ou no HTML (`style="..."`). Exceções, porque vêm do dado: largura das barras, altura das colunas do gráfico mensal e posição da dica sobre a coluna.
- Cor nova fora de `tema.css` (vale para os dois temas).
- Gradiente além do topo e das barras de resíduo.
- Emoji na interface.
