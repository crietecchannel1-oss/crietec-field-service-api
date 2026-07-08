# App gratuito

O CrieteC Filter agora e gratuito. Nenhum pagamento, compra de creditos, VIP ou assinatura e necessario para usar o app.

## Comportamento atual

- A tela de loja foi removida do app mobile.
- A geracao de filtros nao consome creditos pagos.
- `POST /payments/checkout` retorna 410 informando que pagamento nao e necessario.
- Mercado Pago nao e requisito de producao.
- O painel admin mostra uso gratuito e custo estimado de IA, sem receita.

## Observacao operacional

O backend ainda pode manter tabelas antigas de `payments` por compatibilidade historica e auditoria, mas elas nao sao usadas para cobrar usuarios.