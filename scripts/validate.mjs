import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GUIDES, HOOKS_BLOCK, LEAD, NOTE_TEMPLATES, SPECIALIST_PREFIX, TEAM, TECHNOLOGY_TERMS, VAULT_KEEPER } from './team.mjs';

const GUARD_MARKER = '{{GUARD_PATH}}';
const VAULT_MARKER = '{{VAULT_PATH}}';
const GUIDES_MARKER = '{{GUIDES_PATH}}';
const readText = (file) => readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

function parseHeader(text) {
    const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
    if (!match) return null;
    const fields = {};
    const repeated = [];
    let current;
    for (const line of match[1].split('\n')) {
        const field = /^([A-Za-z][\w-]*):(.*)$/.exec(line);
        if (field) {
            [, current] = field;
            if (current in fields) repeated.push(current);
            fields[current] = current === 'hooks' ? line : field[2].trim().replace(/^"(.*)"$/, '$1');
        } else if (current) fields[current] += `\n${line}`;
    }
    return { fields, repeated, body: match[2] };
}

export function validateAgent(fileName, source) {
    const name = fileName.replace(/\.md$/, '');
    const spec = TEAM[name];
    if (!spec) return [`${fileName}: agente fora do time.`];
    const header = parseHeader(source.replace(/\r\n/g, '\n'));
    if (!header) return [`${fileName}: cabeçalho ausente ou inválido.`];
    const errors = [];
    const fail = (message) => errors.push(`${fileName}: ${message}`);
    const { fields, repeated, body } = header;
    const expected = { name, ...spec };

    for (const field of repeated) fail(`campo ${field} repetido.`);
    for (const field of Object.keys(fields)) {
        if (!['name', 'description', 'hooks', ...Object.keys(spec)].includes(field)) fail(`campo ${field} não previsto no cabeçalho.`);
    }
    for (const [field, value] of Object.entries(expected)) {
        if (fields[field] !== value) fail(`${field} deveria ser "${value}", mas está "${fields[field] ?? 'ausente'}".`);
    }
    if (!fields.description) fail('description ausente.');
    else if (name !== LEAD && !fields.description.startsWith(SPECIALIST_PREFIX)) fail(`description deve começar com "${SPECIALIST_PREFIX}".`);
    if (fields.hooks !== HOOKS_BLOCK) fail('hooks diferente do bloco aprovado (matcher, guard, timeout: 15 e onFailure: block).');

    const text = `${fields.description ?? ''}\n${body}`;
    const hasMarker = source.includes(VAULT_MARKER);
    if (hasMarker !== (name === VAULT_KEEPER)) fail(name === VAULT_KEEPER ? `falta o marcador ${VAULT_MARKER}.` : `${VAULT_MARKER} só pode aparecer no ${VAULT_KEEPER}.`);
    if (source.includes(GUIDES_MARKER) !== (name === LEAD)) fail(name === LEAD ? `falta o marcador ${GUIDES_MARKER}.` : `${GUIDES_MARKER} só pode aparecer no ${LEAD}.`);
    for (const mentioned of new Set(text.match(/\b[a-z]+(?:-[a-z]+)*-agent\b/g))) if (!TEAM[mentioned]) fail(`cita agente inexistente: ${mentioned}.`);
    for (const mentioned of new Set(text.match(/\b[a-z-]+-template\.md\b/g))) if (!NOTE_TEMPLATES.includes(mentioned)) fail(`cita modelo inexistente: ${mentioned}.`);
    const technology = new RegExp(`(?<![\\w-])(${TECHNOLOGY_TERMS.join('|')})(?![\\w-])`, 'gi');
    for (const term of new Set(text.match(technology))) fail(`cita tecnologia fixa: ${term}.`);
    return errors;
}

export function validateSkill(folder, source) {
    const header = parseHeader(source.replace(/\r\n/g, '\n'));
    if (!header) return [`${folder}: cabeçalho ausente ou inválido.`];
    const errors = [];
    const { name, description = '' } = header.fields;
    if (name !== folder) errors.push(`${folder}: name diferente da pasta.`);
    if (folder !== 'squad-init' && !/^squad-standards-[a-z0-9-]+$/.test(folder)) errors.push(`${folder}: nome de skill fora do padrão.`);
    if (!description) errors.push(`${folder}: description ausente.`);
    if (folder !== 'squad-init' && !description.startsWith('Use somente quando indicada na delegação do tech-lead-agent')) errors.push(`${folder}: description fora do padrão.`);
    const startsOnlyByUser = header.fields['disable-model-invocation'] === 'true';
    if (folder === 'squad-init' && !startsOnlyByUser) errors.push(`${folder}: falta disable-model-invocation: true.`);
    if (folder !== 'squad-init' && startsOnlyByUser) errors.push(`${folder}: disable-model-invocation impede os agentes de abrir a skill.`);
    if (/\bvault\b|sinapse/i.test(source)) errors.push(`${folder}: skill não pode citar o vault.`);
    return errors;
}

export function validateRepository(root) {
    const errors = [];
    const agentsFolder = join(root, 'src', 'agents');
    const agents = existsSync(agentsFolder) ? readdirSync(agentsFolder) : [];
    for (const file of agents) errors.push(...validateAgent(file, readText(join(agentsFolder, file))));
    for (const name of Object.keys(TEAM)) if (!agents.includes(`${name}.md`)) errors.push(`${name}.md: arquivo ausente em src/agents.`);
    for (const file of NOTE_TEMPLATES) if (!existsSync(join(root, 'src', 'shared', 'templates', file))) errors.push(`${file}: modelo ausente em src/shared/templates.`);
    for (const file of GUIDES) if (!existsSync(join(root, 'src', 'shared', 'guides', file))) errors.push(`${file}: guia ausente em src/shared/guides.`);
    const skillsFolder = join(root, 'src', 'skills');
    for (const folder of existsSync(skillsFolder) ? readdirSync(skillsFolder) : []) {
        const file = join(skillsFolder, folder, 'SKILL.md');
        errors.push(...(existsSync(file) ? validateSkill(folder, readText(file)) : [`${folder}: SKILL.md ausente.`]));
    }
    return errors;
}

export function validateInstalled(target) {
    const errors = [];
    for (const name of Object.keys(TEAM)) {
        const file = join(target, 'agents', 'squad', `${name}.md`);
        if (!existsSync(file)) { errors.push(`${name}.md: agente não instalado.`); continue; }
        const text = readText(file);
        for (const marker of [GUARD_MARKER, VAULT_MARKER, GUIDES_MARKER]) if (text.includes(marker)) errors.push(`${name}.md: sobrou o marcador ${marker}.`);
    }
    for (const file of ['hooks/guard.mjs', 'guard.config.json', ...GUIDES.map((guide) => `guides/${guide}`)]) if (!existsSync(join(target, 'squad', file))) errors.push(`squad/${file}: ausente.`);
    return errors;
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
    const [option, target] = process.argv.slice(2);
    if (option && (option !== '--installed' || !target)) {
        console.error('Uso: node scripts/validate.mjs [--installed <pasta do Claude>]');
        process.exit(2);
    }
    const errors = option ? validateInstalled(target) : validateRepository(fileURLToPath(new URL('..', import.meta.url)));
    for (const error of errors) console.error(`ERRO ${error}`);
    console.log(errors.length ? `${errors.length} problema(s) encontrado(s).` : 'Validação concluída sem problemas.');
    process.exitCode = errors.length ? 1 : 0;
}
