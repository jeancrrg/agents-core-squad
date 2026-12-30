import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { validateRepository } from './validate.mjs';

const MINIMUM_VERSION = [2, 1, 295];
const MANIFEST = 'squad/manifest.json';
const hash = (content) => createHash('sha256').update(content).digest('hex');
const toJson = (value) => `${JSON.stringify(value, null, 2)}\n`;
const slashes = (path) => path.replace(/\\/g, '/');

export function isSupportedVersion(text) {
    const match = /(\d+)\.(\d+)\.(\d+)/.exec(text ?? '');
    if (!match) return false;
    const version = match.slice(1).map(Number);
    const index = version.findIndex((part, position) => part !== MINIMUM_VERSION[position]);
    return index === -1 || version[index] > MINIMUM_VERSION[index];
}

function listFiles(folder, prefix = '') {
    if (!existsSync(folder)) return [];
    return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
        const path = prefix ? `${prefix}/${entry.name}` : entry.name;
        return entry.isDirectory() ? listFiles(join(folder, entry.name), path) : [path];
    });
}

function buildFiles(root, target, vault) {
    const files = new Map();
    const source = (...parts) => readFileSync(join(root, 'src', ...parts), 'utf8');
    const guard = slashes(join(target, 'squad', 'hooks', 'guard.mjs'));
    const guides = slashes(join(target, 'squad', 'guides'));
    for (const file of listFiles(join(root, 'src', 'agents'))) {
        files.set(`agents/squad/${file}`, source('agents', file).replaceAll('{{GUARD_PATH}}', () => guard).replaceAll('{{VAULT_PATH}}', () => vault).replaceAll('{{GUIDES_PATH}}', () => guides));
    }
    for (const file of listFiles(join(root, 'src', 'skills'))) files.set(`skills/${file}`, source('skills', file));
    for (const file of listFiles(join(root, 'src', 'shared', 'templates'))) files.set(`squad/templates/${file}`, source('shared', 'templates', file));
    for (const file of listFiles(join(root, 'src', 'shared', 'guides'))) files.set(`squad/guides/${file}`, source('shared', 'guides', file));
    files.set('squad/hooks/guard.mjs', source('shared', 'hooks', 'guard.mjs'));
    files.set('squad/guard.config.json', toJson({ vaultPath: vault }));
    return files;
}

function readManifest(target) {
    const file = join(target, MANIFEST);
    return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { files: {}, settings: null };
}
function readSettings(target) {
    const file = join(target, 'settings.json');
    if (!existsSync(file)) return { file, text: null, value: {} };
    const text = readFileSync(file, 'utf8');
    try {
        const value = JSON.parse(text.replace(/^\uFEFF/, ''));
        if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error('not an object');
        return { file, text, value };
    } catch {
        throw new Error(`O arquivo ${file} não é um JSON válido. Nada foi alterado.`);
    }
}
const samePath = (a, b) => (process.platform === 'win32' ? slashes(a).toLowerCase() === slashes(b).toLowerCase() : a === b);

function saveSettings(settings, value) {
    if (settings.text !== null) writeFileSync(`${settings.file}.squad-backup-${new Date().toISOString().replace(/[:.]/g, '-')}`, settings.text);
    writeFileSync(settings.file, toJson(value));
}

export async function install({ root, target, vault, claudeVersion, dryRun = false, confirm, log }) {
    if (!vault) throw new Error('Informe o caminho do vault em --vault.');
    if (!existsSync(vault) || !statSync(vault).isDirectory()) throw new Error(`A pasta do vault não existe: ${vault}`);
    if (!isSupportedVersion(claudeVersion)) throw new Error(`O time exige o Claude Code ${MINIMUM_VERSION.join('.')} ou mais novo. Versão encontrada: ${claudeVersion || 'nenhuma'}.`);
    const problems = validateRepository(root);
    if (problems.length) throw new Error(`O repositório tem problemas:\n${problems.join('\n')}`);

    const files = buildFiles(root, target, vault);
    const manifest = readManifest(target);
    const settings = readSettings(target);
    const write = [];
    const kept = [];
    for (const [path, content] of files) {
        const file = join(target, path);
        if (!existsSync(file)) { write.push(path); continue; }
        const current = readFileSync(file, 'utf8');
        if (manifest.files[path] !== hash(current)) kept.push(path);
        else if (current !== content) write.push(path);
    }
    const obsolete = Object.keys(manifest.files).filter((path) => !files.has(path) && existsSync(join(target, path)) && hash(readFileSync(join(target, path), 'utf8')) === manifest.files[path]);
    const directories = settings.value.permissions?.additionalDirectories ?? [];
    const addsVault = !directories.some((directory) => samePath(directory, vault));

    for (const path of write) log(`gravar   ${path}`);
    for (const path of obsolete) log(`remover  ${path}`);
    for (const path of kept) log(`MANTIDO  ${path}: foi editado por você ou não foi instalado pelo time`);
    if (addsVault) log(`${settings.file}: acrescentar em permissions.additionalDirectories:\n  + ${vault}`);
    if (dryRun) return { status: 'dry-run', write, kept };
    if (!write.length && !obsolete.length && !addsVault) { log('Nada a alterar.'); return { status: 'unchanged', write, kept }; }
    if (!(await confirm('Aplicar estas mudanças?'))) { log('Instalação cancelada. Nada foi alterado.'); return { status: 'cancelled', write, kept }; }

    const installed = { files: {}, settings: manifest.settings };
    for (const path of kept) if (manifest.files[path]) installed.files[path] = manifest.files[path];
    for (const [path, content] of files) if (!kept.includes(path)) installed.files[path] = hash(content);
    for (const path of write) {
        mkdirSync(dirname(join(target, path)), { recursive: true });
        writeFileSync(join(target, path), files.get(path));
    }
    for (const path of obsolete) rmSync(join(target, path));
    if (addsVault) {
        const { permissions } = settings.value;
        saveSettings(settings, { ...settings.value, permissions: { ...permissions, additionalDirectories: [...directories, vault] } });
        installed.settings = { directory: vault, createdPermissions: !permissions, createdList: !permissions?.additionalDirectories };
    }
    writeFileSync(join(target, MANIFEST), toJson(installed));
    return { status: 'installed', write, kept };
}

