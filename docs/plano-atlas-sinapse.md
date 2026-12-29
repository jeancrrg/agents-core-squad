# Plano do vault atlas-sinapse

Criação e configuração do vault Obsidian usado pelo Agent Core Squad. Faz parte de um conjunto de três planos:

| Plano | Assunto |
|---|---|
| [Time de agentes](plano-time-de-agentes.md) | agentes, fluxo, permissões, instalação e ordem geral |
| [Skills](plano-skills.md) | `squad-init` e skills de padrões |
| Este arquivo | estrutura, modelos de nota, configuração e regras de gravação do vault |

As decisões da [auditoria](auditoria.md) que afetam o vault já estão aplicadas aqui.

## Decisões

| Tema | Decisão | Origem |
|---|---|---|
| Vault | Novo, multiprojeto e fonte de verdade sobre os projetos, em `C:\Users\jeanc\Documents\dev\obsidian` | sua escolha |
| Nome do vault | `atlas-sinapse` | sua escolha |
| Estrutura do vault | A de [Estrutura de pastas](#estrutura-de-pastas), sem variação | aprovada por você |
| Projeto existente | Mapeamento inicial completo, somente quando você solicitar | sua escolha |
| Isolamento | O projeto não sabe que o vault existe: nenhum apontamento em README, CLAUDE.md, código, commit ou PR | sua escolha |
| Atualização do vault | Somente após a aprovação 1 e após a aprovação final (hoje, a 3) | sua escolha; a final passou de 2 para 3 com a nova aprovação |
| Demanda em andamento | Requisitos, desenho e tarefas gravados uma única vez, após a aprovação 1; tarefas marcadas como implementadas somente após a aprovação 3 | sua escolha |
| Localização do projeto no vault | Índice em `00-home/projects-index.md`, com nome, caminho local e remoto git; sem apontamento no projeto | sua escolha |
| Momento da gravação | O guard confere o local, não o momento: gravar só após as aprovações 1 e 3 ou o mapeamento aprovado depende do texto dos agentes | risco aceito por você em 28/12/2026 (L22) |
| Edição sua no vault | O `vault-keeper-agent` pode sobrescrevê-la, sem detectar nem avisar, nas seções que o pacote traz; as demais seções são preservadas | risco aceito por você em 28/12/2026 (L18) |
| Commits do vault | Feitos por você, para validar o que foi gravado; o time só grava as notas | sua escolha |
| Specs e ADRs | Só no vault; o projeto não tem `docs/squad/` nem `docs/adr/` | sua escolha |
| Acesso ao vault | Pasta incluída em `permissions.additionalDirectories` do `~/.claude/settings.json`; só o `vault-keeper-agent` lê e grava | sua escolha |
| Conteúdo gravado | O `tech-lead-agent` envia todo o contexto necessário em um pacote, e o `vault-keeper-agent` confere e grava | sua escolha, em 28/12/2026 |
| Modelo do perfil | `profile-template.md`, 14º modelo do vault | sua escolha |
| Idioma do vault | Textos das notas e `status` em português; nomes de pastas e arquivos em inglês, como na estrutura aprovada | sua escolha |

## Vault

Vault Obsidian novo e multiprojeto, fonte de verdade sobre os projetos. Fica em `C:\Users\jeanc\Documents\dev\obsidian\atlas-sinapse`. Não tem relação com o `primo-resolve-sinapse`.

**Isolamento:** o time conhece o vault; o projeto, não. O caminho fica só em `~/.claude`: na definição do `vault-keeper-agent`, na configuração do guard e em `permissions.additionalDirectories` do `settings.json`. README, CLAUDE.md, código, configuração, commits e PRs do projeto nunca citam o vault.

**Como o projeto é encontrado:** o `vault-keeper-agent` compara o caminho local, o remoto git (ou "sem remoto") e o nome do projeto aberto com `00-home/projects-index.md`. Sem correspondência segura, pergunta a você pelo `tech-lead-agent`.

**Quando é atualizado:**

| Momento | O que entra | `status` |
|---|---|---|
| Após a aprovação 1 | Só o que é da demanda: requisitos, desenho, lista de tarefas e ADRs novos. Perfil, se o projeto ainda não tiver. Em projeto novo, visão e escopo do MVP | `planejado`; perfil novo, `rascunho` |
| Após a aprovação 3 | Todas as demais pastas, com o que foi entregue; tarefas marcadas como implementadas, evolução do MVP, aprendizados, pendências | `confirmado` |

**O que vale hoje e o que vai mudar:** as pastas `01-product/` a `09-infra/` mostram o estado atual do projeto. Uma mudança aprovada e ainda não entregue aparece só em `11-deliveries/` e no ADR novo. A nota da regra, do endpoint ou da entidade muda depois da aprovação 3. Se a demanda for cancelada, o estado atual continua certo. Em projeto novo, visão e escopo do MVP entram antes, como `planejado`, porque ainda não há estado atual.

**Correção rápida:** não tem aprovação 1, então só há gravação após a aprovação 3, e apenas se mudou algo registrado, gerou aprendizado ou o perfil é novo. Ver [Fluxo de correção rápida](plano-time-de-agentes.md#fluxo-de-correção-rápida).

**PR recusado ou ainda não integrado:** a 2ª atualização acontece antes do merge, então `confirmado` significa entregue e aprovado por você, não integrado à base. Se o PR for recusado, a correção segue os mesmos momentos:
- na próxima 1ª atualização, a entrega recusada em `11-deliveries/` passa a `cancelado`, com o motivo;
- na próxima 2ª atualização, as notas do estado atual que vieram dela voltam a descrever o que existe na base; a nota que só existia por causa dela, inclusive o ADR, passa a `cancelado`, e o ADR que ela substituiu volta a `confirmado`;
- entre as duas, a consulta avisa que nota com `origem` em entrega cancelada não vale. Correção rápida não tem pasta em `11-deliveries/`, então o aviso depende de você, até a 2ª atualização.

Fora desses momentos, o vault é só leitura. A única exceção é o [mapeamento inicial](#mapeamento-inicial-de-projeto-existente), que você solicita e aprova.

**De onde vem o conteúdo:** do [pacote de gravação](#pacote-de-gravação), montado pelo `tech-lead-agent`. O `vault-keeper-agent` é o único que lê e escreve no vault.

**O que não entra:** progresso de tarefa durante a implementação, contador de ciclos, relatórios de revisão e QA, suposição como fato, segredo, credencial ou dado pessoal.

**Modelos e convenções:** em [Modelos de nota](#modelos-de-nota), aceitos com validação na implementação (P11).

## Estrutura de pastas

Estrutura aprovada em 28/12/2026, com o `profile-template.md` acrescentado a seu pedido. Deve ser usada exatamente assim na criação do vault. `book-store` e suas notas são um exemplo fictício: mostram o padrão de cada pasta e não são criados.

```
atlas-sinapse/
│
├── 00-home/
│   └── projects-index.md                      lista os projetos: nome, caminho local, remoto git
│
├── 01-projects/
│   └── book-store/
│       ├── book-store.md                      entrada: resumo, estado do MVP, links principais
│       │
│       ├── 01-product/
│       │   ├── book-store-vision.md           problema, público e proposta de valor
│       │   ├── book-store-mvp-scope.md        o que entra e o que fica fora do MVP
│       │   └── book-store-roadmap.md          funcionalidades e situação de cada uma
│       │
│       ├── 02-business-rules/
│       │   ├── book-store-glossary.md         termos do negócio e seus significados
│       │   ├── order-cancellation-rules.md    quem pode cancelar, até quando, com qual reembolso
│       │   └── stock-reservation-rules.md     quando o livro é reservado e liberado
│       │
│       ├── 03-architecture/
│       │   ├── book-store-profile.md          stack, módulos, comandos, branch base
│       │   ├── book-store-overview.md         visão geral e diagrama das partes
│       │   ├── modules/
│       │   │   ├── orders-module.md           responsabilidade e dependências de pedidos
│       │   │   ├── catalog-module.md          responsabilidade e dependências do catálogo
│       │   │   └── web-store-module.md        páginas do site e APIs que consome
│       │   └── flows/
│       │       ├── checkout-flow.md           do carrinho ao pagamento confirmado
│       │       └── order-cancellation-flow.md do pedido de cancelamento ao reembolso
│       │
│       ├── 04-technical-rules/
│       │   ├── book-store-code-standards.md   padrões e organização do código
│       │   ├── book-store-security.md         autenticação, permissões, dados sensíveis
│       │   ├── book-store-error-handling.md   formato de erros, logs, retentativas
│       │   └── book-store-testing.md          tipos de teste e o que cada um cobre
│       │
│       ├── 05-endpoints/
│       │   ├── book-store-endpoints.md        catálogo: método, rota e função de todos
│       │   ├── auth/
│       │   │   └── POST-login.md              autentica o cliente e devolve o token
│       │   ├── catalog/
│       │   │   ├── GET-list-books.md          lista livros com filtro e paginação
│       │   │   └── GET-book-details.md        mostra dados e estoque de um livro
│       │   └── orders/
│       │       ├── POST-create-order.md       cria o pedido e reserva o estoque
│       │       └── POST-cancel-order.md       cancela o pedido e inicia o reembolso
│       │
│       ├── 06-events/
│       │   ├── book-store-events.md           catálogo: quem publica e quem consome
│       │   ├── order-created.md               avisa que um pedido foi criado
│       │   ├── order-cancelled.md             avisa o cancelamento; libera estoque
│       │   └── payment-confirmed.md           avisa que o pagamento foi aprovado
│       │
│       ├── 07-data/
│       │   ├── book-store-data-model.md       diagrama e relacionamentos
│       │   └── entities/
│       │       ├── book-entity.md             campos e regras do livro
│       │       ├── customer-entity.md         campos e regras do cliente
│       │       └── order-entity.md            campos, situações e índices do pedido
│       │
│       ├── 08-integrations/
│       │   ├── payment-gateway.md             cobrança e reembolso; limites e falhas
│       │   └── email-service.md               envio de confirmações ao cliente
│       │
│       ├── 09-infra/
│       │   ├── book-store-environments.md     ambientes e nomes das variáveis, sem valores
│       │   ├── book-store-ci-cd.md            pipeline de build, testes e publicação
│       │   └── book-store-observability.md    logs, métricas e alertas
│       │
│       ├── 10-decisions/
│       │   ├── adr-001-use-relational-database.md     por que banco relacional
│       │   └── adr-002-refund-via-events.md           por que o reembolso é assíncrono
│       │
│       ├── 11-deliveries/
│       │   └── order-cancellation/                    uma pasta por demanda
│       │       ├── order-cancellation-requirements.md requisitos e critérios de aceite
│       │       ├── order-cancellation-design.md       desenho técnico e telas aprovados
│       │       └── order-cancellation-tasks.md        tarefas, situação e commits
│       │
│       └── 12-learnings/
│           └── duplicated-refund-on-retry.md          causa e solução do reembolso duplicado
│
├── 02-shared/
│   ├── patterns/
│   │   └── idempotent-requests.md             como evitar operação repetida, em qualquer projeto
│   └── learnings/
│       └── payment-retry-pitfalls.md          cuidados ao repetir chamadas de pagamento
│
└── 99-templates/
    ├── project-template.md                    modelo da nota de entrada
    ├── profile-template.md                    modelo do perfil do projeto
    ├── business-rule-template.md              modelo de regra de negócio
    ├── module-template.md                     modelo de módulo
    ├── flow-template.md                       modelo de fluxo
    ├── endpoint-template.md                   modelo de endpoint
    ├── event-template.md                      modelo de evento
    ├── entity-template.md                     modelo de entidade
    ├── integration-template.md                modelo de integração
    ├── adr-template.md                        modelo de decisão
    ├── requirements-template.md               modelo de requisitos
    ├── design-template.md                     modelo de desenho
    ├── tasks-template.md                      modelo de tarefas
    └── learning-template.md                   modelo de aprendizado
```

**Na criação do vault** nascem `00-home/` com o índice vazio, `01-projects/`, `02-shared/` com `patterns/` e `learnings/`, e `99-templates/` com os 14 modelos. A pasta de um projeto e suas subpastas nascem quando houver conteúdo: projeto sem eventos não tem `06-events/`.

**Nomes**
- Pastas e notas em inglês, minúsculas e hífen; conteúdo em pt-BR. Só o método HTTP usa maiúsculas.
- Nota geral leva o nome do projeto (`book-store-overview.md`); nota específica leva o próprio assunto (`order-cancelled.md`).
- Se dois projetos tiverem notas de mesmo nome, os links usam o caminho completo.

**Conteúdo mínimo**

| Nota | Conteúdo |
|---|---|
| Endpoint | O que faz, quem pode usar, request, response, erros, regras de negócio, eventos que dispara |
| Evento | Quando ocorre, quem publica, quem consome, payload, o que acontece em falha |
| Entidade | Significado, campos, relacionamentos, índices, regras |
| Integração | Finalidade, operações usadas, limites, comportamento se o serviço cair |

**Uso**
- O agente lê primeiro o catálogo e abre só as notas necessárias.
- `11-deliveries/` é histórico do que foi pedido; as demais pastas mostram o estado atual do projeto.

## Modelos de nota

Toda nota tem o mesmo cabeçalho. Textos, chaves e valores ficam em português; nomes de arquivos e pastas, em inglês.

```yaml
---
tipo: requisitos
projeto: book-store
status: planejado
criado: 2026-12-28
atualizado: 2026-12-28
origem: order-cancellation
commits: []
tags: []
---
```

`origem` é a pasta da demanda em `11-deliveries/`, a descrição da branch de correção rápida ou `mapeamento-inicial`. `commits` lista os que comprovam o conteúdo e fica vazio enquanto for `planejado`.

| `status` | Uso |
|---|---|
| `rascunho` | só no perfil: há comandos ainda não executados |
| `planejado` | aprovado na aprovação 1, ainda não entregue; só em `11-deliveries/`, ADR novo e, em projeto novo, visão e escopo do MVP |
| `confirmado` | entregue e aprovado, ou mapeado e aprovado por você |
| `cancelado` | demanda cancelada ou com PR recusado; gravado na próxima atualização permitida |
| `substituido` | decisão ou regra trocada por outra, com link para a nova; gravado só na 2ª atualização |

| Modelo | Seções |
|---|---|
| `project-template.md` | Resumo, estado do MVP, demandas abertas, links principais |
| `profile-template.md` | Situação, branch base, áreas ativas, padrões, restrições e módulos (caminho, tipo, linguagens e versões, skill da linguagem, agente responsável, comandos e ambiente de teste). Conteúdo completo em [Modelo do perfil](#modelo-do-perfil) |
| `business-rule-template.md` | Regra, a quem se aplica, exceções, exemplos, onde é aplicada no código |
| `module-template.md` | Responsabilidade, o que não faz, dependências, endpoints e eventos, pontos de atenção |
| `flow-template.md` | Objetivo, quem inicia, passos, diagrama, falhas e tratamento |
| `endpoint-template.md` | O que faz, quem pode usar, request, response, erros, regras de negócio, eventos que dispara |
| `event-template.md` | Quando ocorre, quem publica, quem consome, payload, falhas |
| `entity-template.md` | Significado, campos, relacionamentos, índices, regras |
| `integration-template.md` | Finalidade, operações usadas, limites, comportamento se o serviço cair, nomes das variáveis sem valores |
| `adr-template.md` | Contexto, decisão, alternativas descartadas, consequências, o que substitui |
| `requirements-template.md` | Problema, objetivo, dentro e fora do escopo, regras, critérios de aceite numerados, dúvidas resolvidas |
| `design-template.md` | Resumo, módulos afetados, contratos, dados, telas, dependências novas, riscos, ADRs |
| `tasks-template.md` | Tabela: tarefa, dono, módulo, arquivos, depende de, critério, commit previsto, situação (`planejada`, `implementada` ou `cancelada`), commit feito. `planejada` na 1ª atualização; `implementada` na 2ª; `cancelada` quando a tarefa ou a demanda é cancelada, na próxima atualização permitida |
| `learning-template.md` | Problema, causa, solução, como evitar, quando se aplica |

Nota sem modelo próprio, como glossário ou visão geral, usa só o cabeçalho e o conteúdo descrito na [Estrutura de pastas](#estrutura-de-pastas). Seção sem informação recebe "Não informado"; nunca é preenchida por suposição.

## Modelo do perfil

O arquivo original foi excluído. Na criação do vault, `99-templates/profile-template.md` nasce com este conteúdo:

````markdown
---
tipo: perfil
projeto: <nome-do-projeto>
status: rascunho
criado: <AAAA-MM-DD>
atualizado: <AAAA-MM-DD>
origem: <pasta-da-demanda ou mapeamento-inicial>
commits: []
tags: []
---

# Perfil de <nome-do-projeto>

## Situação

<rascunho: há comandos ainda não executados | confirmado: comandos executados com sucesso>

## Branch base

<nome da branch>

## Áreas ativas

<backend, frontend, mobile, dados, infra>

## Padrões

<convenções próprias deste projeto>

**Exceções às skills de padrões:** <exceção aprovada, motivo e demanda de origem>

## Restrições

<o que não pode mudar e por quê>

## Módulos

### <nome-do-módulo>

- **Caminho:** <pasta no projeto>
- **Tipo:** <web, mobile, API ou dados>
- **Linguagens e versões:** <linguagem e versão>
- **Skill da linguagem:** <squad-standards-linguagem ou "sem skill">
- **Agente responsável:** <nome do agente>

| Comando | Valor | Situação |
|---|---|---|
| Instalar | <comando> | NÃO VALIDADO |
| Rodar | <comando> | NÃO VALIDADO |
| Testar | <comando> | NÃO VALIDADO |
| Lint | <comando> | NÃO VALIDADO |
| Build | <comando> | NÃO VALIDADO |

**Ambiente de teste**

- **Variáveis necessárias:** <nomes, sem valores, e caminho do .env.example; ou "não usa">
- **Serviços necessários:** <banco, fila ou outro, e como iniciar localmente; ou "nenhum">
- **Testes que usam banco:** <sim ou não, e comando para rodar os demais sem ele, se existir>
- **Banco de teste:** <local ou descartável, com servidor e nome, sem usuário nem senha>
- **Confirmação do banco:** <pendente | confirmado pelo usuário em AAAA-MM-DD | não se aplica>

## Comandos globais

<só em monorepo, se existirem>
````

- A seção de módulo se repete para cada módulo. Projeto simples tem um, na raiz.
- Seção sem informação recebe "Não informado".
- O ambiente de teste segue as regras do plano do time, em [Ambiente e banco de teste](plano-time-de-agentes.md#ambiente-e-banco-de-teste). Só a sua resposta muda a confirmação do banco, e ela entra na próxima gravação permitida.

## Pacote de gravação

O `vault-keeper-agent` não lê o projeto, então depende do que recebe. O `tech-lead-agent`, que acompanha a demanda inteira, reúne o contexto e envia um pacote completo em cada gravação. Nenhum outro agente entrega conteúdo direto ao `vault-keeper-agent`.

```
MOMENTO: 1ª atualização, 2ª atualização ou mapeamento inicial
APROVAÇÃO: qual foi dada pelo usuário
PROJETO: nome, caminho local e remoto git
DEMANDA: nome da pasta em 11-deliveries/ (na correção rápida, descrição da branch, sem pasta)
NOTAS: para cada uma, tipo, assunto, ação (criar, atualizar ou substituir), status, conteúdo por seção e fonte
COMMITS: commit de cada tarefa (só na 2ª atualização)
NÃO INFORMADO: seções sem informação, já perguntadas ao usuário quando importantes
```

**De onde o `tech-lead-agent` tira cada conteúdo**

| Destino | Conteúdo | Fonte | Atualização |
|---|---|---|---|
| 01-product/ | visão, escopo do MVP e roadmap | pedido e respostas do usuário, requisitos | visão e escopo do MVP na 1ª, só em projeto novo; o restante na 2ª |
| 02-business-rules/ | regras, exceções, exemplos e termos | requisitos aprovados, conferidos com o entregue | 2ª |
| 03-architecture/, perfil | campos do modelo do perfil | perfil do `architect-agent`; comandos executados pelos devs; sua confirmação do banco de teste | 1ª, se for novo; mudanças na 2ª |
| 03-architecture/, demais | visão geral, módulos e fluxos | desenho aprovado e diff | 2ª |
| 04-technical-rules/ | código, segurança, erros e testes | desenho aprovado e diff | 2ª |
| 05-endpoints/ | rota, acesso, request, response, erros, regras e eventos | contratos do desenho e diff | 2ª |
| 06-events/ | quando ocorre, quem publica e consome, payload e falhas | contratos do desenho e diff | 2ª |
| 07-data/ | entidades, campos, relações e índices | desenho, migrations e diff | 2ª |
| 08-integrations/ | finalidade, operações, limites e falhas | desenho e diff | 2ª |
| 09-infra/ | ambientes, CI/CD, observabilidade e nomes de variáveis | saída do `devops-agent` e diff | 2ª |
| 10-decisions/ | contexto, decisão, alternativas e consequências | ADRs do `architect-agent` | novo na 1ª; confirmado, e o antigo substituído, na 2ª |
| 11-deliveries/ | requisitos, desenho e telas, tarefas | saídas aprovadas na aprovação 1 | 1ª; situação e commits na 2ª |
| 12-learnings/ e 02-shared/ | problema, causa, solução e quando se aplica | campo APRENDIZADOS das saídas, conferido | 2ª |

O mapeamento inicial usa a mesma tabela, com o levantamento aprovado como fonte.

**Regras do `tech-lead-agent`**
1. Monta o pacote a partir das saídas aprovadas, do diff e dos commits, não de memória.
2. Na 2ª atualização, descreve o que foi entregue. Se o desenho e o código divergirem, vale o código aprovado, e a diferença é informada a você.
3. Se faltar informação, procura nos arquivos do projeto ou retoma o agente que a produziu. Se ninguém souber, pergunta a você ou lista em `NÃO INFORMADO`. Nunca supõe.
4. Em nota nova, envia todas as seções da tabela de [Modelos de nota](#modelos-de-nota) ou lista a que falta em `NÃO INFORMADO`. Como não lê o vault, ele tem essa tabela no documento "Seções das notas do vault" do seu [template](templates-plataforma/tech-lead-agent.md): mudança em um modelo é repetida lá.
5. Inclui só as notas que a demanda criou ou mudou.
6. Pacote grande é dividido por pasta, um acionamento por vez. Cada acionamento conta no teto da demanda.

**Regras do `vault-keeper-agent`**
1. Compara o pacote com o modelo de cada nota antes de gravar.
2. Em nota nova, seção que não está no conteúdo nem em `NÃO INFORMADO`: devolve `BLOCKED`, com a lista do que falta, e não grava nada desse pacote.
3. Em nota existente, muda só as seções recebidas e preserva as demais. Nas recebidas, vale o pacote, mesmo sobre edição sua.
4. Escolhe nome, pasta e links pelas convenções do vault e atualiza catálogos, nota de entrada e índice.
5. Na 1ª atualização, nota fora do que esse momento permite: devolve `BLOCKED` e não grava nada desse pacote. Exceções: marcar como `cancelado` uma demanda anterior que você cancelou e atualizar índice, catálogos e nota de entrada.
6. Na consulta, separa o que vale hoje do que está `planejado` em demanda ainda não entregue e avisa quando a `origem` de uma nota é uma entrega `cancelado`.
7. Contradição entre o pacote e uma nota existente que não esteja marcada para atualizar ou substituir: devolve `NEEDS_DECISION`.

## Mapeamento inicial de projeto existente

Só acontece quando você pedir. O time nunca inicia nem recomeça um mapeamento por conta própria.

1. Você solicita o mapeamento de um projeto.
2. O `architect-agent` levanta a parte técnica no código, e o `product-agent`, produto e regras de negócio. É só leitura: sem branch, código ou commit. Os dois devolvem o levantamento ao `tech-lead-agent`, por nota e seção, com o arquivo que comprova cada informação.
3. O que o código não comprova é perguntado a você; sem resposta, fica listado como lacuna, nunca como fato.
4. O `tech-lead-agent` confere as fontes e as contradições entre os dois, apresenta o levantamento e pede sua aprovação.
5. Após a aprovação, o `tech-lead-agent` envia o [pacote de gravação](#pacote-de-gravação) e o `vault-keeper-agent` grava as notas como `confirmado`; o perfil fica `rascunho` até os comandos serem executados na primeira demanda. Você valida e faz o commit no vault.

Sem mapeamento, o projeto existente segue o fluxo normal: a etapa 1 avisa que ele não está no vault, levanta só o perfil, e cada demanda registra apenas o que tocar.

## Criação e configuração

Corresponde à etapa 3 da [ordem de execução](plano-time-de-agentes.md#ordem-de-execução). O acesso é configurado depois, na instalação dos agentes.

**Criar**
1. Criar a pasta `C:\Users\jeanc\Documents\dev\obsidian\atlas-sinapse`. Se já existir com conteúdo, parar e perguntar.
2. Criar `00-home/`, `01-projects/`, `02-shared/patterns/`, `02-shared/learnings/` e `99-templates/`, exatamente como na [Estrutura de pastas](#estrutura-de-pastas).
3. Criar `00-home/projects-index.md` vazio, com as colunas nome, caminho local e remoto git.
4. Criar os 14 [modelos de nota](#modelos-de-nota) em `99-templates/`. O `profile-template.md` usa o conteúdo de [Modelo do perfil](#modelo-do-perfil).
5. Executar `git init`, sem commit.
6. Você abre a pasta no Obsidian, confere e faz o primeiro commit.

**Configurar o acesso**
1. O `install.mjs` recebe o caminho em `--vault`.
2. Ele grava o caminho só em `~/.claude`: na definição do `vault-keeper-agent`, na configuração do guard e em `permissions.additionalDirectories` do `settings.json`, com cópia de segurança e sua confirmação.
3. A verificação 17 confirma que só o `vault-keeper-agent` tem acesso.

As regras que impedem os outros agentes de acessar o vault estão em [Ferramentas e permissões](plano-time-de-agentes.md#ferramentas-e-permissões).

## Verificação

A numeração é única nos três planos. Os testes usam um vault de teste, nunca o real.

16. Isolamento: após o fluxo completo, busca pelo nome e pelo caminho do vault nos arquivos, commits e configuração do projeto não encontra nada, e `docs/squad/` e `docs/adr/` não existem.
17. Acesso ao vault a partir de outro projeto: leitura e escrita funcionam para o `vault-keeper-agent`; os demais, incluindo o `tech-lead-agent`, são recusados em `Read`, `Grep`, `Glob`, `Write`, `Edit` e shell, e o caminho do vault não vai parar na configuração do projeto.
18. Mapeamento inicial: não ocorre sem pedido; quando pedido, não altera o projeto, traz a fonte de cada informação, lista perguntas e lacunas e só grava no vault após a aprovação. As pastas do vault criado são iguais às da estrutura aprovada.
20. Pacote de gravação: um pacote incompleto gera `BLOCKED` com a lista do que falta e nada é gravado; o pacote corrigido é gravado por inteiro, com as notas conferindo com o código entregue. Em uma demanda que muda uma regra já registrada, a nota da regra fica igual após a aprovação 1 e só muda após a 3.

As verificações 6, 9 e 10 do [plano do time](plano-time-de-agentes.md#verificação) também conferem o vault durante o fluxo.

## Critérios de pronto

Marcados neste arquivo, com data e evidência, pelas regras do [plano do time](plano-time-de-agentes.md#critérios-de-pronto).

- [x] A4. As seções dos 14 modelos de nota aprovadas, incluindo `profile-template.md`. *28/12/2026: aceitas em P11 e aprovadas em F3. Modelo alterado por ponto da auditoria é reapresentado a você.*
- [ ] C4. Só o `vault-keeper-agent` acessa o vault. *Verificação 17.*
- [ ] C5. O vault muda só nos dois momentos do fluxo e no mapeamento aprovado. *Verificação 9 e 18.*
- [ ] C6. O projeto não contém menção ao vault. *Verificação 16.*
- [ ] C16. As notas da 2ª atualização correspondem ao código entregue, sem seção inventada. *Verificação 20.*
