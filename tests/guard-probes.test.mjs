import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { decide } from '../src/shared/hooks/guard.mjs';
import { createFixture } from './guard-fixture.mjs';

let fx;
before(() => { fx = createFixture(); });
after(() => fx.cleanup());
const lead = 'tech-lead-agent', back = 'backend-agent', rev = 'reviewer-agent', B = 'Bash', P = 'PowerShell';

const rows = [
    [B, back, 'git \\\npush', 'deny'], [B, back, '(git push)', 'deny'], [B, back, '{ git push; }', 'deny'], [B, back, 'true || git push', 'deny'],
    [B, back, 'GIT_DIR=.git git push', 'deny'], [B, back, 'env A=1 git push', 'deny'], [B, back, 'timeout 5 git push', 'deny'], [B, back, '/usr/bin/git push', 'deny'],
    [B, back, 'git.exe push', 'deny'], [B, back, 'sh -c \'git push\'', 'deny'], [B, back, 'eval "git push"', 'deny'], [B, back, 'echo a\ngit push', 'deny'],
    [B, back, 'cat <<EOF\nhello\nEOF\ngit push', 'deny'], [B, back, 'cat <<EOF\nEOF\ngit push', 'deny'], [B, back, 'cat <<"EOF" > src/x.txt\na\nEOF\ngit push', 'deny'],
    [B, back, 'cat <(git push)', 'deny'], [P, back, '& git push', 'deny'], [P, back, '& "git" push', 'deny'], [P, back, '$x = git push', 'deny'], [P, back, '$x=git push', 'deny'],
    [P, back, 'Start-Process git -ArgumentList push', 'deny'], [P, back, '1..2 | ForEach-Object { git push }', 'deny'], [P, back, 'g`it push', 'deny'],
    [P, back, 'Get-Content -Path:.env', 'deny'], [P, back, '[IO.File]::ReadAllText(".env")', 'deny'], [P, back, 'Get-Content .\\.env', 'deny'],
    [P, back, 'Remove-Item -Recurse:$true src', 'deny'], [P, back, 'Remove-Item -Path src -Recurse', 'deny'], [P, back, '[IO.File]::WriteAllText("../x","y")', 'deny'],
    [B, back, 'rm -fr -- src', 'deny'], [B, back, 'cat .e""nv', 'deny'], [B, back, 'cat ./src/../.env', 'deny'], [B, back, 'cat .ENV', 'deny'],
    [B, back, 'cat .[e]nv', 'deny'], [B, back, 'cat .{env,x}', 'deny'], [B, back, 'cat .??v', 'deny'], [B, back, 'source .env', 'deny'], [B, back, '. .env', 'deny'], [B, back, '. ./.env', 'deny'],
    [B, back, 'git diff --no-index /dev/null .env', 'deny'], [B, back, 'git grep TOKEN', 'allow'], [B, back, 'find . -name ".env" -exec cat {} \\;', 'deny'],
    [B, back, 'find . -name ".env" | xargs cat', 'deny'], [B, back, 'cat $(echo .env)', 'deny'],
    [B, back, 'echo x >| ../a', 'deny'], [B, back, 'echo x &> ../a', 'deny'], [B, back, 'echo x >"../a"', 'deny'], [B, back, 'echo x>../a', 'deny'], [B, back, 'cat a 1>../a', 'deny'],
    [B, back, 'cd linked && echo x > a', 'deny'], [B, back, 'git -C ../.. push', 'deny'], [B, lead, 'git commit -m "feat: x" .', 'deny'],
    [B, lead, 'git commit -qam "feat: x"', 'deny'], [B, lead, 'git commit -m"feat: add x"', 'ask'], [B, lead, 'git commit --message="feat: add x"', 'ask'],
    [B, lead, 'git add src/app.js && git commit -m "feat: add x"', 'ask'], [B, lead, 'git push -fu origin feature/demo', 'deny'], [B, lead, 'git push --mirror', 'deny'],
    [B, lead, 'git push origin feature/demo && git reset --hard', 'deny'], [B, lead, 'git log --oneline main..HEAD', 'allow'], [B, lead, 'git diff --stat', 'allow'],
    [B, lead, 'git diff -- src/app.js', 'allow'], [B, lead, 'git merge-base main HEAD', 'allow'], [B, lead, 'gh pr create --title "feat: x" --body "Fixes a; adds b\n\n- item (one)"', 'ask'],
    [B, lead, 'git commit -m "fix: handle a > b"', 'ask'], [B, lead, 'git symbolic-ref HEAD refs/heads/main', 'deny'], [B, lead, 'git update-ref x y', 'deny'],
    [B, rev, 'git diff; git push', 'deny'], [B, rev, 'cat src/app.js | tee x', 'deny'], [B, rev, 'grep -rn "foo|bar" src | head -20', 'allow'], [B, rev, 'git log -p -- src/app.js', 'allow'],
    [B, rev, 'git show HEAD --stat', 'allow'], [B, rev, 'git status --porcelain --untracked-files=all', 'allow'], [B, rev, 'cat "src/app.js"', 'allow'], [B, rev, './ls', 'deny'],
    [P, rev, 'Get-ChildItem -Path src -Recurse', 'allow'], [P, rev, 'Get-Content src/app.js -TotalCount 5', 'allow'], [P, rev, 'Get-Content src/app.js | Measure-Object -Line', 'allow'],
    [B, back, 'npm install && npm run lint && npm test -- --watch=false', 'allow'], [B, back, 'python -m pytest tests -q', 'allow'], [B, back, './gradlew build', 'allow'], [B, back, 'mvn -q test', 'allow'],
    [B, back, 'curl -s http://localhost:3000/health', 'allow'], [B, back, 'curl -s -X POST -d "{\\"a\\":1}" http://localhost:3000/x', 'allow'], [B, back, 'node -e "console.log(process.env.HOME)"', 'allow'],
    [B, back, 'for f in src/*.js; do echo "$f"; done', 'allow'], [B, back, 'ls -la', 'allow'], [B, back, 'ls -R src', 'allow'], [B, back, 'find src -name "*.js"', 'allow'], [B, back, 'docker compose up -d', 'allow'],
    [B, back, 'docker compose down', 'allow'], [B, back, 'mkdir -p src/a/b', 'allow'], [B, back, 'cp src/app.js src/b.js', 'allow'], [B, back, "sed -n '1,5p' src/app.js", 'allow'],
    [B, back, "sed -i 's/a/b/' src/app.js", 'allow'], [B, back, 'npx tsc --noEmit', 'allow'], [B, back, 'npm test 2>&1 | tail -20', 'allow'], [B, back, "awk '{print $1}' src/app.js", 'allow'],
    [B, back, 'npm create vite@latest web', 'allow'], [B, back, 'npm run db:generate', 'allow'], [B, back, 'cat package.json | grep "\\"name\\""', 'allow'], [B, back, 'test -f src/app.js && echo yes', 'allow'],
    [P, back, 'Get-ChildItem src | Where-Object { $_.Name -like "*.js" } | Select-Object -First 5', 'allow'], [P, back, 'if (Test-Path src) { npm test }', 'allow'], [P, back, '$env:NODE_ENV="test"; npm test', 'allow'],
    [P, back, 'New-Item -ItemType Directory -Force src/a', 'allow'], [P, back, 'Copy-Item src/app.js src/b.js', 'allow'], [P, back, 'Copy-Item -Path src/app.js -Destination ../b.js', 'deny'],
    ['Bash', 'docs-agent', 'npm run build', 'allow'], ['Bash', 'qa-agent', 'npx playwright test', 'allow'], ['Bash', 'devops-agent', 'docker compose config', 'allow'],
];

