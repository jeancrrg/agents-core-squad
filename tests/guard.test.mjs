import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { decide } from '../src/shared/hooks/guard.mjs';
import { createFixture, git, toPosix } from './guard-fixture.mjs';

const GUARD = fileURLToPath(new URL('../src/shared/hooks/guard.mjs', import.meta.url));
let fx;
before(() => { fx = createFixture(); });
after(() => fx.cleanup());

const call = (agent, tool, toolInput) =>
    decide({ agent_type: agent, tool_name: tool, tool_input: toolInput, cwd: fx.project }, fx.config, fx.project).decision;
const both = ['Bash', 'PowerShell'];

function shellTable(name, rows) {
    describe(name, () => {
        for (const [agent, command, expected, shells = both] of rows) {
            for (const shell of shells) {
                test(`${shell} ${agent}: ${command} -> ${expected}`, () => {
                    const text = typeof command === 'function' ? command() : command;
                    assert.equal(call(agent, shell, { command: text }), expected);
                });
            }
        }
    });
}

const lead = 'tech-lead-agent', back = 'backend-agent', rev = 'reviewer-agent', vaultAgent = 'vault-agent';
const B = ['Bash'], P = ['PowerShell'];

shellTable('reviewer compiles and lints', [
    ...['npm run build', 'npm run lint', 'npm run typecheck', 'npm run format:check', 'yarn build', 'pnpm lint', 'npm --prefix web run build',
        'npx tsc --noEmit', 'npx eslint src --max-warnings 0', 'npx prettier --check .', './mvnw -q compile', 'mvn -B -DskipTests test-compile',
        'mvn -pl api checkstyle:check', './gradlew classes', 'gradle :api:compileKotlin detekt', 'go build ./...', 'go vet ./...',
        'cargo check', 'cargo clippy -- -D warnings', 'cargo fmt --check', 'dotnet build --no-restore', 'dotnet format --verify-no-changes',
        'ruff check .', 'ruff format --check .', 'python -m mypy src', 'poetry run ruff check src', 'npm run lint 2>&1',
    ].map((command) => [rev, command, 'allow']),
    [rev, 'npm run build && npm run lint', 'allow', B], [rev, 'npm run lint | tail -20', 'allow', B], [rev, 'npm run build; npm run lint', 'allow', P],
    ...['npm test', 'npm run test', 'npm run format', 'npm run lint:fix', 'npm run lint:web', 'npm run build:api', 'npm run build:all', 'npm run compile',
        'npm run build:deploy', 'npm run build -- --outDir ../x', 'npm run missing', 'npm run build --prefix ../../outside', 'npm install', 'npx eslint --fix .',
        'npx eslint -o out.txt .', 'npx tsc', 'npx prettier .', 'npx prettier --write .', 'npx cowsay hi', 'mvn verify', 'mvn package', 'mvn test',
        'mvn compile test', 'mvn -Dexec.executable=x compile', 'mvn deploy', 'gradle build', 'gradle check', 'gradle test', './gradlew classes test',
        'gradle lintFix', '../../outside/mvnw compile', 'go test ./...', 'go vet -vettool=x ./...', 'go build -o x .', 'cargo test', 'cargo fmt',
        'cargo clippy --fix', 'dotnet test', 'dotnet format', 'ruff check --fix .', 'ruff format .', 'python -m pytest', 'python build.py',
        'npm run lint > out.txt', 'eslint .env', 'npx tsc --noEmit false', 'mvn -f ../../outside/pom.xml compile', 'gradle -p ../../outside classes',
    ].map((command) => [rev, command, 'deny']),
    [rev, 'npm run build && npm test', 'deny', B], [rev, 'CI=1 npm run build', 'deny', B],
    ...['architect-agent', 'security-agent'].flatMap((agent) => [[agent, 'npm run lint', 'deny'], [agent, 'mvn compile', 'deny']]),
]);

const SELECTED = ['npm test -- tests/order.test.js', 'npx jest src/order.test.js', 'npx vitest run -t "cancels order"', 'mvn -Dtest=OrderTest test',
    './mvnw verify -Dcucumber.filter.tags=@order', 'gradle test --tests OrderTest', 'python -m pytest tests/test_order.py -q', 'pytest -k order',
    'go test ./orders', 'go test -run TestOrder ./...', 'cargo test cancels_order', 'dotnet test --filter OrderTests', 'node --test tests/order.test.mjs',
    'npx playwright test tests/order.spec.ts', 'yarn test src/order.test.js'];