export async function uninstall({ target, dryRun = false, confirm, log }) {
    if (!existsSync(join(target, MANIFEST))) { log('O time não está instalado nesta pasta.'); return { status: 'not-installed' }; }
    const manifest = readManifest(target);
    const settings = readSettings(target);
    const remove = [];
    for (const [path, expected] of Object.entries(manifest.files)) {
        const file = join(target, path);
        if (!existsSync(file)) continue;
        if (hash(readFileSync(file, 'utf8')) === expected) { remove.push(path); log(`remover  ${path}`); } else log(`MANTIDO  ${path}: foi editado por você`);
    }
    const directories = settings.value.permissions?.additionalDirectories ?? [];
    const removesVault = manifest.settings && directories.some((directory) => samePath(directory, manifest.settings.directory));
    if (removesVault) log(`${settings.file}: remover de permissions.additionalDirectories:\n  - ${manifest.settings.directory}`);
    if (dryRun) return { status: 'dry-run', remove };
    if (!(await confirm('Remover o time?'))) { log('Remoção cancelada. Nada foi alterado.'); return { status: 'cancelled' }; }

    if (removesVault) {
        const permissions = { ...settings.value.permissions, additionalDirectories: directories.filter((directory) => !samePath(directory, manifest.settings.directory)) };
        if (manifest.settings.createdList && !permissions.additionalDirectories.length) delete permissions.additionalDirectories;
        const value = { ...settings.value, permissions };
        if (manifest.settings.createdPermissions && !Object.keys(permissions).length) delete value.permissions;
        saveSettings(settings, value);
    }
    for (const path of [...remove, MANIFEST]) {
        rmSync(join(target, path));
        for (let folder = dirname(path); folder !== '.'; folder = dirname(folder)) {
            if (['agents', 'skills'].includes(folder) || readdirSync(join(target, folder)).length) break;
            rmdirSync(join(target, folder));
        }
    }
    return { status: 'uninstalled', remove };
}

async function ask(question) {
    const terminal = createInterface({ input: process.stdin, output: process.stdout });
    try {
        const closed = new Promise((done) => { terminal.once('close', () => done('')); });
        return /^s(im)?$/i.test((await Promise.race([terminal.question(`${question} (s/N) `), closed])).trim());
    } finally { terminal.close(); }
}

async function main() {
    const { values } = parseArgs({ options: { vault: { type: 'string' }, target: { type: 'string' }, 'dry-run': { type: 'boolean' }, uninstall: { type: 'boolean' } } });
    const options = {
        root: fileURLToPath(new URL('..', import.meta.url)),
        target: resolve(values.target ?? join(homedir(), '.claude')),
        vault: values.vault && resolve(values.vault),
        dryRun: values['dry-run'],
        confirm: ask,
        log: console.log,
    };
    if (!values.uninstall) {
        try { options.claudeVersion = execSync('claude --version', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { options.claudeVersion = ''; }
    }
    const { status } = await (values.uninstall ? uninstall : install)(options);
    if (status === 'cancelled') process.exitCode = 1;
    else console.log(`Situação: ${{ installed: 'instalado', unchanged: 'sem mudança', uninstalled: 'removido', 'dry-run': 'simulação, nada foi alterado', 'not-installed': 'não instalado' }[status]}.`);
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
    main().catch((error) => { console.error(`ERRO ${error.message}`); process.exitCode = 1; });
}
