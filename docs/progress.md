# Progresso do app

## Percentual estimado

- MVP local/testavel: 100% pronto tecnicamente.
- Pacote tecnico de producao/publicacao: 100% preparado. Publicacao real nas lojas: depende de contas externas, dominio HTTPS, credenciais reais, builds assinados e revisao Apple/Google.

## Ja concluido

- App Expo com camera, galeria, prompt, resultado, salvar, compartilhar e historico.
- API Express com OpenAI protegida no backend.
- App alterado para ser 100% gratuito: sem loja, sem VIP, sem assinatura, sem compra e sem consumo de creditos pagos.
- Moderacao basica de prompt.
- Painel admin com usuarios, filtros, auditoria, relatorios e modo gratuito.
- Protecao `ADMIN_API_KEY` nas rotas admin.
- Rate limit basico para geracoes e tentativas admin.
- Logo aplicada no app e no painel.
- Documentos de termos e privacidade atualizados para app gratuito.
- Smoke test, readiness e release preflight.
- Configuracao inicial EAS para builds Android/iOS.
- Schema Supabase alinhado com API e bucket generated-filters documentado.
- Checklist automatico de producao no painel admin.
- Script para configurar URL publica da API no app mobile.
- Upload de imagens geradas preparado para Supabase Storage.
- Metadados de loja e checklist de publicacao preparados sem compras no app.
- Exportacao e exclusao de conta adicionadas para privacidade/LGPD.
- Dockerfiles e guia de deploy adicionados para API e painel admin.
- Preflight final `npm run release:preflight` adicionado para validar readiness, painel, Expo e API.
- Roteiro de teste manual e notas de submissao de loja preparados.
- Gate de producao `npm run production:gate` preparado para validar variaveis reais antes da loja.
- Rascunhos Apple App Privacy, Google Play Data Safety e conta de revisao preparados para app gratuito.
- Scripts `submit:android` e `submit:ios` preparados com EAS Submit.
- Paginas publicas privacy, terms, support e marketing preparadas para deploy.
- Paginas publicas publicadas no Firebase Hosting: privacy, support e marketing.
- API HTTPS preparada para Firebase Functions em `/api`, mas deploy bloqueado porque o projeto Firebase precisa de billing ativo para Cloud Functions/Artifact Registry.
- Persistencia Supabase real implementada para usuarios, filtros, geracoes e auditoria.
- Scripts `supabase:env:set` e `supabase:check` adicionados para configurar e validar credenciais reais.

## MVP fechado tecnicamente

- Fluxo local validado por readiness, build do painel e smoke test da API.
- Roteiro manual criado para teste em celular fisico antes de loja.
- Integracoes reais de Supabase, dominio/API HTTPS e contas de loja ficam no bloco de producao/publicacao.

## Falta para publicar

- Ativar billing no Firebase ou escolher outro provedor para publicar API HTTPS.
- Criar projeto Supabase real, executar SQL e preencher credenciais com `npm run supabase:env:set`.
- Conta Apple Developer e Google Play Console.
- Icones/splash finais nos tamanhos exigidos.
- Politica de privacidade publicada em URL publica.
- Rodar builds EAS assinados e submissao com as contas reais.
- Teste fechado Android/iOS.
- Revisao de loja e ajustes de compliance.