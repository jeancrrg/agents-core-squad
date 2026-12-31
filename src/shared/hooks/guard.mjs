import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const LEAD = 'tech-lead-agent';
const VAULT_AGENT = 'vault-agent';
const DOCS = 'docs-agent';
const REVIEWER = 'reviewer-agent';
const QUALITY = 'quality-agent';
const SECURITY = 'security-agent';
const ENGINEERS = new Set(['backend-agent', 'frontend-agent', 'mobile-agent', 'data-agent']);
const NON_WRITERS = new Set(['product-agent', 'architect-agent', 'design-agent', 'reviewer-agent', 'security-agent']);
const READ_ONLY_SHELL = new Set(['architect-agent', 'reviewer-agent', 'security-agent']);
const WITHOUT_SKILLS = new Set(['product-agent', VAULT_AGENT]);
const AGENTS = new Set([LEAD, VAULT_AGENT, DOCS, ...NON_WRITERS, 'backend-agent', 'frontend-agent', 'mobile-agent',
    'data-agent', 'devops-agent', 'quality-agent']);
const SEARCH_BUDGET_MS = 8000;
const USER_CHECKS = 'A conferência visual da interface é só do usuário, na aplicação local. Declare NÃO VALIDADO e informe o que ele deve olhar.';
const IS_WINDOWS = process.platform === 'win32';

class Verdict extends Error {
    constructor(decision, reason) { super(reason); this.decision = decision; }
}
const deny = (reason) => { throw new Verdict('deny', reason); };

const fold = (path) => (IS_WINDOWS ? path.toLowerCase() : path);
const unify = (text) => text.replace(/\\/g, '/').toLowerCase();

function expandVariables(text) {
    const lookup = (name, original) => {
        if (/^(home|userprofile)$/i.test(name)) return homedir();
        const key = Object.keys(process.env).find((item) => item.toLowerCase() === name.toLowerCase());
        return key ? process.env[key] : original;
    };
    return text
        .replace(/^~(?=$|[\\/])/, () => homedir())
        .replace(/\$env:(\w+)|\$\{env:(\w+)\}/gi, (all, a, b) => lookup(a ?? b, all))
        .replace(/\$\{(\w+)\}|\$(\w+)/g, (all, a, b) => lookup(a ?? b, all))
        .replace(/%(\w+)%/g, (all, name) => lookup(name, all));
}

function realPath(path, cwd) {
    let text = expandVariables(String(path)).replace(/^\\\\\?\\/, '');
    if (IS_WINDOWS) text = text.replace(/^\/([A-Za-z])(?=\/|$)/, (_, drive) => `${drive}:/`);
    let current = resolve(cwd, text);
    const missing = [];
    for (;;) {
        try { return join(realpathSync.native(current), ...missing); } catch { }
        const parent = dirname(current);
        if (parent === current) return join(current, ...missing);
        missing.unshift(basename(current));
        current = parent;
    }
}
function isInside(path, root) {
    const rel = relative(fold(root), fold(path));
    return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel));
}

function isSecret(path) {
    const name = basename(path.replace(/\\/g, '/')).toLowerCase();
    if (name === '.env.example') return false;
    return name.startsWith('.env')
        || /^id_(rsa|dsa|ecdsa|ed25519)$/.test(name)
        || /\.(pem|key|p12|pfx|ppk|jks|keystore)$/.test(name)
        || /^(\.?credentials(\.json)?|\.git-credentials|[._]netrc|\.pgpass|\.pypirc)$/.test(name)
        || /^service-account.*\.json$/.test(name);
}

const isValidRegex = (text) => { try { return Boolean(new RegExp(text)); } catch { return false; } };

function closingBrace(text, start) {
    let depth = 0;
    for (let i = start; i < text.length; i += 1) {
        if (text[i] === '{') depth += 1;
        else if (text[i] === '}' && (depth -= 1) === 0) return i;
    }
    return -1;
}

function globToRegex(glob, invalidClass = '[^/]') {
    let out = '';
    const closings = [];
    for (let i = 0; i < glob.length; i += 1) {
        const char = glob[i];
        if (glob.startsWith('**/', i)) { out += '(?:.*/)?'; i += 2; }
        else if (glob.startsWith('**', i)) { out += '.*'; i += 1; }
        else if (char === '*') out += '[^/]*';
        else if (char === '?') out += '[^/]';
        else if (char === '[' && glob.indexOf(']', i + 2) !== -1) {
            const end = glob.indexOf(']', i + 2);
            const group = `[${glob.slice(i + 1, end).replace(/^!/, '^').replace(/[\\[]/g, '\\$&')}]`;
            out += isValidRegex(group) ? group : invalidClass;
            i = end;
        } else if (char === '{' && closingBrace(glob, i) !== -1) { closings.push(closingBrace(glob, i)); out += '(?:'; }
        else if (closings.at(-1) === i) { closings.pop(); out += ')'; }
        else if (char === ',' && closings.length) out += '|';
        else out += char.replace(/[.+^$()|[\]\\{}]/g, '\\$&');
    }
    return new RegExp(`^${isValidRegex(out) ? out : invalidClass === '[^/]' ? '.*' : invalidClass}$`, 'i');
}

