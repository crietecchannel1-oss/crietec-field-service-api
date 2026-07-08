import { readFileSync } from 'fs';
import { resolve } from 'path';

const API_URL = process.env.API_URL || 'http://localhost:3333';

async function request(path, options = {}) {
  const { headers: optionHeaders, ...requestOptions } = options;
  const response = await fetch(`${API_URL}${path}`, {
    ...requestOptions,
    headers: {
      ...(options.body && !(options.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
      ...(optionHeaders || {})
    }
  });
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  return { response, data };
}


function readEnvValue(name) {
  const envPath = resolve(process.cwd(), '.env.local');
  let content = '';
  try {
    content = readFileSync(envPath, 'utf8');
  } catch {
    return process.env[name] || '';
  }
  const line = content.split(/\r?\n/).find((item) => item.startsWith(`${name}=`));
  return process.env[name] || line?.slice(name.length + 1).trim() || '';
}

const ADMIN_API_KEY = readEnvValue('ADMIN_API_KEY');
const adminHeaders = ADMIN_API_KEY ? { 'x-admin-key': ADMIN_API_KEY } : {};
function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function run() {
  const health = await request('/health');
  assert(health.response.ok, 'health deve responder 200');
  assert(health.data?.ok === true, 'health deve retornar ok=true');

  const privacy = await request('/legal/privacy');
  assert(privacy.response.ok, 'politica de privacidade deve responder 200');
  assert(privacy.data?.content?.includes('Politica de Privacidade'), 'politica deve retornar conteudo');

  const terms = await request('/legal/terms');
  assert(terms.response.ok, 'termos de uso devem responder 200');
  assert(terms.data?.content?.includes('Termos de Uso'), 'termos devem retornar conteudo');

  const login = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'demo@crietecfilter.app', name: 'Criador CrieteC' })
  });
  assert(login.response.ok, 'login deve responder 200');
  assert(login.data?.user?.id, 'login deve retornar usuario');

  const userId = login.data.user.id;
  const user = await request(`/users/${encodeURIComponent(userId)}`);
  assert(user.response.ok, 'usuario deve responder 200');
  assert(user.data.plan === 'gratis' || user.data.plan === 'free', 'usuario deve estar em plano gratuito');

  const filters = await request('/filters');
  assert(filters.response.ok, 'filters deve responder 200');
  assert(Array.isArray(filters.data) && filters.data.length >= 5, 'filters deve retornar filtros populares');
  assert(filters.data.every((filter) => filter.isActive !== false), 'filters publico deve retornar apenas filtros ativos');

  const plans = await request('/plans');
  assert(plans.response.ok, 'plans deve responder 200');
  assert(plans.data?.free === true, 'plans deve indicar app gratuito');
  assert(Array.isArray(plans.data?.packages) && plans.data.packages.length === 0, 'plans nao deve retornar pacotes pagos');

  const history = await request(`/generations?userId=${encodeURIComponent(userId)}`);
  assert(history.response.ok, 'historico deve responder 200');
  assert(Array.isArray(history.data), 'historico deve retornar lista');

  const beforeCredits = user.data.credits;
  const unsafe = await request('/generations', {
    method: 'POST',
    body: JSON.stringify({ userId, prompt: 'filtro nudez' })
  });
  assert(unsafe.response.status === 422, 'prompt bloqueado deve retornar 422');

  const afterUnsafeUser = await request(`/users/${encodeURIComponent(userId)}`);
  assert(afterUnsafeUser.data.id === userId, 'prompt bloqueado nao deve alterar usuario');
  const placeholderGeneration = await request('/generations', {
    method: 'POST',
    headers: { 'x-crietec-test-mode': 'placeholder' },
    body: JSON.stringify({ userId, prompt: 'filtro cinematico de teste' })
  });
  assert(placeholderGeneration.response.status === 201, 'geracao gratuita placeholder deve responder 201');
  assert(placeholderGeneration.data?.generation?.id, 'geracao gratuita placeholder deve retornar id');
  assert(placeholderGeneration.data?.generation?.creditsUsed === 0, 'geracao gratuita nao deve consumir credito');

  const deleteGeneration = await request(`/generations/${placeholderGeneration.data.generation.id}?userId=${encodeURIComponent(userId)}`, {
    method: 'DELETE'
  });
  assert(deleteGeneration.response.ok, 'historico deve permitir apagar geracao');
  assert(deleteGeneration.data.deleted === true, 'delete deve confirmar exclusao');

  const checkout = await request('/payments/checkout', {
    method: 'POST',
    body: JSON.stringify({ userId, packageId: 'credits-10' })
  });
  assert(checkout.response.status === 410, 'checkout deve estar desativado no modo gratuito');

  const unblock = await request(`/admin/users/${encodeURIComponent(userId)}/block`, {
    method: 'PATCH',
    headers: adminHeaders,
    body: JSON.stringify({ isBlocked: false })
  });
  assert(unblock.response.ok, 'admin deve desbloquear usuario');
  assert(unblock.data.user.isBlocked === false, 'usuario deve ficar desbloqueado');

  const createFilter = await request('/admin/filters', {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({
      name: `Smoke Test ${Date.now()}`,
      category: 'Teste',
      prompt: 'filtro de teste automatizado',
      isPremium: false,
      isActive: false
    })
  });
  assert(createFilter.response.status === 201, 'admin deve criar filtro pronto');
  assert(createFilter.data?.filter?.id, 'filtro criado deve ter id');

  const patchFilter = await request(`/admin/filters/${createFilter.data.filter.id}`, {
    method: 'PATCH',
    headers: adminHeaders,
    body: JSON.stringify({ isPremium: false, isActive: false })
  });
  assert(patchFilter.response.ok, 'admin deve atualizar filtro pronto');
  assert(patchFilter.data.filter.isPremium === false, 'filtro deve continuar gratuito');


  const privacyLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: `privacy-test-${Date.now()}@crietecfilter.app`, name: 'Teste Privacidade' })
  });
  assert(privacyLogin.response.ok, 'login de privacidade deve responder 200');
  const privacyUserId = privacyLogin.data.user.id;

  const exportedData = await request(`/users/${encodeURIComponent(privacyUserId)}/export`);
  assert(exportedData.response.ok, 'exportacao de dados deve responder 200');
  assert(exportedData.data?.user?.id === privacyUserId, 'exportacao deve retornar usuario correto');
  assert(Array.isArray(exportedData.data?.generations), 'exportacao deve retornar geracoes');

  const deleteAccount = await request(`/users/${encodeURIComponent(privacyUserId)}`, { method: 'DELETE' });
  assert(deleteAccount.response.ok, 'exclusao de conta deve responder 200');
  assert(deleteAccount.data.deleted === true, 'exclusao de conta deve confirmar deleted=true');

  const deletedUser = await request(`/users/${encodeURIComponent(privacyUserId)}`);
  assert(deletedUser.response.status === 404, 'usuario excluido deve retornar 404');
  const blockedOverview = await request('/admin/overview');
  assert(blockedOverview.response.status === 401, 'overview admin sem chave deve retornar 401');

  const overview = await request('/admin/overview', { headers: adminHeaders });
  assert(overview.response.ok, 'overview admin deve responder 200');
  assert(overview.data?.stats?.totalUsers >= 1, 'overview deve retornar estatisticas');
  assert(Array.isArray(overview.data?.adminLogs), 'overview deve retornar logs administrativos');

  const productionChecklist = await request('/admin/production-checklist', { headers: adminHeaders });
  assert(productionChecklist.response.ok, 'checklist de producao deve responder 200');
  assert(Array.isArray(productionChecklist.data?.items), 'checklist de producao deve retornar itens');
  assert(typeof productionChecklist.data?.percent === 'number', 'checklist de producao deve retornar percentual');

  const reports = await request('/admin/reports', { headers: adminHeaders });
  assert(reports.response.ok, 'reports admin deve responder 200');
  assert(typeof reports.data?.totalRevenue === 'number', 'reports deve retornar receita numerica');
  assert(typeof reports.data?.estimatedAiCost === 'number', 'reports deve retornar custo estimado numerico');

  const audit = await request('/admin/audit', { headers: adminHeaders });
  assert(audit.response.ok, 'audit admin deve responder 200');
  assert(Array.isArray(audit.data), 'audit deve retornar lista');
  assert(audit.data.length > 0, 'audit deve ter registros apos smoke test');

  console.log('CrieteC Filter API smoke test OK');
}

run().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