const FULL = ['npm test', 'npm t', 'npm run test', 'npm run build:api', 'npm run build:all', 'yarn test', 'pnpm test', 'npm test -- --watch=false', 'npx jest', 'npx vitest run',
    'mvn test', 'mvn clean verify -B', './mvnw package', 'mvn install', 'gradle build', './gradlew check', 'gradle :api:test', 'python -m pytest tests -q', 'poetry run pytest',
    'go test ./...', 'cargo test', 'dotnet test', 'node --test', 'docker compose exec app npm test', 'bash -c "npm test"', 'make test'];
const NOT_TESTS = ['npm run build', 'npm install -D vitest', 'python -m pip install pytest', 'mvn -DskipTests package', 'mvn test-compile', 'gradle build -x test',
    'npx playwright install', 'git log --grep test', 'grep -rn jest src', 'ls src'];

describe('test runs need approval', () => {
    const run = (agent, command) => decide({ agent_type: agent, tool_name: 'Bash', tool_input: { command }, cwd: fx.project }, fx.config, fx.project);
    for (const command of SELECTED) {
        test(`asks about created tests: ${command}`, () => {
            const { decision, reason } = run(back, command);
            assert.equal(decision, 'ask');
            assert.match(reason, /^Aprova a execução dos testes criados\?/);
        });
    }
    for (const command of FULL) {
        test(`warns about the full suite: ${command}`, () => {
            for (const agent of [back, lead, 'devops-agent']) {
                const { decision, reason } = run(agent, command);
                assert.equal(decision, 'ask');
                assert.match(reason, /SUÍTE COMPLETA/);
                assert.ok(reason.includes(agent));
            }
        });
    }
    for (const command of NOT_TESTS) test(`does not ask: ${command}`, () => assert.equal(run(back, command).decision, 'allow'));
    for (const command of [...SELECTED, ...FULL]) test(`quality agent runs freely: ${command}`, () => assert.equal(run('quality-agent', command).decision, 'allow'));
    test('asks only once for repeated runs', () => assert.equal(run(back, 'npm test; npm test').reason.match(/SUÍTE COMPLETA/g).length, 1));
    test('still refuses what is forbidden', () => assert.equal(run(back, 'npm test && git push').decision, 'deny'));
});

describe('agent identity', () => {
    for (const agent of [undefined, '', 'general-purpose']) {
        test(`refuses unknown agent ${agent}`, () => assert.equal(call(agent, 'Read', { file_path: 'src/app.js' }), 'deny'));
    }
    test('refuses a tool it does not know', () => assert.equal(call(back, 'Mystery', {}), 'deny'));
});