const EXPANSION_LIMIT = 256;
function expandBraces(word) {
    const done = [];
    const pending = [{ text: word, from: 0 }];
    while (pending.length) {
        const { text, from } = pending.pop();
        const start = text.indexOf('{', from);
        const end = start === -1 ? -1 : closingBrace(text, start);
        if (start === -1) { done.push(text); continue; }
        if (end === -1) { pending.push({ text, from: start + 1 }); continue; }
        const inner = text.slice(start + 1, end);
        const parts = [];
        let depth = 0;
        let current = '';
        for (const char of inner) {
            if (char === '{') depth += 1;
            if (char === '}') depth -= 1;
            if (char === ',' && depth === 0) { parts.push(current); current = ''; } else current += char;
        }
        parts.push(current);
        const range = parts.length === 1 && /^[^{}\s]+\.\.[^{}\s]+$/.test(inner);
        if (parts.length === 1 && !range) { pending.push({ text, from: start + 1 }); continue; }
        if (done.length + pending.length + parts.length > EXPANSION_LIMIT) {
            if (!/\s|[()]/.test(word)) deny('O comando tem combinações demais entre chaves para ser conferido. Liste os arquivos.');
            return [word, ...word.split(/[{},\s'"()]+/).filter(Boolean)];
        }
        for (const part of range ? ['*'] : parts) pending.push({ text: text.slice(0, start) + part + text.slice(end + 1), from: start });
    }
    return done;
}
function splitGlobs(text) {
    const parts = [];
    let depth = 0;
    let current = '';
    for (const char of text ?? '') {
        if (char === '{') depth += 1;
        if (char === '}') depth -= 1;
        if (depth === 0 && /[\s,]/.test(char)) { parts.push(current); current = ''; } else current += char;
    }
    return [...parts, current].filter(Boolean);
}
function makeFilter(globs) {
    const rules = globs.map((glob) => {
        const negative = glob.startsWith('!');
        let body = glob.slice(negative ? 1 : 0).replace(/^\.?\//, '');
        if (!body.includes('/')) body = `**/${body}`;
        const invalidClass = negative ? '(?!)' : undefined;
        return { negative, regex: globToRegex(body, invalidClass), directory: globToRegex(body.replace(/\/\*\*$/, '').replace(/\/$/, ''), invalidClass) };
    });
    const hasPositive = rules.some((rule) => !rule.negative);
    return {
        file(rel) {
            const last = rules.filter((rule) => rule.regex.test(rel)).pop();
            return last ? !last.negative : !hasPositive;
        },
        skipDirectory: (rel) => !hasPositive && rules.some((rule) => rule.negative && rule.directory.test(rel)),
    };
}

function findSecret(root, filter, acceptName = () => true) {
    const deadline = Date.now() + SEARCH_BUDGET_MS;
    const pending = [''];
    while (pending.length) {
        if (Date.now() > deadline) deny('A pasta é grande demais para conferir se há segredo. Refaça a busca em uma pasta menor ou exclua pastas de dependências.');
        const rel = pending.pop();
        let entries;
        try { entries = readdirSync(join(root, rel), { withFileTypes: true }); } catch { continue; }
        for (const entry of entries) {
            const child = rel ? `${rel}/${entry.name}` : entry.name;
            if (entry.isDirectory()) {
                if (entry.name !== '.git' && !filter.skipDirectory(child)) pending.push(child);
            } else if (isSecret(entry.name) && acceptName(entry.name) && filter.file(child)) return child;
        }
    }
    return null;
}

const SAFE_TYPES = new Set(['js', 'ts', 'py', 'java', 'kotlin', 'swift', 'go', 'rust', 'ruby', 'php', 'cs', 'c', 'cpp', 'css', 'html', 'md', 'markdown', 'sql', 'yaml', 'toml', 'xml', 'dart', 'vue', 'svelte']);

function createContext(input, config, projectDir) {
    if (!config?.vaultPath) throw new Error('guard config without vaultPath');
    const cwd = input.cwd || projectDir;
    const vault = realPath(config.vaultPath, cwd);
    return {
        agent: input.agent_type,
        project: realPath(projectDir, cwd),
        cwd,
        vault,
        vaultTexts: [unify(basename(vault)), unify(vault), unify(config.vaultPath)],
        asks: [],
    };
}

const mentionsVault = (ctx, text) => {
    const plain = unify(String(text ?? ''));
    return ctx.vaultTexts.some((item) => plain.includes(item)) || plain.includes(ctx.vaultTexts[1].replace(/^([a-z]):/, '/$1'));
};
const refuseVault = () => deny('Só o vault-agent acessa o vault. Peça a consulta ou a gravação pelo tech-lead-agent.');

function checkVaultReach(ctx, path, recursive) {
    if (isInside(path, ctx.vault) || (recursive && isInside(ctx.vault, path))) refuseVault();
}
function checkSearch(ctx, root, globs, type, acceptName) {
    checkVaultReach(ctx, root, true);
    if (isSecret(root)) deny('Este arquivo pode conter segredo e não pode ser lido.');
    if (type && SAFE_TYPES.has(type)) return;
    const found = findSecret(root, makeFilter(globs), acceptName);
    if (found) deny(`A busca alcança um arquivo que pode conter segredo (${found}). Refaça em outra pasta ou tipo de arquivo, ou com exclusão explícita, como glob "!**/.env*".`);
}

function isDocumentation(rel) {
    return /\.(mdx?|markdown|rst|adoc|asciidoc)$/i.test(rel)
        || /(^|\/)(readme|changelog|contributing|license)[^/]*$/i.test(rel)
        || /(^|\/)(openapi|swagger)[^/]*\.(json|ya?ml)$/i.test(rel)
        || /(^|\/)docs?\/.*\.(json|ya?ml|txt|html|css|csv|puml|mmd|svg|png|jpe?g)$/i.test(rel);
}

const CODE_FILE = /\.([cm]?[jt]sx?|vue|svelte|astro|html?|css|scss|sass|less|py|rb|php|java|kts?|groovy|gradle|scala|swift|m|mm|dart|go|rs|cs|csproj|fs|c|cc|cpp|h|hpp|ex|exs|clj|lua|sh|bash|ps1|psm1|bat|cmd|ya?ml|toml|lock|prisma|graphql|proto|feature|snap|md)$/i;
const PROJECT_FILE = /(^|\/)(package(-lock)?\.json|tsconfig[^/]*\.json|composer\.json|pom\.xml|(docker|make|gem|pip|proc)file|\.[^/]+)$/i;

function checkWrite(ctx, rawPath, text = '') {
    const path = realPath(rawPath, ctx.cwd);
    if (isSecret(path) || isSecret(String(rawPath))) deny('Arquivo de segredo não pode ser criado nem alterado pelo time. Use o .env.example.');
    if (ctx.agent === VAULT_AGENT) {
        if (!isInside(path, ctx.vault)) deny('O vault-agent só escreve dentro do vault.');
        if (/(^|[\\/])\.git([\\/]|$)/i.test(relative(ctx.vault, path))) deny('O time não usa git no vault.');
        return;
    }
    if (isInside(path, ctx.vault)) refuseVault();
    if (NON_WRITERS.has(ctx.agent)) deny(`O ${ctx.agent} não escreve arquivos. Devolva o conteúdo na saída padrão.`);
    if (!isInside(path, ctx.project)) deny('Escrita fora da pasta do projeto não é permitida, nem em pasta temporária. Altere os arquivos com Edit e Write, dentro do projeto.');
    const rel = relative(ctx.project, path).replace(/\\/g, '/');
    if (/(^|\/)\.git(\/|$)/i.test(rel)) deny('A pasta .git não pode ser alterada diretamente.');
    if (/^docs\/(squad|adr)(\/|$)/i.test(rel)) deny('docs/squad/ e docs/adr/ não são criados no projeto.');
    if (mentionsVault(ctx, text) || mentionsVault(ctx, rel)) deny('Nenhum arquivo do projeto pode citar o vault.');
    if (ctx.agent === LEAD) {
        if (!/^(\.claude\/settings\.local\.json|(.*\/)?\.gitignore)$/i.test(rel)) deny('O tech-lead-agent não escreve arquivos do projeto. Delegue ao dono da área.');
        ctx.asks.push(`Confirma a alteração de ${rel}?`);
        return;
    }
    if (/(^|\/)\.claude(\/|$)/i.test(rel)) deny('Especialista não altera a configuração do Claude Code.');
    if (ctx.agent === QUALITY && (CODE_FILE.test(rel) || PROJECT_FILE.test(rel) || runGit(ctx.project, 'ls-files', '--', rel || '.'))) deny('O quality-agent não altera código, testes nem arquivo do projeto. Pelo terminal, prepara só dados fictícios e registros da execução. Para analisar um resultado, passe o script direto ao interpretador, sem criar arquivo. Devolva a falha ao tech-lead-agent.');
    if (ctx.agent === DOCS && !isDocumentation(rel)) deny('O docs-agent só altera a documentação do repositório.');
}

const globBase = (pattern) => {
    const parts = String(pattern).replace(/\\/g, '/').split('/');
    const index = parts.findIndex((part) => /[*?[{]/.test(part));
    return (index === -1 ? parts : parts.slice(0, index)).join('/') || (String(pattern).startsWith('/') ? '/' : '.');
};

function checkFileTool(ctx, tool, input) {
    if (tool === 'Write' || tool === 'Edit' || tool === 'NotebookEdit') {
        if (ctx.agent === QUALITY) deny('O quality-agent não escreve arquivos. Dados fictícios são preparados pelo terminal.');
        const path = input.file_path ?? input.notebook_path;
        if (!path) deny('Escrita sem caminho de arquivo.');
        checkWrite(ctx, path, input.content ?? input.new_string ?? input.new_source);
        return;
    }
    if (tool === 'Read') {
        if (!input.file_path) deny('Leitura sem caminho de arquivo.');
        const path = realPath(input.file_path, ctx.cwd);
        if (isSecret(path) || isSecret(input.file_path)) deny('Arquivo de segredo não pode ser lido pelo time.');
        if (ctx.agent === VAULT_AGENT) { if (!isInside(path, ctx.vault)) deny('O vault-agent só lê dentro do vault.'); return; }
        checkVaultReach(ctx, path, false);
        return;
    }
    const root = realPath(input.path ?? '.', ctx.cwd);
    const scope = tool === 'Glob' ? realPath(globBase(input.pattern ?? ''), root) : root;
    const climbs = tool === 'Glob' && /(^|[\\/{,])\.\.([\\/]|$)/.test(input.pattern ?? '');
    if (ctx.agent === VAULT_AGENT) {
        if (!isInside(root, ctx.vault) || !isInside(scope, ctx.vault) || climbs) deny('O vault-agent só busca dentro do vault.');
        if (tool === 'Glob') return;
    }
    if (tool === 'Glob') { checkVaultReach(ctx, root, true); checkVaultReach(ctx, scope, true); return; }
    if (ctx.agent === VAULT_AGENT) {
        const found = findSecret(root, makeFilter(splitGlobs(input.glob)));
        if (found) deny(`A busca alcança um arquivo que pode conter segredo (${found}). Refaça com exclusão explícita.`);
        return;
    }
    checkSearch(ctx, root, splitGlobs(input.glob), input.type);
}

function checkSkill(ctx, skill = '') {
    if (ctx.agent === LEAD) {
        if (/^superpowers(:|$)/i.test(skill)) deny('Com o time ativo, o fluxo do tech-lead-agent rege o processo. Skills superpowers não são usadas.');
        return;
    }
    if (WITHOUT_SKILLS.has(ctx.agent) || !/^squad-standards-[a-z0-9-]+$/.test(skill)) deny('Especialista só abre skill squad-standards-* indicada na delegação.');
}

const REDIRECT = /^(\d|&|\*)?(>>|>\||>|<<<|<<-?|<)(&(\d|-))?/;

function parseShell(source, shell) {
    const isPowerShell = shell === 'PowerShell';
    const segments = [];
    const nested = [];
    const heredocs = [];
    let segment;
    let word = null;
    let pendingRedirect = null;
    const open = (piped) => { segment = { words: [], redirects: [], piped, heredoc: '' }; };
    const endWord = () => {
        if (word === null) return;
        if (pendingRedirect) {
            if (pendingRedirect.startsWith('<<') && pendingRedirect !== '<<<') heredocs.push({ marker: word, segment });
            else segment.redirects.push({ operator: pendingRedirect, target: word });
            pendingRedirect = null;
        } else segment.words.push(word);
        word = null;
    };
    const endSegment = (piped = false) => {
        endWord();
        if (segment.words.length || segment.redirects.length) segments.push(segment);
        else piped = piped || segment.piped;
        open(piped);
    };
    const add = (text) => { word = (word ?? '') + text; };
    const takeSubstitution = (start) => {
        let depth = 0;
        let quote = null;
        for (let i = start; i < source.length; i += 1) {
            const char = source[i];
            if (quote) { if (char === quote) quote = null; continue; }
            if (char === '"' || char === "'") quote = char;
            else if (char === '(') depth += 1;
            else if (char === ')' && (depth -= 1) === 0) { nested.push(source.slice(start + 1, i)); return i; }
        }
        return deny('Comando com parênteses sem fechamento.');
    };
    open(false);
    for (let i = 0; i < source.length; i += 1) {
        const char = source[i];
        const next = source[i + 1];
        if (isPowerShell && char === '@' && (next === '"' || next === "'")) {
            const end = source.indexOf(`\n${next}@`, i);
            if (end === -1) deny('Texto @"..."@ sem fechamento.');
            add(source.slice(source.indexOf('\n', i) + 1, end).replace(/\r$/, ''));
            i = end + 2;
        } else if (char === "'") {
            let end = source.indexOf("'", i + 1);
            if (end === -1) deny('Comando com aspas sem fechamento.');
            let text = source.slice(i + 1, end);
            while (isPowerShell && source[end + 1] === "'") {
                const more = source.indexOf("'", end + 2);
                if (more === -1) deny('Comando com aspas sem fechamento.');
                text += `'${source.slice(end + 2, more)}`;
                end = more;
            }
            add(text);
            i = end;
        } else if (char === '"') {
            add('');
            for (i += 1; source[i] !== '"'; i += 1) {
                if (i >= source.length) deny('Comando com aspas sem fechamento.');
                const inner = source[i];
                if (inner === (isPowerShell ? '`' : '\\') && (isPowerShell || /["\\$`\n]/.test(source[i + 1] ?? ''))) { i += 1; add(source[i] ?? ''); }
                else if (inner === '$' && source[i + 1] === '(') { const end = takeSubstitution(i + 1); add('$()'); i = end; }
                else if (inner === '`') { const end = source.indexOf('`', i + 1); if (end === -1) deny('Substituição sem fechamento.'); nested.push(source.slice(i + 1, end)); add('$()'); i = end; }
                else add(inner);
            }
        } else if (char === (isPowerShell ? '`' : '\\')) {
            i += source[i + 1] === '\r' ? 2 : 1;
            if (source[i] !== '\n') add(source[i] ?? '');
        } else if (!isPowerShell && char === '`') {
            const end = source.indexOf('`', i + 1);
            if (end === -1) deny('Substituição sem fechamento.');
            nested.push(source.slice(i + 1, end));
            add('$()');
            i = end;
        } else if ((char === '$' || (char === '<' || char === '>') && !isPowerShell) && next === '(') {
            const end = takeSubstitution(i + 1);
            add('$()');
            i = end;
        } else if (char === '#' && word === null) {
            const end = source.indexOf('\n', i);
            i = end === -1 ? source.length : end - 1;
        } else if (char === '\n') {
            endSegment();
            while (heredocs.length) {
                const { marker, segment: owner } = heredocs.shift();
                const lines = source.slice(i + 1).split('\n');
                const last = lines.findIndex((line) => line.trim() === marker);
                const body = lines.slice(0, last === -1 ? lines.length : last).join('\n');
                owner.heredoc += body;
                i += body.length + (last === -1 ? 0 : lines[last].length + 1) + (last > 0 ? 1 : 0);
            }
        } else if (/\s/.test(char)) endWord();
        else if ((word === null || /^[\d&*]$/.test(word)) && REDIRECT.test((word ?? '') + source.slice(i)) || char === '>' || char === '<') {
            const prefix = word !== null && /^[\d&*]$/.test(word) ? word : '';
            if (prefix) word = null; else endWord();
            const match = REDIRECT.exec(prefix + source.slice(i));
            i += match[0].length - prefix.length - 1;
            if (!match[3]) pendingRedirect = match[2];
        } else if (char === '&' && next === '>') { endWord(); pendingRedirect = '>'; i += source[i + 2] === '>' ? 2 : 1; }
        else if (char === ';' || char === '&' || char === '|') {
            const isPipe = char === '|' && next !== '|';
            if ((char === '&' || char === '|') && next === char) i += 1;
            else if (isPipe && next === '&') i += 1;
            endSegment(isPipe);
        } else if (char === '(' || char === ')' || ((char === '{' || char === '}') && (isPowerShell || word === null && /[\s;]|^$/.test(next ?? '')))) {
            segment.grouped = true;
            const grouped = segment;
            endSegment();
            if (!segments.includes(grouped)) segment.grouped = true;
        } else add(char);
    }
    if (pendingRedirect && word === null) deny('Redirecionamento sem destino.');
    endSegment();
    return { segments, nested };
}

const commandName = (word = '') => basename(word.replace(/\\/g, '/')).toLowerCase().replace(/\.(exe|cmd|bat|ps1)$/, '');
const KEYWORDS = new Set(['do', 'then', 'else', 'elif', 'if', 'while', 'until', '!', 'time', 'command', 'builtin', 'exec', 'nohup', 'sudo', 'winpty', 'env', 'nice', 'try', 'catch', 'finally', '.']);
const ASSIGNMENT = /^[A-Za-z_]\w*\+?=/;

function stripVariable(words) {
    const match = /^\$[\w:]+(\+?=)?([\s\S]*)$/.exec(words[0] ?? '');
    if (!match) return words;
    if (match[1]) return match[2] ? [match[2], ...words.slice(1)] : words.slice(1);
    return /^\+?=$/.test(words[1] ?? '') ? words.slice(2) : words;
}

function stripPrefix(words) {
    let rest = words;
    for (;;) {
        if (!rest.length) return rest;
        if (KEYWORDS.has(rest[0].toLowerCase()) || ASSIGNMENT.test(rest[0])) {
            const wasEnv = /^(env|sudo|nice|command|exec)$/i.test(rest[0]);
            rest = rest.slice(1);
            while (wasEnv && rest[0]?.startsWith('-')) rest = rest.slice(/^-(u|n|C|g)$/.test(rest[0]) ? 2 : 1);
        } else if (rest[0].toLowerCase() === 'timeout' && rest.length > 2) {
            rest = rest.slice(1);
            while (rest[0]?.startsWith('-')) rest = rest.slice(1);
            rest = rest.slice(1);
        } else return rest;
    }
}

function readOptions(words, valued = []) {
    const options = [];
    const operands = [];
    for (let i = 0; i < words.length; i += 1) {
        const current = words[i];
        if (current === '--') { operands.push(...words.slice(i + 1)); break; }
        if (current.startsWith('-') && current !== '-') {
            const equals = current.startsWith('--') ? current.indexOf('=') : -1;
            const name = equals === -1 ? current : current.slice(0, equals);
            let value = equals === -1 ? undefined : current.slice(equals + 1);
            if (value === undefined && valued.includes(name)) { i += 1; value = words[i]; }
            options.push({ name, value });
        } else operands.push(current);
    }
    return { options, operands };
}

const GIT_READ = new Set(['status', 'diff', 'log', 'show', 'blame', 'ls-files', 'rev-parse', 'check-ignore', 'ls-remote', 'merge-base',
    'describe', 'cat-file', 'grep', 'shortlog', 'rev-list', 'show-ref', 'for-each-ref', 'ls-tree', 'diff-tree', 'version', 'help', 'reflog', 'whatchanged']);
const GIT_READ_ONLY_AGENTS = new Set(['status', 'diff', 'log', 'show', 'blame', 'ls-files', 'rev-parse', 'grep', 'merge-base', 'ls-tree', 'rev-list', 'check-ignore']);
const GIT_SUMMARY = /^--(stat|shortstat|numstat|dirstat|compact-summary|summary|name-only|name-status|no-patch|quiet|exit-code)(=|$)|^-s$/;
const GIT_PATCH = /^(-[a-z]*p|-u|-c|-m|-W|-U\d*|-L.*)$|^--(pat|unif|cc|word-diff|color-words|func|bin)/;
const BRANCH_NAME = /^(feature|hotfix)\/[a-z0-9]+(-[a-z0-9]+)*$/;
const COMMIT_SUBJECT = /^(feat|fix|chore): \S/;

function allowOptions(options, allowed, action) {
    for (const { name } of options) if (!allowed.includes(name)) deny(`Opção ${name} não é permitida em ${action}.`);
}
function runGit(cwd, ...args) {
    try { return execFileSync('git', args, { cwd, encoding: 'utf8', timeout: 5000, stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return null; }
}

function showsDiff(sub, args) {
    if (args.some((arg) => GIT_PATCH.test(arg))) return /^(diff|show|log|reflog|whatchanged|diff-tree)$/.test(sub);
    if (sub === 'diff') return !args.some((arg) => GIT_SUMMARY.test(arg));
    if (sub !== 'show' || args.some((arg) => GIT_SUMMARY.test(arg))) return false;
    const revisions = args.filter((arg) => !arg.startsWith('-'));
    return !revisions.length || !revisions.every((arg) => /^[^:]+:./.test(arg));
}

function checkGit(ctx, words, state) {
    let index = 1;
    let cwd = ctx.cwd;
    const readOnly = READ_ONLY_SHELL.has(ctx.agent);
    for (; words[index]?.startsWith('-'); index += 1) {
        const option = words[index];
        if (option === '--no-pager' || option === '--version') continue;
        if (option === '-C') {
            index += 1;
            cwd = realPath(words[index] ?? '.', cwd);
            if (readOnly && !isInside(cwd, ctx.project)) deny('git -C só dentro da pasta do projeto.');
            continue;
        }
        if (option === '-c' && !readOnly && /^(core\.quotepath|color\.\w+)=/i.test(words[index + 1] ?? '')) { index += 1; continue; }
        deny(`Opção global ${option} do git não é permitida.`);
    }
    const sub = (words[index] ?? 'help').toLowerCase();
    const args = words.slice(index + 1);
    if (isInside(realPath('.', cwd), ctx.vault)) deny('O time não usa git no vault.');

    const changesBranch = args.some((arg) => /^-[a-zA-Z]*[dDmMcCfut]|^--(del|mov|cop|for|set|uns|edi|tra)/.test(arg));
    const listing = (sub === 'branch' && !changesBranch && (args.length === 0 || args.includes('--list')
        || args.every((arg) => /^(-[arv]+|--all|--remotes|--show-current|--verbose)$/.test(arg)) || /^--(no-)?(merged|contains)/.test(args[0])))
        || (!readOnly && sub === 'stash' && args[0] === 'list');
    const remoteRead = sub === 'remote' && (args.length === 0 || /^(-v|--verbose|get-url)$/.test(args[0]) && !args.slice(1).some((arg) => /^(add|remove|rm|rename|set-url|set-head|set-branches|prune|update)$/.test(arg))
        || !readOnly && args[0] === 'show');
    const configRead = !readOnly && sub === 'config' && /^(--get|--get-all|--list|-l|get|list)$/.test(args[0] ?? '');
    if ((readOnly ? GIT_READ_ONLY_AGENTS : GIT_READ).has(sub) || listing || remoteRead || configRead) {
        if (ctx.agent === LEAD && showsDiff(sub, args)) deny('O tech-lead-agent não lê o diff, que é validado pelo reviewer-agent. Use git status, --stat ou --name-only.');
        if (sub === 'reflog' && /^(expire|delete)$/.test(args[0] ?? '')) deny('Comando de git não permitido.');
        for (const arg of args) {
            if (/^--(output|ext-diff|textconv|open-files-in-pager)/.test(arg) || (sub === 'grep' && /^-O/.test(arg))) deny(`Opção ${arg} do git grava ou executa outro programa e não é permitida.`);
        }
        if (sub !== 'check-ignore') checkPathWords(ctx, args);
        return;
    }
    if (readOnly && GIT_READ.has(sub)) deny(`git ${sub} não está na lista permitida ao ${ctx.agent}.`);
    if (ctx.agent !== LEAD) deny('Só o tech-lead-agent usa git de escrita. Devolva a alteração sem commit.');
    if (!isInside(realPath('.', cwd), ctx.project)) deny('Git de escrita só na pasta do projeto.');

    if (sub === 'switch' || sub === 'checkout') {
        state.branchChanged = true;
        const flag = sub === 'switch' ? '-c' : '-b';
        const { options, operands } = readOptions(args, [flag, '--create']);
        if (args.includes('--')) deny('Este comando descarta alterações locais. O time não descarta trabalho.');
        allowOptions(options, [flag, ...(sub === 'switch' ? ['--create'] : []), '-q', '--quiet', '--track', '-t', '--no-track'], `git ${sub}`);
        const created = options.find((option) => option.name === flag || option.name === '--create');
        if (created) {
            if (!BRANCH_NAME.test(created.value ?? '')) deny('Nome de branch fora do padrão. Use feature/descricao-em-ingles ou hotfix/descricao-em-ingles.');
            if (operands.length > 1) deny('Comando de git com argumentos demais.');
            return;
        }
        if (operands.length !== 1) deny('Informe só a branch de destino.');
        if (sub === 'checkout') {
            const known = runGit(cwd, 'for-each-ref', '--format=%(refname)', 'refs/heads', 'refs/remotes') ?? '';
            const target = operands[0];
            if (!known.split(/\r?\n/).some((ref) => ref === `refs/heads/${target}` || /^refs\/remotes\/[^/]+\//.test(ref) && ref.replace(/^refs\/remotes\/[^/]+\//, '') === target)) {
                deny('git checkout só é permitido para trocar de branch, porque em arquivo ele descarta alterações.');
            }
        }
        return;
    }
    if (sub === 'branch') {
        if (args.some((arg) => arg.startsWith('-')) || args.length > 2) deny('Alterar ou apagar branch não é permitido.');
        if (!BRANCH_NAME.test(args[0])) deny('Nome de branch fora do padrão. Use feature/descricao-em-ingles ou hotfix/descricao-em-ingles.');
        return;
    }
    if (sub === 'add') {
        const { options, operands } = readOptions(args);
        allowOptions(options, ['-v', '--verbose', '-n', '--dry-run', '-N', '--intent-to-add'], 'git add');
        if (!operands.length) deny('Liste os arquivos da tarefa no git add.');
        for (const file of operands) {
            const path = realPath(file, cwd);
            let isDirectory = false;
            try { isDirectory = statSync(path).isDirectory(); } catch { }
            if (isDirectory || /[*?[]|^:/.test(file)) deny('Liste cada arquivo da tarefa no git add, sem pasta nem curinga.');
            if (isSecret(path)) deny('Arquivo de segredo não entra em commit.');
        }
        return;
    }
    if (sub === 'fetch' || sub === 'pull') {
        const { options, operands } = readOptions(args);
        allowOptions(options, ['--prune', '-p', '--all', '-q', '--quiet', '-v', '--verbose', '--dry-run', ...(sub === 'pull' ? ['--ff-only'] : [])], `git ${sub}`);
        if (sub === 'pull' && !options.some((option) => option.name === '--ff-only')) deny('Use git pull --ff-only.');
        if (operands.some((operand) => /[+]|^[^/]*:(?!\/\/)/.test(operand))) deny('Refspec que altera branch local não é permitido.');
        return;
    }
    if (sub === 'commit') { checkCommit(ctx, args, cwd, state); return; }
    if (sub === 'push') {
        const { options, operands } = readOptions(args);
        allowOptions(options, ['-u', '--set-upstream', '-q', '--quiet', '-v', '--verbose', '--porcelain', '--progress', '--dry-run', '-n'], 'git push');
        if (operands.slice(1).some((ref) => /^[+:]/.test(ref))) deny('Push forçado ou que apaga branch não é permitido.');
        ctx.asks.push(`Confirma o push (${words.join(' ')})?`);
        return;
    }
    if (sub === 'merge') { ctx.asks.push(`Confirma o merge (${words.join(' ')})?`); return; }
    deny(`git ${sub} não é permitido ao time.`);
}

function checkCommit(ctx, args, cwd, state) {
    const separated = args.flatMap((arg) => (/^-m[^]/.test(arg) ? ['-m', arg.slice(2)] : [arg]));
    const { options, operands } = readOptions(separated, ['-m', '--message', '--trailer']);
    allowOptions(options, ['-m', '--message', '-q', '--quiet', '-v', '--verbose', '-o', '--only', '-i', '--include', '-s', '--signoff', '--trailer'], 'git commit');
    const messages = options.filter((option) => option.name === '-m' || option.name === '--message').map((option) => option.value ?? '');
    if (!messages.length) deny('Informe a mensagem do commit com -m.');
    if (messages.some((message) => message.includes('$('))) deny('A mensagem do commit precisa estar escrita no comando, sem substituição.');
    const subject = messages[0].split(/\r?\n/)[0];
    if (!COMMIT_SUBJECT.test(subject)) deny('Mensagem fora do padrão. Use "feat: ...", "fix: ..." ou "chore: ...", com espaço após os dois-pontos.');
    for (const file of operands) {
        let isDirectory = false;
        try { isDirectory = statSync(realPath(file, cwd)).isDirectory(); } catch { }
        if (isDirectory || /[*?[]|^:/.test(file)) deny('Liste cada arquivo da tarefa no commit.');
    }
    if (state.branchChanged) deny('Faça a troca de branch e o commit em comandos separados.');
    const branch = runGit(cwd, 'symbolic-ref', '--short', 'HEAD');
    if (!branch || !BRANCH_NAME.test(branch)) deny('Commit só em branch feature/ ou hotfix/.');
    ctx.asks.push(`Confirma o commit "${subject}" na branch ${branch}?`);
}

const RUNNERS = new Set(['npx', 'bunx', 'pnpm', 'yarn', 'npm', 'bun', 'poetry', 'uv', 'uvx', 'pipenv', 'bundle', 'python', 'python3', 'py', 'php', 'docker', 'docker-compose', 'podman', 'corepack']);
const has = (words, ...values) => values.some((value) => words.includes(value));

function isDeploy(words) {
    const [first, ...rest] = [commandName(words[0]), ...words.slice(1).map((word) => word.toLowerCase())];
    const verbs = rest.filter((word) => !word.startsWith('-'));
    switch (first) {
        case 'terraform': case 'tofu': case 'terragrunt': return has(verbs, 'apply', 'destroy', 'import', 'taint');
        case 'pulumi': return has(verbs, 'up', 'update', 'destroy', 'import');
        case 'kubectl': case 'oc': return verbs.length > 0 && !/^(get|describe|logs|version|explain|diff|top|api-resources|api-versions|kustomize|cluster-info)$/.test(verbs[0])
            && !(verbs[0] === 'config' && /^(view|get-|current)/.test(verbs[1] ?? '')) && !rest.includes('--dry-run=client');
        case 'helm': return has(verbs, 'install', 'upgrade', 'uninstall', 'delete', 'rollback', 'push');
        case 'npm': case 'pnpm': case 'yarn': case 'bun': return has(verbs.slice(0, 2), 'publish', 'unpublish') && verbs[0] !== 'run'
            || /^(deploy|publish|release)(:|$)/.test((verbs[0] === 'run' || verbs[0] === 'run-script' ? verbs[1] : first === 'npm' ? '' : verbs[0]) ?? '');
        case 'cargo': case 'poetry': case 'uv': return verbs[0] === 'publish';
        case 'docker': case 'podman': case 'docker-compose': return verbs[0] === 'push' || (/^(compose|image|manifest)$/.test(verbs[0] ?? '') && verbs[1] === 'push')
            || (first === 'docker-compose' && has(verbs, 'push')) || (has(verbs, 'build', 'bake') && rest.some((word) => word === '--push' || /type=registry|push=true/.test(word)));
        case 'mvn': case 'mvnw': return verbs.some((word) => /^(deploy|release:perform|.*:deploy)$/.test(word));
        case 'gradle': case 'gradlew': return verbs.some((word) => /(^|:)publish/.test(word) && !/tomavenlocal$/.test(word)) || rest.includes('--publishimage');
        case 'twine': return verbs[0] === 'upload';
        case 'gem': case 'nuget': return verbs[0] === 'push';
        case 'dotnet': return verbs[0] === 'nuget' && verbs[1] === 'push';
        case 'vercel': case 'now': return !/^(dev|build|help|whoami|ls|list|inspect|logs)$/.test(verbs[0] ?? '') && !rest.includes('--version');
        case 'netlify': case 'firebase': case 'fly': case 'flyctl': case 'serverless': case 'wrangler': case 'cdk': case 'sam': case 'eb': case 'railway': case 'surge': case 'gh-pages':
            return first === 'surge' || first === 'gh-pages' || has(verbs, 'deploy', 'publish', 'up', 'destroy', 'remove');
        case 'aws': case 'gcloud': case 'az': return verbs.length > 0 && !verbs.some((word) => /^(describe|list|get|show|help|version)/.test(word));
        case 'eas': case 'fastlane': case 'ansible-playbook': return !rest.includes('--version');
        default: return false;
    }
}

const SQL_CLIENTS = new Set(['psql', 'mysql', 'mariadb', 'sqlcmd', 'sqlite3', 'mongosh', 'mongo', 'redis-cli', 'sqlplus', 'usql', 'cockroach']);
const LOADERS = new Set(['pg_restore', 'mysqlimport', 'mongoimport', 'mongorestore', 'bcp', 'dropdb', 'createdb', 'dbmate', 'goose', 'sqitch']);
const DESTRUCTIVE_SQL = /\b(drop|truncate|delete|update|insert|alter|create|copy|merge|grant|revoke|replace|flushall|flushdb|deletemany|deleteone|updatemany|updateone|insertmany|insertone|remove)\b|\\(i|copy)\b|\.(read|import|restore)\b/i;

function changesDatabase(words, segment) {
    const name = commandName(words[0]);
    const args = words.slice(1);
    const text = args.join(' ');
    if (SQL_CLIENTS.has(name)) {
        return DESTRUCTIVE_SQL.test(text) || DESTRUCTIVE_SQL.test(segment.heredoc) || segment.piped || segment.redirects.some(({ operator }) => operator.startsWith('<'))
            || args.some((arg) => /^(-f|--file|-i)$|^--file=/.test(arg));
    }
    if (LOADERS.has(name)) return !/\b(status|version|--help|create|new)\b/.test(text) || name === 'createdb';
    switch (name) {
        case 'prisma': return /\bmigrate (dev|deploy|reset|resolve)\b|\bdb (push|seed|execute)\b/.test(text);
        case 'alembic': return /\b(upgrade|downgrade|stamp)\b/.test(text) && !text.includes('--sql');
        case 'flyway': return /\b(migrate|clean|undo|repair|baseline)\b/i.test(text);
        case 'liquibase': return /\b(update|rollback|drop-?all|changelog-?sync)/i.test(text) && !/(update|rollback)-?sql/i.test(text);
        case 'knex': return /\b(migrate:(latest|up|down|rollback|unlock)|seed:run)\b/.test(text);
        case 'sequelize': case 'sequelize-cli': return /\bdb:(migrate|seed|drop|create)(?!:status)/.test(text);
        case 'typeorm': return /\b(migration:(run|revert)|schema:(sync|drop))\b/.test(text);
        case 'drizzle-kit': return /\b(push|migrate|drop)\b/.test(text);
        case 'rails': case 'rake': return /\bdb:(?!migrate:status|version)/.test(text);
        case 'artisan': return /\b(migrate(?!:status)|db:(seed|wipe))/.test(text);
        case 'manage.py': case 'django-admin': return /^(migrate|flush|loaddata|sqlflush)\b/.test(text);
        case 'dotnet': return /\bef database (update|drop)\b/.test(text);
        case 'migrate': return /\b(up|down|goto|drop|force)\b/.test(text);
        case 'mvn': case 'mvnw': return /\b(flyway:(migrate|clean|undo|repair|baseline)|liquibase:(update|rollback|dropAll))\b/i.test(text);
        case 'gradle': case 'gradlew': return /\b(flyway(Migrate|Clean|Undo|Repair|Baseline)|update|rollback)\b/.test(text);
        case 'npm': case 'pnpm': case 'yarn': case 'bun':
            return /^(run |run-script )?\S*(migrat|seed|db[:-](push|reset|drop|setup|create))/i.test(text) && !/(status|generate|create-migration|migration:create)/i.test(text);
        default: return false;
    }
}

const LOCAL_HOST = /^(localhost|127(\.\d+){3}|\[?::1\]?|host\.docker\.internal)$/i;
function databaseTarget(allWords) {
    const hosts = [];
    let hasLocalFile = false;
    allWords.forEach((word, index) => {
        for (const match of word.matchAll(/(?:jdbc:)?(?:postgres(?:ql)?|mysql|mariadb|mongodb|rediss?|sqlserver|mssql|cockroachdb|oracle)(?:\+\w+)?:(?:thin:@)?\/\/([^/\s'"?;]*)/gi)) {
            const authority = match[1].split('@').pop();
            for (const host of authority.split(',')) if (host) hosts.push(host.replace(/:\d+$/, ''));
        }
        if (/^(jdbc:)?sqlite:|(=)sqlite:/i.test(word)) hasLocalFile = true;
        const named = /^(?:--?host|-S|\$?(?:env:)?(?:PGHOST|MYSQL_HOST|DB_HOST|DATABASE_HOST|POSTGRES_HOST))=(.+)$/i.exec(word);
        if (named) hosts.push(named[1]);
        if (/^(-h|--host|-S)$/.test(word) && allWords[index + 1]) hosts.push(allWords[index + 1].replace(/^tcp:/, '').replace(/[,\\].*$/, ''));
        const attached = /^-h([A-Za-z0-9.-]{2,})$/.exec(word);
        if (attached) hosts.push(attached[1]);
        const inline = /(?:^|\s)host=([^\s'"]+)/.exec(word);
        if (inline && !named) hosts.push(inline[1]);
        if (commandName(word) === 'sqlite3') hasLocalFile = true;
    });
    if (hosts.some((host) => !LOCAL_HOST.test(host) && /[.:]/.test(host))) return 'remote';
    if (hosts.some((host) => !LOCAL_HOST.test(host))) return 'unknown';
    return hosts.length || hasLocalFile ? 'local' : 'unknown';
}

const READERS = {
    Bash: new Set(['ls', 'pwd', 'cat', 'head', 'tail', 'wc', 'grep', 'rg', 'cd', 'sed', 'find', 'sort', 'uniq', 'cut', 'tr', 'nl', 'diff', 'stat', 'basename', 'dirname',
        'echo', 'printf', 'test', '[', 'true', 'xargs']),
    PowerShell: new Set(['get-childitem', 'get-location', 'get-content', 'select-string', 'test-path', 'measure-object', 'set-location', 'cd', 'get-item', 'resolve-path',
        'select-object', 'sort-object', 'format-table', 'format-list', 'out-string', 'write-output', 'write-host', 'echo']),
};
const SED_LINES = /^\s*(\d+|\$|\/(?:[^/\\\n]|\\.)*\/)(,(\d+|\$|\+\d+|\/(?:[^/\\\n]|\\.)*\/))?[pq]\s*$/;
const SED_REPLACE = /^s([/|#,])(?:(?!\1)[^\\\n]|\\.)*\1(?:(?!\1)[^\\\n]|\\.)*\1[gIp0-9]*$/;
const XARGS_READERS = new Set(['wc', 'ls', 'grep', 'rg', 'stat', 'basename', 'dirname']);

function isSafeRead(name, args) {
    const { options, operands } = readOptions(args, ['-e', '-k', '-t', '-f', '-s', '-w']);
    switch (name) {
        case 'cd': return operands.length === 1 && !options.length && !/[$`]/.test(operands[0]);
        case 'sed': {
            if (options.some((option) => !/^-[nEru]+$|^-e$/.test(option.name))) return false;
            const scripts = options.filter((option) => option.name === '-e').map((option) => option.value ?? '');
            if (!scripts.length) scripts.push(operands[0] ?? '');
            return scripts.every((script) => SED_REPLACE.test(script) || script.split(';').every((part) => SED_LINES.test(part)));
        }
        case 'find': return !args.some((arg) => /^-(exec|execdir|ok|okdir|delete|fprint|fprint0|fprintf|fls|files0-from)$/.test(arg));
        case 'sort': return options.every((option) => /^-([bdfghiMnrRsuVz]+|k.*|t.*)$/.test(option.name));
        case 'uniq': return operands.length < 2;
        case 'xargs': {
            let index = 0;
            while (args[index]?.startsWith('-')) {
                if (!/^-(0|r|t|n\d*|L\d*|P\d*|I.*|d.*)$/.test(args[index])) return false;
                index += /^-[nLPId]$/.test(args[index]) ? 2 : 1;
            }
            return XARGS_READERS.has(args[index]);
        }
        default: return true;
    }
}
const isVersionQuery = (words) => words.length === 2 && /^[\w.-]+$/.test(words[0]) && words[1] === '--version';
const DEVICES = /^(\/dev\/(null|stdout|stderr|tty)|nul|\$null)$/i;
const LISTERS = new Set(['get-childitem', 'gci', 'ls', 'dir', 'find', 'fd', 'tree']);
const SEARCHERS = new Set(['grep', 'egrep', 'fgrep', 'zgrep', 'rg', 'ag', 'ack', 'findstr', 'select-string', 'sls']);
const INTERPRETERS = new Set(['node', 'python', 'python3', 'py', 'ruby', 'perl', 'php', 'deno', 'bun']);

function pathCandidates(word) {
    const items = new Set(expandBraces(word).flatMap((item) => [item, ...item.split(',')]));
    for (const item of [...items]) {
        const equals = item.indexOf('=');
        if (equals !== -1) items.add(item.slice(equals + 1));
        const colon = item.lastIndexOf(':');
        if (colon > 1) items.add(item.slice(colon + 1));
        if (item.startsWith('@')) items.add(item.slice(1));
    }
    return [...items].filter((item) => item && !item.includes('\n') && !/^[a-z][\w+.-]*:\/\//i.test(item));
}

function checkPathWords(ctx, words, recursive = false) {
    for (const word of words) {
        for (const item of pathCandidates(word)) {
            if (isSecret(item)) deny('O comando abre um arquivo que pode conter segredo.');
            const wildcard = /[*?[]/.test(item);
            const base = realPath(wildcard ? globBase(item) : item, ctx.cwd);
            checkVaultReach(ctx, base, recursive || (wildcard && base !== ctx.project));
            if (isSecret(base)) deny('O comando abre um arquivo que pode conter segredo.');
            if (wildcard) checkWildcard(ctx, item, base);
        }
    }
}
function pathWords(name, words) {
    const args = words.slice(1);
    if (/^(sed|awk|gawk|mawk)$/.test(name)) {
        const isSed = name === 'sed';
        const { options, operands } = readOptions(args, isSed ? ['-e', '--expression', '-f', '--file'] : ['-F', '-v', '-f', '--file']);
        const files = options.filter((option) => /^(-f|--file)$/.test(option.name)).map((option) => option.value ?? '');
        const inline = options.some((option) => /^(-e|--expression)$/.test(option.name)) || files.length > 0;
        return { paths: [...files, ...(inline ? operands : operands.slice(1))], programs: [...(inline ? [] : operands.slice(0, 1)), ...options.filter((option) => !/^(-f|--file)$/.test(option.name)).map((option) => option.value ?? '')] };
    }
    const at = INTERPRETERS.has(name) ? args.findIndex((arg) => /^(-e|-p|-pe|-c|-r|--eval|--print)$/.test(arg)) : -1;
    if (at === -1) return { paths: words, programs: [] };
    return { paths: [...args.slice(0, at), ...args.slice(at + 2)], programs: args.slice(at + 1, at + 2) };
}
function checkWildcard(ctx, item, base) {
    const rest = item.replace(/\\/g, '/').split('/').slice(globBase(item) === '.' && !/^\.\//.test(item) ? 0 : globBase(item).split('/').length);
    const pattern = rest[0] ?? '';
    let names;
    try { names = readdirSync(base); } catch { return; }
    if (rest.length > 1) return;
    const regex = globToRegex(pattern);
    if (names.some((name) => isSecret(name) && regex.test(name) && (!name.startsWith('.') || pattern.startsWith('.')))) deny('O curinga alcança um arquivo que pode conter segredo.');
}

function isRecursiveDelete(name, args, shell) {
    if (name === 'rimraf') return true;
    if (/^(rm|ri|del|erase|rd|rmdir|remove-item)$/.test(name)) {
        return args.some((arg) => /^\/s$/i.test(arg)
            || (shell === 'PowerShell' && /^-r(e(c(u(r(s(e)?)?)?)?)?)?(:|$)/i.test(arg))
            || (name === 'rm' && (/^-[a-z]*r/i.test(arg) || /^--r/.test(arg))));
    }
    return name === 'robocopy' && args.some((arg) => /^\/(mir|purge)$/i.test(arg));
}

function writeTargets(name, args) {
    const { options, operands } = readOptions(args, ['-t', '--target-directory', '-o', '--output', '-O', '-C', '-d', '-Path', '-LiteralPath', '-FilePath', '-Destination', '-Value', '-OutFile', '-ItemType', '-Encoding', '-Name', '-NewName', '-Filter', '-m', '--mode']);
    const option = (...names) => options.filter((item) => names.some((candidate) => candidate.toLowerCase() === item.name.toLowerCase())).map((item) => item.value).filter(Boolean);
    switch (name) {
        case 'tee': case 'touch': case 'mkdir': case 'md': case 'rm': case 'rmdir': case 'rd': case 'del': case 'erase': case 'ri': case 'unlink': case 'truncate': case 'shred':
        case 'remove-item': case 'clear-content': case 'clc':
            return [...operands, ...option('-Path', '-LiteralPath')];
        case 'mv': case 'move': case 'mi': case 'move-item': case 'ren': case 'rni': case 'rename-item':
            return [...operands, ...option('-t', '--target-directory', '-Path', '-LiteralPath', '-Destination')];
        case 'cp': case 'copy': case 'cpi': case 'copy-item': case 'install': case 'ln': case 'rsync': case 'scp': case 'xcopy': case 'robocopy': {
            const named = option('-t', '--target-directory', '-Destination');
            if (named.length) return named;
            return name === 'robocopy' ? operands.slice(1, 2) : operands.slice(-1);
        }
        case 'chmod': case 'chown': return operands.slice(1);
        case 'sed': case 'perl': {
            if (!args.some((arg) => /^-[a-zA-Z]*i|^--in-place/.test(arg))) return [];
            return args.some((arg) => /^-[a-z]*e$|^--expression/.test(arg)) ? operands.slice(1) : operands.slice(1);
        }
        case 'dd': return args.filter((arg) => arg.startsWith('of=')).map((arg) => arg.slice(3));
        case 'curl': case 'wget': return option('-o', '--output', '-O', '--output-document');
        case 'tar': return option('-C');
        case 'unzip': return option('-d');
        case 'set-content': case 'sc': case 'add-content': case 'ac': case 'out-file': case 'tee-object': case 'new-item': case 'ni': case 'export-csv': case 'export-clixml':
            { const named = option('-Path', '-LiteralPath', '-FilePath'); return named.length ? named : operands.slice(0, 1); }
        case 'invoke-webrequest': case 'iwr': case 'invoke-restmethod': case 'irm': return option('-OutFile');
        default: return [];
    }
}

function checkShellSearch(ctx, name, args, segment, source) {
    const valued = ['-e', '--regexp', '-f', '--file', '-g', '--glob', '--iglob', '-t', '--type', '-A', '-B', '-C', '-m', '--max-count', '--include', '--exclude', '--exclude-dir',
        '-Pattern', '-Path', '-LiteralPath', '-Include', '-Exclude', '-Context', '-Encoding'];
    const { options, operands } = readOptions(args, valued);
    const values = (...names) => options.filter((item) => names.some((candidate) => candidate.toLowerCase() === item.name.toLowerCase())).map((item) => item.value).filter(Boolean);
    const patternGiven = values('-e', '--regexp', '-f', '--file', '-Pattern').length > 0;
    let roots = [...(patternGiven ? operands : operands.slice(1)), ...values('-Path', '-LiteralPath')];
    const isPowerShellSearch = name === 'select-string' || name === 'sls';
    const isRecursiveByDefault = /^(rg|ag|ack)$/.test(name);
    const recursive = isRecursiveByDefault || options.some((item) => /^(-[a-zA-Z]*[rR][a-zA-Z]*|--(dereference-)?recursive)$/.test(item.name)) && /grep$/.test(name) || (name === 'findstr' && args.some((arg) => /^\/s$/i.test(arg)));
    const globs = [
        ...values('-g', '--glob', '--iglob'), ...values('--include', '-Include').flatMap(splitGlobs),
        ...values('--exclude', '-Exclude').flatMap(splitGlobs).map((glob) => `!${glob}`), ...values('--exclude-dir').map((glob) => `!${glob}/**`),
    ];
    const attached = args.map((arg) => /^-t(\w+)$/.exec(arg)?.[1]).find(Boolean);
    const type = /^(rg|ag|ack)$/.test(name) ? values('-t', '--type')[0] ?? attached : undefined;

    if (!roots.length && source) {
        const listed = readOptions(source.args, ['-name', '-iname', '-type', '-maxdepth', '-mindepth', '-path', '-Path', '-Filter', '-Include', '-Exclude', '-Depth', '-LiteralPath']);
        const from = (...names) => listed.options.filter((item) => names.some((candidate) => candidate.toLowerCase() === item.name.toLowerCase())).map((item) => item.value).filter(Boolean);
        roots = [...listed.operands.filter((item) => item !== '!'), ...from('-Path', '-LiteralPath')];
        globs.push(...from('-name', '-iname', '-Filter', '-Include').flatMap(splitGlobs), ...from('-Exclude').flatMap(splitGlobs).map((glob) => `!${glob}`));
        for (const root of roots.length ? roots : ['.']) checkSearch(ctx, realPath(root, ctx.cwd), globs);
        return;
    }
    if (!roots.length) {
        if (recursive && !(segment.piped && !segment.fromXargs)) roots = ['.'];
        else return;
    }
    for (const root of roots) {
        checkPathWords(ctx, [root], recursive);
        const path = realPath(root, ctx.cwd);
        let isDirectory = false;
        try { isDirectory = statSync(path).isDirectory(); } catch { }
        if (isDirectory && (recursive || isPowerShellSearch)) checkSearch(ctx, path, globs, type);
    }
}

const CHECK_SCRIPT = /^(build|compile|lint|eslint|stylelint|typecheck|type-check|check-types|check:types|types|tsc|format:check|check:format|prettier:check)(:[\w-]+)*$/;
const UNSAFE_SCRIPT_NAME = /(^|[:-])(fix|write|test|tests|e2e|watch|dev|deploy|release|publish)($|[:-])/;
const SCRIPT_RUNS_TESTS = /(^|[\s;&|"'(])(vitest|jest|mocha|ava|cypress|playwright|karma|pytest)(\s|$)|\b(npm|pnpm|yarn|bun|ng|react-scripts|turbo|nx|lerna)\s+(run\s+|-\S+\s+)*(\S*:)?(test|e2e)\b|\s--test\b/;
const SCRIPT_CHANGES_FILES = /\s(--fix|--write|-w)\b/;
const CHECK_TOOLS = {
    eslint: { flags: ['--quiet', '--no-warn-ignored'], valued: ['--ext', '--max-warnings'] },
    stylelint: { flags: ['--quiet'], valued: ['--max-warnings'] },
    tsc: { flags: ['--noEmit', '--pretty'], valued: ['-p', '--project'], required: '--noEmit' },
    prettier: { flags: ['--check', '-c'], valued: [], required: '--check' },
    ruff: { verbs: { check: {}, format: { required: '--check' } }, flags: ['--check', '-q', '--quiet', '--no-cache'], valued: [] },
    black: { flags: ['--check', '-q', '--quiet'], valued: [], required: '--check' },
    mypy: { flags: ['--strict'], valued: [] },
    flake8: { flags: [], valued: [] },
    rubocop: { flags: ['--parallel'], valued: [] },
    go: { verbs: { build: {}, vet: {} }, flags: ['-v'], valued: ['-tags'] },
    cargo: {
        verbs: { check: {}, build: {}, clippy: {}, fmt: { required: '--check' } },
        flags: ['--check', '--all', '--workspace', '--all-targets', '--all-features', '--locked', '--offline', '--release', '-q'], valued: ['-p', '--package', '-D', '-W'],
    },
    dotnet: { verbs: { build: {}, format: { required: '--verify-no-changes' } }, flags: ['--no-restore', '--nologo', '--verify-no-changes'], valued: ['-c', '--configuration'] },
    mvn: {
        operand: /^(compile|test-compile|(checkstyle|pmd|spotbugs|spotless|ktlint|detekt):check)$/,
        flags: ['-q', '-B', '-o', '-ntp', '-am', '--batch-mode', '--quiet', '-DskipTests', '-DskipITs', '-Dmaven.test.skip=true'], valued: ['-pl', '-f'],
    },
    gradle: {
        operand: /^(:?[\w-]+:)*:?(classes|testClasses|compile\w*|lint(?!\w*Fix)\w*|ktlintCheck|detekt|spotlessCheck|(checkstyle|pmd|spotbugs)(Main|Test))$/,
        flags: ['-q', '--quiet', '--offline', '--no-daemon', '--console=plain', '--stacktrace'], valued: ['-p', '-x'],
    },
};
CHECK_TOOLS.mvnw = CHECK_TOOLS.mvn;
CHECK_TOOLS.gradlew = CHECK_TOOLS.gradle;

function isSafeScript(scripts, name, visited = []) {
    if (typeof scripts[name] !== 'string') return false;
    if (visited.includes(name)) return true;
    return [`pre${name}`, name, `post${name}`].every((key) => {
        const body = scripts[key];
        if (typeof body !== 'string') return true;
        if (SCRIPT_RUNS_TESTS.test(body) || SCRIPT_CHANGES_FILES.test(body) || isDeploy(body.split(/\s+/))) return false;
        return [...body.matchAll(/\b(?:npm|pnpm|yarn|bun)\s+run\s+([\w:-]+)/g)].every((match) => isSafeScript(scripts, match[1], [...visited, name]));
    });
}

function isCheckScript(ctx, words) {
    const { options, operands } = readOptions(words.slice(1), ['--prefix', '--cwd', '-C', '--dir']);
    if (!isInside(realPath('.', ctx.cwd), ctx.project)) return false;
    if (words.includes('--') || options.some(({ name }) => !['--prefix', '--cwd', '-C', '--dir', '--silent', '-s'].includes(name))) return false;
    const needsRun = /^(npm|bun)$/.test(commandName(words[0]));
    if (needsRun && operands[0] !== 'run') return false;
    const [script, ...extra] = operands[0] === 'run' ? operands.slice(1) : operands;
    if (extra.length || !CHECK_SCRIPT.test(script ?? '') || UNSAFE_SCRIPT_NAME.test(script)) return false;
    const folder = realPath(options.findLast(({ value }) => value)?.value ?? '.', ctx.cwd);
    if (!isInside(folder, ctx.project)) return false;
    try { return isSafeScript(JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8')).scripts ?? {}, script); } catch { return false; }
}

function isCheckTool(ctx, words) {
    const name = commandName(words[0]);
    if (/[\\/]/.test(words[0]) && !(/^(mvnw|gradlew)$/.test(name) && isInside(realPath(words[0], ctx.cwd), ctx.project))) return false;
    const tool = Object.hasOwn(CHECK_TOOLS, name) ? CHECK_TOOLS[name] : null;
    if (!tool || !isInside(realPath('.', ctx.cwd), ctx.project)) return false;
    const verb = tool.verbs ? words[1] : undefined;
    if (tool.verbs && !Object.hasOwn(tool.verbs, verb ?? '')) return false;
    const args = words.slice(tool.verbs ? 2 : 1).filter((word) => word !== '--');
    const { options, operands } = readOptions(args, tool.valued);
    if (options.some(({ name: option }) => !tool.flags.includes(option) && !tool.valued.includes(option) && !tool.flags.includes(args.find((arg) => arg.startsWith(`${option}=`))))) return false;
    if (operands.includes('false') || options.some(({ value }) => value && !isInside(realPath(value, ctx.cwd), ctx.project))) return false;
    const required = tool.verbs?.[verb].required ?? tool.required;
    if (required && !args.includes(required)) return false;
    return !tool.operand || (operands.length > 0 && operands.every((operand) => tool.operand.test(operand)));
}

function isCompileOrLint(ctx, words) {
    const name = commandName(words[0]);
    if (/^(npm|pnpm|yarn|bun)$/.test(name)) return !/[\\/]/.test(words[0]) && isCheckScript(ctx, words);
    if (name === 'npx') return isCheckTool(ctx, words.slice(1));
    if (/^(poetry|uv)$/.test(name) && words[1] === 'run' || name === 'bundle' && words[1] === 'exec') return words.length > 2 && isCheckTool(ctx, words.slice(2));
    if (/^(python3?|py)$/.test(name) && words[1] === '-m') return /^(ruff|mypy|flake8|black)$/.test(words[2] ?? '') && isCheckTool(ctx, words.slice(2));
    return isCheckTool(ctx, words);
}

const AUDIT_OPTION = /^(--json|--audit-level=\w+|--omit=\w+)$/;

function isAuditQuery(words) {
    if (words[0] !== 'npm' || words[1] !== 'audit') return false;
    const { options, operands } = readOptions(words.slice(2), ['--audit-level', '--omit']);
    return !operands.length && options.every(({ name, value }) => AUDIT_OPTION.test(value === undefined ? name : `${name}=${value}`));
}

function isAudit(ctx, words) {
    if (!isInside(realPath('.', ctx.cwd), ctx.project)) return false;
    if (isAuditQuery(words)) return true;
    if (words.length !== 3 || words[0] !== 'npm' || words[1] !== 'run' || words[2] !== 'audit') return false;
    const scripts = packageScripts(ctx, '.');
    return typeof scripts.audit === 'string' && !scripts.preaudit && !scripts.postaudit && isAuditQuery(scripts.audit.trim().split(/\s+/));
}

const TEST_RUNNERS = /^(jest|vitest|mocha|ava|karma|pytest|tox|nox|rspec|phpunit|pest|behave|cucumber|cucumber-js|ctest)$/;
const TEST_VERBS = /^(go|cargo|dotnet|flutter|dart|mix|deno|bun|ng|make|just|task|rake|artisan|turbo|nx|lerna|swift|sbt|react-scripts|playwright|detox|maestro)$/;
const TEST_SCRIPT = /(^|[:-])(t|tests?|e2e|spec)($|[:-])/;
const TEST_SELECTOR = /^(-t|-k|-m|-g|-run|--run|--grep|--filter|--testPathPatterns?|--testNamePattern|--test-name-pattern|--spec|--include|--plain-name|--name|--tags|--example)(=|$)/;
const MAVEN_SELECTOR = /^-D(test|it\.test|cucumber\.[\w.]+)=/;
const isTestFile = (word) => !word.startsWith('-') && !word.includes('...') && !word.includes('**') && /::|[^./\\][/\\][^/\\]|^\.[/\\][^/\\]|\.\w+$/.test(word);

function packageScripts(ctx, folder) {
    try { return JSON.parse(readFileSync(join(realPath(folder, ctx.cwd), 'package.json'), 'utf8')).scripts ?? {}; } catch { return {}; }
}

function scriptRunsTests(scripts, name, visited = []) {
    if (visited.includes(name)) return false;
    return [`pre${name}`, name, `post${name}`].some((key) => typeof scripts[key] === 'string' && (SCRIPT_RUNS_TESTS.test(scripts[key])
        || [...scripts[key].matchAll(/\b(?:npm|pnpm|yarn|bun)\s+run\s+([\w:-]+)/g)].some((match) => scriptRunsTests(scripts, match[1], [...visited, name]))));
}

function testRun(ctx, words) {
    if (!words.length) return null;
    const name = commandName(words[0]);
    const args = words.slice(1);
    const scope = (rest) => (rest.some((word) => TEST_SELECTOR.test(word) || isTestFile(word)) ? 'selected' : 'full');
    if (/^(npx|bunx|uvx)$/.test(name)) return testRun(ctx, args.slice(args.findIndex((arg) => !arg.startsWith('-'))));
    if (/^(poetry|uv|pipenv)$/.test(name)) return args[0] === 'run' ? testRun(ctx, args.slice(1)) : null;
    if (name === 'bundle') return args[0] === 'exec' ? testRun(ctx, args.slice(1)) : null;
    if (name === 'php') return testRun(ctx, args);
    if (/^(python3?|py)$/.test(name)) return args[0] === '-m' && /^(pytest|unittest|tox|nox|behave)$/.test(args[1] ?? '') ? scope(args.slice(2)) : null;
    if (/^(docker|docker-compose|podman)$/.test(name)) {
        const start = args.findIndex((arg) => /^(run|exec)$/.test(arg));
        if (start === -1) return null;
        return args.slice(start + 1).reduce((found, _, index, rest) => found ?? testRun(ctx, rest.slice(index)), null);
    }
    if (/^(npm|pnpm|yarn|bun)$/.test(name)) {
        const { options, operands } = readOptions(args, ['--prefix', '--cwd', '-C', '--dir', '--filter', '-w', '--workspace']);
        if (/^(exec|dlx|x)$/.test(operands[0] ?? '')) return testRun(ctx, operands.slice(1));
        const script = /^(run|run-script)$/.test(operands[0] ?? '') ? operands[1] : operands[0];
        if (!script) return null;
        if (/^(pnpm|yarn)$/.test(name) && TEST_RUNNERS.test(script)) return testRun(ctx, args.slice(args.indexOf(script)));
        const direct = script === operands[0];
        const known = direct && name === 'npm' ? /^(t|tst|test)$/.test(script) : TEST_SCRIPT.test(script);
        const folder = options.find((option) => /^(--prefix|--cwd|-C|--dir)$/.test(option.name))?.value ?? '.';
        if (!known && ((direct && name === 'npm') || !scriptRunsTests(packageScripts(ctx, folder), script))) return null;
        return scope(args.slice(args.indexOf(script) + 1));
    }
    if (/^mvnw?$/.test(name)) {
        if (args.some((arg) => /^-D(skipTests|maven\.test\.skip)(=true)?$/.test(arg))) return null;
        if (!args.some((arg) => /^(test|integration-test|package|verify|install|deploy|(surefire|failsafe):.*)$/.test(arg))) return null;
        return args.some((arg) => MAVEN_SELECTOR.test(arg)) ? 'selected' : 'full';
    }
    if (/^gradlew?$/.test(name)) {
        const { operands, options } = readOptions(args, ['-x', '-p', '--tests', '--exclude-task']);
        const skipped = options.some((option) => /^(-x|--exclude-task)$/.test(option.name) && /(^|:)(test|check)$/.test(option.value ?? ''));
        if (skipped || !operands.some((task) => /(^|:)(test|check|build|\w*Test|test\w*UnitTest)$/.test(task))) return null;
        return options.some((option) => option.name === '--tests') ? 'selected' : 'full';
    }
    if (name === 'node') return args.includes('--test') ? scope(args) : null;
    if (name === 'cypress') return /^(run|open)$/.test(args[0] ?? '') ? scope(args.slice(1)) : null;
    if (TEST_RUNNERS.test(name)) return scope(args);
    if (TEST_VERBS.test(name)) {
        const verb = args.findIndex((arg) => /^test(:|$)/.test(arg));
        if (verb === -1) return null;
        const rest = args.slice(verb + 1);
        return name === 'cargo' && rest[0] && !rest[0].startsWith('-') ? 'selected' : scope(rest);
    }
    return null;
}

const COMPILE_SCRIPT = /^(build|compile|typecheck|type-check|check-types|check:types|types|tsc)(:|$)/;
const LINT_SCRIPT = /^(lint|eslint|stylelint|format:check|check:format|prettier:check)(:|$)/;
const RUN_SCRIPT = /^(dev|start|serve|preview|watch|test|t|e2e|format)(:|$)/;
const LINT_TOOLS = /^(eslint|stylelint|oxlint|flake8|pylint|rubocop|golangci-lint|staticcheck|swiftlint|ktlint|detekt|shellcheck|hadolint)$/;
const COMPILE_TOOLS = /^(tsc|vue-tsc|mypy|pyright|javac|kotlinc|webpack|rollup|tsup)$/;
const BUILD_VERBS = /^(vite|next|nuxt|astro|ng|flutter|go|cargo|dotnet|swift)$/;
const LINT_TASK = /(^|:)(lint\w*|ktlint\w*|detekt\w*|spotless\w*|(checkstyle|pmd|spotbugs)\w*)$/;
const COMPILE_TASK = /(^|:)(classes|testClasses|compile\w*|assemble\w*|build)$/;

function scriptKind(scripts, name, visited = []) {
    if (LINT_SCRIPT.test(name)) return 'lint';
    if (COMPILE_SCRIPT.test(name)) return 'compile';
    if (RUN_SCRIPT.test(name) || visited.includes(name) || typeof scripts[name] !== 'string') return null;
    const kinds = scripts[name].split(/&&|\|\||[;|&]/).map((part) => {
        const words = part.trim().split(/\s+/);
        const nested = /^(npm|pnpm|yarn|bun)$/.test(words[0]) && words[1] === 'run' ? words[2] : null;
        return nested ? scriptKind(scripts, nested, [...visited, name]) : checkKind(null, words);
    });
    return kinds.find((kind) => kind === 'lint') ?? kinds.find(Boolean) ?? null;
}

function checkKind(ctx, words) {
    if (!words.length) return null;
    const name = commandName(words[0]);
    const args = words.slice(1);
    const verb = args.find((arg) => !arg.startsWith('-')) ?? '';
    if (args.some((arg) => /^(--version|--help|-h|--init)$/.test(arg))) return null;
    if (/^(npx|bunx|uvx)$/.test(name)) { const start = args.findIndex((arg) => !arg.startsWith('-')); return start === -1 ? null : checkKind(ctx, args.slice(start)); }
    if (/^(poetry|uv|pipenv)$/.test(name)) return args[0] === 'run' ? checkKind(ctx, args.slice(1)) : null;
    if (name === 'bundle') return args[0] === 'exec' ? checkKind(ctx, args.slice(1)) : null;
    if (/^(python3?|py)$/.test(name)) return args[0] === '-m' ? checkKind(ctx, args.slice(1)) : null;
    if (/^(docker|docker-compose|podman)$/.test(name)) {
        const start = args.findIndex((arg) => /^(run|exec)$/.test(arg));
        return start === -1 ? null : args.slice(start + 1).reduce((found, _, index, rest) => found ?? checkKind(ctx, rest.slice(index)), null);
    }
    if (/^(npm|pnpm|yarn|bun)$/.test(name)) {
        const { options, operands } = readOptions(args, ['--prefix', '--cwd', '-C', '--dir', '--filter', '-w', '--workspace']);
        if (/^(exec|dlx|x)$/.test(operands[0] ?? '')) return checkKind(ctx, operands.slice(1));
        const explicit = /^(run|run-script)$/.test(operands[0] ?? '');
        const script = explicit ? operands[1] : operands[0];
        if (!script || (!explicit && name === 'npm')) return null;
        const folder = options.find((option) => /^(--prefix|--cwd|-C|--dir)$/.test(option.name))?.value ?? '.';
        return scriptKind(ctx ? packageScripts(ctx, folder) : {}, script);
    }
    if (/^mvnw?$/.test(name)) {
        if (args.some((arg) => /^(checkstyle|pmd|spotbugs|spotless|ktlint|detekt):/.test(arg))) return 'lint';
        return args.some((arg) => /^(compile|test-compile|package|install|verify)$/.test(arg)) ? 'compile' : null;
    }
    if (/^gradlew?$/.test(name)) {
        const { operands } = readOptions(args, ['-x', '-p', '--tests', '--exclude-task']);
        return operands.some((task) => LINT_TASK.test(task)) ? 'lint' : operands.some((task) => COMPILE_TASK.test(task)) ? 'compile' : null;
    }
    if (name === 'prettier') return args.some((arg) => /^(--check|-c|--list-different|-l)$/.test(arg)) ? 'lint' : null;
    if (name === 'ruff') return verb === 'check' || args.includes('--check') ? 'lint' : null;
    if (name === 'black') return args.includes('--check') ? 'lint' : null;
    if (name === 'biome') return /^(check|lint|ci)$/.test(verb) ? 'lint' : null;
    if (LINT_TOOLS.test(name)) return 'lint';
    if (COMPILE_TOOLS.test(name)) return 'compile';
    if ((name === 'go' && verb === 'vet') || (name === 'cargo' && (verb === 'clippy' || (verb === 'fmt' && args.includes('--check'))))
        || (name === 'dotnet' && verb === 'format' && args.includes('--verify-no-changes')) || (name === 'flutter' && verb === 'analyze') || (/^(ng|next|make|just|task)$/.test(name) && verb === 'lint')) return 'lint';
    if ((BUILD_VERBS.test(name) && verb === 'build') || (name === 'cargo' && verb === 'check') || (/^(make|just|task)$/.test(name) && /^(build|compile)$/.test(verb))) return 'compile';
    return null;
}

function checkOwner(ctx, words) {
    if (ctx.agent === REVIEWER) return;
    const kind = checkKind(ctx, words);
    if (kind === 'lint') deny(`Lint e conferência de estilo são papel só do reviewer-agent. O ${ctx.agent} não executa: declare NÃO VALIDADO e siga.`);
    if (kind === 'compile' && !ENGINEERS.has(ctx.agent)) deny(`Compilação é papel do reviewer-agent e, uma única vez no fim das tarefas, do engenheiro. O ${ctx.agent} não executa.`);
}

const BROWSERS = /^(chrome|google-chrome(-stable)?|chromium(-browser)?|msedge|microsoft-edge|firefox|safari|brave|opera|iexplore)$/;
const PAGE_AUDITS = /^(lighthouse|pa11y|percy|chromatic|backstop|capture-website|wkhtmltoimage)$/;
const OPENERS = /^(start|start-process|saps|open|xdg-open|explorer|invoke-item|ii|wslview|sensible-browser)$/;
const BROWSER_CODE = /['"](playwright(-core)?|@playwright\/test|puppeteer(-core)?|selenium-webdriver|webdriverio)['"]|\b(chromium|firefox|webkit|puppeteer)\.(launch|connect)|\b(from|import)\s+(selenium|playwright)\b/;
const APP_SERVERS = /^(dev|start|serve|preview)(:|$)/;
const PACKAGE_MANAGERS = /^(npm|pnpm|yarn|bun)$/;
const PACKAGE_CHANGES = /^(install|i|add|ci|remove|uninstall|update)$/;
const FOLDER_OPTIONS = ['--prefix', '--cwd', '-C', '--dir'];
const SOURCE_FILE = /\.([cm]?[jt]sx?|py)$/i;

function packageScript(words) {
    const { options, operands } = readOptions(words.slice(1), [...FOLDER_OPTIONS, '--filter', '-w', '--workspace']);
    return {
        script: (/^(run|run-script)$/.test(operands[0] ?? '') ? operands[1] : operands[0]) ?? '',
        folder: options.find((option) => FOLDER_OPTIONS.includes(option.name))?.value ?? '.',
    };
}

function opensBrowser(ctx, words, code = '', visited = []) {
    const name = commandName(words[0]).replace(/(?<=.)@[\w.^~-]+$/, '');
    const args = words.slice(1);
    const verb = args.find((arg) => !arg.startsWith('-')) ?? '';
    if (BROWSERS.test(name) || PAGE_AUDITS.test(name)) return true;
    if (OPENERS.test(name)) return args.some((arg) => /^https?:|\.html?$|^localhost/i.test(arg) || BROWSERS.test(commandName(arg)));
    if (name === 'playwright') {
        return /^(open|codegen|screenshot|pdf|cr|ff|wk|run-server|launch-server|show-report|show-trace)$/.test(verb)
            || (verb === 'test' && args.some((arg) => /^(--ui(-\w+)?|--headed|--debug|--update-snapshots|-u)(=|$)/.test(arg)));
    }
    if (name === 'cypress') return verb === 'open' || args.includes('--headed');
    if (PACKAGE_MANAGERS.test(name)) {
        if (args.some((arg) => /^(--headed|--ui|--update-snapshots)$/.test(arg))) return true;
        const { script, folder } = packageScript(words);
        const body = packageScripts(ctx, folder)[script];
        if (typeof body !== 'string' || visited.includes(script)) return false;
        return body.split(/&&|\|\||[;|&]/).some((part) => {
            const inner = part.trim().split(/\s+/);
            return opensBrowser(ctx, inner[0] === 'npx' ? inner.slice(1) : inner, '', [...visited, script]);
        });
    }
    if (INTERPRETERS.has(name) || /^(tsx|ts-node)$/.test(name)) {
        if (args.includes('--test') || args[0] === '-m') return false;
        if (BROWSER_CODE.test(code) || args.some((arg) => BROWSER_CODE.test(arg))) return true;
        return args.filter((arg) => SOURCE_FILE.test(arg)).some((arg) => {
            try { return BROWSER_CODE.test(readFileSync(realPath(arg, ctx.cwd), 'utf8')); } catch { return false; }
        });
    }
    return false;
}

function opensDevice(ctx, words, visited = []) {
    const name = commandName(words[0]).replace(/(?<=.)@[\w.^~-]+$/, '');
    const args = words.slice(1);
    const text = args.join(' ');
    const verb = args.find((arg) => !arg.startsWith('-')) ?? '';
    if (name === 'emulator') return !/^-(list-avds|version|help\S*)$/.test(args[0] ?? '-help');
    if (name === 'adb') return /(^|\s)(install(-multiple)?|(shell|exec-out)\s+(am\s+(start|instrument)|monkey|screencap|screenrecord|input))(\s|$)/.test(text);
    if (name === 'xcrun') return /(^|\s)(simctl\s+(boot|launch|install|openurl|io)|devicectl\s+device\s+(install|process))(\s|$)/.test(text);
    if (name === 'open') return /simulator/i.test(text);
    if (name === 'flutter') return /^(run|install|attach|screenshot)$/.test(verb) || (verb === 'emulators' && args.includes('--launch'));
    if (name === 'react-native') return /^(run-android|run-ios)$/.test(verb);
    if (name === 'expo') return /^(start|run:android|run:ios)$/.test(verb);
    if (/^(cap|capacitor|cordova|ionic)$/.test(name)) return args.some((arg) => /^(run|emulate|open|serve)$/.test(arg));
    if (/^gradlew?$/.test(name)) return args.some((arg) => /^(:?[\w-]+:)*install\w*(Debug|Release)$/.test(arg));
    if (name === 'maestro') return verb === 'studio';
    if (/^(scrcpy|native-run|ios-deploy)$/.test(name)) return true;
    if (!PACKAGE_MANAGERS.test(name)) return false;
    const { script, folder } = packageScript(words);
    if (/^(android|ios)(:|$)/.test(script)) return true;
    const body = packageScripts(ctx, folder)[script];
    if (typeof body !== 'string' || visited.includes(script)) return false;
    return body.split(/&&|\|\||[;|&]/).some((part) => {
        const inner = part.trim().split(/\s+/);
        return opensDevice(ctx, inner[0] === 'npx' ? inner.slice(1) : inner, [...visited, script]);
    });
}

function startsApp(words) {
    const name = commandName(words[0]);
    if (PACKAGE_MANAGERS.test(name)) return APP_SERVERS.test(packageScript(words).script);
    const { operands } = readOptions(words.slice(1), ['--port', '--host', '-p', '-c', '--config']);
    if (name === 'vite') return !words.some((word) => /^(--version|--help)$/.test(word)) && (!operands.length || /^(dev|serve|preview)$/.test(operands[0]));
    if (/^(next|nuxt|astro|ng|remix|react-native)$/.test(name)) return /^(dev|start|serve|preview)$/.test(operands[0] ?? '');
    return /^(http-server|live-server|serve)$/.test(name);
}

function checkBrowser(ctx, words, segment) {
    const name = commandName(words[0]);
    if (PACKAGE_MANAGERS.test(name) && PACKAGE_CHANGES.test(words[1] ?? '')) return;
    const start = /^(npx|bunx)$/.test(name) ? words.findIndex((word, index) => index > 0 && !word.startsWith('-')) : 0;
    if (start === -1) return;
    const direct = words.slice(start);
    const sources = segment.piped ? (segment.upstream ?? []).filter((word) => SOURCE_FILE.test(word)) : [];
    const slices = RUNNERS.has(name) && !INTERPRETERS.has(name)
        ? words.map((_, index) => words.slice(index)).filter((slice, index) => index === start || !BROWSERS.test(commandName(slice[0])) || slice.some((word) => /^(https?:|--headless|--screenshot)/.test(word)))
        : [[...words, ...sources]];
    if (slices.some((slice) => opensBrowser(ctx, slice, segment.heredoc))) deny(`O ${ctx.agent} não abre a interface no navegador nem captura a tela. ${USER_CHECKS}`);
    if (opensDevice(ctx, direct)) deny(`O ${ctx.agent} não abre o aplicativo em emulador nem em aparelho. ${USER_CHECKS}`);
    if (/^(tech-lead|frontend|mobile)-agent$/.test(ctx.agent) && startsApp(direct)) deny(`O ${ctx.agent} não sobe a aplicação: quem sobe é o usuário. ${USER_CHECKS}`);
}

const VARIABLE_CHANGES = /^(unset|read|export|declare|typeset|local|readonly|mapfile|readarray|eval|source|let|printf|for)$/;

function trackVariables(state, segment, words) {
    if (words.length) {
        if (segment.words.some((word) => VARIABLE_CHANGES.test(word) || word === '.')) state.variables.clear();
        return;
    }
    for (const word of segment.words) {
        const [, name, value] = /^([A-Za-z_]\w*)=([\s\S]*)$/.exec(word) ?? [];
        if (!name || segment.grouped || segment.piped || /[$`]/.test(value)) state.variables.delete(name ?? word.split(/\+?=/)[0]);
        else state.variables.set(name, value);
    }
}

function expandWords(state, words) {
    return words.flatMap((word) => {
        const [, plain, braced] = /^\$(?:(\w+)|\{(\w+)\})$/.exec(word) ?? [];
        const value = state.variables.get(plain ?? braced);
        return value === undefined ? [word] : value.split(/\s+/).filter(Boolean);
    });
}

function askForTests(ctx, words) {
    const run = ctx.agent === QUALITY ? null : testRun(ctx, words);
    if (!run) return;
    const command = words.join(' ');
    const question = run === 'selected'
        ? `Aprova a execução dos testes criados? O ${ctx.agent} vai rodar só os testes indicados no comando: ${command}`
        : `ATENÇÃO, SUÍTE COMPLETA: o ${ctx.agent} quer rodar todos os testes, o que é papel só do quality-agent. Aprova mesmo assim? Comando: ${command}`;
    if (!ctx.asks.includes(question)) ctx.asks.push(question);
}

function analyzeSegment(ctx, segment, shell, state) {
    const { redirects } = segment;
    const words = stripPrefix(shell === 'PowerShell' ? stripVariable(segment.words) : segment.words);
    const original = segment.words;
    const name = commandName(words[0]);
    const args = words.slice(1);
    const lower = args.map((arg) => arg.toLowerCase());
    const again = (command, kind = shell) => analyzeShell(ctx, command, kind, state);

    if (READ_ONLY_SHELL.has(ctx.agent)) {
        const plain = words.length === original.length && !segment.grouped;
        const reads = (READERS[shell].has(name) && isSafeRead(name, args) || name === 'git' || isVersionQuery(words)) && !segment.words[0]?.includes('/');
        const checks = ctx.agent === REVIEWER && words.length > 0 && isCompileOrLint(ctx, words) || ctx.agent === SECURITY && isAudit(ctx, words);
        if (!plain || !(reads || checks)) {
            deny(`Comando fora da lista permitida ao ${ctx.agent}${ctx.agent === REVIEWER ? ', que só lê, compila e roda lint, sem testes e sem correção automática' : ', que usa o shell só para leitura'}: "${original.slice(0, 4).join(' ').slice(0, 80)}". Use Read, Grep e Glob, ou comandos simples de leitura, sem laço, variável ou substituição.${/^[gm]?awk$/.test(name) ? ' Para separar colunas, use cut.' : ''}`);
        }
        if (redirects.some(({ operator, target }) => operator.startsWith('>') && !DEVICES.test(target))) deny(`O ${ctx.agent} não grava arquivos.`);
        if (name === 'rg' && args.some((arg) => /^(--pre|--hostname-bin|--search-zip|-[a-zA-Z]*z)/.test(arg))) deny('Esta opção do rg executa outro programa e não é permitida.');
    }

    for (const { operator, target } of redirects) {
        if (DEVICES.test(target)) continue;
        if (operator.startsWith('>')) checkWrite(ctx, target, original.join(' '));
        else if (operator === '<') checkPathWords(ctx, [target]);
    }
    if (shell === 'Bash') trackVariables(state, segment, words);
    if (!words.length) { checkPathWords(ctx, original); return; }

    checkBrowser(ctx, words, segment);
    if (/^(bash|sh|zsh|dash|ksh)$/.test(name)) {
        const flag = args.findIndex((arg) => /^-[a-z]*c$/.test(arg));
        if (flag !== -1) again(args[flag + 1] ?? '', 'Bash');
        if (segment.heredoc) again(segment.heredoc, 'Bash');
    } else if (/^(powershell|pwsh)$/.test(name)) {
        if (lower.some((arg) => /^[-/]e(nc?|ncodedcommand|c)?$/.test(arg))) deny('Comando codificado não pode ser conferido e não é permitido.');
        const flag = lower.findIndex((arg) => /^[-/]c(ommand)?$/.test(arg));
        const start = flag !== -1 ? flag + 1 : args.findIndex((arg) => !arg.startsWith('-'));
        if (start !== -1 && !lower.includes('-file')) again(args.slice(start).join(' '), 'PowerShell');
    } else if (name === 'cmd') {
        const flag = lower.findIndex((arg) => /^\/{1,2}[ck]$/.test(arg));
        if (flag !== -1) again(args.slice(flag + 1).join(' '), 'Bash');
    } else if (/^(eval|iex|invoke-expression)$/.test(name)) again(args.filter((arg) => !/^-command$/i.test(arg)).join(' '));
    else if (/^(start-process|saps|start)$/.test(name)) {
        again(args.filter((arg) => !/^-(filepath|argumentlist|args|wait|nonewwindow|passthru)$/i.test(arg)).flatMap((arg) => arg.split(',')).join(' '));
    } else if (name === 'xargs') {
        let index = 0;
        while (args[index]?.startsWith('-')) index += /^-[nPILdsE]$/.test(args[index]) ? 2 : 1;
        if (args[index]) analyzeSegment(ctx, { words: args.slice(index), redirects: [], piped: true, fromXargs: true, heredoc: '', source: segment.source }, shell, state);
        return;
    } else if (name === 'find') {
        if (lower.includes('-delete')) deny('Exclusão recursiva não é permitida.');
        args.forEach((arg, index) => {
            if (!/^-(exec|execdir|ok|okdir)$/.test(arg)) return;
            const end = args.findIndex((item, position) => position > index && (item === ';' || item === '+'));
            const inner = args.slice(index + 1, end === -1 ? undefined : end).filter((item) => item !== '{}');
            analyzeSegment(ctx, { words: inner, redirects: [], piped: true, fromXargs: true, heredoc: '', source: { name, args: args.slice(0, index) } }, shell, state);
        });
    }

    if (/^(cd|chdir|pushd|set-location|sl|push-location)$/.test(name)) {
        const target = args.find((arg) => !arg.startsWith('-'));
        checkPathWords(ctx, args);
        if (target) ctx.cwd = realPath(target, ctx.cwd);
        return;
    }
    if (name === 'git') { checkGit(ctx, words, state); return; }
    if (name === 'gh') deny('O time não abre, altera nem integra PR. Isso é feito só por você, no GitHub.');

    askForTests(ctx, expandWords(state, words));
    if (!testRun(ctx, words)) checkOwner(ctx, words);
    const isPipedDelete = segment.source && /^(remove-item|ri|rm|del|erase|rd|rmdir)$/.test(name) && segment.source.args.some((arg) => /^-(r|recurse)/i.test(arg));
    for (let index = 0; index < words.length; index += 1) {
        const slice = words.slice(index);
        if (index > 0 && !RUNNERS.has(name)) break;
        if (isRecursiveDelete(commandName(slice[0]), slice.slice(1), shell) || isPipedDelete) deny('Exclusão recursiva não é permitida.');
        if (isDeploy(slice)) deny('Deploy e publicação são feitos por você, fora do time.');
        if (changesDatabase(slice, segment)) state.changesDatabase = true;
    }

    for (const target of writeTargets(name, args)) {
        if (!DEVICES.test(target)) checkWrite(ctx, target);
    }
    const { paths, programs } = pathWords(name, words);
    if ((INTERPRETERS.has(name) ? args : programs).some((arg) => /(^|[\\/'"\s=(])\.env(?!\.example)(?![a-z])/i.test(arg))) deny('O comando abre um arquivo que pode conter segredo.');
    if (/^(echo|printf|write-output|write-host)$/.test(name) && state.depth === 1) return;
    if (SEARCHERS.has(name)) { checkShellSearch(ctx, name, args, segment, segment.source); return; }
    const recursiveListing = LISTERS.has(name) && (/^(find|fd|tree)$/.test(name) || args.some((arg) => /^-(r|recurse)$|^-[a-z]*R/i.test(arg)));
    checkPathWords(ctx, programs.length ? paths : original, recursiveListing);
    if (recursiveListing && !args.some((arg) => !arg.startsWith('-'))) checkVaultReach(ctx, realPath('.', ctx.cwd), true);
}

function analyzeShell(ctx, source, shell, state) {
    if (state.depth > 8) deny('Comando aninhado demais para ser conferido.');
    state.depth += 1;
    const outerVariables = state.variables;
    state.variables = new Map();
    const { segments, nested } = parseShell(source.replace(/\r\n/g, '\n'), shell);
    if (READ_ONLY_SHELL.has(ctx.agent) && nested.length) deny(`Substituição de comando não é permitida ao ${ctx.agent}.`);
    segments.forEach((segment, index) => {
        const previous = segments[index - 1];
        if (segment.piped && previous) {
            const words = stripPrefix(previous.words);
            segment.upstream = previous.words;
            segment.source = LISTERS.has(commandName(words[0])) ? { name: commandName(words[0]), args: words.slice(1) } : previous.source;
        }
        state.words.push(...segment.words);
        analyzeSegment(ctx, segment, shell, state);
    });
    for (const inner of nested) analyzeShell(ctx, inner, shell, state);
    state.variables = outerVariables;
    state.depth -= 1;
}

function checkShell(ctx, tool, command = '') {
    if (ctx.agent === VAULT_AGENT) deny('O vault-agent não usa o shell.');
    if (mentionsVault(ctx, command)) deny('O comando cita o vault. Só o vault-agent o acessa, e nada do projeto pode citá-lo.');
    if (/\[(system\.)?io\.(file|directory)(info)?\]::(write|append|delete|copy|move|create|replace|open)/i.test(command)) {
        deny('Use as ferramentas de arquivo em vez de gravar pelo .NET.');
    }
    const state = { depth: 0, words: [], branchChanged: false, changesDatabase: false };
    analyzeShell(ctx, command, tool, state);
    if (state.changesDatabase) {
        const target = databaseTarget(state.words);
        if (target === 'remote') deny('Migration, carga e SQL destrutivo só em banco local ou descartável.');
        if (target === 'unknown') ctx.asks.push('O comando altera um banco, e o destino não está visível. Confirma que é local ou descartável?');
    }
}

export function decide(input, config, projectDir) {
    const ctx = createContext(input, config, projectDir);
    try {
        if (!AGENTS.has(ctx.agent)) deny('Agente não reconhecido pelo guard do time.');
        const toolInput = input.tool_input ?? {};
        switch (input.tool_name) {
            case 'Read': case 'Grep': case 'Glob': case 'Write': case 'Edit': case 'NotebookEdit': checkFileTool(ctx, input.tool_name, toolInput); break;
            case 'Skill': checkSkill(ctx, toolInput.skill); break;
            case 'Bash': case 'PowerShell': checkShell(ctx, input.tool_name, toolInput.command); break;
            default: deny('Ferramenta não prevista para o time.');
        }
    } catch (error) {
        if (error instanceof Verdict) return { decision: error.decision, reason: error.message };
        throw error;
    }
    return ctx.asks.length ? { decision: 'ask', reason: ctx.asks.join(' ') } : { decision: 'allow', reason: '' };
}

function main() {
    const configFile = join(dirname(fileURLToPath(import.meta.url)), '..', 'guard.config.json');
    const config = JSON.parse(readFileSync(configFile, 'utf8'));
    const input = JSON.parse(readFileSync(0, 'utf8'));
    const { decision, reason } = decide(input, config, process.env.CLAUDE_PROJECT_DIR || input.cwd);
    if (decision === 'allow') return;
    process.stdout.write(JSON.stringify({
        hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: decision, permissionDecisionReason: reason },
    }));
}

if (basename(process.argv[1] ?? '').toLowerCase() === 'guard.mjs') {
    try { main(); } catch (error) {
        process.stderr.write(`Guard do time falhou, e a ação foi bloqueada: ${error.message}\n`);
        process.exitCode = 2;
    }
}
