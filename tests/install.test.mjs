import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { install, isSupportedVersion, uninstall } from '../scripts/install.mjs';
import { validateInstalled } from '../scripts/validate.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
let base, target, vault, messages, options;

beforeEach(() => {
    base = mkdtempSync(join(tmpdir(), 'squad-install-'));
    target = join(base, 'claude');
    vault = join(base, 'notes', 'test-vault');
    mkdirSync(vault, { recursive: true });
    messages = [];
    options = { root: ROOT, target, vault, claudeVersion: '2.1.358', confirm: async () => true, log: (text) => messages.push(text) };
});

afterEach(() => rmSync(base, { recursive: true, force: true }));

const read = (...parts) => readFileSync(join(target, ...parts), 'utf8');
const settings = () => JSON.parse(read('settings.json'));

function snapshot(folder = target) {
    if (!existsSync(folder)) return {};
    return Object.fromEntries(readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath ?? entry.path, entry.name)).sort().map((file) => [file.slice(folder.length + 1), readFileSync(file, 'utf8')]));
}

test('compares the Claude Code version', () => {
    assert.deepEqual(['2.1.295', '2.1.358 (Claude Code)', '2.2.0', '3.0.0'].map(isSupportedVersion), [true, true, true, true]);
    assert.deepEqual(['2.1.294', '2.0.999', '1.9.9', '', null].map(isSupportedVersion), [false, false, false, false, false]);
});

