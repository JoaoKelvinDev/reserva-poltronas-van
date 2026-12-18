# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Passageiro:** morador de Teresina, Paes Landim e cidades do caminho (São Miguel, Colônia do Piauí, Oeiras, Pov Luís). Recebe o link pelo WhatsApp e abre no celular, muitas vezes com conexão fraca e tela pequena. Quer garantir uma poltrona numa viagem específica sem esperar a atendente responder.
- **Atendente:** opera o painel tanto no celular quanto no computador (com WhatsApp Web), alternando entre os dois. Confirma reservas, marca pagamento, cancela, bloqueia poltronas e imprime a lista de passageiros para o motorista.

## Product Purpose

Substituir a troca manual de mensagens e a imagem estática do mapa da van por um link onde o passageiro vê as 15 poltronas em tempo real, escolhe uma e confirma pelo WhatsApp com a mensagem já pronta. Sucesso: reserva feita em menos de um minuto, sem poltrona vendida duas vezes, com a atendente apenas validando.

## Positioning

É o mapa da própria van da empresa, com a mesma numeração e disposição que os passageiros já conhecem da imagem enviada pelo WhatsApp, agora viva e sempre atualizada.

## Operating Context

- Viagens semanais: segunda e quinta 05:00 (Paes Landim → Teresina), quarta e sexta 13:00 (Teresina → Paes Landim).
- Pontos de embarque: POSTO KM1, Posto RSA Teresina, Casa de apoio de Paes Landim (sentido Paes Landim); Praça da Igreja (sentido Teresina).
- Pagamento: Pix antecipado ou no embarque. Reserva temporária expira (10 min no embarque, 30 min Pix).
- A conclusão acontece fora do app, no WhatsApp.

## Capabilities and Constraints

- 15 poltronas; layout vindo do banco (fileira/coluna), frente da van embaixo na imagem de referência.
- Status da poltrona: livre, em reserva, confirmada, bloqueada.
- Mapa atualiza sozinho a cada 7 s (passageiro) e 10 s (painel).
- Textos em português do Brasil. Coleta mínima de dados (nome, telefone, embarque), LGPD.
- Sem pagamento automático nem WhatsApp Cloud API no MVP.

## Brand Commitments

- Nome: A.M. Marcos Frete e Turismo (confirmado pelo usuário para uso na tela do passageiro).
- Cores da divulgação da empresa: laranja e vermelho (números das poltronas em laranja na imagem do mapa).

## Evidence on Hand

- Imagem do mapa de poltronas e da divulgação (local, fora do repositório público por conter logo e telefone).
- Não há depoimentos, números de clientes ou logo vetorial: não inventar.

## Product Principles

1. O mapa é o produto: entender o que está livre deve ser instantâneo.
2. Nada pode sugerir uma poltrona livre que não está.
3. Funcionar bem no celular simples, aberto pelo WhatsApp.
4. A atendente resolve cada reserva em um toque.

## Accessibility & Inclusion

Status das poltronas nunca só por cor (número, ícone ou texto); alvos de toque grandes; contraste legível ao sol.
