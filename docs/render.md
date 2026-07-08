# Deploy da API no Render

Use este guia para publicar a API do CrieteC Filter separada do Firebase dos tecnicos.

## Repositorio

Repositorio informado:
https://github.com/crietecchannel1-oss/crietec-field-service-api.git

## Configuracao Render

O arquivo `render.yaml` cria um Web Service Node chamado `crietec-filter-api`.

- Build command: `npm install`
- Start command: `npm --workspace apps/api run start`
- Health check: `/health`
- Plano sugerido: Free

## Variaveis obrigatorias no Render

Configure no painel do Render, sem salvar valores no codigo:

- `OPENAI_API_KEY`
- `ADMIN_API_KEY`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_ANON_KEY`
- `SUPABASE_STORAGE_BUCKET=generated-filters`
- `GENERATION_RATE_LIMIT_MAX=25`
- `GENERATION_RATE_LIMIT_WINDOW_MS=3600000`
- `ADMIN_AUTH_RATE_LIMIT_MAX=8`
- `ADMIN_AUTH_RATE_LIMIT_WINDOW_MS=900000`
- `PUBLIC_API_URL=https://SUA-API.onrender.com`

## Depois que o Render gerar a URL

Rode localmente:

```bash
npm run api:url:set -- https://SUA-API.onrender.com
npm run production:gate
```

Depois atualize o app mobile/build para usar `EXPO_PUBLIC_API_URL` com a mesma URL do Render.
