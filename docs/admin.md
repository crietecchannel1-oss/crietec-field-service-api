# Painel administrativo

URL local: http://localhost:5173

## Acesso local

As rotas `/admin/*` exigem a chave `ADMIN_API_KEY` no header `x-admin-key`.

Para copiar a chave local sem mostrar o valor no terminal:

```powershell
npm run admin:key:copy
```

Depois cole a chave na tela de acesso do painel admin.

## Servicos

```powershell
npm run dev:api
npm run dev:admin
```

## Validacao

```powershell
npm run validate:readiness
npm run test:api
```

O smoke test confirma que o admin sem chave retorna `401` e que o admin com chave responde corretamente.