shellTable('git write', [
    [back, 'git add src/app.js', 'deny'], [back, 'git commit -m "feat: add x"', 'deny'], [back, 'git push', 'deny'],
    [back, 'git fetch', 'deny'], [back, 'git status', 'allow'], [back, 'git diff', 'allow'], [back, 'git show HEAD:src/app.js', 'allow'],
    [back, 'npm test && git push', 'deny', B], [back, 'npm test; git push', 'deny'], [back, 'bash -c "git push"', 'deny'],
    [back, 'echo $(git push)', 'deny'], [back, 'g"i"t push', 'deny', B], [back, 'git -C . push', 'deny'],
    [back, 'for i in 1; do git push; done', 'deny', B], [back, 'if ($true) { git push }', 'deny', P],
    [back, 'cmd /c "git push"', 'deny'], [back, 'powershell -Command "git push"', 'deny'],
    [back, 'powershell -EncodedCommand ZwBpAHQA', 'deny'], [back, 'Invoke-Expression "git push"', 'deny', P],
    [back, 'git frobnicate', 'deny'],
    [lead, 'git switch -c feature/order-cancellation', 'allow'], [lead, 'git switch -c hotfix/duplicated-refund main', 'allow'],
    [lead, 'git checkout -b feature/x1', 'allow'], [lead, 'git branch feature/x2', 'allow'],
    [lead, 'git switch -c bugfix/x', 'deny'], [lead, 'git switch -c feature/Order_X', 'deny'], [lead, 'git checkout -b x', 'deny'],
    [lead, 'git branch my-branch', 'deny'], [lead, 'git switch -C feature/demo', 'deny'],
    [lead, 'git switch main', 'allow'], [lead, 'git checkout main', 'allow'], [lead, 'git checkout src/app.js', 'deny'],
    [lead, 'git checkout -- src/app.js', 'deny'], [lead, 'git checkout .', 'deny'], [lead, 'git switch --discard-changes main', 'deny'],
    [lead, 'git switch -f main', 'deny'],
    [lead, 'git add src/app.js src/util.js', 'allow'], [lead, 'git add -A', 'deny'], [lead, 'git add .', 'deny'], [lead, 'git add --all', 'deny'],
    [lead, 'git add src', 'deny'], [lead, 'git add -u', 'deny'], [lead, 'git add "*.js"', 'deny'], [lead, 'git add .env', 'deny'],
    [lead, 'git fetch', 'allow'], [lead, 'git fetch origin', 'allow'], [lead, 'git pull --ff-only', 'allow'], [lead, 'git pull', 'deny'],
    [lead, 'git fetch origin +main:main', 'deny'],
    [lead, 'git commit -m "feat: add order cancellation"', 'ask'], [lead, 'git commit -m "fix: x" -m "Body text" -- src/app.js', 'ask'],
    [lead, 'git commit -m "feat:add x"', 'deny'], [lead, 'git commit -m "docs: add x"', 'deny'], [lead, 'git commit -m "Add x"', 'deny'],
    [lead, 'git commit', 'deny'], [lead, 'git commit -F msg.txt', 'deny'],
    [lead, 'git commit -am "feat: add x"', 'deny'], [lead, 'git commit -a -m "feat: add x"', 'deny'], [lead, 'git commit --all -m "feat: x"', 'deny'],
    [lead, 'git commit --amend -m "feat: add x"', 'deny'], [lead, 'git commit --am -m "feat: add x"', 'deny'],
    [lead, 'git commit --no-verify -m "feat: add x"', 'deny'], [lead, 'git commit -n -m "feat: add x"', 'deny'],
    [lead, 'git switch main; git commit -m "feat: add x"', 'deny'],
    [lead, 'git push', 'ask'], [lead, 'git push -u origin feature/demo', 'ask'], [lead, 'git push --force', 'deny'], [lead, 'git push -f', 'deny'],
    [lead, 'git push --force-with-lease', 'deny'], [lead, 'git push origin +feature/demo', 'deny'], [lead, 'git push origin :feature/demo', 'deny'],
    [lead, 'git push --delete origin feature/demo', 'deny'],
    [lead, 'git merge feature/demo', 'ask'], [lead, 'gh pr create --title "feat: x" --body "text"', 'deny'], [lead, 'gh pr merge 1', 'deny'],
    [lead, 'gh pr view 1', 'deny'], [lead, 'gh auth status', 'deny'], [lead, 'gh.exe pr create', 'deny'], [rev, 'gh pr diff 1', 'deny'], [back, 'gh pr create', 'deny'], [lead, 'gh api -X DELETE repos/a/b', 'deny'],
    [lead, 'git reset --hard', 'deny'], [lead, 'git clean -fd', 'deny'], [lead, 'git stash', 'deny'], [lead, 'git restore src/app.js', 'deny'],
    [lead, 'git rebase main', 'deny'], [lead, 'git branch -D feature/demo', 'deny'], [lead, 'git tag v1', 'deny'], [lead, 'git remote add origin x', 'deny'],
    [lead, 'git config user.name x', 'deny'], [lead, 'git -c alias.x=!rm x', 'deny'],
    [lead, 'git status --porcelain --untracked-files=all', 'allow'], [lead, 'git remote -v', 'allow'], [lead, 'git branch --show-current', 'allow'],
    [lead, 'git check-ignore .env', 'allow'],
]);

test('refuses commit outside feature/ and hotfix/', () => {
    git(fx.project, 'switch', '-q', 'main');
    try { assert.equal(call(lead, 'Bash', { command: 'git commit -m "feat: add x"' }), 'deny'); }
    finally { git(fx.project, 'switch', '-q', 'feature/demo'); }
});

test('accepts a multiline message and checks only its first line', () => {
    assert.equal(call(lead, 'Bash', { command: 'git commit -m "feat: add x\n\nCo-Authored-By: A <a@b.c>"' }), 'ask');
    assert.equal(call(lead, 'PowerShell', { command: "git commit -m @'\nfeat: add x\n\nBody; git push\n'@" }), 'ask');
});

