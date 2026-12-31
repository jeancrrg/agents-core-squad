import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { decide } from '../src/shared/hooks/guard.mjs';
import { createFixture } from './guard-fixture.mjs';

let fx;
before(() => { fx = createFixture(); });
after(() => fx.cleanup());

const lead = 'tech-lead-agent', back = 'backend-agent', rev = 'reviewer-agent', arch = 'architect-agent', sec = 'security-agent', quality = 'quality-agent';
const engineers = [back, 'frontend-agent', 'mobile-agent', 'data-agent'];
const others = [lead, quality, 'docs-agent', 'devops-agent'];
const run = (agent, command, shell = 'Bash') => decide({ agent_type: agent, tool_name: shell, tool_input: { command }, cwd: fx.project }, fx.config, fx.project);

function table(name, agents, commands, expected, shell = 'Bash') {
    describe(name, () => {
        for (const command of commands) for (const agent of agents) {
            test(`${shell} ${agent}: ${JSON.stringify(command)} -> ${expected}`, () => {
                const { decision, reason } = run(agent, command, shell);
                assert.equal(decision, expected, reason);
            });
        }
    });
}

table('braces and patterns never break the guard', [back], [
    'cat src/{app,util}.js', 'ls src/{app,util}.js src/{a,b}/{c,d}.js', 'cat src/{app,{util,x}}.js', 'cat src/{app.js', 'cat src/app}.js', 'ls src/[z-a]*',
    "awk '{print substr($0,1,8), length($0)}' src/app.js", "awk '/^C:/ {f = ($0 ~ /(a|b)$/); if (f) print; next} f' src/app.js",
    "awk '/ FAIL .*(x|y)/{f=1} f{print substr($0,1,200)}' src/app.js", "sed 's/\\x1b\\[[0-9;]*m//g' src/app.js", "sed -n '/foo*/p' src/app.js",
    'node -e \'const re = /PreToolUse.{1,4}Post/; const f = (a, b) => { return [a, b]; }; console.log(f(1, 2))\'',
    'for c in lint; do echo x > src/base-${c%:*}.log; done', "cat > src/a.cjs <<'EOF'\nconst { a, b } = { a: 1, b: 2 };\nEOF",
    'echo {a,b}{c,d}{e,f}', "node -e 'f({a,b},{c,d},{e,f},{g,h},{i,j},{k,l},{m,n},{o,p},{q,r},{s,t},{u,v})'",
], 'allow');

table('braces do not hide secrets nor the vault', [back, rev], [
    'cat .{env,x}', 'cat {.env,README.md}', 'cat {.e,x}nv', 'cat config/{.env,x}', 'cat .en{v,w}', 'cat {src/app.js,{.env,x}}', 'cat .en{v..v}',
    'ls ../../notes/{test-vault,x}', 'ls ../../notes/{test-v,x}{ault,y}',
    'cat {a,b}{a,b}{a,b}{a,b}{a,b}{a,b}{a,b}{a,b}{a,b}{a,b}',
], 'deny');

table('programs in awk, sed and interpreters still protect secrets', [back], [
    "awk 'BEGIN{while((getline l < \".env\")>0) print l}'", "awk '{print}' .env", "sed -n '1p' .env", "sed 'r .env' src/app.js",
    "node -e 'require(\"fs\").readFileSync(\".env\")'", "awk -f .env src/app.js",
], 'deny');

table('safe reading for read-only agents', [rev, arch, sec], [
    'cd src && ls', 'cd . ; git diff', 'sed -n 1,20p package.json', "sed -n '1,5p;10,12p' src/app.js", "sed -n '/export/,/end/p' src/app.js",
    "cat src/app.js | sed 's/a/b/g'", 'find src -name "*.js"', 'find src -type f | sort | uniq -c | head -5', 'git ls-files | xargs wc -l', 'find src -name "*.js" | xargs grep -n x',
    'git grep -n foo -- src', 'git branch -a', 'git branch -avv', 'git remote -v', 'git merge-base main HEAD', 'git -C . diff', 'git -C src status',
    'git log --oneline; echo "exit $?"', 'test -f package.json && echo yes', '[ -f package.json ] && cat package.json', 'cut -d: -f1 README.md', 'cat src/app.js | tr a b | nl',
    'diff src/app.js src/util.js', 'stat src/app.js', 'node --version', 'cat src/{app,util}.js',
], 'allow');

