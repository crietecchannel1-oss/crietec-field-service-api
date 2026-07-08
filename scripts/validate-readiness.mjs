import { existsSync, readFileSync } from 'fs';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const requiredFiles = [
  'package.json',
  '.env.local',
  '.env.example',
  'eas.json',
  'Dockerfile.api',
  'Dockerfile.admin',
  '.dockerignore',
  'deploy/nginx.admin.conf',
  'deploy/README.md',
  'apps/api/src/index.js',
  'apps/mobile/App.js',
  'apps/mobile/app.json',
  'apps/mobile/assets/logo.png',
  'apps/mobile/assets/icon.png',
  'apps/admin-web/src/main.jsx',
  'apps/admin-web/public/logo.png',
  'apps/admin-web/public/privacy.html',
  'apps/admin-web/public/terms.html',
  'apps/admin-web/public/support.html',
  'apps/admin-web/public/marketing.html',
  'docs/privacy.md',
  'docs/terms.md',
  'docs/admin.md',
  'docs/progress.md',
  'docs/supabase.md',
  'docs/payments.md',
  'docs/manual-test.md',
  'docs/official-store-requirements.md',
  'supabase/schema.sql',
  'supabase/storage.sql',
  'scripts/api-smoke-test.mjs',
  'scripts/set-api-url.mjs',
  'scripts/set-supabase-env.mjs',
  'scripts/supabase-check.mjs',
  'scripts/release-preflight.mjs',
  'scripts/production-gate.mjs',
  'store/release-checklist.md',
  'store/privacy-form.md',
  'store/listing-pt-BR.md',
  'store/submission-notes.md',
  'store/google-play-data-safety.md',
  'store/apple-app-privacy.md',
  'store/review-account-template.md'
];

function fail(message) {
  console.error(`FAIL: ${message}`);
  process.exitCode = 1;
}

function pass(message) {
  console.log(`OK: ${message}`);
}

function read(path) {
  return readFileSync(resolve(root, path), 'utf8');
}

for (const file of requiredFiles) {
  if (existsSync(resolve(root, file))) pass(`${file} existe`);
  else fail(`${file} nao encontrado`);
}

const packageJson = JSON.parse(read('package.json'));
if (packageJson.scripts?.['admin:key:copy']?.includes('copy-admin-key')) pass('script admin:key:copy configurado');
else fail('script admin:key:copy ausente');
if (packageJson.scripts?.['docker:api:build']?.includes('Dockerfile.api')) pass('script docker:api:build configurado');
else fail('script docker:api:build ausente');
if (packageJson.scripts?.['docker:admin:build']?.includes('Dockerfile.admin')) pass('script docker:admin:build configurado');
else fail('script docker:admin:build ausente');
if (packageJson.scripts?.['release:preflight']?.includes('release-preflight')) pass('script release:preflight configurado');
else fail('script release:preflight ausente');
if (packageJson.scripts?.['production:gate']?.includes('production-gate')) pass('script production:gate configurado');
else fail('script production:gate ausente');
if (packageJson.scripts?.['supabase:env:set']?.includes('set-supabase-env') && packageJson.scripts?.['supabase:check']?.includes('supabase-check')) pass('scripts Supabase real configurados');
else fail('scripts Supabase real ausentes');
if (packageJson.scripts?.['submit:android']?.includes('eas submit') && packageJson.scripts?.['submit:ios']?.includes('eas submit')) pass('scripts submit EAS configurados');
else fail('scripts submit EAS ausentes');
const envLocalPath = resolve(root, '.env.local');
if (existsSync(envLocalPath)) {
  const envLocal = readFileSync(envLocalPath, 'utf8');
  if (/^OPENAI_API_KEY\s*=\s*.+/m.test(envLocal)) pass('OPENAI_API_KEY configurada em .env.local');
  else fail('OPENAI_API_KEY ausente em .env.local');
  if (/^ADMIN_API_KEY\s*=\s*.+/m.test(envLocal)) pass('ADMIN_API_KEY configurada em .env.local');
  else fail('ADMIN_API_KEY ausente em .env.local');
}

