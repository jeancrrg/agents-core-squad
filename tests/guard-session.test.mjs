import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { decide } from '../src/shared/hooks/guard.mjs';
import { createFixture } from './guard-fixture.mjs';

let fx;
before(() => { fx = createFixture(); });
after(() => fx.cleanup());

const back = 'backend-agent', rev = 'reviewer-agent', arch = 'architect-agent', sec = 'security-agent', quality = 'quality-agent';
const run = (agent, command) => decide({ agent_type: agent, tool_name: 'Bash', tool_input: { command }, cwd: fx.project }, fx.config, fx.project);

function table(name, agents, commands, expected) {
    describe(name, () => {
        for (const command of commands) for (const agent of agents) {
            test(`${agent}: ${JSON.stringify(command)} -> ${expected}`, () => {
                const { decision, reason } = run(agent, command);
                assert.equal(decision, expected, reason);
            });
        }
    });
}

function useAuditScript(scripts) {
    writeFileSync(join(fx.project, 'web', 'package.json'), JSON.stringify({ scripts }));
}

table('read-only agents check ignored files', [rev, arch, sec], ['git check-ignore -v src/app.js', 'git ls-files src; git status --porcelain --ignored src; git check-ignore -v src/app.js'], 'allow');

test('a refused git reading command is not called writing', () => {
    const { decision, reason } = run(sec, 'git reflog');
    assert.equal(decision, 'deny');
    assert.doesNotMatch(reason, /git de escrita/);
    assert.match(run(sec, 'git commit -m "feat: x"').reason, /git de escrita/);
});

test('awk stays refused and the message suggests cut', () => {
    for (const agent of [rev, arch, sec]) {
        const { decision, reason } = run(agent, "git ls-files src | awk -F: '{print $1}' | sort");
        assert.equal(decision, 'deny');
        assert.match(reason, /\bcut\b/);
    }
    assert.doesNotMatch(run(sec, 'node x.js').reason, /\bcut\b/);
});

table('security agent queries dependency vulnerabilities', [sec], ['npm audit', 'npm audit --json', 'npm audit --audit-level=high', 'npm audit --audit-level high --omit=dev 2>&1 | tail -20'], 'allow');
table('the audit never changes anything nor leaves the project', [sec], ['npm audit fix', 'npm audit fix --force', 'npm audit --fix', 'npm audit signatures', 'npm audit --registry=https://example.com',
    'npm audit --prefix ../../outside', 'cd ../../outside && npm audit', './npm audit', 'npm install', 'npm run audit', 'npm audit > audit.txt'], 'deny');
table('the audit belongs to the security agent among readers', [rev, arch], ['npm audit', 'npm audit --json'], 'deny');

test('the audit script is allowed only when it just queries', () => {
    const command = 'cd web && npm run audit 2>&1 | tail -20';
    const cases = [
        [{ audit: 'npm audit --audit-level=high' }, 'allow'], [{ audit: 'npm audit fix' }, 'deny'], [{ audit: 'npm audit && node x.js' }, 'deny'], [{ audit: 'npm audit;id' }, 'deny'],
        [{ audit: 'node audit.js' }, 'deny'], [{ audit: 'npm audit', preaudit: 'node x.js' }, 'deny'], [{ audit: 'npm audit', postaudit: 'node x.js' }, 'deny'],
    ];
    for (const [scripts, expected] of cases) {
        useAuditScript(scripts);
        assert.equal(run(sec, command).decision, expected, JSON.stringify(scripts));
    }
    useAuditScript({ audit: 'npm audit' });
    assert.equal(run(sec, 'cd web && npm run audit fix').decision, 'deny');
    assert.equal(run(sec, 'cd web && npm run audit -- fix').decision, 'deny');
    assert.equal(run(rev, 'cd web && npm run audit').decision, 'deny');
});

describe('tests listed in a variable', () => {
    const files = 'src/a.test.ts src/b.test.ts';
    for (const command of [`F="${files}" && npx prettier --write $F && npx vitest run $F`, `F='${files}'; npx vitest run \${F}`, `F="${files}"\nnpx vitest run $F && grep -n x src/app.js`, `F=src/a.test.ts G=src/b.test.ts; npx vitest run $F $G`]) {
        test(JSON.stringify(command), () => {
            const { decision, reason } = run(back, command);
            assert.equal(decision, 'ask');
            assert.doesNotMatch(reason, /SUÍTE COMPLETA/);
            assert.match(reason, /src\/a\.test\.ts src\/b\.test\.ts/);
        });
    }
    for (const command of ['npx vitest run $F', 'F="" && npx vitest run $F', `F="${files}"; F=""; npx vitest run $F`, `F="${files}"; unset F; npx vitest run $F`, 'F=$(git ls-files) && npx vitest run $F', 'F="$X" && npx vitest run $F',
        `(F="${files}"); npx vitest run $F`, `F="${files}"; bash -c 'npx vitest run $F'`, `bash -c 'F="${files}"'; npx vitest run $F`, `F="${files}"; read F; npx vitest run $F`, `F="${files}"; npx vitest run`]) {
        test(`${JSON.stringify(command)} keeps the warning`, () => {
            const { decision, reason } = run(back, command);
            assert.equal(decision, 'ask');
            assert.match(reason, /SUÍTE COMPLETA/);
        });
    }
});

test('quality agent learns how to read a report without creating a script', () => {
    const { decision, reason } = run(quality, "cat > sum.cjs <<'EOF'\nconsole.log(1)\nEOF\nnode sum.cjs");
    assert.equal(decision, 'deny');
    assert.match(reason, /sem criar arquivo/);
    assert.equal(run(quality, "node - report.json <<'EOF'\nconsole.log(process.argv[2])\nEOF").decision, 'allow');
});
