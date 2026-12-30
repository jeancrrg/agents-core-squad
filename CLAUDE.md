# Agent Core Squad

Fonte versionada de um time de 14 agentes para o Claude Code. Os arquivos são editados aqui, e `scripts/install.mjs` os copia para `~/.claude`.

## Comandos

- Testes: `node --test`
- Validação: `node scripts/validate.mjs`
- Simular a instalação: `node scripts/install.mjs --vault <pasta> --dry-run`

Rode os testes e a validação antes de dizer que algo está pronto.

## Onde fica cada coisa

- `src/agents/`: os 14 agentes
- `src/skills/`: `squad-init` e as skills `squad-standards-*`
- `src/shared/hooks/guard.mjs`: permissões impostas ao time
- `src/shared/templates/`: modelos de nota do vault
- `src/shared/guides/`: guias que o `tech-lead-agent` abre só quando precisa; o texto deles fica só aqui
- `scripts/team.mjs`: ferramentas, modelo, esforço e turnos de cada agente
- `docs/plano-time-de-agentes.md`: fluxo, permissões e critérios de pronto
- `docs/auditoria.md`: decisões já tomadas; consulte antes de propor mudança

## Regras

- Os arquivos em `src/agents/` são a fonte de verdade. Mudança em um agente é repetida na ficha e no template dele, porque os testes comparam o agente com o template.
- Mudança em modelo de nota é repetida no plano do vault, nas informações que o `tech-lead-agent` reúne ("O que reunir"), em "Da informação à nota" do `vault-keeper-agent` e em `99-TEMPLATES/` do vault.
- Mudança em permissão exige a tabela do plano, o `guard.mjs` e os testes. Escreva primeiro o teste que falha.
- Não acrescente poder, ferramenta ou regra a um agente sem aprovação. Lacuna ou contradição é perguntada ao usuário.
- Agentes não citam linguagem, framework ou produto fixo. Só as skills `squad-standards-*` podem.
- Skills não citam o vault. Nos agentes, o caminho dele aparece só como `{{VAULT_PATH}}`, no `vault-keeper-agent`.
- Não instale em `~/.claude` nem altere o vault sem pedido. Para testar, use `--target` com uma pasta temporária.
- Só o `vault-keeper-agent` conhece pastas, notas e modelos do vault. Os demais tratam só de informações.

## Estilo

- Código sem comentários, com indentação de 4 espaços e sem dependências externas.
- Nomes de arquivos, código e testes em inglês. Documentos, texto dos agentes e mensagens exibidas ao usuário em português claro.

## Git

- Branches `feature/<descricao-em-ingles>` ou `hotfix/<descricao-em-ingles>`.
- Commits `feat: `, `fix: ` ou `chore: `, com descrição em inglês, um por tarefa.
- Commit e push só quando o usuário pedir.
