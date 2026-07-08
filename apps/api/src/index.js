import express from 'express';
import cors from 'cors';
import multer from 'multer';
import OpenAI, { toFile } from 'openai';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { randomUUID } from 'crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(__dirname, '../../../.env.local') });
dotenv.config();

const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      cb(new Error('Envie uma imagem JPG, PNG ou WebP.'));
      return;
    }
    cb(null, true);
  }
});
const port = process.env.PORT || 3333;
const dataPath = resolve(__dirname, '../data/dev-db.json');

app.use(cors());
app.use(express.json({ limit: '1mb' }));

const openai = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;
const supabase = process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
  ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)
  : null;

const defaults = {
  users: [
    { id: 'demo-user', name: 'Criador CrieteC', email: 'demo@crietecfilter.app', plan: 'gratis', credits: 999999, isBlocked: false }
  ],
  generations: [],
  payments: [],
  filters: [
    { id: 'football', name: 'Jogador de futebol', category: 'Esporte', isPremium: false, isActive: true, prompt: 'jogador de futebol profissional em estadio lotado' },
    { id: 'anime', name: 'Anime', category: 'Estilo', isPremium: false, isActive: true, prompt: 'estilo anime moderno preservando identidade' },
    { id: 'pixar', name: 'Pixar/3D cartoon', category: 'Estilo', isPremium: false, isActive: true, prompt: '3D cartoon cinematografico colorido' },
    { id: 'luxury', name: 'Luxo neon', category: 'Social', isPremium: false, isActive: true, prompt: 'editorial de luxo com brilho e fundo neon' },
    { id: 'makeup', name: 'Maquiagem realista', category: 'Beleza', isPremium: false, isActive: true, prompt: 'maquiagem bonita com pele realista' }
  ]
};


const unsafePromptPatterns = [
  /\b(nude|nudez|pelado|pelada|sexual|porn|porno)\b/i,
  /\b(crianca\s+sexual|menor\s+sexual|child\s+sexual)\b/i,
  /\b(sangue|gore|mutila|matar|assassinar)\b/i,
  /\b(odio|racista|nazista|terrorista)\b/i,
  /\b(documento\s+falso|identidade\s+falsa|fraude)\b/i
];

function loadStore() {
  if (!existsSync(dataPath)) return structuredClone(defaults);
  try {
    const parsed = JSON.parse(readFileSync(dataPath, 'utf8'));
    return {
      users: parsed.users?.length ? parsed.users : defaults.users,
      generations: parsed.generations || [],
      payments: parsed.payments || [],
      adminLogs: parsed.adminLogs || [],
      filters: (parsed.filters?.length ? parsed.filters : defaults.filters).map((filter) => ({ isActive: true, ...filter }))
    };
  } catch {
    return structuredClone(defaults);
  }
}

function saveStore() {
  if (supabase) {
    syncSupabaseStore();
    return;
  }
  mkdirSync(dirname(dataPath), { recursive: true });
  const payload = {
    ...memory,
    generations: memory.generations.map(({ generatedBase64: _generatedBase64, ...generation }) => generation)
  };
  writeFileSync(dataPath, JSON.stringify(payload, null, 2));
}

function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{12}$/i.test(value || '');
}

function toApiUser(row) {
  return { id: row.id, name: row.name, email: row.email, avatarUrl: row.avatar_url || null, plan: row.plan || 'gratis', credits: Number(row.credits || 999999), isBlocked: Boolean(row.is_blocked), createdAt: row.created_at, updatedAt: row.updated_at };
}

function toDbUser(user) {
  return { id: user.id, name: user.name, email: user.email, avatar_url: user.avatarUrl || user.avatar_url || null, plan: user.plan || 'gratis', credits: Number(user.credits || 999999), is_blocked: Boolean(user.isBlocked), updated_at: new Date().toISOString() };
}

function toApiFilter(row) {
  return { id: row.id, name: row.name, description: row.description || '', category: row.category || 'Geral', prompt: row.prompt_template, isPremium: Boolean(row.is_premium), isActive: row.is_active !== false, createdAt: row.created_at, updatedAt: row.updated_at };
}