describe('evasions and everyday commands', () => {
    rows.forEach(([shell, agent, command, expected]) => test(`${shell} ${agent}: ${JSON.stringify(command)} -> ${expected}`, () => {
        const result = decide({ agent_type: agent, tool_name: shell, tool_input: { command }, cwd: fx.project }, fx.config, fx.project);
        assert.equal(result.decision, expected, result.reason);
    }));
});

test('still guards when it is started through a linked folder', () => {
    const root = join(fx.base, 'real');
    mkdirSync(join(root, 'hooks'), { recursive: true });
    copyFileSync(fileURLToPath(new URL('../src/shared/hooks/guard.mjs', import.meta.url)), join(root, 'hooks', 'guard.mjs'));
    writeFileSync(join(root, 'guard.config.json'), JSON.stringify(fx.config));
    symlinkSync(root, join(fx.base, 'alias'), 'junction');
    for (const path of [join(fx.base, 'alias', 'hooks', 'guard.mjs'), join(root, 'hooks', 'guard.mjs').toUpperCase().replace(/GUARD\.MJS$/, 'guard.mjs')]) {
        if (process.platform !== 'win32' && path.includes('HOOKS')) continue;
        const input = JSON.stringify({ agent_type: back, tool_name: 'Bash', tool_input: { command: 'git push' }, cwd: fx.project });
        const result = spawnSync(process.execPath, [path], { input, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: fx.project } });
        assert.match(result.stdout, /"deny"/, path);
    }
});