table('read-only agents still cannot write or execute', [rev, arch, sec], [
    "sed -i 's/a/b/' src/app.js", "sed 's/a/b/w out.txt' src/app.js", "sed 's/a/id/e' src/app.js", "sed -n '1w out.txt' src/app.js", "sed '1e id' src/app.js", 'sed -f x.sed src/app.js',
    "sed -n -e 1p -e '1w out.txt' src/app.js", "sed --in-place 's/a/b/' src/app.js", "sed -n '1,5p;w out.txt' src/app.js",
    'find src -delete', 'find src -exec cat {} \\;', 'find src -fprint out.txt', 'find src -ok rm {} \\;', 'find src -fls out.txt',
    'sort -o out.txt README.md', 'sort --output=out.txt README.md', 'sort --compress-program=sh README.md', 'uniq README.md out.txt',
    'ls | xargs rm', 'ls | xargs sh -c id', 'find . -type f | xargs cat', 'echo .env | xargs -a .env echo', 'git ls-files | xargs npm test',
    'git grep -O foo', 'git -C ../.. status', 'git branch -D feature/demo', 'git branch feature/new', 'git remote add origin x', 'git remote remove origin', 'git push',
    'node x.js', 'node --version x.js', './node --version', 'cd ../../notes/test-vault', 'cat .env', 'sort .env', 'find . -name ".env" | xargs grep x', 'echo x > a.txt', 'npm run design:check',
], 'deny');

table('reviewer reports the exit code of each check', [rev], [
    'npm run lint; echo "exit lint=$?"; npm run typecheck; echo "exit typecheck=$?"', 'cd web && npm run build', 'npm run lint 2>&1 | tail -15; echo "$?"',
], 'allow');
table('reviewer checks only inside the project', [rev], ['cd .. && npx eslint .', 'cd ../../outside && npx tsc --noEmit', 'cd ../.. && go build ./...'], 'deny');

table('PowerShell reading for read-only agents', [rev, arch, sec], ['Set-Location src; Get-ChildItem', 'Get-ChildItem src | Sort-Object Name | Select-Object -First 5', 'Write-Output ok', 'git remote -v'], 'allow', 'PowerShell');

const LINT = ['npm run lint', 'npm run lint:fix', 'npm run format:check', 'npm run check', 'yarn lint', 'pnpm lint', 'npx eslint src', 'npx eslint --fix src', 'npx prettier --check .', 'npx stylelint "src/*.css"',
    'ruff check .', 'ruff format --check .', 'python -m flake8 src', 'poetry run ruff check src', 'bundle exec rubocop', 'mvn checkstyle:check', './gradlew ktlintCheck', 'gradle detekt',
    'go vet ./...', 'cargo clippy', 'cargo fmt --check', 'dotnet format --verify-no-changes', 'docker compose exec app npm run lint', 'bash -c "npm run lint"', 'cd src && npx eslint .',
    'npm run typecheck && npm run lint'];
const COMPILE = ['npm run build', 'npm run typecheck', 'npm --prefix web run build', 'npx tsc --noEmit', 'npx tsc -p tsconfig.json', 'npx vite build', 'mvn -q compile', 'mvn test-compile', 'mvn -DskipTests package',
    './gradlew classes', 'gradle build -x test', 'go build ./...', 'cargo check', 'cargo build', 'dotnet build', 'python -m mypy src'];