function toDbFilter(filter) {
  return { id: filter.id, name: filter.name, description: filter.description || '', prompt_template: filter.prompt, category: filter.category || 'Geral', is_premium: Boolean(filter.isPremium), is_active: filter.isActive !== false, updated_at: new Date().toISOString() };
}

function toApiGeneration(row) {
  return { id: row.id, userId: row.user_id, originalFileUrl: row.original_file_url, generatedFileUrl: row.generated_file_url, storagePath: row.storage_path, storageBucket: row.storage_bucket, prompt: row.prompt, type: row.type || 'image', status: row.status || 'completed', provider: row.provider, creditsUsed: Number(row.credits_used || 1), originalFile: row.original_file || null, createdAt: row.created_at };
}

function toDbGeneration(generation) {
  return { id: generation.id, user_id: isUuid(generation.userId) ? generation.userId : null, original_file_url: generation.originalFileUrl || null, generated_file_url: generation.generatedFileUrl || null, storage_path: generation.storagePath || null, storage_bucket: generation.storageBucket || null, prompt: generation.prompt, type: generation.type || 'image', status: generation.status || 'completed', provider: generation.provider || null, credits_used: Number(generation.creditsUsed || 1), original_file: generation.originalFile || null, created_at: generation.createdAt || new Date().toISOString() };
}

function toApiPayment(row) {
  return { id: row.id, userId: row.user_id, provider: row.provider, packageId: row.package_id, amount: Number(row.amount || 0), creditsAdded: Number(row.credits_added || 0), status: row.status, externalPaymentId: row.external_payment_id, checkoutUrl: row.checkout_url || null, paidAt: row.paid_at || null, createdAt: row.created_at };
}

function toDbPayment(payment) {
  return { id: payment.id, user_id: isUuid(payment.userId) ? payment.userId : null, provider: payment.provider, package_id: payment.packageId || null, amount: Number(payment.amount || 0), credits_added: Number(payment.creditsAdded || 0), status: payment.status, external_payment_id: payment.externalPaymentId || null, checkout_url: payment.checkoutUrl || null, paid_at: payment.paidAt || null, created_at: payment.createdAt || new Date().toISOString() };
}

function toApiAdminLog(row) {
  return { id: row.id, adminId: row.admin_id || null, action: row.action, metadata: row.metadata || {}, createdAt: row.created_at };
}

function toDbAdminLog(log) {
  return { id: log.id, admin_id: isUuid(log.adminId) ? log.adminId : null, action: log.action, metadata: log.metadata || {}, created_at: log.createdAt || new Date().toISOString() };
}

async function readSupabaseTable(table, order = 'created_at') {
  const { data, error } = await supabase.from(table).select('*').order(order, { ascending: false });
  if (error) throw new Error(`${table}: ${error.message}`);
  return data || [];
}

async function loadSupabaseStore() {
  if (!supabase) return;
  const [users, filters, generations, payments, adminLogs] = await Promise.all([readSupabaseTable('users'), readSupabaseTable('filters'), readSupabaseTable('generations'), readSupabaseTable('payments'), readSupabaseTable('admin_logs')]);
  memory = { users: users.map(toApiUser), generations: generations.map(toApiGeneration), payments: payments.map(toApiPayment), adminLogs: adminLogs.map(toApiAdminLog), filters: filters.length ? filters.map(toApiFilter) : defaults.filters };
}

let supabaseSyncInFlight = false;
function syncSupabaseStore() {
  if (!supabase || supabaseSyncInFlight) return;
  supabaseSyncInFlight = true;
  Promise.all([
    memory.users.filter((user) => isUuid(user.id)).length ? supabase.from('users').upsert(memory.users.filter((user) => isUuid(user.id)).map(toDbUser)) : Promise.resolve({ error: null }),
    memory.filters.filter((filter) => isUuid(filter.id)).length ? supabase.from('filters').upsert(memory.filters.filter((filter) => isUuid(filter.id)).map(toDbFilter)) : Promise.resolve({ error: null }),
    memory.generations.filter((generation) => isUuid(generation.id)).length ? supabase.from('generations').upsert(memory.generations.filter((generation) => isUuid(generation.id)).map(toDbGeneration)) : Promise.resolve({ error: null }),
    memory.payments.filter((payment) => isUuid(payment.id)).length ? supabase.from('payments').upsert(memory.payments.filter((payment) => isUuid(payment.id)).map(toDbPayment)) : Promise.resolve({ error: null }),
    Array.isArray(memory.adminLogs) && memory.adminLogs.filter((log) => isUuid(log.id)).length ? supabase.from('admin_logs').upsert(memory.adminLogs.filter((log) => isUuid(log.id)).map(toDbAdminLog)) : Promise.resolve({ error: null })
  ]).then((results) => {
    const error = results.find((result) => result.error)?.error;
    if (error) console.error(`Supabase sync failed: ${error.message}`);
  }).catch((error) => console.error(`Supabase sync failed: ${error.message}`)).finally(() => {
    supabaseSyncInFlight = false;
  });
}
let memory = loadStore();