const envExample = read('.env.example');
if (/^OPENAI_API_KEY=\\s*\\S+/m.test(envExample)) fail('.env.example parece conter valor de chave');
else pass('.env.example nao contem segredo OpenAI');

if (envExample.includes('GENERATION_RATE_LIMIT_MAX=') && envExample.includes('ADMIN_AUTH_RATE_LIMIT_MAX=')) pass('.env.example contem limites de abuso');
else fail('.env.example nao contem limites de abuso');
if (envExample.includes('PUBLIC_API_URL=')) pass('.env.example contem PUBLIC_API_URL');
else fail('.env.example nao contem PUBLIC_API_URL');
if (envExample.includes('STORE_PRIVACY_URL=') && envExample.includes('APPLE_DEVELOPER_TEAM_ID=')) pass('.env.example contem variaveis externas de loja');
else fail('.env.example nao contem variaveis externas de loja');
const appJson = JSON.parse(read('apps/mobile/app.json'));
if (appJson.expo?.name === 'CrieteC Filter') pass('Expo name configurado');
else fail('Expo name inesperado');
if (appJson.expo?.description?.includes('filtros personalizados')) pass('Expo description configurada');
else fail('Expo description ausente');
if (appJson.expo?.icon === './assets/icon.png' && appJson.expo?.splash?.image === './assets/logo.png') pass('Icone e splash configurados');
else fail('Icone ou splash nao configurados');
if (appJson.expo?.ios?.bundleIdentifier && appJson.expo?.android?.package) pass('Bundle IDs mobile configurados');
else fail('Bundle IDs mobile ausentes');


const publicPrivacy = read('apps/admin-web/public/privacy.html');
const publicSupport = read('apps/admin-web/public/support.html');
if (publicPrivacy.includes('Politica de Privacidade') && publicSupport.includes('Suporte')) pass('Paginas publicas de loja preparadas');
else fail('Paginas publicas de loja incompletas');

const dockerApi = read('Dockerfile.api');
const dockerAdmin = read('Dockerfile.admin');
const nginxAdmin = read('deploy/nginx.admin.conf');
const deployReadme = read('deploy/README.md');
if (dockerApi.includes('HEALTHCHECK') && dockerApi.includes('apps/api')) pass('Dockerfile.api contem healthcheck e API');
else fail('Dockerfile.api incompleto');
if (dockerAdmin.includes('nginx') && dockerAdmin.includes('apps/admin-web/dist')) pass('Dockerfile.admin contem build e nginx');
else fail('Dockerfile.admin incompleto');
if (nginxAdmin.includes('try_files') && nginxAdmin.includes('/health')) pass('nginx admin configurado para SPA e health');
else fail('nginx admin incompleto');
if (deployReadme.includes('OPENAI_API_KEY') && deployReadme.includes('PUBLIC_API_URL')) pass('Guia de deploy contem variaveis essenciais');
else fail('Guia de deploy incompleto');
const api = read('apps/api/src/index.js');
[
  "app.get('/health'",
  "buildProductionChecklist",  "persistGeneratedImage",
  "buildUserDataExport",
  "loadSupabaseStore",
  "syncSupabaseStore",
  "toDbUser",
  "toDbGeneration",
  "deleteUserData",
  "generationRateLimit",
  "app.post('/generations'",
  "app.delete('/generations/:id'",
  "app.get('/users/:id/export'",
  "app.delete('/users/:id'",
  "app.get('/filters'",
  "app.get('/plans'",
  "app.post('/payments/checkout'",
  "app.get('/payments/return/:status'",
  "app.get('/legal/:document'",
  "app.use('/admin', requireAdmin)",
  "app.get('/admin/overview'",
  "app.get('/admin/audit'",
  "app.get('/admin/reports'",
  "app.get('/admin/production-checklist'"
].forEach((needle) => {
  if (api.includes(needle)) pass(`API contem ${needle}`);
  else fail(`API nao contem ${needle}`);
});

