import { existsSync, readFileSync, writeFileSync } from 'fs';
import { resolve } from 'path';

const apiUrl = process.argv[2]?.trim();
if (!apiUrl) {
  console.error('Uso: npm run api:url:set -- https://sua-api.com');
  process.exit(1);
}

let parsed;
try {
  parsed = new URL(apiUrl);
} catch {
  console.error('URL invalida. Use uma URL completa, por exemplo https://api.seudominio.com');
  process.exit(1);
}

if (!['http:', 'https:'].includes(parsed.protocol)) {
  console.error('A URL deve comecar com http:// ou https://');
  process.exit(1);
}

const envPath = resolve(process.cwd(), '.env.local');
const existing = existsSync(envPath) ? readFileSync(envPath, 'utf8') : '';
const lines = existing.split(/\r?\n/).filter(Boolean);
const updates = new Map([
  ['PUBLIC_API_URL', apiUrl],
  ['EXPO_PUBLIC_API_URL', apiUrl],
  ['VITE_API_URL', apiUrl]
]);
const seen = new Set();
const nextLines = lines.map((line) => {
  const [name] = line.split('=');
  if (updates.has(name)) {
    seen.add(name);
    return `${name}=${updates.get(name)}`;
  }
  return line;
});

for (const [name, value] of updates) {
  if (!seen.has(name)) nextLines.push(`${name}=${value}`);
}

writeFileSync(envPath, `${nextLines.join('\n')}\n`, 'utf8');
console.log('URL da API configurada em PUBLIC_API_URL, EXPO_PUBLIC_API_URL e VITE_API_URL.');