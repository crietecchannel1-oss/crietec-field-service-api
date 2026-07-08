import { spawnSync } from 'child_process';

const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const nodeCommand = process.execPath;

function run(label, command, args, options = {}) {
  console.log(`\n== ${label}`);
  const isWindowsNpm = process.platform === 'win32' && command.endsWith('.cmd');
  const finalCommand = isWindowsNpm ? 'cmd.exe' : command;
  const finalArgs = isWindowsNpm ? ['/d', '/s', '/c', command, ...args] : args;
  const result = spawnSync(finalCommand, finalArgs, {
    stdio: 'inherit',
    shell: false,
    ...options
  });
  if (result.status !== 0) {
    const detail = result.error?.message || result.status || 'desconhecido';
    throw new Error(`${label} falhou com codigo ${detail}`);
  }
}

async function requireApi() {
  console.log('\n== API local');
  try {
    const response = await fetch('http://localhost:3333/health');
    const data = await response.json();
    if (!response.ok || data?.ok !== true) throw new Error('health invalido');
    console.log('API local OK em http://localhost:3333');
  } catch {
    throw new Error('API local nao respondeu. Rode `npm run dev:api` em outro terminal antes do preflight.');
  }
}

async function main() {
  run('Sintaxe da API', nodeCommand, ['--check', 'apps/api/src/index.js']);
  run('Sintaxe do readiness', nodeCommand, ['--check', 'scripts/validate-readiness.mjs']);
  run('Readiness do projeto', npmCommand, ['run', 'validate:readiness']);
  run('Build do painel admin', npmCommand, ['--workspace', 'apps/admin-web', 'run', 'build']);
  run('Config Expo mobile', npmCommand, ['--workspace', 'apps/mobile', 'exec', 'expo', 'config', '--json'], { stdio: 'pipe' });
  console.log('Config Expo mobile OK');
  await requireApi();
  run('Smoke test da API', npmCommand, ['run', 'test:api']);
  console.log('\nCrieteC Filter release preflight OK');
}

main().catch((error) => {
  console.error(`\n${error.message}`);
  process.exit(1);
});