function createRateLimiter({ windowMs, max, keyPrefix }) {
  const hits = new Map();
  return function rateLimit(req, res, next) {
    const now = Date.now();
    const key = `${keyPrefix}:${req.ip}:${req.body?.userId || req.query?.userId || ''}`;
    const current = hits.get(key) || { count: 0, resetAt: now + windowMs };
    if (now > current.resetAt) {
      current.count = 0;
      current.resetAt = now + windowMs;
    }
    current.count += 1;
    hits.set(key, current);
    res.set('x-rate-limit-limit', String(max));
    res.set('x-rate-limit-remaining', String(Math.max(0, max - current.count)));
    res.set('x-rate-limit-reset', new Date(current.resetAt).toISOString());
    if (current.count > max) {
      return res.status(429).json({ error: 'Muitas tentativas. Aguarde um pouco e tente novamente.' });
    }
    next();
  };
}

const generationRateLimit = createRateLimiter({
  windowMs: Number(process.env.GENERATION_RATE_LIMIT_WINDOW_MS || 60 * 60 * 1000),
  max: Number(process.env.GENERATION_RATE_LIMIT_MAX || 25),
  keyPrefix: 'generation'
});

const adminAuthFailures = new Map();

function assertAdminAttemptAllowed(req, res) {
  const windowMs = Number(process.env.ADMIN_AUTH_RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000);
  const max = Number(process.env.ADMIN_AUTH_RATE_LIMIT_MAX || 8);
  const now = Date.now();
  const key = `admin:${req.ip}`;
  const current = adminAuthFailures.get(key) || { count: 0, resetAt: now + windowMs };
  if (now > current.resetAt) {
    current.count = 0;
    current.resetAt = now + windowMs;
  }
  if (current.count >= max) {
    res.set('x-rate-limit-reset', new Date(current.resetAt).toISOString());
    return false;
  }
  adminAuthFailures.set(key, current);
  return true;
}

function recordAdminFailure(req) {
  const windowMs = Number(process.env.ADMIN_AUTH_RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000);
  const now = Date.now();
  const key = `admin:${req.ip}`;
  const current = adminAuthFailures.get(key) || { count: 0, resetAt: now + windowMs };
  if (now > current.resetAt) {
    current.count = 0;
    current.resetAt = now + windowMs;
  }
  current.count += 1;
  adminAuthFailures.set(key, current);
}

function clearAdminFailures(req) {
  adminAuthFailures.delete(`admin:${req.ip}`);
}


function requireAdmin(req, res, next) {
  const configuredKey = process.env.ADMIN_API_KEY;
  if (!configuredKey) return res.status(503).json({ error: 'ADMIN_API_KEY nao configurada.' });
  if (!assertAdminAttemptAllowed(req, res)) return res.status(429).json({ error: 'Muitas tentativas administrativas. Aguarde um pouco.' });
  const receivedKey = req.get('x-admin-key') || '';
  if (receivedKey !== configuredKey) {
    recordAdminFailure(req);
    return res.status(401).json({ error: 'Acesso administrativo negado.' });
  }
  clearAdminFailures(req);
  next();
}
function logAdminAction(action, metadata = {}) {
  if (!Array.isArray(memory.adminLogs)) memory.adminLogs = [];
  memory.adminLogs.unshift({
    id: randomUUID(),
    action,
    metadata,
    createdAt: new Date().toISOString()
  });
  memory.adminLogs = memory.adminLogs.slice(0, 200);
}

