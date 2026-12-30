const DEV = 'Read, Grep, Glob, Write, Edit, Skill, Bash, PowerShell, WebSearch, WebFetch';
const EXECUTOR = 'Read, Grep, Glob, Write, Edit, Skill, Bash, PowerShell';
const CHECKER = 'Read, Grep, Glob, Skill, Bash, PowerShell';
const RESEARCHER = 'Read, Grep, Glob, Skill, Bash, PowerShell, WebSearch, WebFetch';

const specialist = (tools, effort, maxTurns, model = 'sonnet') => ({ tools, model, effort, maxTurns: String(maxTurns) });

export const SPECIALISTS = {
    'product-agent': specialist('Read, Grep, Glob', 'medium', 30),
    'architect-agent': specialist(RESEARCHER, 'high', 40, 'opus'),
    'backend-agent': specialist(DEV, 'medium', 60),
    'reviewer-agent': specialist(CHECKER, 'high', 40),
    'qa-agent': specialist(CHECKER, 'medium', 60),
    'vault-keeper-agent': specialist('Read, Grep, Glob, Write, Edit', 'medium', 40),
    'frontend-agent': specialist(DEV, 'medium', 60),
    'mobile-agent': specialist(DEV, 'medium', 60),
    'data-agent': specialist(DEV, 'medium', 60),
    'ux-agent': specialist('Read, Grep, Glob, Skill', 'medium', 30),
    'security-agent': specialist(RESEARCHER, 'high', 40),
    'devops-agent': specialist(DEV, 'medium', 60),
    'docs-agent': specialist(EXECUTOR, 'medium', 30),
};

export const LEAD = 'tech-lead-agent';
export const VAULT_KEEPER = 'vault-keeper-agent';

export const TEAM = {
    [LEAD]: {
        tools: `Agent(${Object.keys(SPECIALISTS).join(', ')}), AskUserQuestion, SendMessage, TaskStop, Skill, Read, Grep, Glob, Write, Edit, Bash, PowerShell`,
    },
    ...SPECIALISTS,
};

export const SPECIALIST_PREFIX = 'Use somente quando acionado pelo tech-lead-agent';

export const HOOKS_BLOCK = `hooks:
  PreToolUse:
    - matcher: "Read|Grep|Glob|Write|Edit|NotebookEdit|Skill|Bash|PowerShell"
      hooks:
        - type: command
          command: node
          args: ["{{GUARD_PATH}}"]
          timeout: 15
          onFailure: block`;

export const NOTE_TEMPLATES = ['project', 'profile', 'business-rule', 'module', 'flow', 'endpoint', 'event', 'entity', 'integration', 'adr',
    'requirements', 'design', 'tasks', 'learning'].map((name) => `${name}-template.md`);

export const GUIDES = ['quick-fix.md', 'initial-mapping.md', 'demand-recovery.md'];

export const TECHNOLOGY_TERMS = ['Java', 'Kotlin', 'Spring', 'Quarkus', 'JavaScript', 'TypeScript', 'Node\\.js', 'React', 'React Native', 'Next\\.js', 'Angular', 'Vue', 'Svelte',
    'Python', 'Django', 'Flask', 'FastAPI', 'Ruby', 'Rails', 'PHP', 'Laravel', 'Golang', 'Rust', 'Swift', 'Flutter', 'Dart', 'Expo', '\\.NET', 'C#',
    'PostgreSQL', 'Postgres', 'MySQL', 'MariaDB', 'MongoDB', 'Redis', 'SQLite', 'Oracle', 'Kafka', 'RabbitMQ', 'Prisma', 'Hibernate', 'Flyway', 'Liquibase',
    'Docker', 'Kubernetes', 'Terraform', 'Jenkins', 'AWS', 'Azure', 'GCP', 'Vercel', 'Maven', 'Gradle', 'npm', 'yarn', 'pnpm', 'Jest', 'Vitest', 'JUnit', 'Playwright', 'Cypress', 'Tailwind'];
