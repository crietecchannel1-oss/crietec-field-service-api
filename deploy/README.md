# Deploy CrieteC Filter

Este pacote deixa a API e o painel prontos para subir em serviços com Docker, como Render, Railway, Fly.io, VPS, Coolify ou outro provedor semelhante.

## API

Build local:

```powershell
npm run docker:api:build
```

Variaveis obrigatorias/recomendadas no servidor:

- `OPENAI_API_KEY`
- `ADMIN_API_KEY`
- `PUBLIC_API_URL`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_ANON_KEY`
- `SUPABASE_STORAGE_BUCKET`
- `GENERATION_RATE_LIMIT_MAX`
- `GENERATION_RATE_LIMIT_WINDOW_MS`
- `ADMIN_AUTH_RATE_LIMIT_MAX`
- `ADMIN_AUTH_RATE_LIMIT_WINDOW_MS`

A API expõe `GET /health` para healthcheck do provedor.

## Painel admin

Build local:

```powershell
npm run docker:admin:build
```

O painel e estatico. Depois de publicado, ele continua usando a URL configurada no campo de acesso do proprio painel ou a API local em desenvolvimento.

## App mobile

Antes de gerar build EAS de producao, grave a URL HTTPS real da API:

```powershell
npm run api:url:set -- https://sua-api-publica.com
```

Depois gere os builds:

```powershell
npm run build:android:prod
npm run build:ios:prod
```

## Checklist rapido

1. Banco Supabase criado com `supabase/schema.sql`.
2. Bucket criado com `supabase/storage.sql`.
3. API publicada com HTTPS e `/health` respondendo.
4. `PUBLIC_API_URL` e `EXPO_PUBLIC_API_URL` apontando para a API publicada.
5. Painel admin publicado e protegido por `ADMIN_API_KEY`.
6. App gratuito confirmado, sem checkout, assinatura ou compra de creditos.
7. Politica de privacidade publicada em URL publica.