const generationSchema = z.object({
  userId: z.string().default('demo-user'),
  prompt: z.string().min(4).max(1000),
  imageBase64: z.string().optional(),
  originalFileUrl: z.string().optional()
});

function getUser(userId) {
  return memory.users.find((user) => user.id === userId);
}

function assertPromptAllowed(prompt) {
  const matched = unsafePromptPatterns.some((pattern) => pattern.test(prompt));
  if (matched) {
    const error = new Error('Esse pedido nao pode ser gerado. Tente um filtro seguro e permitido.');
    error.statusCode = 422;
    throw error;
  }
}

function normalizeGenerationError(error) {
  const message = String(error?.message || '');
  const code = String(error?.code || error?.error?.code || '');
  const statusCode = Number(error?.status || error?.statusCode || 400);
  const billingLimitReached = /billing hard limit|insufficient_quota|quota|billing/i.test(`${code} ${message}`);

  if (billingLimitReached) {
    return {
      statusCode: 402,
      message: 'A IA atingiu o limite de uso/cobranca da conta OpenAI. Para gerar filtros reais, ajuste o limite ou adicione saldo na plataforma OpenAI.'
    };
  }

  if (statusCode === 429) {
    return {
      statusCode: 429,
      message: 'Muitas geracoes em pouco tempo. Aguarde um pouco e tente novamente.'
    };
  }

  return {
    statusCode: error?.statusCode || statusCode || 400,
    message: error?.message || 'Nao foi possivel gerar o filtro'
  };
}



function buildUserDataExport(userId) {
  const user = getUser(userId);
  if (!user) return null;
  return {
    exportedAt: new Date().toISOString(),
    user,
    generations: memory.generations.filter((item) => item.userId === userId).map(publicGeneration),
    payments: memory.payments.filter((item) => item.userId === userId)
  };
}

function deleteUserData(userId) {
  const userIndex = memory.users.findIndex((item) => item.id === userId);
  if (userIndex === -1) return null;
  const [user] = memory.users.splice(userIndex, 1);
  const generationCount = memory.generations.filter((item) => item.userId === userId).length;
  const paymentCount = memory.payments.filter((item) => item.userId === userId).length;
  memory.generations = memory.generations.filter((item) => item.userId !== userId);
  memory.payments = memory.payments.filter((item) => item.userId !== userId);
  logAdminAction('user.deleted_self_service', { userId, email: user.email, generationCount, paymentCount });
  return { user, generationCount, paymentCount };
}
function readLegalDocument(name) {
  const allowed = {
    privacy: resolve(__dirname, '../../../docs/privacy.md'),
    terms: resolve(__dirname, '../../../docs/terms.md')
  };
  const filePath = allowed[name];
  if (!filePath || !existsSync(filePath)) return null;
  return readFileSync(filePath, 'utf8');
}


function hasEnv(name) {
  return Boolean((process.env[name] || '').trim());
}

function buildProductionChecklist() {
  const items = [
    { id: 'openai', label: 'Chave OpenAI no backend', ok: hasEnv('OPENAI_API_KEY'), detail: 'Necessaria para gerar filtros reais.' },
    { id: 'admin-key', label: 'Chave administrativa', ok: hasEnv('ADMIN_API_KEY'), detail: 'Protege o painel e rotas /admin.' },
    { id: 'supabase-url', label: 'Supabase URL', ok: hasEnv('SUPABASE_URL'), detail: 'Necessaria para banco em producao.' },
    { id: 'supabase-service-role', label: 'Supabase Service Role', ok: hasEnv('SUPABASE_SERVICE_ROLE_KEY'), detail: 'Deve ficar somente no backend.' },
    { id: 'supabase-anon', label: 'Supabase Anon Key', ok: hasEnv('SUPABASE_ANON_KEY'), detail: 'Usada por clientes quando houver auth/storage publico.' },
    { id: 'public-api-url', label: 'URL publica da API', ok: hasEnv('PUBLIC_API_URL'), detail: 'Necessaria para app instalado fora do computador local.' },
    { id: 'rate-limit', label: 'Limites de abuso', ok: hasEnv('GENERATION_RATE_LIMIT_MAX') && hasEnv('ADMIN_AUTH_RATE_LIMIT_MAX'), detail: 'Controla geracoes e tentativas admin.' }
  ];
  const completed = items.filter((item) => item.ok).length;
  return {
    completed,
    total: items.length,
    percent: Math.round((completed / items.length) * 100),
    mode: supabase ? 'supabase-ready' : 'local-dev-file',
    items
  };
}