table('lint belongs to the reviewer', [...engineers, ...others], LINT, 'deny');
table('compiling is allowed to engineers', engineers, COMPILE, 'allow');
table('compiling is refused to everyone else', others, COMPILE, 'deny');
table('neither compile nor lint', [back, 'devops-agent', quality], ['npm run dev', 'npm run format', 'npx prettier --write src/app.js', 'npm install -D eslint', 'npx eslint --version', 'cargo run', 'mvn spring-boot:run',
    'grep -rn eslint src', 'cat package.json', 'docker build -t a .', 'npm run db:generate', 'ls src'], 'allow');

test('explains who owns the check', () => {
    assert.match(run(back, 'npm run lint').reason, /reviewer-agent/);
    assert.match(run(lead, 'npm run build').reason, /reviewer-agent/);
});

table('lead does not read the diff', [lead], ['git diff', 'git diff -- src/app.js', 'git diff --cached', 'git diff --stat -p', 'git diff --stat --patch', 'git show', 'git show HEAD', 'git show HEAD --stat -p',
    'git log -p', 'git log --patch', 'git log -U3', 'git log -L1,2:src/app.js', 'git log --cc', 'git diff-tree -p HEAD', 'git whatchanged -p', 'git --no-pager diff', 'git -C src diff', 'git show :/initial',
    'git status && git diff'], 'deny');
table('lead reads names and history', [lead], ['git status --porcelain --untracked-files=all', 'git diff --stat', 'git diff --name-only', 'git diff --name-status main...HEAD', 'git diff --cached --name-only', 'git show --stat HEAD',
    'git show -s HEAD', 'git show HEAD:src/app.js', 'git log --oneline -5', 'git log --stat', 'git log --pretty=oneline', 'git branch -avv', 'git stash list'], 'allow');
table('others still read the diff', [back, rev, sec, 'docs-agent'], ['git diff', 'git show HEAD'], 'allow');
table('stash is still refused', [lead], ['git stash', 'git stash push', 'git stash pop', 'git stash drop'], 'deny');
table('listing branches never changes them', [lead, rev], ['git branch --list -D feature/demo', 'git branch --merged -d feature/demo', 'git branch --contains HEAD --delete feature/demo', 'git branch -a -m x', 'git remote -v remove origin'], 'deny');

describe('quality agent does not write files', () => {
    for (const tool of ['Write', 'Edit', 'NotebookEdit']) {
        test(`${tool} is refused`, () => {
            const tool_input = { file_path: `${fx.project}/data/orders.json`, content: '{}' };
            assert.equal(decide({ agent_type: quality, tool_name: tool, tool_input, cwd: fx.project }, fx.config, fx.project).decision, 'deny');
        });
    }
});
table('quality agent does not change code or tests through the shell', [quality], [
    'echo x > src/app.js', 'echo x >> src/new.ts', "cat > tests/order.test.js <<'EOF'\nx\nEOF", 'echo x | tee src/order.py', 'cp a.txt src/app.js', 'sed -i s/a/b/ src/app.js',
    'rm src/app.js', 'mv src/app.js src/b.txt', 'echo x > Order.java', 'echo x > jest.config.mjs', 'echo x > package.json', 'echo x > src/screen.vue', 'echo x > scripts/run.sh',
], 'deny');
table('quality agent does not change code through PowerShell', [quality], ['Set-Content src/app.js x', "'x' | Out-File tests/a.test.ts"], 'deny', 'PowerShell');
table('quality agent prepares fake data and logs through the shell', [quality], [
    'echo {} > data/orders.json', "cat > data/orders.csv <<'EOF'\n1,2\nEOF", 'npm test > test-output.log', 'npm test | tee result.txt', 'rm data/orders.json', 'npm test', 'curl -s http://localhost:3000/orders',
], 'allow');
table('engineers keep writing code and tests', [back, 'data-agent'], ['echo x > src/app.js', 'echo x > tests/order.test.js'], 'allow');