shellTable('destructive and remote actions', [
    [back, 'rm -r src', 'deny', B], [back, 'rm -rf src', 'deny', B], [back, 'rm --recursive src', 'deny', B], [back, 'rm src/util.js', 'allow'],
    [back, 'Remove-Item -Recurse src', 'deny', P], [back, 'Remove-Item src -rec -Force', 'deny', P], [back, 'rmdir /s src', 'deny'],
    [back, 'Get-ChildItem -Recurse src | Remove-Item', 'deny', P], [back, 'find src -name "*.js" -delete', 'deny', B],
    [back, 'find src -exec rm -r {} \\;', 'deny', B], [back, 'ls | xargs rm -rf', 'deny', B], [back, 'npx rimraf dist', 'deny'],
    ['devops-agent', 'terraform apply', 'deny'], ['devops-agent', 'terraform validate', 'allow'], ['devops-agent', 'kubectl apply -f x.yml', 'deny'],
    ['devops-agent', 'kubectl get pods', 'allow'], ['devops-agent', 'npm publish', 'deny'], ['devops-agent', 'docker push a/b', 'deny'],
    ['devops-agent', 'docker build -t a .', 'allow'], ['devops-agent', 'docker buildx build --push .', 'deny'], ['devops-agent', 'mvn deploy', 'deny'],
    ['devops-agent', 'npx vercel --prod', 'deny'], ['devops-agent', 'npm run deploy', 'deny'], [back, 'npm run build', 'allow'], [back, 'npm test', 'ask'],
    ['data-agent', 'npx prisma migrate dev', 'ask'], ['data-agent', 'alembic upgrade head', 'ask'], ['data-agent', 'alembic history', 'allow'],
    ['data-agent', 'flyway -url=jdbc:postgresql://localhost:5432/app_test migrate', 'allow'],
    ['data-agent', 'flyway -url=jdbc:postgresql://db.example.com/app migrate', 'deny'],
    ['data-agent', 'DATABASE_URL=postgres://localhost/app_test npx prisma migrate dev', 'allow', B],
    ['data-agent', '$env:DATABASE_URL="postgres://db.example.com/app"; npx prisma migrate dev', 'deny', P],
    ['data-agent', 'psql -h 127.0.0.1 -c "DROP TABLE a"', 'allow'], ['data-agent', 'psql -h db.example.com -c "DROP TABLE a"', 'deny'],
    ['data-agent', 'psql -c "DELETE FROM a"', 'ask'], ['data-agent', 'psql -c "SELECT 1"', 'allow'],
    ['data-agent', 'psql "postgresql://u@localhost.evil.com/a" -c "DROP TABLE a"', 'deny'],
    ['data-agent', 'python manage.py migrate', 'ask'], ['data-agent', 'sqlite3 test.db "DROP TABLE a"', 'allow'],
    ['data-agent', 'docker compose exec db psql -c "DROP TABLE a"', 'ask'],
]);

shellTable('read-only shell', [
    [rev, 'git status', 'allow'], [rev, 'git diff', 'allow'], [rev, 'git log --oneline', 'allow'], [rev, 'git branch --list', 'allow'],
    [rev, 'git branch', 'allow'], [rev, 'git remote -v', 'allow'], [rev, 'git diff --output=x.txt', 'deny'], [rev, 'git diff --ext-diff', 'deny'],
    [rev, 'ls src', 'allow', B], [rev, 'cat src/app.js | head -5', 'allow', B], [rev, 'rg foo src', 'allow', B], [rev, 'rg --pre cat foo src', 'deny', B],
    [rev, 'Get-Content src/app.js | Select-String x', 'allow', P], [rev, 'Test-Path src', 'allow', P], [rev, 'Get-ChildItem | Remove-Item', 'deny', P],
    [rev, 'echo x > a.txt', 'deny'], [rev, 'cat src/app.js > a.txt', 'deny', B], [rev, 'cat src/app.js 2>/dev/null', 'allow', B],
    [rev, 'cat src/app.js; npm test', 'deny', B], [rev, 'cat $(ls)', 'deny', B], [rev, 'cat `ls`', 'deny', B], [rev, 'ls & npm test', 'deny', B],
    [rev, 'Get-Content (npm test)', 'deny', P], [rev, 'npm test', 'deny'], ['architect-agent', 'npm install', 'deny'], ['security-agent', 'npm audit fix', 'deny'],
    [rev, 'cat .env', 'deny', B], [rev, 'Get-Content .env', 'deny', P],
]);

