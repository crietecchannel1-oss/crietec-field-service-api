import { readFileSync } from 'fs';
import { resolve } from 'path';
import { spawnSync } from 'child_process';

function readEnvValue(name) {
  const envPath = resolve(process.cwd(), '.env.local');
  const content = readFileSync(envPath, 'utf8');
  const line = content.split(/\r?\n/).find((item) => item.startsWith(`${name}=`));
  return line?.slice(name.length + 1).trim() || '';
}

const adminKey = readEnvValue('ADMIN_API_KEY');
if (!adminKey) {
  console.error('ADMIN_API_KEY nao encontrada em .env.local');
  process.exit(1);
}

const result = spawnSync('clip.exe', { input: adminKey, encoding: 'utf8' });
if (result.status !== 0) {
  console.error('Nao foi possivel copiar para a area de transferencia.');
  process.exit(1);
}

console.log('ADMIN_API_KEY copiada para a area de transferencia. Cole no painel admin.');