function buildReports() {
  const paidPayments = memory.payments.filter((payment) => payment.status === 'paid');
  const totalRevenue = paidPayments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const creditsSold = paidPayments.reduce((sum, payment) => sum + Number(payment.creditsAdded || 0), 0);
  const creditsUsed = memory.generations.reduce((sum, generation) => sum + Number(generation.creditsUsed || 0), 0);
  const generationsByProvider = memory.generations.reduce((acc, generation) => {
    const provider = generation.provider || 'unknown';
    acc[provider] = (acc[provider] || 0) + 1;
    return acc;
  }, {});
  const paidAiGenerations = memory.generations.filter((generation) => generation.provider && generation.provider !== 'placeholder').length;
  const estimatedAiCostPerImage = Number(process.env.AI_COST_ESTIMATE_PER_IMAGE || 0.05);
  const estimatedAiCost = paidAiGenerations * estimatedAiCostPerImage;
  return {
    totalRevenue: Number(totalRevenue.toFixed(2)),
    creditsSold,
    creditsUsed,
    currentCreditsLiability: creditsSold - creditsUsed,
    totalPayments: paidPayments.length,
    totalGenerations: memory.generations.length,
    generationsByProvider,
    estimatedAiCostPerImage,
    estimatedAiCost: Number(estimatedAiCost.toFixed(2)),
    estimatedMockMargin: Number((totalRevenue - estimatedAiCost).toFixed(2))
  };
}

async function persistGeneratedImage(generationId, aiResult) {
  if (!supabase || !aiResult?.b64_json) return aiResult;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'generated-filters';
  const filePath = `generations/${generationId}.png`;
  const buffer = Buffer.from(aiResult.b64_json, 'base64');
  const { error } = await supabase.storage.from(bucket).upload(filePath, buffer, {
    contentType: 'image/png',
    upsert: true
  });
  if (error) throw new Error(`Falha ao salvar imagem no Supabase Storage: ${error.message}`);
  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  return {
    ...aiResult,
    url: data.publicUrl,
    b64_json: null,
    storagePath: filePath,
    storageBucket: bucket
  };
}
function publicGeneration(generation) {
  const { generatedBase64: _generatedBase64, ...safeGeneration } = generation;
  return safeGeneration;
}

function buildFilterPrompt(prompt) {
  return [
    'Edite a imagem enviada como um filtro realista para redes sociais.',
    'Preserve a identidade da pessoa, expressao e composicao principal.',
    'Evite conteudo ofensivo, ilegal, sexual, violento ou que simule pessoa publica real.',
    `Pedido do usuario: ${prompt}`
  ].join(' ');
}

async function generateImage(prompt, uploadedImage, options = {}) {
  if (options.forcePlaceholder || !openai) {
    return {
      url: 'https://placehold.co/1024x1024/111827/ffffff?text=CrieteC+Filter',
      provider: 'placeholder'
    };
  }

  const finalPrompt = buildFilterPrompt(prompt);
  const result = uploadedImage
    ? await openai.images.edit({
        model: 'gpt-image-1',
        image: await toFile(uploadedImage.buffer, uploadedImage.originalname || 'input.jpg', {
          type: uploadedImage.mimetype
        }),
        prompt: finalPrompt,
        size: '1024x1024'
      })
    : await openai.images.generate({
        model: 'gpt-image-1',
        prompt: finalPrompt,
        size: '1024x1024'
      });

  const image = result.data?.[0];
  return {
    url: image?.url || undefined,
    b64_json: image?.b64_json || undefined,
    provider: uploadedImage ? 'openai-image-edit' : 'openai-image-generate'
  };
}

