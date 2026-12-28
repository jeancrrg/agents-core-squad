# Auditoria do Agent Core Squad

Registro do que já foi criado, do que falta definir e da decisão tomada em cada ponto. Este arquivo é a lista de trabalho até a criação dos agentes.

- **Data da auditoria:** 28/12/2026
- **Escopo lido:** [plano](plano-time-de-agentes.md), [fichas do núcleo](fichas-nucleo.md), [guia](templates-plataforma/README.md) e os 14 templates
- **Veredito:** ainda não criar os agentes. Há 4 lacunas bloqueantes em aberto.
- **Mudança de escopo em 28/12/2026:** os 14 agentes passam a ser criados de uma só vez, sem duas fases

## Painel

| Grupo | Total | Resolvidos |
|---|---|---|
| [Bloqueantes](#bloqueantes) (L01 a L08) | 8 | 4 |
| [Importantes](#importantes) (L09 a L18 e L26) | 11 | 3 |
| [Menores](#menores) (L19 a L25) | 7 | 1 |
| [Aprovações formais](#aprovações-formais) (F1 a F5) | 5 | 3 |
| [Premissas a testar](#premissas-a-testar) (T1 a T7) | 7 | 0 |

## Como usar este arquivo

1. Você escolhe um ponto e decide: aceita a proposta, muda ou recusa.
2. A decisão é escrita no campo **Decisão** do ponto. "Plano", sem complemento, é o [plano do time](plano-time-de-agentes.md).
3. Os arquivos listados em **Onde atualizar** são corrigidos.
4. O ponto passa a `RESOLVIDO`, e o painel e o [histórico](#histórico) são atualizados.

| Situação | Significado |
|---|---|
| `ABERTO` | aguarda sua decisão |
| `DECIDIDO` | decisão registrada, arquivos ainda não corrigidos |
| `RESOLVIDO` | decisão aplicada em todos os arquivos indicados |
| `RISCO ACEITO` | você decidiu seguir sem tratar; o motivo fica registrado |

As propostas são sugestões da auditoria e só valem com seu aceite.

## O que já foi criado

| Item | Situação |
|---|---|
| [Plano do time](plano-time-de-agentes.md): decisões, fluxo, permissões, ordem de execução, verificação e critérios de pronto | escrito; P1 a P15 aceitos em 28/12/2026, com ressalvas |
| [Plano das skills](plano-skills.md): `squad-init` e 9 skills de padrões | escrito; falta definir o conteúdo das 9 |
| [Plano do vault](plano-atlas-sinapse.md): estrutura, modelos de nota e configuração | escrito, separado do plano do time em 28/12/2026 |
| [Fichas](fichas-nucleo.md) dos 7 agentes do núcleo | escritas; aceitas em P12, com validação na implementação |
| [Fichas](fichas-nucleo.md) dos 7 agentes complementares | escritas e aprovadas em 28/12/2026 (F2) |
| [Templates da plataforma](templates-plataforma/README.md): guia e 14 agentes | escritos; aceitos em P15 |
| 14 modelos de nota do vault | seções no plano do vault, com o conteúdo completo só do `profile-template.md`; nenhum arquivo criado |
| `guard.mjs`, `install.mjs`, `validate.mjs`, testes e skill `squad-init` | não existem; previstos na ordem de execução |
| Vault `atlas-sinapse` | não existe; previsto na ordem de execução |
| Agentes em `src/agents/` | não existem |
| Histórico do repositório | commit inicial feito em 28/12/2026, com plano, fichas, templates e esta auditoria |

**O que está sólido:** papéis com autor único por artefato, três aprovações bem posicionadas, orquestrador único, isolamento do vault em relação ao projeto, guard que bloqueia ao falhar, criação condicionada às suas aprovações e critérios de pronto com evidência.

## Bloqueantes

Precisam de decisão antes de criar qualquer agente.

### L01. Correção rápida trava pelas próprias regras

- **Situação:** `RESOLVIDO`
- **Problema:** a correção rápida dispensa requisitos, desenho e tarefas aprovadas. Porém, o `qa-agent` exige critérios numerados, o `backend-agent` exige tarefa aprovada e trecho do desenho, e o `reviewer-agent` exige requisitos, desenho e tarefas. Pela regra comum 2, entrada faltando gera `BLOCKED`. Também não há caminho para projeto sem perfil no vault.
- **Proposta:** o `tech-lead-agent` monta uma ficha de correção com defeito, comportamento esperado, critérios numerados, arquivos e módulo. Os três agentes a aceitam no lugar das entradas do fluxo completo. Sem perfil no vault, o `architect-agent` o levanta antes da correção, e definimos quando ele é gravado.
- **Onde atualizar:** plano (Fluxo); regras comuns das fichas e fichas 1, 3, 5, 6 e 7; plano do vault; todos os templates, menos `product-agent` e `architect-agent`.
- **Decisão:** proposta aceita em 28/12/2026, com fluxo próprio. A meta "zero código antes da aprovação 1", aceita em P1, passa a valer só no fluxo completo. A ficha de correção é mostrada e o time segue, sem aprovação de requisitos; você aprova a correção (aprovação 2) e os testes (aprovação 3). O perfil novo é gravado após a aprovação 3. Detalhes no plano, em [Fluxo de correção rápida](plano-time-de-agentes.md#fluxo-de-correção-rápida).

### L02. Boa parte do conteúdo do vault não tem autor

- **Situação:** `RESOLVIDO`
- **Problema:** visão, escopo do MVP, roadmap, glossário, módulos, fluxos, endpoints, eventos, entidades e integrações têm pasta no vault, mas nenhuma ficha os entrega como saída. O `product-agent` devolve só requisitos, e o `architect-agent`, só perfil, desenho e ADR. O `vault-keeper-agent` não lê o projeto; ele teria de inventar o conteúdo ou deixá-lo vazio.
- **Proposta original (recusada):** criar uma tabela "tipo de nota, autor e momento". Sugestão inicial: `product-agent` para `01-product/` e `02-business-rules/`; `architect-agent` para as pastas técnicas, com conferência do que foi realmente entregue antes da 2ª atualização.
- **Onde atualizar:** plano do vault; plano do time (Fluxo); fichas 1 e 7; templates `tech-lead-agent` e `vault-keeper-agent`.
- **Decisão:** em 28/12/2026, você definiu que o `vault-keeper-agent` é o único que lê e escreve no vault, e que o `tech-lead-agent` passa a ele todo o contexto necessário. Detalhes no plano do vault, em [Pacote de gravação](plano-atlas-sinapse.md#pacote-de-gravação).

### L03. Mapeamento inicial ausente dos templates

- **Situação:** `RESOLVIDO`
- **Problema:** as fichas dizem que `product-agent` e `architect-agent` atuam no mapeamento inicial, mas os templates dos dois não têm passo, entrada nem saída para isso.
- **Proposta:** acrescentar o modo "mapeamento" aos dois templates, com a saída no formato do [pacote de gravação](plano-atlas-sinapse.md#pacote-de-gravação) e lista de lacunas para o que o código não comprova.
- **Onde atualizar:** fichas 2 e 3; templates `product-agent`, `architect-agent` e `tech-lead-agent`; plano do vault.
- **Decisão:** proposta aceita em 28/12/2026. Os dois agentes só leem o projeto e devolvem o levantamento ao `tech-lead-agent`; só o `vault-keeper-agent` grava. Detalhes no plano do vault, em [Mapeamento inicial](plano-atlas-sinapse.md#mapeamento-inicial-de-projeto-existente).

### L04. Uma nota não representa "vale hoje" e "vai mudar"

- **Situação:** `RESOLVIDO`
- **Problema:** cada nota tem um único `status`. Se uma regra `confirmado` for alterada na aprovação 1, ela vira `planejado` e o vault perde o estado atual. Se a demanda for cancelada, a informação fica errada.
- **Proposta:** a 1ª atualização grava só em `11-deliveries/`, ADRs, perfil novo e, em projeto novo, visão e escopo do MVP. As demais pastas mudam apenas na 2ª atualização, com o que foi entregue.
- **Onde atualizar:** plano do vault (Vault e Modelos de nota); plano do time (Fluxo); ficha 7; templates `vault-keeper-agent` e `tech-lead-agent`.
- **Decisão:** proposta aceita em 28/12/2026. O ADR antigo também só passa a `substituido` na 2ª atualização. Detalhes no [plano do vault](plano-atlas-sinapse.md#vault).

### L05. Pausar ou cancelar deixa código sem destino

- **Situação:** `ABERTO`
- **Problema:** antes da aprovação 2 nada tem commit. O commit exige aprovação, e o guard recusa `git stash` e `git restore`. Ao pausar ou cancelar, o código fica solto na pasta e se mistura à próxima demanda.
- **Proposta:** ao pausar ou cancelar, oferecer um commit `chore: wip <descrição>` na branch da demanda, com sua autorização explícita. Esse commit não conta como aprovação da implementação.
- **Ponto de atenção:** cria uma exceção à regra "zero commit sem aprovação do conteúdo" e à leitura de progresso pelos commits, que precisa reconhecer o `wip` como não aprovado.
- **Onde atualizar:** plano (metas, Falhas e cancelamento, Branches e commits, permissões); ficha 1; template `tech-lead-agent`.
- **Decisão:** _pendente_

### L06. Teste existente que precisa mudar

- **Situação:** `ABERTO`
- **Problema:** a etapa 5 exige que os testes existentes passem e proíbe testes novos. Quando a demanda muda um comportamento de propósito, o teste antigo quebra, e não está definido quem pode ajustá-lo nem quando.
- **Proposta:** o desenho lista os testes afetados e o motivo; o dono da área os ajusta na etapa 5; o `reviewer-agent` confere se a mudança corresponde ao critério de aceite. Teste fora da lista gera `NEEDS_DECISION`.
- **Onde atualizar:** plano (Fluxo); modelo de desenho; fichas 3, 4, 5 e 8 a 10; templates `architect-agent`, `backend-agent`, `reviewer-agent` e dos demais devs.
- **Decisão:** _pendente_

### L07. Ambiente local e banco de teste sem dono

- **Situação:** `ABERTO`
- **Problema:** os agentes não leem nem criam `.env`, e não está definido quem prepara banco, variáveis e dependências para rodar o projeto.
- **Risco de segurança:** um comando de teste comum pode carregar um `.env` que aponta para um banco remoto. O guard analisa só o texto do comando e não percebe. A linha de base e a suíte existente já correm esse risco.
- **Proposta:** acrescentar ao perfil a seção "Ambiente de teste", com o que é necessário, quem prepara e o destino do banco confirmado por você. Sem essa confirmação, nenhum teste que use banco é executado.
- **Onde atualizar:** plano (Independência de stack, Ferramentas e permissões, Fluxo); plano do vault (Modelo do perfil); fichas 1, 3, 4, 6 e 8 a 10; templates correspondentes.
- **Decisão:** _pendente_

### L08. Template do `tech-lead-agent` incompleto

- **Situação:** `ABERTO`
- **Problema:** o plano diz que a definição dele contém o fluxo inteiro, mas o template não trata de:
  - linha de base, que o `qa-agent` exige como entrada;
  - projeto vazio, em que a tarefa do esqueleto vem primeiro;
  - arquivo compartilhado com um único dono por rodada;
  - verificação completa só depois que os agentes em paralelo terminam;
  - dependência nova que surge na implementação.
- **Proposta:** acrescentar um ou dois documentos de conhecimento. O template usa 8 dos 12 permitidos.
- **Onde atualizar:** template `tech-lead-agent`; ficha 1.
- **Depende de:** é melhor fechar por último, porque várias outras decisões entram neste template.
- **Decisão:** _pendente_

## Importantes

Precisam de decisão antes de iniciar a criação.

### L09. Estado perdido em sessão longa

- **Situação:** `ABERTO`
- **Problema:** aprovações, ciclos e contagem de acionamentos ficam só no contexto. O Claude Code resume sessões longas, e esses dados podem se perder. O plano trata sessão interrompida, mas não esse caso.
- **Proposta:** arquivo de estado em `~/.claude/squad/state/`, fora do projeto e do vault. Exige exceção no guard, porque hoje o `tech-lead-agent` não pode escrever ali.
- **Onde atualizar:** plano (pergunta 6, Falhas e cancelamento, permissões); ficha 1; template `tech-lead-agent`.
- **Decisão:** _pendente_

### L10. Agente ausente na fase 1: pular ou parar

- **Situação:** `RESOLVIDO`
- **Problema:** o plano manda pular com aviso as etapas de agentes ainda não criados e parar em interface, mobile e infra. O template manda parar em qualquer caso. Como dependência nova pede `security-agent`, um projeto vazio pararia sempre.
- **Proposta:** na fase 1, pular `security-agent` e `docs-agent` com aviso; parar em interface, mobile e infra.
- **Onde atualizar:** template `tech-lead-agent`; plano (Limites da fase 1), para citar os agentes.
- **Decisão:** superado em 28/12/2026 pela criação única. Os 14 agentes existem desde o início, então não há etapa a pular. A seção "Limites da fase 1" saiu do plano; a regra do template, de parar quando faltar um agente, vale só para falha de instalação.

### L11. Modelagem de dados na fase 1

- **Situação:** `RESOLVIDO`
- **Problema:** o `backend-agent` devolve modelagem ao `data-agent`, que só existe na fase 2. A validação da fase 1 usa uma API com banco.
- **Proposta:** na fase 1, liberar ao `backend-agent` a modelagem definida no desenho aprovado. Índice complexo, consulta pesada e carga continuam gerando `NEEDS_DECISION`.
- **Onde atualizar:** ficha 4; template `backend-agent`; plano (Verificação 7).
- **Decisão:** superado em 28/12/2026 pela criação única. O `data-agent` existe desde o início e fica com a modelagem; o `backend-agent` faz só mudança simples de esquema. Ficha 4, template `backend-agent` e Verificação do plano ajustados.

### L12. Gatilho do `security-agent` em duas versões

- **Situação:** `ABERTO`
- **Problema:** o fluxo do plano e o passo 3 do `tech-lead-agent` citam só "dado sensível". O documento de especialistas cita autenticação, dado sensível, entrada externa e dependência nova.
- **Proposta:** usar a lista de quatro casos em todos os lugares.
- **Onde atualizar:** plano (Fluxo); template `tech-lead-agent`.
- **Decisão:** _pendente_

### L13. Guard sem especificação técnica

- **Situação:** `ABERTO`
- **Problema:** as regras estão em prosa. Falta definir como tratar:
  - escrita pelo shell nos agentes de leitura, como `echo > arquivo`;
  - escrita fora da pasta do projeto, que nenhuma regra geral impede;
  - `Grep` em uma pasta que contém `.env`.
- **Proposta:** agentes de leitura usam uma lista de comandos permitidos; os demais escrevem só dentro do projeto; busca que alcance arquivo de segredo é recusada ou o exclui.
- **Onde atualizar:** plano (Ferramentas e permissões, Verificação 3).
- **Decisão:** _pendente_

### L14. Critério B6 impossível em parte

- **Situação:** `ABERTO`
- **Problema:** B6 exige que o guard recuse ação fora do papel. Nenhuma regra impede o `qa-agent` de alterar código de produção nem um dev de criar teste na etapa 5.
- **Proposta:** definir no perfil os caminhos de teste para o guard limitar o `qa-agent`, ou aceitar que esses casos sejam conferidos pelo diff e ajustar o texto de B6.
- **Onde atualizar:** plano (permissões e critério B6).
- **Decisão:** _pendente_

### L15. Modo de permissão da sessão indefinido

- **Situação:** `ABERTO`
- **Problema:** o plano não recomenda um modo. No modo padrão pode haver pergunta a cada edição ou comando, inclusive na gravação do vault. A documentação consultada não informa se a confirmação do guard vale em `bypassPermissions`.
- **Proposta:** definir o modo recomendado, declarar `bypassPermissions` não suportado até prova em contrário e testar os modos em T4 e T5.
- **Onde atualizar:** plano (Orquestração, Verificação 5); README futuro.
- **Decisão:** _pendente_

### L16. Início e fim de uma demanda

- **Situação:** `ABERTO`
- **Problema:** "demanda aberta" não tem definição verificável. Também falta dizer o que encerra a demanda e o que fazer com PR recusado, CI falhando ou comentário de revisão. O vault registra `confirmado` antes do merge.
- **Proposta:** definir a demanda como aberta enquanto a branch não estiver integrada à base ou cancelada. Correção pedida no PR volta à etapa 5. PR recusado é corrigido no vault na próxima atualização permitida.
- **Onde atualizar:** plano do time (Fluxo e Git); plano do vault; template `tech-lead-agent`.
- **Decisão:** _pendente_

### L17. Aprovação 3 não define o que publicar

- **Situação:** `ABERTO`
- **Problema:** a etapa 10 publica "só o que foi aprovado", mas as opções são aprovar, ajustar ou cancelar. O destino não é perguntado.
- **Proposta:** ao aprovar, você escolhe entre manter local, push ou push com PR. Merge é sempre um pedido separado.
- **Onde atualizar:** plano (Fluxo); ficha 1; template `tech-lead-agent`.
- **Decisão:** _pendente_

### L18. Detecção de edição sua no vault

- **Situação:** `ABERTO`
- **Problema:** o `vault-keeper-agent` não pode sobrescrever edição sua, mas não tem como detectá-la: não usa git nem guarda registro da última gravação.
- **Proposta:** antes de cada gravação, o `tech-lead-agent` pede que você confirme que o vault está com commit em dia. A alternativa é guardar o hash das notas gravadas, o que exige ferramenta que o agente não tem hoje.
- **Onde atualizar:** plano do vault; fichas 1 e 7; templates `tech-lead-agent` e `vault-keeper-agent`.
- **Decisão:** _pendente_

### L26. Padrões por linguagem em skill

- **Situação:** `RESOLVIDO`
- **Origem:** pedido seu em 28/12/2026. Já decidido: haverá uma skill por linguagem, para que dois projetos na mesma linguagem, como Java, sigam os mesmos padrões.
- **Problema:** três regras atuais impedem ou enfraquecem a ideia:
  - nenhum especialista recebe a ferramenta `Skill`;
  - os agentes não podem citar tecnologia fixa, então o `backend-agent` não pode apontar direto para a skill de Java;
  - se só o dev usar a skill, o desenho e a revisão podem seguir outro padrão.
- **Proposta:**
  1. As skills ficam em `src/skills/squad-standards-<linguagem>/`, versionadas aqui e instaladas pelo `install.mjs`. A primeira é `squad-standards-java`.
  2. O perfil informa a linguagem do módulo, e o `tech-lead-agent` indica a skill na delegação. Os agentes continuam sem tecnologia fixa.
  3. `architect-agent`, devs, `qa-agent` e `reviewer-agent` recebem `Skill`, e o guard só lhes permite abrir `squad-standards-*`. Desvio do padrão é achado da revisão.
  4. Em projeto novo, a skill é obrigatória. Em projeto existente, vale para código novo; conflito com o padrão atual gera `NEEDS_DECISION`, e a exceção aprovada fica no perfil.
  5. Linguagem sem skill segue os padrões do projeto, e o `tech-lead-agent` avisa.
- **Limite:** a skill orienta e a revisão confere, mas não há trava técnica para estilo de código. Regra que ferramenta consegue verificar deve ir também para o lint do projeto.
- **Onde atualizar:** plano (Decisões, Ferramentas e permissões, Plugins, Independência de stack, Modelo do perfil, Arquivos a criar, Verificação); regras comuns e fichas 1, 3 a 6 e 8 a 10; templates correspondentes.
- **A definir depois:** o conteúdo da skill de Java, que é decisão sua.
- **Decisão:** proposta aceita em 28/12/2026. Em projeto existente, a skill vale só para código novo. Ampliada no mesmo dia com 8 skills por tema, que valem também para `ux-agent`, `security-agent`, `devops-agent` e `docs-agent`. Detalhes no plano das skills, em [Skills de padrões](plano-skills.md#skills-de-padrões).

## Menores

| # | Ponto | Proposta | Onde atualizar | Situação | Decisão |
|---|---|---|---|---|---|
| L19 | O instalador grava o caminho do vault no agente, mas não há marcador nem conferência | Criar `{{VAULT_PATH}}` e conferir no `validate.mjs` | plano; template `vault-keeper-agent` | `ABERTO` | _pendente_ |
| L20 | `/squad-init` com o time já ativo: o guard recusaria `git init` e o commit inicial na branch base | Rodar só em sessão sem o time, ou criar exceção para repositório sem commit | plano; template `tech-lead-agent` | `ABERTO` | _pendente_ |
| L21 | Só o `security-agent` é proibido de enviar código ou nome do projeto em buscas | Estender a regra a todos com acesso à web | regras comuns das fichas; templates com web | `ABERTO` | _pendente_ |
| L22 | O guard confere o local da gravação no vault, não o momento | Declarar como risco aceito, como na aprovação 1 | plano | `ABERTO` | _pendente_ |
| L23 | Testes B4 a B7 sem tarefa típica definida nem número de repetições | Definir um cenário por agente e 3 execuções de cada | plano | `ABERTO` | _pendente_ |
| L24 | "Situação" das tarefas sem valores definidos | Usar `planejada`, `implementada` e `cancelada` | plano do vault (Modelos de nota) | `ABERTO` | _pendente_ |
| L25 | Repositório sem nenhum commit | Fazer um commit inicial antes das correções | repositório | `RESOLVIDO` | Aceito: commit inicial feito em 28/12/2026 |

## Aprovações formais

| # | Item | Situação | Decisão |
|---|---|---|---|
| F1 | Aceite de P1 a P15, no [plano](plano-time-de-agentes.md#itens-aceitos) | `RESOLVIDO` | Todos aceitos em 28/12/2026, com as [ressalvas](#ressalvas-de-f1) abaixo |
| F2 | Aprovação das 14 fichas: as 7 do [núcleo](fichas-nucleo.md), aceitas em P12, e as 7 complementares (8 a 14) | `RESOLVIDO` | Aprovadas em 28/12/2026. As do núcleo mantêm a ressalva de validação na implementação. Se uma lacuna alterar uma ficha, só a mudança é reapresentada |
| F3 | Aprovação das seções dos 14 modelos de nota, já aceitas em P11, depois das correções | `ABERTO` | _pendente_ |
| F4 | Origem do `profile-template.md` | `RESOLVIDO` | O arquivo original foi excluído por você. O conteúdo está no plano do vault, em [Modelo do perfil](plano-atlas-sinapse.md#modelo-do-perfil), e o arquivo é criado junto com o vault |
| F5 | Aprovação dos 14 templates, já aceitos em P15, depois das correções | `ABERTO` | _pendente_ |

### Ressalvas de F1

| Item | Ressalva |
|---|---|
| P11, P12 e P14 | aceitos, mas você ainda pretende validá-los na implementação |
| P13 | a ideia inicial era só o critério de cada demanda entregue, apresentado pelo `tech-lead-agent` na aprovação 3. Todos os blocos (A a D) serão usados, e cada item é marcado conforme a criação do time avança |

**Decisão junto com F1:** não separar a criação em duas fases. Os 14 agentes são criados de uma só vez.

### Fichas alteradas depois da aprovação

Mudanças feitas por decisões posteriores a F2, apresentadas a você em cada ponto. Você pode pedir ajuste em qualquer uma.

| Ficha | O que mudou | Origem |
|---|---|---|
| Regras comuns | uso das skills de padrões; ficha de correção no lugar de requisitos, desenho e tarefas | L26 e L01 |
| 1. `tech-lead-agent` | indicação das skills, pacote de gravação e passos da correção rápida | L26, L02 e L01 |
| 2. `product-agent` e 3. `architect-agent` | passos do mapeamento inicial; na 3, também o perfil na correção rápida | L03 e L01 |
| 5. `reviewer-agent` | comparação com as skills de padrões; atuação na correção rápida | L26 e L01 |
| 6. `qa-agent` | atuação na correção rápida | L01 |
| 7. `vault-keeper-agent` | conferência do pacote e limite da 1ª atualização; consulta na correção rápida | L02, L04 e L01 |

### Detalhes sem confirmação expressa

Regras acrescentadas ao aplicar suas decisões e já apresentadas a você. Valem como estão escritas até você pedir mudança.

| Detalhe | Origem |
|---|---|
| Em projeto existente, "código novo" é arquivo novo; alteração em arquivo que já existe segue o padrão dele | L26 |
| Desvio de skill de padrões é achado `IMPORTANTE`, que não bloqueia sozinho | L26 |
| A skill de tema define a regra; a de linguagem diz como aplicá-la | L26 |
| A correção rápida mantém duas aprovações separadas: correção (2) e testes (3) | L01 |
| Mudança de esquema do banco ou dependência nova tira o caso da correção rápida | L01 |

## Premissas técnicas

### Conferidas na documentação do Claude Code

Consulta de 28/12/2026. É leitura da documentação, não teste prático.

| Premissa | Resultado |
|---|---|
| `onFailure: "block"` exige a versão 2.1.295 ou mais nova | confirmado; esta máquina tem a 2.1.358 |
| `tools`, `effort`, `maxTurns` e `hooks` no cabeçalho do agente | confirmado |
| `emoji` e `vibe` não atrapalham | confirmado: campo desconhecido é ignorado sem erro. Por isso, um campo digitado errado também passa sem aviso, e o `validate.mjs` precisa recusá-lo |
| Subagente não usa `AskUserQuestion` | confirmado |
| Agente do projeto prevalece sobre o global de mesmo nome | confirmado |

### Premissas a testar

Entram na Verificação 5 do plano, com dois agentes mínimos em projeto descartável.

| # | Premissa | Se falhar | Situação | Resultado |
|---|---|---|---|---|
| T1 | O guard recebe o nome do agente com o time ativado pela chave `agent` | cada agente passa o próprio nome como argumento do guard | `ABERTO` | _pendente_ |
| T2 | A lista `Agent(...)` limita os acionamentos na ativação pela chave `agent` | o guard passa a conferir o agente acionado | `ABERTO` | _pendente_ |
| T3 | O hook do `tech-lead-agent` não dispara nas ações dos especialistas | a alternativa de T1 deixa de funcionar, e a identificação precisa ser redesenhada | `ABERTO` | _pendente_ |
| T4 | A confirmação pedida pelo guard vale em `bypassPermissions` | declarar o modo não suportado | `ABERTO` | _pendente_ |
| T5 | A confirmação pedida pelo guard vale no modo `auto` | trocar a confirmação por recusa ou por outro mecanismo | `ABERTO` | _pendente_ |
| T6 | superpowers e caveman não abrem fluxo paralelo nem mudam o estilo dos documentos | desativar os plugins nos projetos com o time | `ABERTO` | _pendente_ |
| T7 | Um especialista consegue abrir uma skill `squad-standards-*` indicada na delegação, e o guard recusa as demais | o especialista lê o arquivo da skill com `Read`, em caminho liberado | `ABERTO` | _pendente_ |

## Ordem sugerida

1. L25: commit inicial, para as correções terem histórico.
2. L02, L04 e L03: conteúdo e momentos do vault. Concluídos.
3. L05, L06 e L07: regras do fluxo. L01 concluído.
4. L09 a L18 e os pontos menores restantes. Definir o conteúdo das 9 skills de padrões, na prioridade do [plano das skills](plano-skills.md#skills-a-criar).
5. L08: fechar o template do `tech-lead-agent` com todas as decisões.
6. Concluir F3 e F5, com as decisões anteriores já aplicadas às fichas, modelos e templates.
7. T1 a T7: teste das premissas. O resultado ainda pode mudar o desenho do guard.
8. Criação dos 14 agentes na plataforma, de uma só vez.

**Pronto para criar os agentes quando:** L01 a L18 e L26 estiverem `RESOLVIDO` ou `RISCO ACEITO`, os pontos menores tiverem decisão, F1 a F5 estiverem aprovados e T1 a T7 tiverem resultado registrado.

## Histórico

| Data | Mudança |
|---|---|
| 28/12/2026 | Auditoria criada, com 25 lacunas, 5 aprovações formais e 6 premissas a testar |
| 28/12/2026 | L25 resolvido: commit inicial do repositório |
| 28/12/2026 | F1 resolvido: P1 a P15 aceitos, com ressalvas em P11 a P14; critério A1 marcado no plano |
| 28/12/2026 | Criação em duas fases substituída por criação única dos 14 agentes; L10 e L11 superados; F2 e F5 passam a cobrir os 14 |
| 28/12/2026 | Fichas dos 7 agentes complementares escritas em `fichas-nucleo.md`; F2 aguarda validação |
| 28/12/2026 | F2 resolvido: 14 fichas aprovadas; templates de `frontend`, `mobile`, `data`, `ux`, `security` e `devops` alinhados às fichas; critério A3 marcado no plano |
| 28/12/2026 | F4 resolvido: conteúdo do `profile-template.md` incluído no plano, para criação junto com o vault |
| 28/12/2026 | L26 e T7 abertos: padrões por linguagem em skill, a pedido seu |
| 28/12/2026 | L26 resolvido: padrões por linguagem em skill, só em código novo nos projetos existentes; plano, fichas e templates ajustados |
| 28/12/2026 | Registradas 8 skills de padrões por tema, além da de Java; plano separado em três arquivos: time, skills e vault |
| 28/12/2026 | L02 resolvido: o `tech-lead-agent` envia um pacote de gravação completo, e só o `vault-keeper-agent` lê e escreve no vault |
| 28/12/2026 | L04 resolvido: na aprovação 1 o vault recebe só o que é da demanda; o estado atual muda só após a aprovação 3 |
| 28/12/2026 | L03 resolvido: `product-agent` e `architect-agent` ganham o modo de mapeamento inicial, só com leitura |
| 28/12/2026 | L01 resolvido: fluxo próprio de correção rápida, com ficha de correção e sem aprovação de requisitos |
| 28/12/2026 | Conferência dos registros: decisões, situações e painel corretos; incluídas as fichas alteradas depois da aprovação e os detalhes sem confirmação expressa |