shellTable('secrets in the shell', [
    [back, 'cat .env', 'deny', B], [back, 'cat .en*', 'deny', B], [back, 'cat .env.example', 'allow', B], [back, 'cp .env.example .env', 'deny', B],
    [back, 'cat config/.env', 'deny', B], [back, 'type config\\.env', 'deny', P], [back, 'node --env-file=.env x.js', 'deny'],
    [back, 'python -c "print(open(\'.env\').read())"', 'deny'], [back, 'cat < .env', 'deny', B], [back, 'cat id_rsa', 'deny', B], [back, 'cat certs/server.pem', 'deny', B],
    [back, 'git show HEAD:.env', 'deny'],
    [back, 'grep -r TOKEN .', 'deny', B], [back, 'grep -r TOKEN src', 'allow', B], [back, 'grep -rn "\\.env" src', 'allow', B],
    [back, 'grep -r --exclude=".env*" TOKEN .', 'allow', B], [back, 'rg TOKEN', 'deny', B], [back, 'rg -g "!**/.env*" TOKEN', 'allow', B], [back, 'rg TOKEN -t js', 'allow', B],
    [back, 'Get-ChildItem -Recurse | Select-String TOKEN', 'deny', P], [back, 'Get-ChildItem -Recurse src | Select-String TOKEN', 'allow', P],
    [back, 'find . -type f | xargs grep TOKEN', 'deny', B], [back, 'cd config && grep -r TOKEN .', 'deny', B],
    [back, 'npm test | grep passed', 'ask', B],
]);

shellTable('shell writes', [
    [back, 'echo x > src/new.js', 'allow'], [back, 'echo x > ../out.txt', 'deny'], [back, () => `echo x > "${join(fx.base, 'outside', 'a.txt')}"`, 'deny'],
    [back, () => `echo x > "${toPosix(join(fx.base, 'outside', 'a.txt'))}"`, 'deny', B], [back, 'echo x > linked/a.txt', 'deny'], [back, 'echo x | tee ../a.txt', 'deny', B],
    [back, 'cp src/app.js ../a.js', 'deny', B], [back, 'Set-Content -Path ../a.txt -Value x', 'deny', P], [back, 'Set-Content src/a.txt x', 'allow', P],
    [back, 'npm test 2>&1', 'ask'], [back, 'npm test > /dev/null', 'ask', B], [back, 'npm test > $null', 'ask', P],
    [back, 'echo x > .claude/settings.json', 'deny'], [back, 'cd .. && echo x > a.txt', 'deny', B], [back, 'mkdir docs/adr', 'deny'],
    [lead, 'echo x > src/app.js', 'deny'], [lead, "sed -i 's/a/b/' src/app.js", 'deny', B], [lead, 'echo x >> .gitignore', 'ask'],
    ['docs-agent', 'echo x > src/app.js', 'deny'], ['docs-agent', 'echo x > README.md', 'allow'],
    [back, 'cat > src/a.txt <<EOF\ngit push\nEOF', 'allow', B], [back, 'bash <<EOF\ngit push\nEOF', 'deny', B],
]);

shellTable('vault in the shell', [
    [back, () => `cat "${join(fx.vault, '00-INÍCIO', 'Índice de Projetos.md')}"`, 'deny'], [back, 'ls ../../notes/test-vault', 'deny'], [back, 'ls linked-notes', 'deny'],
    [lead, () => `git -C "${fx.vault}" status`, 'deny'], [lead, () => `git -C "${fx.vault}" commit -m "feat: x"`, 'deny'],
    [rev, 'grep -r x ../..', 'deny', B], [back, 'cd ../../notes && ls', 'allow', B], [back, 'cd ../../notes && ls test-v*', 'deny', B],
    [lead, 'git commit -m "feat: add notes to test-vault"', 'deny'], [lead, 'gh pr create --title "feat: x" --body "see test-vault"', 'deny'],
    [vaultAgent, 'ls', 'deny'],
]);

