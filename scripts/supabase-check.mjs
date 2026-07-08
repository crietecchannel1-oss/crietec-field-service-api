import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config({ path: '.env.local' });
dotenv.config();

const required = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_ANON_KEY', 'SUPABASE_STORAGE_BUCKET'];
for (const key of required) {
  if (!process.env[key]) {
    console.error(`FAIL: ${key} ausente`);
    process.exitCode = 1;
  }
}
if (process.exitCode) process.exit(process.exitCode);

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const tables = ['users', 'filters', 'generations', 'payments', 'plans', 'admin_logs'];
for (const table of tables) {
  const { error } = await supabase.from(table).select('*', { count: 'exact', head: true });
  if (error) {
    console.error(`FAIL: tabela ${table}: ${error.message}`);
    process.exitCode = 1;
  } else {
    console.log(`OK: tabela ${table}`);
  }
}

const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'generated-filters';
const { data: buckets, error: bucketError } = await supabase.storage.listBuckets();
if (bucketError) {
  console.error(`FAIL: buckets: ${bucketError.message}`);
  process.exitCode = 1;
} else if (!buckets.some((item) => item.name === bucket)) {
  console.error(`FAIL: bucket ${bucket} nao encontrado`);
  process.exitCode = 1;
} else {
  console.log(`OK: bucket ${bucket}`);
}

if (!process.exitCode) console.log('CrieteC Filter Supabase real OK');