import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';

const root = process.cwd();
const envPath = resolve(root, '.env.local');
const requiredEnv = [
  'OPENAI_API_KEY',
  'ADMIN_API_KEY',
  'SUPABASE_URL',
  'SUPABASE_SERVICE_ROLE_KEY',
  'SUPABASE_ANON_KEY',
  'SUPABASE_STORAGE_BUCKET',  'PUBLIC_API_URL',
  'EXPO_PUBLIC_API_URL'
];

const requiredExternal = [
  'STORE_PRIVACY_URL',
  'STORE_SUPPORT_URL',
  'STORE_MARKETING_URL',
  'GOOGLE_PLAY_DEVELOPER_ACCOUNT',
  'APPLE_DEVELOPER_TEAM_ID'
];

function parseEnv(content) {
  return Object.fromEntries(
    content
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#') && line.includes('='))
      .map((line) => {
        const index = line.indexOf('=');
        return [line.slice(0, index), line.slice(index + 1).trim()];
      })
  );
}

function valueFor(env, name) {
  return process.env[name] || env[name] || '';
}

function fail(message) {
  console.error(`FAIL: ${message}`);
  process.exitCode = 1;
}

function pass(message) {
  console.log(`OK: ${message}`);
}

async function checkUrl(label, url, validateJson = false) {
  if (!url) return fail(`${label} pendente`);
  try {
    const response = await fetch(url, { redirect: 'follow' });
    if (!response.ok) return fail(`${label} nao respondeu OK (${response.status})`);
    if (validateJson) {
      const data = await response.json();
      if (data?.ok !== true) return fail(`${label} respondeu, mas sem ok=true`);
    }
    pass(`${label} respondendo em ${url}`);
  } catch (error) {
    fail(`${label} indisponivel: ${error.message}`);
  }
}

const env = existsSync(envPath) ? parseEnv(readFileSync(envPath, 'utf8')) : {};
if (!existsSync(envPath)) fail('.env.local nao encontrado');

for (const name of requiredEnv) {
  const value = valueFor(env, name);
  if (value && !value.includes('localhost') && !value.includes('sua-api-publica.com')) pass(`${name} configurado para producao`);
  else fail(`${name} precisa de valor real de producao`);
}

for (const name of requiredExternal) {
  const value = valueFor(env, name);
  if (value) pass(`${name} informado`);
  else fail(`${name} pendente: depende de conta/URL externa`);
}

const publicApiUrl = valueFor(env, 'PUBLIC_API_URL').replace(/\/$/, '');
await checkUrl('API publica /health', `${publicApiUrl}/health`, true);
await checkUrl('Politica publica', valueFor(env, 'STORE_PRIVACY_URL'));
await checkUrl('Suporte publico', valueFor(env, 'STORE_SUPPORT_URL'));
await checkUrl('Marketing publico', valueFor(env, 'STORE_MARKETING_URL'));

if (!process.exitCode) console.log('CrieteC Filter production gate OK');
else console.error('CrieteC Filter production gate pendente por dependencias externas.');