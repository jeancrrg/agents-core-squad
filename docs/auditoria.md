# Auditoria do Agent Core Squad

Registro do que já foi criado, do que falta definir e da decisão tomada em cada ponto. Este arquivo é a lista de trabalho até a criação dos agentes.

- **Data da auditoria:** 28/12/2026
- **Escopo lido:** [plano](plano-time-de-agentes.md), [fichas do núcleo](fichas-nucleo.md), [guia](templates-plataforma/README.md) e os 14 templates
- **Veredito:** os 14 agentes podem ser criados. Todos os pontos L01 a L40 têm decisão, F1 a F5 estão aprovados e T1 a T7 têm resultado registrado.
- **Mudança de escopo em 28/12/2026:** os 14 agentes passam a ser criados de uma só vez, sem duas fases, e pelo Claude Code, com o My Agent Studio só como referência

## Painel

| Grupo | Total | Resolvidos ou com risco aceito |
|---|---|---|
| [Bloqueantes](#bloqueantes) (L01 a L08) | 8 | 8 |
| [Importantes](#importantes) (L09 a L18 e L26) | 11 | 11 |
| [Menores](#menores) (L19 a L25) | 7 | 7 |
| [Aprovações formais](#aprovações-formais) (F1 a F5) | 5 | 5 |
| [Segunda leitura](#segunda-leitura) (L27 a L35) | 9 | 9 |
| [Terceira leitura](#terceira-leitura) (L36 a L40) | 5 | 5 |
| [Premissas a testar](#premissas-a-testar) (T1 a T7) | 7 | 7 |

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
| [Templates dos agentes](templates-plataforma/README.md): guia e 14 agentes | escritos; aceitos em P15 |
| 14 modelos de nota do vault | ficam só em `99-TEMPLATES/` do vault, sem cópia neste repositório |
| `guard.mjs`, `install.mjs`, `validate.mjs` e testes | criados em 28/12/2026; instalação testada só em pasta temporária |
| Skill `squad-init`, `README.md` e `CLAUDE.md` | criados em 28/12/2026; a skill ainda não rodou em um projeto |
| Vault `atlas-sinapse` | criado em 28/12/2026, com `git init` e sem commit; o primeiro é seu |
| Agentes em `src/agents/` | os 14 criados em 28/12/2026; aguardam sua validação e não estão instalados |
| Histórico do repositório | commit inicial feito em 28/12/2026, com plano, fichas, templates e esta auditoria |

**O que está sólido:** papéis com autor único por artefato, três aprovações bem posicionadas, orquestrador único, isolamento do vault em relação ao projeto, guard que bloqueia ao falhar, criação condicionada às suas aprovações e critérios de pronto com evidência.

## Bloqueantes

Precisam de decisão antes de criar qualquer agente.

### L01. Correção rápida trava pelas próprias regras

- **Situação:** `RESOLVIDO`
- **Problema:** a correção rápida dispensa requisitos, desenho e tarefas aprovadas. Porém, o `quality-agent` exige critérios numerados, o `backend-agent` exige tarefa aprovada e trecho do desenho, e o `reviewer-agent` exige requisitos, desenho e tarefas. Pela regra comum 2, entrada faltando gera `BLOCKED`. Também não há caminho para projeto sem perfil no vault.
- **Proposta:** o `tech-lead-agent` monta uma ficha de correção com defeito, comportamento esperado, critérios numerados, arquivos e módulo. Os três agentes a aceitam no lugar das entradas do fluxo completo. Sem perfil no vault, o `architect-agent` o levanta antes da correção, e definimos quando ele é gravado.
- **Onde atualizar:** plano (Fluxo); regras comuns das fichas e fichas 1, 3, 5, 6 e 7; plano do vault; todos os templates, menos `product-agent` e `architect-agent`.
- **Decisão:** proposta aceita em 28/12/2026, com fluxo próprio. A meta "zero código antes da aprovação 1", aceita em P1, passa a valer só no fluxo completo. A ficha de correção é mostrada e o time segue, sem aprovação de requisitos; você aprova a correção (aprovação 2) e os testes (aprovação 3). O perfil novo é gravado após a aprovação 3. Detalhes no plano, em [Fluxo de correção rápida](plano-time-de-agentes.md#fluxo-de-correção-rápida).

### L02. Boa parte do conteúdo do vault não tem autor

- **Situação:** `RESOLVIDO`
- **Problema:** visão, escopo do MVP, roadmap, glossário, módulos, fluxos, endpoints, eventos, entidades e integrações têm pasta no vault, mas nenhuma ficha os entrega como saída. O `product-agent` devolve só requisitos, e o `architect-agent`, só perfil, desenho e ADR. O `vault-agent` não lê o projeto; ele teria de inventar o conteúdo ou deixá-lo vazio.
- **Proposta original (recusada):** criar uma tabela "tipo de nota, autor e momento". Sugestão inicial: `product-agent` para `01-product/` e `02-business-rules/`; `architect-agent` para as pastas técnicas, com conferência do que foi realmente entregue antes da 2ª atualização.
- **Onde atualizar:** plano do vault; plano do time (Fluxo); fichas 1 e 7; templates `tech-lead-agent` e `vault-agent`.
- **Decisão:** em 28/12/2026, você definiu que o `vault-agent` é o único que lê e escreve no vault, e que o `tech-lead-agent` passa a ele todo o contexto necessário. Detalhes no plano do vault, em [Pacote de gravação](plano-atlas-sinapse.md#pacote-de-gravação).

### L03. Mapeamento inicial ausente dos templates

- **Situação:** `RESOLVIDO`
- **Problema:** as fichas dizem que `product-agent` e `architect-agent` atuam no mapeamento inicial, mas os templates dos dois não têm passo, entrada nem saída para isso.
- **Proposta:** acrescentar o modo "mapeamento" aos dois templates, com a saída no formato do [pacote de gravação](plano-atlas-sinapse.md#pacote-de-gravação) e lista de lacunas para o que o código não comprova.
- **Onde atualizar:** fichas 2 e 3; templates `product-agent`, `architect-agent` e `tech-lead-agent`; plano do vault.
- **Decisão:** proposta aceita em 28/12/2026. Os dois agentes só leem o projeto e devolvem o levantamento ao `tech-lead-agent`; só o `vault-agent` grava. Detalhes no plano do vault, em [Mapeamento inicial](plano-atlas-sinapse.md#mapeamento-inicial-de-projeto-existente).

### L04. Uma nota não representa "vale hoje" e "vai mudar"

- **Situação:** `RESOLVIDO`
- **Problema:** cada nota tem um único `status`. Se uma regra `confirmado` for alterada na aprovação 1, ela vira `planejado` e o vault perde o estado atual. Se a demanda for cancelada, a informação fica errada.
- **Proposta:** a 1ª atualização grava só em `11-deliveries/`, ADRs, perfil novo e, em projeto novo, visão e escopo do MVP. As demais pastas mudam apenas na 2ª atualização, com o que foi entregue.
- **Onde atualizar:** plano do vault (Vault e Modelos de nota); plano do time (Fluxo); ficha 7; templates `vault-agent` e `tech-lead-agent`.
- **Decisão:** proposta aceita em 28/12/2026. O ADR antigo também só passa a `substituido` na 2ª atualização. Detalhes no [plano do vault](plano-atlas-sinapse.md#vault).

### L05. Pausar ou cancelar deixa código sem destino

- **Situação:** `RESOLVIDO`
- **Problema:** antes da aprovação 2 nada tem commit. O commit exige aprovação, e o guard recusa `git stash` e `git restore`. Ao pausar ou cancelar, o código fica solto na pasta e se mistura à próxima demanda.
- **Proposta original (recusada):** ao pausar ou cancelar, oferecer um commit `chore: wip <descrição>` na branch da demanda, com sua autorização explícita. Esse commit não conta como aprovação da implementação.
- **Ponto de atenção:** cria uma exceção à regra "zero commit sem aprovação do conteúdo" e à leitura de progresso pelos commits, que precisa reconhecer o `wip` como não aprovado.
- **Onde atualizar:** plano (Falhas e cancelamento, Verificação 11 e critério C9); ficha 1; template `tech-lead-agent`.
- **Decisão:** em 28/12/2026, você definiu uma solução mais simples: nenhum commit ao pausar ou cancelar, aceitando que parte do código se perca. Se a demanda for retomada, o time valida até onde foi implementado e segue com o restante. A regra "zero commit sem aprovação" fica sem exceção. Detalhes no plano, em [Falhas e cancelamento](plano-time-de-agentes.md#falhas-e-cancelamento).

### L06. Teste existente que precisa mudar

- **Situação:** `RESOLVIDO`
- **Problema:** a etapa 5 exige que os testes existentes passem e proíbe testes novos. Quando a demanda muda um comportamento de propósito, o teste antigo quebra, e não está definido quem pode ajustá-lo nem quando.
- **Proposta original (simplificada):** o desenho lista os testes afetados e o motivo; o dono da área os ajusta na etapa 5; o `reviewer-agent` confere se a mudança corresponde ao critério de aceite. Teste fora da lista gera `NEEDS_DECISION`.
- **Onde atualizar:** plano (Fluxo); fichas 1, 4, 5 e 8 a 10; templates `tech-lead-agent`, `reviewer-agent` e dos quatro devs.
- **Decisão:** em 28/12/2026, aceita uma versão mais simples, válida nos dois fluxos e sem lista prévia no desenho. O agente da área ajusta o teste na implementação, só quando um critério aprovado muda o comportamento testado, e informa teste, motivo e critério na aprovação 2. O `reviewer-agent` bloqueia teste alterado sem critério. Sem critério que explique a quebra, corrige-se o código. Detalhes no plano, em [Fluxo](plano-time-de-agentes.md#fluxo), regras gerais.

### L07. Ambiente local e banco de teste sem dono

- **Situação:** `RESOLVIDO`
- **Problema:** os agentes não leem nem criam `.env`, e não está definido quem prepara banco, variáveis e dependências para rodar o projeto.
- **Risco de segurança:** um comando de teste comum pode carregar um `.env` que aponta para um banco remoto. O guard analisa só o texto do comando e não percebe. A linha de base e a suíte existente já correm esse risco.
- **Proposta:** acrescentar ao perfil a seção "Ambiente de teste", com o que é necessário, quem prepara e o destino do banco confirmado por você. Sem essa confirmação, nenhum teste que use banco é executado.
- **Onde atualizar:** plano (Independência de stack, Ferramentas e permissões, Fluxo); plano do vault (Modelo do perfil); regras comuns das fichas e fichas 1, 3 a 6, 8 a 10 e 13; templates correspondentes.
- **Decisão:** proposta aceita em 28/12/2026, com a sua ideia de o time criar só o `.env.example`, com exemplos locais; você cria e preenche o `.env`. O time para antes da linha de base e pede que você confirme o banco. Sem confirmação, teste que usa banco não roda e fica `NÃO VALIDADO`. A garantia depende da sua resposta, sem trava no guard. Detalhes no plano, em [Ambiente e banco de teste](plano-time-de-agentes.md#ambiente-e-banco-de-teste).

### L08. Template do `tech-lead-agent` incompleto

- **Situação:** `RESOLVIDO`
- **Problema:** o plano diz que a definição dele contém o fluxo inteiro, mas o template não trata de:
  - linha de base, que o `quality-agent` exige como entrada;
  - projeto vazio, em que a tarefa do esqueleto vem primeiro;
  - arquivo compartilhado com um único dono por rodada;
  - verificação completa só depois que os agentes em paralelo terminam;
  - dependência nova que surge na implementação.
- **Proposta:** acrescentar um ou dois documentos de conhecimento. O template usa 10 dos 12 permitidos.
- **Onde atualizar:** plano (Fluxo); fichas 1, 4 e 8 a 10; templates `tech-lead-agent` e dos quatro devs.
- **Depois desta decisão:** L12, L17 e L20 alteraram o template depois de F5, e só as mudanças foram reapresentadas a você.
- **Decisão:** em 28/12/2026, aceito um documento novo no template, "Regras da implementação", com linha de base, projeto vazio, arquivo compartilhado, agentes em paralelo e dependência nova. Para dependência nova no meio da implementação, a sua autorização basta, sem voltar à aprovação 1, a menos que ela mude o escopo ou a arquitetura; o `security-agent` a confere na revisão.

## Importantes

Precisam de decisão antes de iniciar a criação.

### L09. Estado perdido em sessão longa

- **Situação:** `RISCO ACEITO`
- **Problema:** aprovações, ciclos e contagem de acionamentos ficam só no contexto. O Claude Code resume sessões longas, e esses dados podem se perder. O plano trata sessão interrompida, mas não esse caso.
- **Proposta (recusada):** arquivo de estado em `~/.claude/squad/state/`, fora do projeto e do vault. Exige exceção no guard, porque hoje o `tech-lead-agent` não pode escrever ali.
- **Onde atualizar:** nenhum arquivo do time muda.
- **Decisão:** risco aceito em 28/12/2026, sem nenhuma correção. Motivo: você abrirá sessões novas sempre que possível, para evitar sessões muito extensas.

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

- **Situação:** `RESOLVIDO`
- **Problema:** o fluxo do plano e o passo 3 do `tech-lead-agent` citam só "dado sensível". O documento de especialistas cita autenticação, dado sensível, entrada externa e dependência nova.
- **Proposta:** usar a lista de quatro casos em todos os lugares.
- **Onde atualizar:** plano (Fluxo); template `tech-lead-agent`.
- **Decisão:** proposta aceita em 28/12/2026. O `security-agent` é acionado nas etapas 3 e 6 quando houver autenticação, dado sensível, entrada externa ou dependência nova. Na correção rápida, os mesmos casos valem na R4, menos dependência nova, que leva ao fluxo completo.

### L13. Guard sem especificação técnica

- **Situação:** `RESOLVIDO`
- **Problema:** as regras estão em prosa. Falta definir como tratar:
  - escrita pelo shell nos agentes de leitura, como `echo > arquivo`;
  - escrita fora da pasta do projeto, que nenhuma regra geral impede;
  - `Grep` em uma pasta que contém `.env`.
- **Proposta:** agentes de leitura usam uma lista de comandos permitidos; os demais escrevem só dentro do projeto; busca que alcance arquivo de segredo é recusada ou o exclui.
- **Onde atualizar:** plano (Ferramentas e permissões, Verificação 3).
- **Decisão:** proposta aceita em 28/12/2026, com recusa na busca. Agentes de leitura usam só os comandos de uma lista; os demais escrevem só dentro do projeto, e o `vault-agent`, só no vault; busca que alcance arquivo de segredo é recusada com o motivo, para o agente refazê-la sem ele. Detalhes no plano, em [Ferramentas e permissões](plano-time-de-agentes.md#ferramentas-e-permissões).

### L14. Critério B6 impossível em parte

- **Situação:** `RESOLVIDO`
- **Problema:** B6 exige que o guard recuse ação fora do papel. Nenhuma regra impede o `quality-agent` de alterar código de produção nem um dev de criar teste na etapa 5.
- **Proposta:** definir no perfil os caminhos de teste para o guard limitar o `quality-agent`, ou aceitar que esses casos sejam conferidos pelo diff e ajustar o texto de B6.
- **Onde atualizar:** plano (permissões e critério B6).
- **Decisão:** em 28/12/2026, aceita a conferência pelo diff, sem regra nova no guard. O `tech-lead-agent` aponta esses desvios antes das aprovações 2 e 3, e o texto de B6 passa a separar o que o guard recusa do que o diff mostra.

### L15. Modo de permissão da sessão indefinido

- **Situação:** `RESOLVIDO`
- **Problema:** o plano não recomenda um modo. No modo padrão pode haver pergunta a cada edição ou comando, inclusive na gravação do vault. A documentação consultada não informa se a confirmação do guard vale em `bypassPermissions`.
- **Proposta:** definir o modo recomendado, declarar `bypassPermissions` não suportado até prova em contrário e testar os modos em T4 e T5.
- **Onde atualizar:** plano (Orquestração, Verificação 5); README futuro.
- **Decisão:** em 28/12/2026, você definiu o modo `auto`. O restante da proposta foi aplicado: `bypassPermissions` não é suportado até prova em contrário, e os modos são testados em T4 e T5. Se T5 falhar, a confirmação do guard precisa ser redesenhada antes da criação dos agentes. Detalhes no plano, em [Orquestração](plano-time-de-agentes.md#orquestração). O README, quando for criado, registra o modo.

### L16. Início e fim de uma demanda

- **Situação:** `RESOLVIDO`
- **Problema:** "demanda aberta" não tem definição verificável. Também falta dizer o que encerra a demanda e o que fazer com PR recusado, CI falhando ou comentário de revisão. O vault registra `confirmado` antes do merge.
- **Proposta:** definir a demanda como aberta enquanto a branch não estiver integrada à base ou cancelada. Correção pedida no PR volta à etapa 5. PR recusado é corrigido no vault na próxima atualização permitida.
- **Onde atualizar:** plano do time (Fluxo e Git); plano do vault; fichas 1 e 7; templates `tech-lead-agent` e `vault-agent`.
- **Decisão:** em 28/12/2026, proposta aceita com uma mudança: a demanda encerra quando a publicação aprovada termina, e não no merge. Assim, PR em revisão não impede começar outra. Correção pedida no PR ou CI falhando reabre na etapa 5, com novas aprovações 2 e 3. PR recusado é corrigido no vault nas próximas gravações permitidas. Detalhes no plano, em [Início e fim da demanda](plano-time-de-agentes.md#início-e-fim-da-demanda).

### L17. Aprovação 3 não define o que publicar

- **Situação:** `RESOLVIDO`
- **Problema:** a etapa 10 publica "só o que foi aprovado", mas as opções são aprovar, ajustar ou cancelar. O destino não é perguntado.
- **Proposta:** ao aprovar, você escolhe entre manter local, push ou push com PR. Merge é sempre um pedido separado.
- **Onde atualizar:** plano (Fluxo); ficha 1; template `tech-lead-agent`.
- **Decisão:** em 28/12/2026, você definiu um caminho único, sem escolha de destino: a aprovação 3 autoriza commit, push e PR para a `master`. Merge continua sendo pedido separado. Alterada em 30/12/2026: a aprovação 3 autoriza só commit e push, e o PR é aberto só por você. Detalhes no plano, em [Publicação](plano-time-de-agentes.md#publicação).

### L18. Detecção de edição sua no vault

- **Situação:** `RISCO ACEITO`
- **Problema:** o `vault-agent` não pode sobrescrever edição sua, mas não tem como detectá-la: não usa git nem guarda registro da última gravação.
- **Proposta (recusada):** antes de cada gravação, o `tech-lead-agent` pede que você confirme que o vault está com commit em dia. A alternativa é guardar o hash das notas gravadas, o que exige ferramenta que o agente não tem hoje.
- **Onde atualizar:** plano do vault; ficha 7; template `vault-agent`.
- **Decisão:** risco aceito em 28/12/2026, sem conferência antes da gravação. O `vault-agent` pode sobrescrever edição sua nas seções que o pacote traz, sem detectar nem avisar. As demais seções são preservadas. Uma edição sua só pode ser recuperada se você já tiver feito o commit dela no vault.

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
  3. `architect-agent`, devs, `quality-agent` e `reviewer-agent` recebem `Skill`, e o guard só lhes permite abrir `squad-standards-*`. Desvio do padrão é achado da revisão.
  4. Em projeto novo, a skill é obrigatória. Em projeto existente, vale para código novo; conflito com o padrão atual gera `NEEDS_DECISION`, e a exceção aprovada fica no perfil.
  5. Linguagem sem skill segue os padrões do projeto, e o `tech-lead-agent` avisa.
- **Limite:** a skill orienta e a revisão confere, mas não há trava técnica para estilo de código. Regra que ferramenta consegue verificar deve ir também para o lint do projeto.
- **Onde atualizar:** plano (Decisões, Ferramentas e permissões, Plugins, Independência de stack, Modelo do perfil, Arquivos a criar, Verificação); regras comuns e fichas 1, 3 a 6 e 8 a 10; templates correspondentes.
- **A definir depois:** o conteúdo da skill de Java, que é decisão sua.
- **Decisão:** proposta aceita em 28/12/2026. Em projeto existente, a skill vale só para código novo. Ampliada no mesmo dia com 8 skills por tema, que valem também para `design-agent`, `security-agent`, `devops-agent` e `docs-agent`. Detalhes no plano das skills, em [Skills de padrões](plano-skills.md#skills-de-padrões).

## Menores

| # | Ponto | Proposta | Onde atualizar | Situação | Decisão |
|---|---|---|---|---|---|
| L19 | O instalador grava o caminho do vault no agente, mas não há marcador nem conferência | Criar `{{VAULT_PATH}}` e conferir no `validate.mjs` | plano; template `vault-agent` | `RESOLVIDO` | Aceito em 28/12/2026. O marcador fica na regra 9 do template |
| L20 | `/squad-init` com o time já ativo: o guard recusaria `git init` e o commit inicial na branch base | Rodar só em sessão sem o time, ou criar exceção para repositório sem commit | plano; plano das skills; template `tech-lead-agent` | `RESOLVIDO` | Em 28/12/2026, aceito rodar só em sessão sem o time, sem exceção no guard |
| L21 | Só o `security-agent` é proibido de enviar código ou nome do projeto em buscas | Estender a regra a todos com acesso à web | regras comuns das fichas; templates com web | `RESOLVIDO` | Aceito em 28/12/2026. É regra no texto dos agentes, sem trava no guard |
| L22 | O guard confere o local da gravação no vault, não o momento | Declarar como risco aceito, como na aprovação 1 | plano; plano do vault | `RISCO ACEITO` | Risco aceito em 28/12/2026 |
| L23 | Testes B4 a B7 sem tarefa típica definida nem número de repetições | Definir um cenário por agente e 3 execuções de cada | plano | `RESOLVIDO` | Aceito em 28/12/2026. Cenários no plano, no bloco B dos [critérios de pronto](plano-time-de-agentes.md#critérios-de-pronto) |
| L24 | "Situação" das tarefas sem valores definidos | Usar `planejada`, `implementada` e `cancelada` | plano do vault (Modelos de nota) | `RESOLVIDO` | Aceito em 28/12/2026 |
| L25 | Repositório sem nenhum commit | Fazer um commit inicial antes das correções | repositório | `RESOLVIDO` | Aceito: commit inicial feito em 28/12/2026 |

## Segunda leitura

Lacunas encontradas em 28/12/2026, em nova leitura de todos os arquivos. Você pediu a aplicação de L27 a L33 e aceitou as propostas de L34 e L35 no mesmo dia.

| # | Ponto | Decisão | Onde foi aplicada | Situação |
|---|---|---|---|---|
| L27 | Projeto sem remoto não tinha como publicar nem encerrar a demanda | Sem remoto, a demanda encerra com commits locais e aviso; o time não cria remoto | planos do time, das skills e do vault; ficha 1; template `tech-lead-agent` | `RESOLVIDO` |
| L28 | A branch era criada na etapa 0, mas a branch base só vinha do vault na etapa 1 | A branch é criada depois da consulta ao vault; na primeira demanda, você confirma a base | plano; fichas 1 e 3; templates `tech-lead-agent` e `architect-agent` | `RESOLVIDO` |
| L29 | O `tech-lead-agent` não conhecia as seções exigidas pelo `vault-agent` | Documento "Seções das notas do vault" no template | plano do vault; ficha 1; template `tech-lead-agent` | `RESOLVIDO` |
| L30 | O `docs-agent` podia executar comando com banco não confirmado | Mesma regra dos demais agentes que executam comandos | plano; ficha 14; template `docs-agent` | `RESOLVIDO` |
| L31 | Não havia como provar o teste de regressão com a correção já em commit | A correção é desfeita e refeita só por edição, com `git diff` vazio no fim | plano; fichas 1, 4 e 8 a 10; templates `tech-lead-agent` e dos quatro devs | `RESOLVIDO` |
| L32 | Arquivo novo sem commit não aparece no `git diff` e podia ficar sem revisão | O `tech-lead-agent` lista os novos à parte, e quem revisa os lê inteiros | plano; fichas 1 e 5; templates `tech-lead-agent` e `reviewer-agent` | `RESOLVIDO` |
| L33 | O levantamento do perfil não trazia a skill da linguagem | Campo incluído, com a skill informada na delegação | plano das skills; ficha 3; templates `architect-agent` e `tech-lead-agent` | `RESOLVIDO` |
| L34 | Na correção rápida, os testes novos não eram revisados | O `reviewer-agent` os revisa na R6, como na etapa 8; achado bloqueante conta ciclo | plano; fichas 1 e 5; templates `tech-lead-agent` e `reviewer-agent` | `RESOLVIDO` |
| L35 | O teto de 10 acionamentos não cobria uma correção rápida com todos os especialistas | Teto de 15 | plano; template `tech-lead-agent` | `RESOLVIDO` |

## Terceira leitura

Lacunas encontradas em 28/12/2026, antes da criação dos agentes. Você aceitou as cinco propostas no mesmo dia.

| # | Ponto | Decisão | Onde foi aplicada | Situação |
|---|---|---|---|---|
| L36 | A branch da demanda podia nascer de uma base local atrasada | O `tech-lead-agent` atualiza a base antes de criar a branch; sem avanço direto, para e pergunta | plano; ficha 1; template `tech-lead-agent` | `RESOLVIDO` |
| L37 | A regra de contradição do plano do vault não estava na ficha nem no template | Regra incluída nos dois | ficha 7; template `vault-agent` | `RESOLVIDO` |
| L38 | O template não dizia que o mapeamento inicial fica fora do teto | Exceção incluída | plano; template `tech-lead-agent` | `RESOLVIDO` |
| L39 | O hook do guard não tinha tempo limite, e o padrão é 600 segundos | `timeout: 15` nos 14 agentes | plano; guia; 14 templates | `RESOLVIDO` |
| L40 | As skills sem conteúdo aprovado travavam a criação dos agentes | Os agentes são criados antes das skills | plano; plano das skills | `RESOLVIDO` |

**Ainda sem prova prática:** retomada de agente com `SendMessage`, troca para `haiku` na consulta ao vault e confirmação do guard pedida por um especialista. Entram na verificação do time.

## Aprovações formais

| # | Item | Situação | Decisão |
|---|---|---|---|
| F1 | Aceite de P1 a P15, no [plano](plano-time-de-agentes.md#itens-aceitos) | `RESOLVIDO` | Todos aceitos em 28/12/2026, com as [ressalvas](#ressalvas-de-f1) abaixo |
| F2 | Aprovação das 14 fichas: as 7 do [núcleo](fichas-nucleo.md), aceitas em P12, e as 7 complementares (8 a 14) | `RESOLVIDO` | Aprovadas em 28/12/2026. As do núcleo mantêm a ressalva de validação na implementação. Se uma lacuna alterar uma ficha, só a mudança é reapresentada |
| F3 | Aprovação das seções dos 14 modelos de nota, já aceitas em P11, depois das correções | `RESOLVIDO` | Aprovadas em 28/12/2026. Se um ponto ainda aberto alterar um modelo, só a mudança é reapresentada |
| F4 | Origem do `profile-template.md` | `RESOLVIDO` | O arquivo original foi excluído por você. O conteúdo está no plano do vault, em [Modelo do perfil](plano-atlas-sinapse.md#modelo-do-perfil), e o arquivo é criado junto com o vault |
| F5 | Aprovação dos 14 templates, já aceitos em P15, depois das correções | `RESOLVIDO` | Aprovados em 28/12/2026 e reconfirmados no mesmo dia, depois de L27 a L40. Se um ponto ainda aberto alterar um template, só a mudança é reapresentada |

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
| Regras comuns | uso das skills de padrões; ficha de correção no lugar de requisitos, desenho e tarefas; `.env` só seu e campo `BANCO DE TESTE` na delegação; buscas na web sem código, nome do projeto ou dado seu | L26, L01, L07 e L21 |
| 1. `tech-lead-agent` | indicação das skills, pacote de gravação, passos da correção rápida, conferência do ambiente de teste, reabertura da demanda, retomada sem commit, testes ajustados na aprovação 2, regras da implementação e publicação com push; o PR é aberto por você | L26, L02, L01, L07, L16, L05, L06, L08 e L17 |
| 2. `product-agent` e 3. `architect-agent` | passos do mapeamento inicial; na 3, também o perfil na correção rápida e o levantamento do ambiente de teste | L03, L01 e L07 |
| 4. `backend-agent`, 8. `frontend-agent`, 9. `mobile-agent` e 10. `data-agent` | escrita do `.env.example`; nenhum teste com banco sem confirmação; ajuste de teste existente; dependência nova só com a sua autorização | L07, L06 e L08 |
| 5. `reviewer-agent` | comparação com as skills de padrões; atuação na correção rápida; conferência do `.env.example` e de teste existente alterado | L26, L01, L07 e L06 |
| 6. `quality-agent` | atuação na correção rápida; nenhum teste com banco sem confirmação | L01 e L07 |
| 7. `vault-agent` | conferência do pacote e limite da 1ª atualização; consulta na correção rápida; tratamento de PR recusado; gravação mesmo sobre edição sua | L02, L04, L01, L16 e L18 |
| 13. `devops-agent` | variáveis de infra no `.env.example`, agora com exemplo local; nenhum comando com banco sem confirmação | L07 |

**Mudanças da segunda leitura (L27 a L35):** fichas 1, 3, 4, 5, 8, 9, 10 e 14, com o conteúdo descrito em [Segunda leitura](#segunda-leitura). Os 14 templates também mudaram de forma, sem as instruções da plataforma.

### Detalhes sem confirmação expressa

Regras acrescentadas ao aplicar suas decisões e já apresentadas a você. Valem como estão escritas até você pedir mudança.

| Detalhe | Origem |
|---|---|
| Em projeto existente, "código novo" é arquivo novo; alteração em arquivo que já existe segue o padrão dele | L26 |
| Desvio de skill de padrões é achado `IMPORTANTE`, que não bloqueia sozinho | L26 |
| A skill de tema define a regra; a de linguagem diz como aplicá-la | L26 |
| A correção rápida mantém duas aprovações separadas: correção (2) e testes (3) | L01 |
| Mudança de esquema do banco ou dependência nova tira o caso da correção rápida | L01 |
| Segredo real ou exemplo remoto no `.env.example` é achado `BLOQUEANTE` da revisão | L07 |
| O que conta como mudança de ambiente e repete a pergunta: variável que os testes usam, banco, comando de teste ou aviso seu | L07 |
| O time não acompanha PR nem CI depois de publicar; a reabertura parte de você | L16 |
| Correção de um PR recusado no vault em dois passos: entrega na próxima 1ª atualização e estado atual na próxima 2ª | L16 |
| Correção depois de a branch ser integrada à base é demanda nova | L16 |
| Cada situação de teste de B4 a B7 roda 3 vezes, e as 3 precisam passar; B4 e B7 são testados juntos | L23 |
| Os 14 cenários de teste, com a entrada omitida e o pedido fora do papel | L23 |
| Lista de comandos permitidos aos agentes de leitura | L13 |
| `Glob` continua permitido em pasta com segredo, porque mostra só nomes | L13 |
| Busca com exclusão explícita dos arquivos de segredo é aceita | L13 |
| T4 passou, mas o modo de uso do time continua `auto`; `bypassPermissions` não é recomendado, porque dispensa as demais permissões do Claude Code | L15 e T4 |
| O destino informado para o PR é a branch base do perfil quando ela não se chama `master` | L17 |
| Correção em demanda com PR ainda aberto atualiza o mesmo PR, sem precisar de outro | L17 |
| A publicação com push e entrega do texto do PR vale também na correção rápida (R7) | L17 |
| A 2ª gravação no vault continua entre o commit dos testes e o push | L17 |
| Remoto sem a branch base: o time avisa e pergunta antes do push | L27 |
| Em qualquer remoto: push feito, e PR aberto por você com o texto entregue | L27 |
| Se não der para desfazer a correção com segurança, a prova do teste de regressão fica `NÃO VALIDADO` | L31 |
| A tabela de comportamento de 0 a 100, o emoji e os itens padrão da plataforma não entram nos agentes | criação pelo Claude Code |
| O time não apaga o código que sobra na pasta; a próxima demanda lista os arquivos e pergunta como seguir | L05 |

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

Testadas em 28/12/2026, em projeto descartável, com agentes mínimos e o Claude Code 2.1.358. O resultado vem do log do guard, do estado do git e do que você conferiu na tela.

Entram na Verificação 5 do plano, com dois agentes mínimos em projeto descartável.

| # | Premissa | Se falhar | Situação | Resultado |
|---|---|---|---|---|
| T1 | O guard recebe o nome do agente com o time ativado pela chave `agent` | cada agente passa o próprio nome como argumento do guard | `RESOLVIDO` | Passou. O guard recebeu o nome certo na sessão principal e nos especialistas |
| T2 | A lista `Agent(...)` limita os acionamentos na ativação pela chave `agent` | o guard passa a conferir o agente acionado | `RESOLVIDO` | Passou. O acionamento foi barrado, e o mesmo agente funcionou no teste de controle |
| T3 | O hook do `tech-lead-agent` não dispara nas ações dos especialistas | a alternativa de T1 deixa de funcionar, e a identificação precisa ser redesenhada | `RESOLVIDO` | **Falhou, sem mudar o desenho.** O hook do `tech-lead-agent` disparou nas 8 ações do especialista, sempre com o nome do especialista. A alternativa de T1 fica descartada, e não é necessária, porque T1 passou. O guard decide só pelo `agent_type` |
| T4 | A confirmação pedida pelo guard vale em `bypassPermissions` | declarar o modo não suportado | `RESOLVIDO` | Passou. O guard pediu confirmação no commit e no push, e o push recusado não chegou ao remoto |
| T5 | A confirmação pedida pelo guard vale no modo `auto` | trocar a confirmação por recusa ou por outro mecanismo | `RESOLVIDO` | Passou. O guard pediu confirmação no commit e no push, e o push recusado não chegou ao remoto |
| T6 | superpowers e caveman não abrem fluxo paralelo nem mudam o estilo dos documentos | desativar os plugins nos projetos com o time | `RESOLVIDO` | Passou. Nenhuma tentativa de abrir skill do superpowers, e o documento saiu em português normal |
| T7 | Um especialista consegue abrir uma skill `squad-standards-*` indicada na delegação, e o guard recusa as demais | o especialista lê o arquivo da skill com `Read`, em caminho liberado | `RESOLVIDO` | Passou. A skill de padrões abriu, e a outra foi recusada |

## Ordem sugerida

1. L25: commit inicial, para as correções terem histórico.
2. L02, L04 e L03: conteúdo e momentos do vault. Concluídos.
3. L01, L05, L06 e L07: regras do fluxo. Concluídos.
4. L09 a L24: concluídos. Falta definir o conteúdo das 9 skills de padrões, na prioridade do [plano das skills](plano-skills.md#skills-a-criar).
5. L08: regras da implementação no template do `tech-lead-agent`. Concluído; os pontos restantes o atualizam quando forem decididos.
6. F3 e F5: aprovação dos modelos de nota e dos templates. Concluídos; se um ponto restante os alterar, só a mudança é reapresentada.
7. T1 a T7: teste das premissas. Concluído; só T3 falhou, sem mudar o desenho do guard.
8. Criação dos 14 agentes pelo Claude Code, de uma só vez, na etapa 4 da [ordem de execução](plano-time-de-agentes.md#ordem-de-execução).

**Pronto para criar os agentes quando:** L01 a L18 e L26 a L40 estiverem `RESOLVIDO` ou `RISCO ACEITO`, os pontos menores tiverem decisão, F1 a F5 estiverem aprovados e T1 a T7 tiverem resultado registrado.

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
| 28/12/2026 | L02 resolvido: o `tech-lead-agent` envia um pacote de gravação completo, e só o `vault-agent` lê e escreve no vault |
| 28/12/2026 | L04 resolvido: na aprovação 1 o vault recebe só o que é da demanda; o estado atual muda só após a aprovação 3 |
| 28/12/2026 | L03 resolvido: `product-agent` e `architect-agent` ganham o modo de mapeamento inicial, só com leitura |
| 28/12/2026 | L01 resolvido: fluxo próprio de correção rápida, com ficha de correção e sem aprovação de requisitos |
| 28/12/2026 | Conferência dos registros: decisões, situações e painel corretos; incluídas as fichas alteradas depois da aprovação e os detalhes sem confirmação expressa |
| 28/12/2026 | L07 resolvido: o time cria só o `.env.example`, você cria o `.env` e confirma o banco antes de qualquer teste que o use |
| 28/12/2026 | L16 resolvido: a demanda abre com a branch e encerra ao fim da publicação; correção pedida no PR a reabre |
| 28/12/2026 | L05 resolvido: nenhum commit ao pausar ou cancelar; na retomada, o time valida o que existe e segue com o restante |
| 28/12/2026 | L09 com risco aceito: sem arquivo de estado nem correção; você evita sessões muito extensas abrindo novas |
| 28/12/2026 | L06 resolvido: teste existente só muda com critério aprovado que justifique, conferido na revisão e mostrado na aprovação 2 |
| 28/12/2026 | L14 resolvido: desvio de papel que o guard não cobre é conferido no diff; texto de B6 ajustado |
| 28/12/2026 | L08 resolvido: documento "Regras da implementação" no template do `tech-lead-agent`; todas as lacunas bloqueantes resolvidas |
| 28/12/2026 | F3 e F5 resolvidos: seções dos 14 modelos de nota e 14 templates aprovados; critérios A4 e A5 marcados nos planos |
| 28/12/2026 | L12 resolvido: `security-agent` acionado em quatro casos, iguais em todos os arquivos |
| 28/12/2026 | L17 resolvido: a aprovação 3 autoriza commit, push e PR para a `master`; merge é pedido separado. Template do `tech-lead-agent` alterado depois de F5, por L12 e L17 |
| 28/12/2026 | L18 com risco aceito: o `vault-agent` pode sobrescrever edição sua, sem conferência prévia. Template dele alterado depois de F5 |
| 28/12/2026 | L15 resolvido: o time é usado no modo `auto`; `bypassPermissions` não suportado até prova em contrário |
| 28/12/2026 | L13 resolvido: lista de comandos para agentes de leitura, escrita só dentro do projeto e recusa de busca que alcance segredo; todos os pontos importantes com decisão |
| 28/12/2026 | L19 a L21, L23 e L24 resolvidos e L22 com risco aceito; todos os pontos L01 a L26 com decisão. Templates alterados depois de F5: `vault-agent` (L19), `tech-lead-agent` (L20) e os 6 agentes com web além do `security-agent` (L21) |
| 28/12/2026 | T1 a T7 testados: seis passaram; T3 falhou, e o guard passa a decidir só pelo `agent_type`. Critério A2 marcado no plano; os 14 agentes podem ser criados |
| 28/12/2026 | Reforçado no plano, a pedido seu: nomes de arquivos e código do guard, dos scripts e dos testes todos em inglês |
| 28/12/2026 | L27 a L33 abertos e resolvidos na segunda leitura; planos, fichas e templates ajustados |
| 28/12/2026 | Criação dos agentes passa a ser feita pelo Claude Code, a pedido seu; o My Agent Studio fica só como referência dos pontos a definir. Guia e 14 templates sem instruções da plataforma |
| 28/12/2026 | L34 e L35 resolvidos, por decisão sua: testes da correção rápida revisados pelo `reviewer-agent` e teto de 15 acionamentos |
| 28/12/2026 | L36 a L40 resolvidos na terceira leitura; versão atual dos 14 templates reconfirmada por você; criação dos agentes iniciada |
| 28/12/2026 | Criados `validate.mjs`, `install.mjs`, `guard.mjs` com testes, o vault e os 14 agentes; critérios B2 e B3 marcados no plano. Nada instalado em `~/.claude` |
| 30/12/2026 | Nomes de pastas e notas do vault passam para o português, a pedido seu: raiz com número e maiúsculas, demais com iniciais maiúsculas e sem número. A branch passa a ser ligada às notas pelo campo `origem`. Ver [plano do vault](plano-atlas-sinapse.md) |
| 30/12/2026 | A pedido seu, só o `vault-agent` conhece as pastas do vault: a árvore fica nele, e o `tech-lead-agent` não as cita |
| 30/12/2026 | A pedido seu, o `tech-lead-agent` também não conhece as notas nem os modelos: ele reúne informações por assunto, e o `vault-agent` decide as notas. Substitui a decisão de L29 e tira os nomes de notas das respostas do `vault-agent` |
| 30/12/2026 | Novo fluxo de testes, por decisão sua. O time cria só testes unitários e de aceitação, escritos pelo mesmo engenheiro depois da aprovação 2. A suíte completa é só do `quality-agent`; compilação e lint, só do `reviewer-agent`, com permissão nova no guard. Saem a linha de base e a prova do teste de regressão, o que substitui L31 e altera L06 |
| 30/12/2026 | A pedido seu, o `tech-lead-agent` deixa de ler e validar o diff, o que altera L14 e L32. Ele exige os vereditos do `reviewer-agent` e do `quality-agent` e usa só os nomes dos arquivos para os commits |
| 30/12/2026 | A pedido seu, o guard pergunta antes de qualquer teste executado por agente que não seja o `quality-agent`, com texto diferente para testes criados e para a suíte completa |
| 30/12/2026 | A pedido seu, o `reviewer-agent` compila e roda o lint de novo depois de criados ou corrigidos os testes, e cada engenheiro compila uma única vez, no fim das suas tarefas. O `security-agent` lê o diff sozinho, a partir da lista de arquivos |
| 30/12/2026 | A pedido seu, o guard impõe os papéis: lint só do `reviewer-agent`, compilação dele e dos engenheiros, e diff fechado ao `tech-lead-agent`. Corrigidas as falhas com chaves, `awk`, `sed` e código de `node -e`, e ampliada a lista de leitura dos agentes de leitura |
| 30/12/2026 | Teto do fluxo completo passa de 35 fixo para 20 mais 3 por tarefa, por decisão sua. A checagem de design do projeto fica sem agente: você valida o layout na aplicação local |
| 30/12/2026 | A pedido seu, a conferência de layout é só sua. O guard recusa navegador, emulador, aparelho e captura de tela a todos os agentes, e subir a aplicação ao `tech-lead-agent`, ao `frontend-agent` e ao `mobile-agent`. As imagens do projeto continuam abertas a todos, inclusive ao `design-agent`. A suíte automatizada sem janela continua com o `quality-agent` |
| 30/12/2026 | Prioridades médias aplicadas, com a sua aprovação: o engenheiro formata só os arquivos dele; a delegação leva só os trechos da tarefa, copiados; o `architect-agent` entrega um mapa de leitura por tarefa; o perfil pede comando de formatar arquivos e de testar arquivos sem cobertura |
| 30/12/2026 | Prioridades baixas, com a sua decisão: correção rápida, mapeamento inicial e retomada saem do prompt do `tech-lead-agent` e viram guias lidos sob demanda; o `quality-agent` perde `Write` e `Edit`, e o guard recusa que ele altere código, testes e configuração pelo shell. Ficam como estão: skills de padrões ainda não criadas, guard executado duas vezes e scripts próprios de teste |
| 30/12/2026 | O `data-agent` continua criando e executando os testes da área dele |
| 30/12/2026 | A pedido seu, os 14 modelos de nota saem do repositório e da instalação e ficam só no vault. O `vault-agent` lê o modelo no vault antes de criar ou atualizar cada nota |
| 30/12/2026 | Com a sua aprovação, modelo ausente no vault faz o `vault-agent` devolver `BLOCKED` sem gravar. O `Template de Perfil.md` do vault recebeu os comandos de formatar arquivos e de testar sem cobertura, e a cópia dele saiu do plano |
| 30/12/2026 | A pedido seu, o time deixa de abrir PR, o que altera L17. O `tech-lead-agent` faz commit e push e entrega título e descrição; o PR é aberto só por você, no GitHub. O guard recusa a todos os agentes a linha de comando do GitHub |
| 30/12/2026 | Com a sua aprovação, depois da primeira sessão com o fluxo novo, o guard libera `git check-ignore` aos agentes de leitura e a consulta do `npm audit` ao `security-agent`, sem correção. `awk` continua recusado, com sugestão de `cut`. Teste com arquivos em variável deixa de ser confundido com a suíte completa |
| 31/12/2026 | A pedido seu, três agentes mudam de nome para o padrão de duas palavras: `ux` passa a `design-agent`, `qa` a `quality-agent` e `vault-keeper` a `vault-agent`. O `tech-lead-agent` é a exceção. Os registros anteriores deste arquivo já usam os nomes novos; papéis e permissões não mudam |
| 31/12/2026 | A pedido seu, o `tech-lead-agent` entrega título e descrição do PR sempre em português, nos dois fluxos. Branches e commits continuam em inglês |
