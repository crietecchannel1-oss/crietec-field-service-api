# CrieteC Filter

Aplicativo mobile CrieteC Filter de camera com IA para criar filtros personalizados por texto, com backend seguro, sistema simples de creditos, historico e painel administrativo.

## Estrutura

- `apps/mobile`: app React Native com Expo.
- `apps/api`: API Node.js/Express. Toda chamada para IA passa por aqui.
- `apps/admin-web`: painel administrativo web.
- supabase/schema.sql: tabelas principais do MVP.
- supabase/storage.sql: bucket publico para imagens geradas.
- `docs/roadmap.md`: fases do produto.
- docs/admin.md: acesso e rotina do painel administrativo.
- docs/progress.md: percentual estimado e pendencias para MVP/publicacao.
- `scripts/api-smoke-test.mjs`: teste rapido das rotas principais da API.
- scripts/copy-admin-key.mjs: copia a chave admin local sem exibir o segredo.
- eas.json: perfis de build Expo/EAS para Android e iOS.

## Rodar localmente

1. Instale as dependencias:

```bash
npm install
```

2. Configure as variaveis no `.env.local`. A `OPENAI_API_KEY` ja foi salva localmente pelo fluxo seguro do Codex.

3. Rode a API:

```bash
npm run dev:api
```

4. Rode o painel admin:

```bash
npm run dev:admin
```

5. Rode o app mobile:

```bash
npm run dev:mobile
```

## Acessar o painel admin

O painel admin exige a `ADMIN_API_KEY`. Para copiar a chave local sem mostrar o valor no terminal:

```powershell
npm run admin:key:copy
```

Abra `http://localhost:5173` e cole a chave na tela de acesso.

## Testes rapidos

Antes de build/publicacao, execute:

```bash
npm run validate:readiness
```

Com a API rodando, execute:

```bash
npm run test:api
```

Esse teste valida health, termos, privacidade, login demo, filtros populares, historico, moderacao de prompt, creditos, checkout mock, protecao de admin e rotas admin sem chamar geracao real da OpenAI.

## Testar no celular fisico

Se estiver usando Expo Go no celular, `localhost` aponta para o proprio celular. Configure a URL da API com o IP do computador na mesma rede:

```bash
EXPO_PUBLIC_API_URL=http://SEU_IP_LOCAL:3333 npm run dev:mobile
```

No Windows PowerShell:

```powershell
$env:EXPO_PUBLIC_API_URL='http://SEU_IP_LOCAL:3333'; npm run dev:mobile
```



## Configurar URL publica da API

Para build instalado ou teste fora do computador local, configure a URL da API:

```powershell
npm run api:url:set -- https://sua-api-publica.com
```

Esse comando atualiza `PUBLIC_API_URL` e `EXPO_PUBLIC_API_URL` no `.env.local`.

## Deploy com Docker

A API e o painel admin ja possuem Dockerfiles separados para publicacao em servicos como Render, Railway, Fly.io, VPS ou Coolify.

```powershell
npm run docker:api:build
npm run docker:admin:build
```

O guia completo de variaveis, healthcheck e ordem de publicacao esta em `deploy/README.md`.
## Build do app

A configuracao inicial do EAS ja esta em `eas.json`.

```powershell
npm run build:android:preview
npm run build:android:prod
npm run build:ios:prod
```

Para app instalado em celular, troque `EXPO_PUBLIC_API_URL` para a URL publica da API antes do build de producao.

## Publicacao em lojas

O pacote de publicacao fica em `store/` e inclui checklist, privacidade, notas de revisao, Data Safety do Google Play e App Privacy da Apple.

Com API publicada, Supabase/Mercado Pago reais e contas das lojas configuradas, rode:

```powershell
npm run production:gate
npm run build:android:prod
npm run build:ios:prod
npm run submit:android
npm run submit:ios
```

O comando `production:gate` verifica se as variaveis reais de producao e URLs externas foram preenchidas.
## MVP

O MVP inclui login simulado, home, camera/importacao, criacao de filtro por texto, resultado, historico, loja de creditos, perfil, backend com controle de creditos, moderacao basica, persistencia local e painel admin.