app.get('/health', (_req, res) => {
  const envStatus = {
    openai: hasEnv('OPENAI_API_KEY'),
    adminKey: hasEnv('ADMIN_API_KEY'),
    supabaseUrl: hasEnv('SUPABASE_URL'),
    supabaseServiceRole: hasEnv('SUPABASE_SERVICE_ROLE_KEY'),
    supabaseAnon: hasEnv('SUPABASE_ANON_KEY'),
    supabaseBucket: hasEnv('SUPABASE_STORAGE_BUCKET')
  };
  res.json({
    ok: true,
    service: 'CrieteC Filter API',
    persistence: supabase ? 'supabase' : existsSync(dataPath) ? 'file' : 'memory',
    supabase: Boolean(supabase),
    env: envStatus
  });
});


app.get('/legal/:document', (req, res) => {
  const content = readLegalDocument(req.params.document);
  if (!content) return res.status(404).json({ error: 'Documento nao encontrado' });
  res.json({ document: req.params.document, content });
});
app.post('/auth/login', (req, res) => {
  const email = req.body.email || 'demo@crietecfilter.app';
  let user = memory.users.find((item) => item.email === email);
  if (!user) {
    user = { id: randomUUID(), name: req.body.name || 'Novo usuario', email, plan: 'gratis', credits: 999999, isBlocked: false };
    memory.users.push(user);
    saveStore();
  }
  if (user.isBlocked) return res.status(403).json({ error: 'Usuario bloqueado.' });
  res.json({ token: 'demo-token', user });
});

app.get('/users/:id', (req, res) => {
  const user = getUser(req.params.id);
  if (!user) return res.status(404).json({ error: 'Usuario nao encontrado' });
  res.json(user);
});


app.get('/users/:id/export', (req, res) => {
  const payload = buildUserDataExport(req.params.id);
  if (!payload) return res.status(404).json({ error: 'Usuario nao encontrado' });
  res.json(payload);
});

app.delete('/users/:id', (req, res) => {
  const deleted = deleteUserData(req.params.id);
  if (!deleted) return res.status(404).json({ error: 'Usuario nao encontrado' });
  saveStore();
  res.json({ deleted: true, ...deleted });
});
app.get('/filters', (_req, res) => {
  res.json(memory.filters.filter((filter) => filter.isActive !== false));
});

app.get('/generations', (req, res) => {
  const userId = req.query.userId || 'demo-user';
  res.json(memory.generations.filter((item) => item.userId === userId).map(publicGeneration));
});


app.delete('/generations/:id', (req, res) => {
  const userId = req.query.userId || req.body?.userId || 'demo-user';
  const index = memory.generations.findIndex((item) => item.id === req.params.id && item.userId === userId);
  if (index === -1) return res.status(404).json({ error: 'Geracao nao encontrada' });
  const [removed] = memory.generations.splice(index, 1);
  logAdminAction('generation.deleted', { userId, generationId: removed.id, prompt: removed.prompt });
  saveStore();
  res.json({ deleted: true, generation: publicGeneration(removed) });
});
app.post('/generations', generationRateLimit, upload.single('image'), async (req, res) => {  try {
    const parsed = generationSchema.parse({
      userId: req.body.userId,
      prompt: req.body.prompt,
      originalFileUrl: req.body.originalFileUrl
    });
    assertPromptAllowed(parsed.prompt);

    const user = getUser(parsed.userId);
    if (!user) return res.status(404).json({ error: 'Usuario nao encontrado' });
    if (user.isBlocked) return res.status(403).json({ error: 'Usuario bloqueado.' });

    const generationId = randomUUID();
    const aiResult = await persistGeneratedImage(
      generationId,
      await generateImage(parsed.prompt, req.file, { forcePlaceholder: req.get('x-crietec-test-mode') === 'placeholder' })
    );
    const generation = {
      id: generationId,
      userId: user.id,
      prompt: parsed.prompt,
      type: 'image',
      status: 'completed',
      originalFileUrl: parsed.originalFileUrl || (req.file ? 'uploaded:' + req.file.originalname : null),
      originalFile: req.file ? {
        name: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size
      } : null,
      generatedFileUrl: aiResult.url || null,
      generatedBase64: aiResult.b64_json || null,
      storagePath: aiResult.storagePath || null,
      storageBucket: aiResult.storageBucket || null,
      provider: aiResult.provider,
      creditsUsed: 0,
      createdAt: new Date().toISOString()
    };
    memory.generations.unshift(generation);
    saveStore();
    res.status(201).json({ generation, user });
  } catch (error) {
    const normalizedError = normalizeGenerationError(error);
    res.status(normalizedError.statusCode).json({ error: normalizedError.message });
  }
});

