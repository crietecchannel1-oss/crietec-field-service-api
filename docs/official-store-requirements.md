# Requisitos oficiais usados no preparo de loja

Consulta feita em 2026-07-08.

## Apple App Store

Fonte: https://developer.apple.com/app-store/review/guidelines/

Pontos aplicados ao CrieteC Filter:

- Testar o app contra crashes e bugs antes de enviar.
- Manter metadados completos e precisos.
- Fornecer conta demo ou modo demo quando houver login.
- Manter backend ativo durante a revisao.
- Explicar recursos nao obvios e compras nas notas de revisao.
- Disponibilizar contato/suporte.
- Garantir seguranca dos dados do usuario.
- Evitar conteudo ofensivo e moderar prompts/conteudo.

## Google Play

Fonte: https://support.google.com/googleplay/android-developer/answer/10787469

Pontos aplicados ao CrieteC Filter:

- Preencher Data Safety de forma consistente com a politica de privacidade.
- Declarar dados coletados e finalidade.
- Declarar compartilhamento com provedores necessarios.
- Informar exclusao de conta/dados.
- Manter politica de privacidade publica.

## Expo EAS Submit

Fonte: https://docs.expo.dev/submit/introduction/

Pontos aplicados ao CrieteC Filter:

- Builds de producao continuam em `eas build`.
- Submissao pode ser feita por `eas submit` depois de configurar credenciais das lojas.
- Scripts `submit:android` e `submit:ios` foram preparados para o perfil production.