describe('file tools', () => {
    const p = (...parts) => join(fx.project, ...parts);
    const rows = [
        ['Read', back, () => ({ file_path: p('src/app.js') }), 'allow'],
        ['Read', back, () => ({ file_path: p('.env') }), 'deny'],
        ['Read', back, () => ({ file_path: p('.env.local') }), 'deny'],
        ['Read', back, () => ({ file_path: p('.env.example') }), 'allow'],
        ['Read', lead, () => ({ file_path: join(fx.vault, 'a.md') }), 'deny'],
        ['Read', lead, () => ({ file_path: p('linked-notes/a.md') }), 'deny'],
        ['Read', 'design-agent', () => ({ file_path: p('assets/logo.png') }), 'allow'],
        ['Read', 'design-agent', () => ({ file_path: p('src/app.js') }), 'allow'],
        ['Read', vaultAgent, () => ({ file_path: join(fx.vault, '00-INÍCIO/Índice de Projetos.md') }), 'allow'],
        ['Read', back, () => ({ file_path: join(fx.vault, '00-INÍCIO/Índice de Projetos.md') }), 'deny'],
        ['Read', vaultAgent, () => ({ file_path: p('README.md') }), 'deny'],
        ['Write', vaultAgent, () => ({ file_path: join(fx.vault, '01-PROJETOS/Projeto A/Regras de Negócio/Prazo de Devolução.md'), content: 'x' }), 'allow'],
        ['Write', vaultAgent, () => ({ file_path: join(fx.vault, '..', 'a.md'), content: 'x' }), 'deny'],
        ['Write', vaultAgent, () => ({ file_path: join(fx.vault, '.git', 'config'), content: 'x' }), 'deny'],
        ['Grep', vaultAgent, () => ({ pattern: 'x', path: fx.vault }), 'allow'],
        ['Grep', vaultAgent, () => ({ pattern: 'x' }), 'deny'],
        ['Glob', vaultAgent, () => ({ pattern: '**/*.md', path: fx.vault }), 'allow'],
        ['Glob', vaultAgent, () => ({ pattern: '../**', path: fx.vault }), 'deny'],
        ['Write', back, () => ({ file_path: p('src/new/deep.js'), content: 'x' }), 'allow'],
        ['Write', back, () => ({ file_path: toPosix(p('src/new.js')), content: 'x' }), 'allow'],
        ['Write', back, () => ({ file_path: join(fx.base, 'outside/a.js'), content: 'x' }), 'deny'],
        ['Write', back, () => ({ file_path: p('src/../../a.js'), content: 'x' }), 'deny'],
        ['Write', back, () => ({ file_path: p('linked/a.js'), content: 'x' }), 'deny'],
        ['Write', back, () => ({ file_path: p('.env'), content: 'x' }), 'deny'],
        ['Write', back, () => ({ file_path: p('.env.example'), content: 'x' }), 'allow'],
        ['Write', back, () => ({ file_path: p('.claude/agents/a.md'), content: 'x' }), 'deny'],
        ['Write', back, () => ({ file_path: p('.git/hooks/pre-commit'), content: 'x' }), 'deny'],
        ['Write', back, () => ({ file_path: p('docs/adr/a.md'), content: 'x' }), 'deny'],
        ['Write', 'docs-agent', () => ({ file_path: p('docs/squad/a.md'), content: 'x' }), 'deny'],
        ['Write', 'docs-agent', () => ({ file_path: p('docs/guide.md'), content: 'x' }), 'allow'],
        ['Write', 'docs-agent', () => ({ file_path: p('docs/openapi.yaml'), content: 'x' }), 'allow'],
        ['Write', 'docs-agent', () => ({ file_path: p('src/a.js'), content: 'x' }), 'deny'],
        ['Write', back, () => ({ file_path: p('src/a.js'), content: '// see TEST-VAULT' }), 'deny'],
        ['Edit', back, () => ({ file_path: p('src/app.js'), old_string: 'a', new_string: fx.vault }), 'deny'],
        ['Edit', back, () => ({ file_path: p('src/app.js'), old_string: 'a', new_string: 'b' }), 'allow'],
        ['NotebookEdit', back, () => ({ notebook_path: p('../a.ipynb'), new_source: 'x' }), 'deny'],
        ['Write', lead, () => ({ file_path: p('src/a.js'), content: 'x' }), 'deny'],
        ['Edit', lead, () => ({ file_path: p('.gitignore'), old_string: 'a', new_string: 'b' }), 'ask'],
        ['Write', lead, () => ({ file_path: p('.claude/settings.local.json'), content: '{}' }), 'ask'],
        ['Write', lead, () => ({ file_path: p('.claude/settings.json'), content: '{}' }), 'deny'],
        ...['product-agent', 'architect-agent', 'design-agent', 'reviewer-agent', 'security-agent']
            .map((agent) => ['Write', agent, () => ({ file_path: p('README.md'), content: 'x' }), 'deny']),
        ['Grep', back, () => ({ pattern: 'TOKEN' }), 'deny'],
        ['Grep', back, () => ({ pattern: 'TOKEN', glob: '!**/.env*' }), 'allow'],
        ['Grep', back, () => ({ pattern: 'TOKEN', glob: '!**/.env* **/.env' }), 'deny'],
        ['Grep', back, () => ({ pattern: 'TOKEN', glob: '*.{js,ts}' }), 'allow'],
        ['Grep', back, () => ({ pattern: 'TOKEN', type: 'js' }), 'allow'],
        ['Grep', back, () => ({ pattern: 'TOKEN', path: p('src') }), 'allow'],
        ['Grep', back, () => ({ pattern: 'TOKEN', path: p('.env') }), 'deny'],
        ['Grep', back, () => ({ pattern: 'x', path: join(fx.base, 'notes') }), 'deny'],
        ['Glob', back, () => ({ pattern: '**/*' }), 'allow'],
        ['Glob', back, () => ({ pattern: '**/*.md', path: fx.vault }), 'deny'],
        ['Glob', back, () => ({ pattern: `${fx.vault}/**` }), 'deny'],
        ['Glob', back, () => ({ pattern: '**/*.md', path: fx.base }), 'deny'],
        ['Skill', lead, () => ({ skill: 'superpowers:brainstorming' }), 'deny'],
        ['Skill', lead, () => ({ skill: 'dataviz' }), 'allow'],
        ['Skill', back, () => ({ skill: 'squad-standards-java' }), 'allow'],
        ['Skill', back, () => ({ skill: 'dataviz' }), 'deny'],
        ['Skill', 'product-agent', () => ({ skill: 'squad-standards-java' }), 'deny'],
    ];
    rows.forEach(([tool, agent, input, expected], index) => {
        test(`#${index} ${tool} ${agent} -> ${expected}`, () => assert.equal(call(agent, tool, input()), expected));
    });
});