test('installs the 14 agents with real paths, the guard and the vault access', async () => {
    assert.equal((await install(options)).status, 'installed');
    assert.equal(readdirSync(join(target, 'agents', 'squad')).length, 14);
    assert.deepEqual(validateInstalled(target), []);
    assert.match(read('skills', 'squad-init', 'SKILL.md'), /^---\r?\nname: squad-init\r?\n/);
    assert.ok(read('agents', 'squad', 'vault-agent.md').includes(vault));
    assert.ok(!read('agents', 'squad', 'tech-lead-agent.md').includes(vault));
    const guides = [...read('agents', 'squad', 'tech-lead-agent.md').matchAll(/`([^`]*\/squad\/guides\/[a-z-]+\.md)`/g)].map((match) => match[1]);
    assert.equal(guides.length, 3);
    for (const guide of guides) assert.ok(existsSync(guide), guide);
    assert.deepEqual(JSON.parse(read('squad', 'guard.config.json')), { vaultPath: vault });
    assert.deepEqual(settings(), { permissions: { additionalDirectories: [vault] } });
});

test('the installed guard answers from the path written in the agent', async () => {
    await install(options);
    const guard = JSON.parse(/args: (\[.*\])/.exec(read('agents', 'squad', 'backend-agent.md'))[1])[0];
    const input = JSON.stringify({ agent_type: 'backend-agent', tool_name: 'Bash', tool_input: { command: 'git push' }, cwd: base });
    assert.match(spawnSync(process.execPath, [guard], { input, encoding: 'utf8' }).stdout, /"deny"/);
});

test('reinstalling without changes keeps every file equal and asks nothing', async () => {
    await install(options);
    const before = snapshot();
    let asked = 0;
    await install({ ...options, confirm: async () => { asked += 1; return true; } });
    assert.deepEqual(snapshot(), before);
    assert.equal(asked, 0);
});

test('installs no note template and removes the ones from an older version', async () => {
    await install(options);
    assert.ok(!existsSync(join(target, 'squad', 'templates')));
    const manifest = JSON.parse(read('squad', 'manifest.json'));
    manifest.files['squad/templates/old-template.md'] = createHash('sha256').update('old').digest('hex');
    writeFileSync(join(target, 'squad', 'manifest.json'), JSON.stringify(manifest));
    mkdirSync(join(target, 'squad', 'templates'));
    writeFileSync(join(target, 'squad', 'templates', 'old-template.md'), 'old');
    assert.equal((await install(options)).status, 'installed');
    assert.ok(!existsSync(join(target, 'squad', 'templates')));
});

test('keeps a file edited by the user, on reinstall and on uninstall', async () => {
    await install(options);
    const file = join(target, 'agents', 'squad', 'quality-agent.md');
    writeFileSync(file, 'edited');
    const result = await install(options);
    assert.equal(readFileSync(file, 'utf8'), 'edited');
    assert.deepEqual(result.kept, ['agents/squad/quality-agent.md']);
    await install(options);
    await uninstall(options);
    assert.equal(readFileSync(file, 'utf8'), 'edited');
});

test('does not overwrite nor remove a file it did not install', async () => {
    mkdirSync(join(target, 'agents', 'squad'), { recursive: true });
    writeFileSync(join(target, 'agents', 'squad', 'quality-agent.md'), 'mine');
    writeFileSync(join(target, 'agents', 'other.md'), 'other');
    await install(options);
    assert.equal(read('agents', 'squad', 'quality-agent.md'), 'mine');
    await uninstall(options);
    assert.equal(read('agents', 'squad', 'quality-agent.md'), 'mine');
    assert.equal(read('agents', 'other.md'), 'other');
});

test('changes only the vault entry in settings.json, with a backup, and uninstall restores it', async () => {
    mkdirSync(target);
    const original = { theme: 'dark', permissions: { allow: ['Bash(ls)'], additionalDirectories: ['C:/x'] }, hooks: { Stop: [] } };
    const text = `${JSON.stringify(original, null, 2)}\n`;
    writeFileSync(join(target, 'settings.json'), text);
    await install(options);
    assert.deepEqual(settings(), { ...original, permissions: { ...original.permissions, additionalDirectories: ['C:/x', vault] } });
    const backup = readdirSync(target).find((name) => name.startsWith('settings.json.squad-backup-'));
    assert.equal(read(backup), text);
    await uninstall(options);
    assert.equal(read('settings.json'), text);
});

test('uninstall keeps a vault entry that already existed', async () => {
    mkdirSync(target);
    const text = JSON.stringify({ permissions: { additionalDirectories: [vault] } });
    writeFileSync(join(target, 'settings.json'), text);
    await install(options);
    await uninstall(options);
    assert.equal(read('settings.json'), text);
});

test('uninstall removes everything it created', async () => {
    await install(options);
    assert.equal((await uninstall(options)).status, 'uninstalled');
    const left = Object.keys(snapshot()).filter((name) => !name.startsWith('settings.json'));
    assert.deepEqual(left, []);
    assert.ok(!existsSync(join(target, 'agents', 'squad')));
});

test('writes nothing on refusal, dry run, old version, missing vault or broken settings', async () => {
    assert.equal((await install({ ...options, confirm: async () => false })).status, 'cancelled');
    assert.equal((await install({ ...options, dryRun: true })).status, 'dry-run');
    await assert.rejects(install({ ...options, claudeVersion: '2.1.200' }), /2\.1\.295/);
    await assert.rejects(install({ ...options, vault: join(base, 'none') }), /vault/i);
    await assert.rejects(install({ ...options, vault: undefined }), /--vault/);
    assert.ok(!existsSync(target));
    mkdirSync(target);
    writeFileSync(join(target, 'settings.json'), '{ broken');
    await assert.rejects(install(options), /settings\.json/);
    assert.deepEqual(readdirSync(target), ['settings.json']);
});

test('shows the settings change before asking', async () => {
    await install({ ...options, confirm: async () => { assert.ok(messages.join('\n').includes(vault)); return false; } });
});

test('command line: unknown option fails and dry run writes nothing', () => {
    const run = (...args) => spawnSync(process.execPath, [join(ROOT, 'scripts', 'install.mjs'), ...args], { encoding: 'utf8', input: '' });
    assert.notEqual(run('--wrong').status, 0);
    const dry = run('--dry-run', '--target', target, '--vault', vault);
    assert.equal(dry.status, 0, dry.stderr);
    assert.ok(!existsSync(target));
    assert.notEqual(run('--target', target, '--vault', vault).status, 0, 'without an answer it must not install');
    assert.ok(!existsSync(target));
});
