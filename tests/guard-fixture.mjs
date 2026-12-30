import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

export const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

function put(root, path, content = 'x\n') {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
}

export function createFixture() {
    const base = realpathSync.native(mkdtempSync(join(tmpdir(), 'squad-guard-')));
    const project = join(base, 'work', 'project');
    const vault = join(base, 'notes', 'test-vault');
    put(project, 'src/app.js');
    put(project, 'src/util.js');
    put(project, 'README.md');
    put(project, 'assets/logo.png');
    put(project, 'config/.env', 'TOKEN=1\n');
    put(project, '.env', 'TOKEN=1\n');
    put(project, '.env.example', 'TOKEN=example\n');
    put(project, 'package.json', JSON.stringify({ scripts: {
        build: 'vite build', lint: 'eslint src test', typecheck: 'tsc --noEmit', test: 'vitest run', format: 'prettier --write .',
        'build:api': 'npm run test && tsc', 'build:all': 'npm run build:api', 'lint:fix': 'eslint --fix .', 'lint:web': 'eslint --fix web',
        compile: 'tsc', precompile: 'jest', 'format:check': 'prettier --check .', 'build:deploy': 'vercel deploy',
        dev: 'npm run build && vite', check: 'tsc && eslint .', 'design:check': 'node scripts/design-check.mjs', 'db:generate': 'prisma generate', e2e: 'npm run build && playwright test', shots: 'node src/shot.mjs', start: 'node server.js', phone: 'npm run build && flutter run', preview: 'vite preview',
    } }));
    put(project, 'web/package.json', JSON.stringify({ scripts: { build: 'vite build' } }));
    put(project, 'mvnw');
    put(project, 'gradlew');
    put(vault, '00-INÍCIO/Índice de Projetos.md');
    put(base, 'outside/file.txt');
    git(project, 'init', '-q', '-b', 'main');
    git(project, 'config', 'user.email', 'test@example.com');
    git(project, 'config', 'user.name', 'Test');
    git(project, 'add', 'src/app.js');
    git(project, 'commit', '-q', '-m', 'chore: initial commit');
    git(project, 'switch', '-q', '-c', 'feature/demo');
    symlinkSync(join(base, 'outside'), join(project, 'linked'), 'junction');
    symlinkSync(vault, join(project, 'linked-notes'), 'junction');
    return { base, project, vault, config: { vaultPath: vault }, cleanup: () => rmSync(base, { recursive: true, force: true }) };
}

export const toPosix = (path) => path.replace(/\\/g, '/').replace(/^([A-Za-z]):/, (_, drive) => `/${drive.toLowerCase()}`);
