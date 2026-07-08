# Teste manual final - CrieteC Filter

Use este roteiro antes de gerar o build de loja ou entregar uma versao para teste fechado.

## App mobile

- Abrir o app sem erro na tela inicial.
- Entrar com email de teste.
- Abrir camera e conceder permissao.
- Tirar foto e aplicar um filtro por texto.
- Importar uma imagem da galeria e aplicar um filtro por texto.
- Testar um prompt bloqueado.
- Confirmar que nao existe tela de compra, VIP, assinatura ou pagamento.
- Salvar imagem gerada na galeria.
- Compartilhar imagem gerada.
- Ver historico e apagar um item.
- Abrir termos e privacidade no perfil.
- Exportar dados do usuario.
- Excluir conta de teste.

## API

- `GET /health` responde `ok=true`.
- `npm run test:api` passa sem chamar geracao real da OpenAI.
- Geracao real com OpenAI testada uma vez com prompt seguro.
- Supabase real grava usuarios, geracoes e logs.
- Supabase Storage entrega imagem gerada por URL publica.
- `POST /payments/checkout` retorna 410 porque o app e gratuito.

## Painel admin

- Login com `ADMIN_API_KEY`.
- Dashboard carrega usuarios, geracoes, filtros, relatorios e auditoria.
- Bloquear/desbloquear usuario.
- Criar e editar filtro pronto.
- Conferir checklist de producao.

## Publicacao

- URL publica HTTPS da API configurada com `npm run api:url:set -- https://sua-api-publica.com`.
- Politica de privacidade publicada em URL publica.
- Build EAS de producao gerado e instalado em aparelho real.
- Teste fechado Android/iOS concluido.