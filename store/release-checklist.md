# Checklist de publicacao nas lojas

## Conteudo e compliance

- [x] Politica de privacidade criada no projeto.
- [x] Paginas publicas privacy/terms/support/marketing preparadas no painel.`r`n- [x] Paginas publicas publicadas em Firebase Hosting.`r`n- [ ] Politica de privacidade publicada em URL publica.
- [ ] Canal de suporte publicado.
- [x] Termos de uso criados no projeto.
- [x] Fluxo de exportacao/exclusao de conta definido.
- [x] Moderacao de prompts implementada no backend.
- [x] Rascunho Google Play Data Safety preparado.
- [x] Rascunho Apple App Privacy preparado.
- [x] Template de conta de teste/review notes preparado.
- [x] App definido como gratuito, sem compras, VIP, assinatura ou creditos pagos.
- [ ] Imagens geradas armazenadas em storage real.

## App

- [x] Nome do app definido.
- [x] Bundle ID Android/iOS definido.
- [x] Icone aplicado.
- [x] Splash aplicado.
- [x] Descricao final preparada.
- [x] Preflight tecnico automatizado.
- [ ] Screenshots finais em celular.
- [ ] Build Android assinado.
- [ ] Build iOS assinado.
- [ ] TestFlight/teste fechado Android concluido.

## Infraestrutura

- [x] Dockerfiles de API e painel admin preparados.
- [x] Healthcheck da API preparado.
- [x] Gate de producao automatizado.
- [ ] API publicada em URL HTTPS. Bloqueada no Firebase ate ativar billing do projeto.
- [ ] `PUBLIC_API_URL` configurada com HTTPS real.
- [x] Integracao Supabase real implementada na API.`r`n- [x] Scripts de configuracao/checagem Supabase preparados.`r`n- [ ] Projeto Supabase real criado, SQL executado e credenciais preenchidas.
- [x] Mercado Pago nao e necessario porque o app e gratuito.
- [ ] Logs e alertas de producao definidos no provedor.

## Envio

- [x] Scripts EAS build preparados.
- [x] Scripts EAS submit preparados.
- [ ] Conta Google Play Developer ativa.
- [ ] Conta Apple Developer ativa.
- [ ] Credenciais EAS/App Store/Play Console configuradas.
- [ ] Revisao Apple/Google concluida.