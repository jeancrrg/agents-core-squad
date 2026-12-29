# Guia de criação no My Agent Studio

Como criar os 14 agentes do Agent Core Squad em [My Agent Studio](https://felipeaguiarcode.github.io/my-agent-studio/) e trazer o resultado para este repositório. O contexto e as decisões estão no [plano do time](../plano-time-de-agentes.md); as skills e o vault têm [plano](../plano-skills.md) [próprio](../plano-atlas-sinapse.md).

**O que a plataforma faz:** gera a documentação de cada agente em Markdown. Ela não executa agentes, não conecta ferramentas e não impõe permissões.

## Agentes a criar

Os 14 são criados de uma só vez. Os grupos servem para montar os dois times da plataforma, que aceita no máximo 8 agentes por time.

| Grupo | Agentes |
|---|---|
| Núcleo | [tech-lead-agent](tech-lead-agent.md), [product-agent](product-agent.md), [architect-agent](architect-agent.md), [backend-agent](backend-agent.md), [reviewer-agent](reviewer-agent.md), [qa-agent](qa-agent.md), [vault-keeper-agent](vault-keeper-agent.md) |
| Complementares | [frontend-agent](frontend-agent.md), [mobile-agent](mobile-agent.md), [data-agent](data-agent.md), [ux-agent](ux-agent.md), [security-agent](security-agent.md), [devops-agent](devops-agent.md), [docs-agent](docs-agent.md) |

Os 14 templates foram aceitos em 28/12/2026 (P15). Ainda podem mudar com as correções da [auditoria](../auditoria.md), que devem ser aplicadas antes da criação.

## O que cada etapa pede

Para exportar, a plataforma exige só nome e objetivo. O time precisa das cinco etapas preenchidas.

| Etapa | Campos | Limites |
|---|---|---|
| 1. Identidade | Nome, descrição curta, cérebro (empresa e modelo) | nome de 2 a 100; descrição 160 |
| 2. Objetivo | Objetivo, Workflow Process, entregáveis, métricas, princípios (missão, essência, filosofia), valores | objetivo 500; 24 blocos, com título 120 e detalhe 400; listas com 10 itens de 200; princípios 300 cada |
| 3. Conhecimento | Documentos em Markdown, duração e tipos de memória, o que lembrar, o que nunca guardar | 12 documentos, com título 80 e conteúdo 4.000; restrição 160 |
| 4. Ferramentas | Ferramentas do catálogo ou próprias, finalidade, liberdade e cuidados | finalidade 200; cuidados só entre as opções prontas |
| 5. Comportamento | Tom, estilo, traços, 9 controles, exemplos de fala, regras | 3 tons; 1 estilo; 6 traços; 10 falas de 200; 40 regras de 240 |
| Exportar | Ferramenta de destino | — |

Todos os templates respeitam esses limites, conferidos por script em 28/12/2026.

## Passo a passo de um agente

1. Abra a plataforma e clique em `Criar novo agente`.
2. Siga o template do agente, da etapa 1 à 5. O salvamento é automático.
3. Em `Exportar`, escolha **Claude Code** e baixe o arquivo.
4. Salve em `src/agents/` deste repositório.
5. Acrescente ao cabeçalho as linhas indicadas no template.
6. Preencha a lista de conferência no fim do template.
7. Clique em `Baixar JSON do agente` e guarde o arquivo como cópia de segurança.

**Atenção:** os agentes ficam só no navegador em que foram criados. Limpar os dados do site apaga tudo. O JSON é a única forma de recuperar ou levar para outro computador.

## O que a plataforma não gera

| Falta no arquivo | Efeito se você não acrescentar |
|---|---|
| `tools` | **o agente herda todas as ferramentas disponíveis**, inclusive escrita e terminal |
| `hooks` | o `guard.mjs` não roda e nenhuma permissão é imposta |
| `effort` e `maxTurns` | valem os padrões do Claude Code, não os do plano |

A coluna "Liberdade" da etapa 4 é só orientação em texto. Quem impõe permissão é o `tools` com o `guard.mjs`. Não use em projeto real um agente exportado sem o complemento.

## Escolhas dos templates

- **Especialista usa `Usa sozinho` ou `Só leitura`, nunca `Pergunta antes`.** Subagente não consegue falar com você e ficaria parado. As confirmações são do `tech-lead-agent` e do guard.
- **Bloco `Aprovação` só no `tech-lead-agent`,** pelo mesmo motivo.
- **`tech-lead-agent` sem modelo,** para usar o da sessão. A etapa 1 fica incompleta na contagem de pontos da plataforma, sem efeito no arquivo.
- **Pontuação ignorada.** A plataforma dá pontos por três ferramentas equipadas; equipar além do necessário contraria o plano.
- **Nome e caminho do vault não aparecem.** O `vault-keeper-agent` traz só o marcador `{{VAULT_PATH}}`, e o instalador grava o caminho real na sua máquina.

## Montar o time

Opcional. Serve para visualizar e documentar o time em `Times de agentes`. Um time aceita no máximo 8 agentes, e o squad tem 14, por isso são dois.

### Time 1: núcleo

- **Nome do time:** `Agent Core Squad`
- **Como o time trabalha:** `Time com gerente`
- **Integrantes:** `tech-lead-agent` e os 6 especialistas do núcleo

**Objetivo do time**

```text
Levar aplicações web, mobile, APIs e seus dados, em qualquer stack, do pedido à entrega, com três aprovações do usuário: definição, implementação e testes com a entrega. Nenhum código antes da primeira, nenhum commit sem aprovação e nenhuma publicação antes da terceira.
```

### Time 2: complementares

- **Nome do time:** `Agent Core Squad Complementar`
- **Como o time trabalha:** `Time com gerente`
- **Integrantes:** `tech-lead-agent` e os 7 especialistas complementares

**Objetivo do time**

```text
Completar o Agent Core Squad com interface web, aplicativo móvel, dados, experiência de uso, segurança, infraestrutura e documentação, sob o mesmo gerente, o mesmo fluxo e as mesmas três aprovações do usuário.
```

Nos dois, sente o `tech-lead-agent`, clique em `Tornar gerente` e preencha o campo de cada integrante com o texto da seção "No time" do template dele.

### Não instale o kit do time

O botão `Baixar kit para Claude Code` gera arquivos que contrariam o plano:

- grava um `CLAUDE.md` com um laço de até 12 iterações, sem as três aprovações;
- coloca os agentes em `.claude/agents/` do projeto, onde prevalecem sobre os globais;
- omite o modelo de cada agente, além dos campos que já faltam no arquivo individual.

Use o arquivo exportado de cada agente.
