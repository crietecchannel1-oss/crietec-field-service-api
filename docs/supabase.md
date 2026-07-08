# Supabase real

O CrieteC Filter agora suporta Supabase real para banco e storage quando as variaveis de producao estiverem preenchidas.

## 1. Criar projeto

1. Acesse o Supabase e crie um projeto.
2. Copie Project URL, anon public key e service_role key.
3. A service_role key deve ficar somente no backend/API.

## 2. Criar tabelas

No Supabase, abra SQL Editor e execute:

1. `supabase/schema.sql`
2. `supabase/storage.sql`

O schema cria users, filters, generations, payments, plans e admin_logs. O storage cria o bucket publico `generated-filters`.

## 3. Gravar variaveis locais

Use o comando abaixo, sem colar as chaves em conversa publica:

```powershell
npm run supabase:env:set -- https://SEU_PROJETO.supabase.co SUA_ANON_KEY SUA_SERVICE_ROLE_KEY generated-filters
```

## 4. Validar conexao real

Depois de executar o SQL no Supabase, rode:

```powershell
npm run supabase:check
```

Esse comando verifica tabelas e bucket sem exibir segredos.

## 5. Como a API usa Supabase

Quando `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` existem, a API:

- carrega usuarios, filtros, geracoes, pagamentos e logs do Supabase ao iniciar;
- sincroniza alteracoes feitas pelo app/painel de volta para o Supabase;
- salva imagens geradas no Supabase Storage quando a OpenAI retorna base64;
- mostra `persistence: "supabase"` em `GET /health`.

Sem Supabase configurado, o app continua funcionando em modo local com arquivo de desenvolvimento.

## 6. Validacao final

Com a API rodando e Supabase configurado:

```powershell
npm run supabase:check
npm run release:preflight
npm run production:gate
```