const supabaseSchema = read('supabase/schema.sql');
const supabaseStorage = read('supabase/storage.sql');
['users', 'filters', 'generations', 'payments', 'admin_logs'].forEach((table) => {
  if (supabaseSchema.includes(`create table if not exists ${table}`)) pass(`Supabase schema contem ${table}`);
  else fail(`Supabase schema nao contem ${table}`);
});
if (supabaseSchema.includes('provider text') && supabaseSchema.includes('original_file jsonb') && supabaseSchema.includes('storage_path text')) pass('Supabase generations alinhada com API');
else fail('Supabase generations nao alinhada com API');
if (supabaseSchema.includes('payments')) pass('Supabase mantem historico legado de payments');
else fail('Supabase payments legado ausente');
if (supabaseStorage.includes('generated-filters')) pass('Supabase storage generated-filters configurado');
else fail('Supabase storage generated-filters ausente');
const mobile = read('apps/mobile/App.js');
[
  'CameraView',
  'FormData',
  'saveResultToGallery',
  'shareResult',
  'openLegalDocument',
  'deleteHistoryItem',
  'EXPO_PUBLIC_API_URL',
  'confirmDeleteAccount',
  'exportMyData'
].forEach((needle) => {
  if (mobile.includes(needle)) pass(`Mobile contem ${needle}`);
  else fail(`Mobile nao contem ${needle}`);
});

const storeListing = read('store/listing-pt-BR.md');
const storePrivacy = read('store/privacy-form.md');
const releaseChecklist = read('store/release-checklist.md');
const submissionNotes = read('store/submission-notes.md');
const googleDataSafety = read('store/google-play-data-safety.md');
const appleAppPrivacy = read('store/apple-app-privacy.md');
const reviewAccount = read('store/review-account-template.md');
const manualTest = read('docs/manual-test.md');
const officialStoreRequirements = read('docs/official-store-requirements.md');
if (storeListing.includes('CrieteC Filter') && storeListing.includes('Descricao completa')) pass('Metadados de loja presentes');
else fail('Metadados de loja incompletos');
if (storePrivacy.includes('Dados coletados') && releaseChecklist.includes('API publicada em URL HTTPS')) pass('Checklist de loja presente');
else fail('Checklist de loja incompleto');
if (submissionNotes.includes('Conta de teste') && submissionNotes.includes('Observacoes de privacidade')) pass('Notas de submissao presentes');
else fail('Notas de submissao incompletas');
if (manualTest.includes('Teste manual final') && manualTest.includes('Geracao real com OpenAI')) pass('Roteiro de teste manual presente');
else fail('Roteiro de teste manual incompleto');
if (googleDataSafety.includes('Google Play - Data Safety') && googleDataSafety.includes('excluir a conta')) pass('Google Play Data Safety preparado');
else fail('Google Play Data Safety incompleto');
if (appleAppPrivacy.includes('Apple App Store - App Privacy') && appleAppPrivacy.includes('Review notes')) pass('Apple App Privacy preparado');
else fail('Apple App Privacy incompleto');
if (reviewAccount.includes('Conta de teste') && reviewAccount.includes('Passos para o revisor')) pass('Template de conta de revisao preparado');
else fail('Template de conta de revisao incompleto');
if (officialStoreRequirements.includes('developer.apple.com') && officialStoreRequirements.includes('support.google.com')) pass('Referencias oficiais de loja registradas');
else fail('Referencias oficiais de loja incompletas');
const privacy = read('docs/privacy.md');
const terms = read('docs/terms.md');
const paymentsDoc = read('docs/payments.md');
if (paymentsDoc.includes('App gratuito') && paymentsDoc.includes('Nenhum pagamento')) pass('Documentacao de app gratuito presente');
else fail('Documentacao de app gratuito incompleta');
if (privacy.includes('Politica de Privacidade')) pass('Politica de privacidade presente');
else fail('Politica de privacidade incompleta');
if (terms.includes('Termos de Uso')) pass('Termos de uso presentes');
else fail('Termos de uso incompletos');

if (!process.exitCode) console.log('CrieteC Filter readiness OK');
