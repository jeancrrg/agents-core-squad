import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { HOOKS_BLOCK, TEAM, TECHNOLOGY_TERMS } from '../scripts/team.mjs';
import { validateAgent, validateRepository, validateSkill } from '../scripts/validate.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

const agent = (name = 'backend-agent', change = (text) => text) => {
    const spec = TEAM[name];
    const fields = ['model', 'tools', 'effort', 'maxTurns'].filter((key) => spec[key]).map((key) => `${key}: ${spec[key]}`).join('\n');
    const prefix = name === 'tech-lead-agent' ? 'Orquestra' : 'Use somente quando acionado pelo tech-lead-agent. Faz';
    const body = { 'vault-agent': 'Vault em {{VAULT_PATH}}.', 'tech-lead-agent': 'Guias em {{GUIDES_PATH}}.' }[name] ?? 'Corpo.';
    return change(`---\nname: ${name}\ndescription: "${prefix} algo."\n${fields}\n${HOOKS_BLOCK}\n---\n\n${body}\n`);
};

const errors = (name, change) => validateAgent(`${name}.md`, agent(name, change));

describe('validateAgent', () => {
    for (const name of Object.keys(TEAM)) test(`accepts a correct ${name}`, () => assert.deepEqual(errors(name), []));
    const broken = {
        'missing header': (t) => t.replace('---\n', ''),
        'missing tools': (t) => t.replace(/^tools:.*\n/m, ''),
        'extra tool': (t) => t.replace(/^tools: /m, 'tools: Agent, '),
        'missing effort': (t) => t.replace(/^effort:.*\n/m, ''),
        'wrong maxTurns': (t) => t.replace(/^maxTurns:.*$/m, 'maxTurns: 999'),
        'wrong model': (t) => t.replace(/^model:.*$/m, 'model: opus'),
        'unknown field': (t) => t.replace('model:', 'modle: x\nmodel:'),
        'repeated field': (t) => t.replace('model:', 'model: opus\nmodel:'),
        'hook that does not block': (t) => t.replace('          onFailure: block\n', ''),
        'hook without timeout': (t) => t.replace('          timeout: 15\n', ''),
        'narrow matcher': (t) => t.replace('|Bash|', '|'),
        'wrong description': (t) => t.replace('Use somente quando', 'Use quando'),
        'name different from the file': (t) => t.replace('name: backend-agent', 'name: data-agent'),
        'unknown agent mentioned': (t) => `${t}\nChame o billing-agent.`,
        'note template file mentioned': (t) => `${t}\nUse requirements-template.md.`,
        'technology in the text': (t) => `${t}\nUse PostgreSQL.`,
        'vault marker in another agent': (t) => `${t}\n{{VAULT_PATH}}`,
        'guides marker in another agent': (t) => `${t}\n{{GUIDES_PATH}}`,
    };
    for (const [name, change] of Object.entries(broken)) test(`refuses ${name}`, () => assert.notDeepEqual(errors('backend-agent', change), []));
    test('refuses the lead with a model', () => assert.notDeepEqual(errors('tech-lead-agent', (t) => t.replace('tools:', 'model: opus\ntools:')), []));
    test('refuses the lead without the guides marker', () => assert.notDeepEqual(errors('tech-lead-agent', (t) => t.replace('{{GUIDES_PATH}}', 'x')), []));
    test('refuses the vault agent without the marker', () => assert.notDeepEqual(errors('vault-agent', (t) => t.replace('{{VAULT_PATH}}', 'x')), []));
    test('refuses a name outside the team', () => assert.notDeepEqual(validateAgent('billing.md', agent()), []));
});

describe('validateSkill', () => {
    const skill = (name, extra = '') => `---\nname: ${name}\ndescription: Use somente quando indicada na delegação do tech-lead-agent. Java.\n---\n\nRegras.${extra}\n`;
    test('accepts technology in a standards skill', () => assert.deepEqual(validateSkill('squad-standards-java', skill('squad-standards-java')), []));
    test('refuses a vault mention', () => assert.notDeepEqual(validateSkill('squad-standards-java', skill('squad-standards-java', ' Veja o vault.')), []));
    test('refuses a different name', () => assert.notDeepEqual(validateSkill('squad-standards-java', skill('squad-standards-api')), []));
    const starter = (extra) => `---\nname: squad-init\ndescription: Liga o time.\n${extra}---\n\nPassos.\n`;
    test('accepts squad-init started only by the user', () => assert.deepEqual(validateSkill('squad-init', starter('disable-model-invocation: true\n')), []));
    test('refuses squad-init that the model could start', () => assert.notDeepEqual(validateSkill('squad-init', starter('')), []));
    test('refuses a standards skill that the agents cannot open', () => {
        const blocked = skill('squad-standards-java').replace('---\n\n', 'disable-model-invocation: true\n---\n\n');
        assert.notDeepEqual(validateSkill('squad-standards-java', blocked), []);
    });
    test('refuses a skill outside the plan pattern', () => assert.notDeepEqual(validateSkill('other', skill('other')), []));
});