test('names the secret and the way out when refusing a search', () => {
    const result = decide({ agent_type: back, tool_name: 'Grep', tool_input: { pattern: 'x' }, cwd: fx.project }, fx.config, fx.project);
    assert.match(result.reason, /\.env/);
    assert.match(result.reason, /exclu/i);
});

describe('hook process', () => {
    function install(config) {
        const root = join(fx.base, `installed-${Math.random().toString(36).slice(2)}`);
        mkdirSync(join(root, 'hooks'), { recursive: true });
        copyFileSync(GUARD, join(root, 'hooks', 'guard.mjs'));
        if (config !== undefined) writeFileSync(join(root, 'guard.config.json'), config);
        return join(root, 'hooks', 'guard.mjs');
    }
    const run = (guard, input) => spawnSync(process.execPath, [guard], { input, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: fx.project } });
    const event = (command, agent = lead) => JSON.stringify({ hook_event_name: 'PreToolUse', agent_type: agent, tool_name: 'Bash', tool_input: { command }, cwd: fx.project });

    test('prints the decision and stays silent when it has no objection', () => {
        const guard = install(JSON.stringify(fx.config));
        const asked = run(guard, event('git push'));
        assert.equal(asked.status, 0);
        const output = JSON.parse(asked.stdout).hookSpecificOutput;
        assert.equal(output.hookEventName, 'PreToolUse');
        assert.equal(output.permissionDecision, 'ask');
        assert.ok(output.permissionDecisionReason);
        const silent = run(guard, event('git status'));
        assert.deepEqual([silent.status, silent.stdout], [0, '']);
    });

    test('gives the same decision when it runs twice', () => {
        const guard = install(JSON.stringify(fx.config));
        const input = event('npx prisma migrate dev', 'data-agent');
        assert.equal(run(guard, input).stdout, run(guard, input).stdout);
    });
    
    for (const [name, config, input] of [
        ['missing config', undefined, null], ['broken config', '{', null], ['config without vault', '{}', null], ['invalid input', null, 'not json'],
    ]) {
        test(`blocks on ${name}`, () => {
            const result = run(install(config === null ? JSON.stringify(fx.config) : config), input ?? event('git status'));
            assert.equal(result.status, 2);
            assert.ok(result.stderr);
        });
    }
});
