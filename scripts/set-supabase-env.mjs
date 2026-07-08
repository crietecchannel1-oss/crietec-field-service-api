import { existsSync, readFileSync, writeFileSync } from 'fs';
import { resolve } from 'path';

const [, , url, anonKey, serviceRoleKey, bucket = 'generated-filters'] = process.argv;
if (!url || !anonKey || !serviceRoleKey) {
  console.error('Uso: npm run supabase:env:set -- https://SEU_PROJETO.supabase.co SUA_ANON_KEY SUA_SERVICE_ROLE_KEY [bucket]');
  process.exit(1);
}

const envPath = resolve(process.cwd(), '.env.local');
const existing = existsSync(envPath) ? readFileSync(envPath, 'utf8') : '';
const values = {
  SUPABASE_URL: url,
  SUPABASE_ANON_KEY: anonKey,
  SUPABASE_SERVICE_ROLE_KEY: serviceRoleKey,
  SUPABASE_STORAGE_BUCKET: bucket
};

function setEnv(content, key, value) {
  const pattern = new RegExp(`^${key}=.*$`, 'm');
  if (pattern.test(content)) return content.replace(pattern, `${key}=${value}`);
  return `${content.trimEnd()}\n${key}=${value}\n`;
}

let next = existing;
for (const [key, value] of Object.entries(values)) next = setEnv(next, key, value);
writeFileSync(envPath, next, 'utf8');
console.log('Supabase configurado em .env.local sem exibir segredos.');