describe('repository', () => {
    test('is valid', () => assert.deepEqual(validateRepository(ROOT), []));

    test('has the header of every template', () => {
        for (const name of Object.keys(TEAM)) {
            const template = readFileSync(`${ROOT}docs/templates-plataforma/${name}.md`, 'utf8').replace(/\r\n/g, '\n');
            const source = readFileSync(`${ROOT}src/agents/${name}.md`, 'utf8').replace(/\r\n/g, '\n');
            assert.ok(source.startsWith(`---\n${/```yaml\n([\s\S]*?)\n```/.exec(template)[1]}\n---\n`), name);
        }
    });

    test('keeps all approved content of every template', () => {
        const flatten = (text) => text.replace(/^#+ /gm, '').replace(/\s+/g, ' ');
        for (const name of Object.keys(TEAM)) {
            const template = readFileSync(`${ROOT}docs/templates-plataforma/${name}.md`, 'utf8').replace(/\r\n/g, '\n');
            const source = flatten(readFileSync(`${ROOT}src/agents/${name}.md`, 'utf8'));
            const approved = [
                ...[...template.matchAll(/^```text\n([\s\S]*?)\n```$/gm)].map((match) => match[1]),
                ...[...template.matchAll(/^````markdown\n([\s\S]*?)\n````$/gm)].map((match) => match[1]),
                ...[...template.matchAll(/^ {3}- (?:Título|Detalhe): `(.*)`$/gm)].map((match) => match[1]),
                ...template.split('**Regras do agente**')[1].split('\n## ')[0].split('\n').filter((line) => /^\d+\. /.test(line)),
                ...template.split('**Entregáveis**')[1].split('**Princípios**')[0].split('\n').filter((line) => line.startsWith('- ')),
                ...template.split('**Exemplos de fala**')[1].split('**Regras')[0].split('\n').filter((line) => line.startsWith('- ')),
            ];
            assert.ok(approved.length > 40, name);
            for (const item of approved) assert.ok(source.includes(flatten(item)), `${name}: ${item.slice(0, 120)}`);
        }
    });

    test('agents do not mention the old vault folders', () => {
        const old = /\b(?:00-home|01-projects|02-shared|99-templates|(?:0[1-9]|1[0-2])-(?:product|business-rules|architecture|technical-rules|endpoints|events|data|integrations|infra|decisions|deliveries|learnings))(?![\w-])|projects-index|pastas 01/;
        for (const folder of ['src/agents', 'docs/templates-plataforma']) {
            for (const file of readdirSync(`${ROOT}${folder}`)) assert.doesNotMatch(readFileSync(`${ROOT}${folder}/${file}`, 'utf8'), old, `${folder}/${file}`);
        }
    });

    test('vault agent lists every folder of the vault', () => {
        const source = readFileSync(`${ROOT}src/agents/vault-agent.md`, 'utf8');
        const folders = ['00-INÍCIO', '01-PROJETOS', '02-COMPARTILHADO', '99-TEMPLATES', 'Aprendizados', 'Arquitetura', 'Dados', 'Decisões', 'Endpoints', 'Entregas',
            'Eventos', 'Infraestrutura', 'Integrações', 'Produto', 'Regras de Negócio', 'Regras Técnicas'];
        for (const folder of folders) assert.ok(source.includes(`── ${folder}/`), folder);
    });

    test('only the vault agent knows the vault folders', () => {
        const folders = /\b(?:00-INÍCIO|01-PROJETOS|02-COMPARTILHADO|99-TEMPLATES)|(?:Aprendizados|Arquitetura|Dados|Decisões|Endpoints|Entregas|Eventos|Infraestrutura|Integrações|Produto|Regras de Negócio|Regras Técnicas)\//;
        for (const folder of ['src/agents', 'docs/templates-plataforma']) {
            for (const name of Object.keys(TEAM).filter((item) => item !== 'vault-agent')) {
                assert.doesNotMatch(readFileSync(`${ROOT}${folder}/${name}.md`, 'utf8'), folders, `${folder}/${name}`);
            }
        }
    });

    test('only the vault agent knows the vault notes', () => {
        for (const folder of ['src/agents', 'docs/templates-plataforma']) {
            for (const name of Object.keys(TEAM).filter((item) => item !== 'vault-agent')) {
                assert.doesNotMatch(readFileSync(`${ROOT}${folder}/${name}.md`, 'utf8'), /\bnotas?\b/i, `${folder}/${name}`);
            }
        }
    });

    test('vault agent has a destination for every information the lead gathers', () => {
        const column = (name, header) => {
            const lines = readFileSync(`${ROOT}src/agents/${name}.md`, 'utf8').replace(/\r\n/g, '\n').split('\n');
            const start = lines.findIndex((line) => line.startsWith(header));
            assert.notEqual(start, -1, name);
            const rows = lines.slice(start + 2);
            return rows.slice(0, rows.findIndex((line) => !line.startsWith('|'))).map((line) => line.split('|')[1].trim());
        };
        const gathered = column('tech-lead-agent', '| Informação | O que reunir |');
        assert.ok(gathered.length > 10);
        assert.deepEqual(column('vault-agent', '| Informação recebida |'), gathered);
    });

    test('only the quality agent owns the full test suite', () => {
        const read = (name) => readFileSync(`${ROOT}src/agents/${name}.md`, 'utf8');
        assert.match(read('quality-agent'), /A suíte completa tem um único dono: você/);
        for (const name of ['backend-agent', 'frontend-agent', 'mobile-agent', 'data-agent']) {
            assert.match(read(name), /Nunca execute a suíte completa: ela é só do quality-agent/, name);
            assert.match(read(name), /## Testes da área/, name);
        }
        for (const name of ['tech-lead-agent', 'devops-agent', 'docs-agent']) assert.match(read(name), /sem executar testes|Não execute testes/, name);
        for (const name of Object.keys(TEAM)) assert.doesNotMatch(read(name), /linha de base|prova do teste de regressão/i, name);
    });

    test('the quality agent has no writing tools', () => {
        const tools = TEAM['quality-agent'].tools.split(', ');
        for (const tool of ['Write', 'Edit', 'NotebookEdit']) assert.ok(!tools.includes(tool), tool);
    });

    test('the lead points to every guide and keeps the rules that cannot depend on them', () => {
        const lead = readFileSync(`${ROOT}src/agents/tech-lead-agent.md`, 'utf8');
        assert.deepEqual([...lead.matchAll(/\{\{GUIDES_PATH\}\}\/([a-z-]+\.md)/g)].map((match) => match[1]).sort(), readdirSync(`${ROOT}src/shared/guides`).sort());
        for (const rule of [/No 3º, pare e apresente/, /Preserve branch e commits/, /Nunca descarte, guarde em stash/, /pare e avise o usuário/, /aprovações 2 e 3/]) assert.match(lead, rule);
        for (const name of Object.keys(TEAM).filter((item) => item !== 'tech-lead-agent')) {
            assert.doesNotMatch(readFileSync(`${ROOT}src/agents/${name}.md`, 'utf8'), /GUIDES_PATH/, name);
        }
    });

    test('guides follow the same limits as the lead', () => {
        const technology = new RegExp(`(?<![\\w-])(${TECHNOLOGY_TERMS.join('|')})(?![\\w-])`, 'i');
        for (const file of readdirSync(`${ROOT}src/shared/guides`)) {
            const text = readFileSync(`${ROOT}src/shared/guides/${file}`, 'utf8');
            assert.doesNotMatch(text, technology, file);
            assert.doesNotMatch(text, /\bnotas?\b|\{\{|00-INÍCIO|01-PROJETOS|02-COMPARTILHADO|99-TEMPLATES/i, file);
            assert.doesNotMatch(text, /git diff|confira o diff/i, file);
            for (const [agent] of text.matchAll(/\b[a-z]+(?:-[a-z]+)*-agent\b/g)) assert.ok(TEAM[agent], `${file}: ${agent}`);
        }
    });

    test('the lead does not validate the diff', () => {
        const lead = readFileSync(`${ROOT}src/agents/tech-lead-agent.md`, 'utf8');
        assert.match(lead, /Não leia nem valide o diff/);
        assert.doesNotMatch(lead, /git diff|confira o diff|conferir o diff|conferido no diff/i);
    });

    test('the lead writes the pull request title and description in Portuguese', () => {
        const read = (path) => readFileSync(`${ROOT}src/${path}`, 'utf8');
        assert.match(read('agents/tech-lead-agent.md'), /título e descrição do PR prontos, os dois em português, mesmo com branch e commits em inglês/);
        assert.match(read('shared/guides/quick-fix.md'), /título e da descrição do PR, os dois em português/);
    });

    test('note templates live only in the vault', () => assert.ok(!existsSync(`${ROOT}src/shared/templates`)));

    test('vault agent reads the vault template before creating or updating a note', () => {
        const source = readFileSync(`${ROOT}src/agents/vault-agent.md`, 'utf8');
        assert.match(source, /Ler em 99-TEMPLATES\/ o modelo de cada nota que será criada ou atualizada/);
        assert.match(source, /99-TEMPLATES\/ +os 14 modelos de nota, como Template de Requisitos\.md/);
    });

    test('vault agent blocks the package when a template is missing in the vault', () => {
        const source = readFileSync(`${ROOT}src/agents/vault-agent.md`, 'utf8');
        assert.match(source, /Se o modelo não estiver lá: devolver BLOCKED, sem gravar nada do pacote/);
    });

    test('has only the 14 agents', () => assert.deepEqual(readdirSync(`${ROOT}src/agents`).sort(), Object.keys(TEAM).map((name) => `${name}.md`).sort()));
});
