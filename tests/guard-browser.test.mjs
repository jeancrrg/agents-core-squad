import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { decide } from '../src/shared/hooks/guard.mjs';
import { createFixture } from './guard-fixture.mjs';

let fx;
before(() => {
    fx = createFixture();
    writeFileSync(join(fx.project, 'src/shot.mjs'), "import { chromium } from 'playwright';\nawait chromium.launch();\n");
    writeFileSync(join(fx.project, 'src/plain.mjs'), 'console.log(1);\n');
});
after(() => fx.cleanup());

const lead = 'tech-lead-agent', back = 'backend-agent', front = 'frontend-agent', quality = 'quality-agent', devops = 'devops-agent';
const everyone = [lead, back, front, quality, devops, 'mobile-agent', 'docs-agent', 'data-agent'];
const run = (agent, tool, input) => decide({ agent_type: agent, tool_name: tool, tool_input: input, cwd: fx.project }, fx.config, fx.project);

function table(name, agents, commands, expected, shell = 'Bash') {
    describe(name, () => {
        for (const command of commands) for (const agent of agents) {
            test(`${shell} ${agent}: ${JSON.stringify(command)} -> ${expected}`, () => {
                const result = run(agent, shell, { command });
                assert.equal(result.decision, expected, result.reason);
            });
        }
    });
}

const SCRIPT = "import { createServer } from 'vite';\nimport { chromium } from '@playwright/test';\nconst browser = await chromium.launch();\nawait page.screenshot({ path: 'test-results/a.png' });";
table('nobody opens the interface in a browser', everyone, [
    `node --input-type=module - <<'EOF'\n${SCRIPT}\nEOF`, `cd src && node --input-type=module <<'EOF'\n${SCRIPT}\nEOF`,
    'node -e "require(\'puppeteer\').launch()"', 'node src/shot.mjs', 'npx tsx src/shot.mjs', 'cat src/shot.mjs | node --input-type=module -',
    'python -c "from playwright.sync_api import sync_playwright"', 'python -c "from selenium import webdriver"',
    'npx playwright screenshot http://localhost:3000 a.png', 'npx playwright open http://localhost:3000', 'npx playwright codegen',
    'npx playwright show-report', 'npx -y playwright@1.65.2 run-server --port 3000',
    'docker run --rm mcr.microsoft.com/playwright:v1 npx -y playwright@1.65.2 run-server',
    'npx playwright test --ui', 'npx playwright test --headed', 'npx playwright test --debug', 'npx playwright test --update-snapshots', 'npx playwright test -u',
    'npm run e2e -- --headed', 'npx cypress open', 'npx cypress run --headed', 'chrome http://localhost:3000',
    '"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless --screenshot http://localhost:3000',
    'msedge http://localhost:3000', 'start http://localhost:3000', 'xdg-open http://localhost:3000', 'open index.html', 'explorer http://localhost:3000',
    'cmd /c "start http://localhost:3000"', 'npx lighthouse http://localhost:3000', 'bash -c "npx playwright open"', 'npm run shots',
], 'deny');
table('nobody opens a browser from PowerShell', everyone, [
    'Start-Process http://localhost:3000', 'Start-Process chrome', 'Start-Process msedge -ArgumentList http://localhost:3000', 'Invoke-Item index.html', 'start http://localhost:3000',
], 'deny', 'PowerShell');

table('interface and lead agents do not start the app', [front, lead], [
    'npm run dev', 'npm start', 'npm run preview', 'npm run start', 'yarn dev', 'pnpm preview', 'npx vite', 'npx vite preview --port 4173', 'npx vite dev',
    'npx next dev', 'npx ng serve', 'npx http-server dist', 'npx serve dist',
], 'deny');
table('the server side can still run', [back, quality, devops], [
    'npm run dev', 'npm start', 'docker compose up -d', 'curl -s http://localhost:3000/health', 'node src/plain.mjs',
], 'allow');
table('automated tests keep running', [quality], [
    'npx playwright test', 'npm run e2e', 'npx playwright test e2e/a.spec.ts --project=chromium', 'npx cypress run', 'npx playwright install chromium',
], 'allow');
table('engineers still ask to run their tests', [front], ['npx playwright test e2e/a.spec.ts'], 'ask');
table('installing and reading are not browsing', [front, back], [
    'npm install -D playwright', 'npm install -D lighthouse', 'grep -rn chromium src', 'cat src/shot.mjs', 'git log --grep playwright', 'node src/plain.mjs',
    "cat > src/a.spec.ts <<'EOF'\nimport { test } from '@playwright/test';\nEOF", 'npx vite build',
], 'allow');

describe('project images', () => {
    const files = ['assets/logo.png', 'docs/design/home.PNG', 'a.webp', 'a.jpg', 'a.svg'];
    for (const agent of [...everyone, 'reviewer-agent', 'security-agent', 'architect-agent', 'product-agent', 'design-agent']) {
        test(`${agent} opens an image of the project`, () => {
            for (const file of files) assert.equal(run(agent, 'Read', { file_path: join(fx.project, file) }).decision, 'allow');
        });
    }
});

table('nobody opens the app on an emulator or device', everyone, [
    'emulator -avd Pixel_8', '$ANDROID_HOME/emulator/emulator @Pixel_8', 'adb install app.apk', 'adb -s emulator-5554 install -r app.apk', 'adb shell am start -n com.x/.Main',
    'adb shell monkey -p com.x 1', 'adb shell screencap -p /sdcard/a.png', 'adb exec-out screencap -p > src/a.png', 'adb shell input tap 1 1', 'xcrun simctl boot "iPhone 16"',
    'xcrun simctl launch booted com.x', 'xcrun simctl install booted a.app', 'xcrun simctl io booted screenshot a.png', 'open -a Simulator', 'flutter run', 'flutter run -d emulator-5554',
    'flutter emulators --launch Pixel_8', 'flutter install', 'flutter screenshot', 'npx react-native run-android', 'npx react-native run-ios', 'npx expo start', 'npx expo run:android',
    'npx expo start --android', 'npm run android', 'npm run ios', 'yarn android', './gradlew installDebug', './gradlew :app:installDebug', 'npx cap run android', 'npx cap open ios',
    'ionic capacitor run android', 'cordova emulate android', 'scrcpy', 'maestro studio', 'bash -c "flutter run"', 'npm run phone',
], 'deny');
table('mobile agent does not start the app', ['mobile-agent'], ['npm start', 'npm run dev', 'npx react-native start'], 'deny');
table('mobile agent still builds and inspects', ['mobile-agent'], [
    'flutter build apk', './gradlew assembleDebug', 'flutter pub get', 'flutter doctor', 'flutter devices', 'adb devices', 'adb version', 'emulator -list-avds', 'xcrun simctl list',
    'npx expo install expo-camera', 'npx expo prebuild', 'npm install react-native', 'grep -rn emulator src',
], 'allow');
table('mobile tests keep their own rules', ['mobile-agent'], ['flutter test test/order_test.dart', 'npx detox test e2e/order.test.js'], 'ask');
table('quality agent keeps running mobile tests', [quality], ['flutter test', 'npx detox test', 'maestro test flows/order.yaml', './gradlew connectedDebugAndroidTest'], 'allow');

test('explains that the user checks the interface', () => {
    assert.match(run(front, 'Bash', { command: 'npx playwright open' }).reason, /usuário/);
});