app.get('/plans', (_req, res) => {
  res.json({ packages: [], vip: null, free: true, message: 'CrieteC Filter e gratuito.' });
});

app.post('/payments/checkout', (_req, res) => {
  res.status(410).json({ error: 'Este app agora e gratuito. Nenhum pagamento e necessario.' });
});

app.post('/payments/webhook', (_req, res) => {
  res.status(410).json({ error: 'Pagamentos desativados. O app e gratuito.' });
});

app.get('/payments/return/:status', (_req, res) => {
  res.status(410).send('CrieteC Filter e gratuito. Nenhum pagamento e necessario.');
});

app.post('/credits/add', (_req, res) => {
  res.status(410).json({ error: 'Creditos pagos desativados. O app e gratuito.' });
});

app.use('/admin', requireAdmin);

app.get('/admin/overview', (_req, res) => {
  const credits = memory.users.reduce((sum, user) => sum + user.credits, 0);
  res.json({
    users: memory.users,
    generations: memory.generations.map(publicGeneration),
    payments: memory.payments,
    filters: memory.filters,
    adminLogs: Array.isArray(memory.adminLogs) ? memory.adminLogs : [],
    reports: buildReports(),
    productionChecklist: buildProductionChecklist(),
    stats: {
      totalUsers: memory.users.length,
      blockedUsers: memory.users.filter((user) => user.isBlocked).length,
      totalGenerations: memory.generations.length,
      totalCredits: credits,
      aiCostMode: openai ? 'openai-configured' : 'placeholder',
      storageMode: supabase ? 'supabase-ready' : 'local-dev-file'
    }
  });
});

app.patch('/admin/users/:id/block', (req, res) => {
  const user = getUser(req.params.id);
  if (!user) return res.status(404).json({ error: 'Usuario nao encontrado' });
  user.isBlocked = Boolean(req.body.isBlocked);
  saveStore();
  res.json({ user });
});


app.post('/admin/filters', (req, res) => {
  const schema = z.object({
    name: z.string().min(2).max(80),
    category: z.string().min(2).max(40).default('Geral'),
    prompt: z.string().min(4).max(1000),
    isPremium: z.boolean().default(false),
    isActive: z.boolean().default(true)
  });
  const parsed = schema.parse(req.body);
  const filter = {
    id: randomUUID(),
    name: parsed.name,
    category: parsed.category,
    prompt: parsed.prompt,
    isPremium: parsed.isPremium,
    isActive: parsed.isActive,
    createdAt: new Date().toISOString()
  };
  memory.filters.unshift(filter);
  saveStore();
  res.status(201).json({ filter });
});

app.patch('/admin/filters/:id', (req, res) => {
  const filter = memory.filters.find((item) => item.id === req.params.id);
  if (!filter) return res.status(404).json({ error: 'Filtro nao encontrado' });
  const schema = z.object({
    name: z.string().min(2).max(80).optional(),
    category: z.string().min(2).max(40).optional(),
    prompt: z.string().min(4).max(1000).optional(),
    isPremium: z.boolean().optional(),
    isActive: z.boolean().optional()
  });
  const parsed = schema.parse(req.body);
  Object.assign(filter, parsed, { updatedAt: new Date().toISOString() });
  saveStore();
  res.json({ filter });
});


app.get('/admin/production-checklist', (_req, res) => {
  res.json(buildProductionChecklist());
});
app.get('/admin/reports', (_req, res) => {
  res.json(buildReports());
});
app.get('/admin/audit', (_req, res) => {
  res.json(Array.isArray(memory.adminLogs) ? memory.adminLogs : []);
});

app.post('/admin/users/:id/credits', (req, res) => {
  const user = getUser(req.params.id);
  const amount = Number(req.body.amount || 0);
  if (!user) return res.status(404).json({ error: 'Usuario nao encontrado' });
  if (!Number.isFinite(amount) || amount === 0) return res.status(400).json({ error: 'Quantidade invalida' });
  user.credits = Math.max(0, user.credits + amount);
  saveStore();
  res.json({ user });
});

app.listen(port, () => {
  console.log(`CrieteC Filter API running on http://localhost:${port}`);
});