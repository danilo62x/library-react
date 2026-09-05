# Biblioteca / React

[Read in English](./README.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE) ![Grátis](https://img.shields.io/badge/pre%C3%A7o-gr%C3%A1tis-brightgreen)

Uma biblioteca pública com os dois lados, feita em React 19, TypeScript, Vite 6 e Tailwind CSS v4: o acervo onde o leitor busca e reserva, e o balcão onde o bibliotecário empresta, recebe a devolução e baixa a multa. A disponibilidade nunca é um campo gravado — é a contagem de exemplares que não estão emprestados, então uma devolução muda o catálogo na hora. O prazo sai do perfil do leitor, a renovação é recusada enquanto houver alguém na fila de reserva, a multa é calculada no instante em que você olha, com a memória linha a linha, e o exemplar devolvido promove sozinho o próximo da fila. Sessenta obras, cento e quarenta e quatro exemplares, quarenta e cinco leitores e duzentos e vinte empréstimos vêm como dados de exemplo, guardados no `localStorage` — nada precisa de backend.

Prévia ao vivo: https://template.dev.br/preview/library-react/

## Telas incluídas

17 telas, cobrindo o acervo público e a área autenticada:

- Início: busca, novidades no acervo, mais emprestados, coleções em destaque, horário e unidades
- Acervo: busca por título, autor ou ISBN com filtros de assunto, idioma, ano e só disponíveis
- Obra: ficha, sinopse, assuntos, **cada exemplar com o seu tombo e situação**, botão de reservar e obras relacionadas
- Minha estante: empréstimos ativos com prazo e atraso, reservas na fila com a sua posição, histórico e multas em aberto
- Como funciona: prazos por perfil, regras de renovação, tabela de multa e FAQ em acordeão
- Login e Cadastro: telas de autenticação próprias
- Visão geral: empréstimos hoje, devoluções, atrasados, multa em aberto, gráfico de circulação por dia, obras mais emprestadas e atrasos críticos
- Circulação: três abas — **Emprestar** (leitor → exemplar, aplicando o prazo do perfil), **Devolver** (calcula a multa e promove a fila) e **Renovar** (recusa quando há reserva esperando)
- Acervo (admin): CRUD de obras — ISBN, título, autores, editora, ano, assuntos, idioma, valor de reposição
- Obra (admin): abas de ficha, exemplares (tombo, situação, baixa) e histórico de circulação
- Leitores: CRUD com perfil, situação, itens em mãos e débito
- Reservas: a fila por obra, posição, prazo de retirada e expiração
- Multas: em aberto, pagas e isentas, cada uma com a memória do cálculo e ação de baixa
- Relatórios: circulação por mês, por assunto e por perfil; atraso médio; acervo parado
- Configurações: perfil, biblioteca, regras (prazos, multa por dia, validade da reserva), tema e idioma
- 404

## Stack

- React 19 com React Router 7 e rotas carregadas sob demanda
- TypeScript em modo estrito
- Vite 6 com `vite-plugin-pwa` (instalável, casca offline)
- Tailwind CSS v4, configurado em CSS e não num arquivo de configuração JavaScript
- Zustand com `persist` para autenticação, preferências de interface e os dados da biblioteca
- ApexCharts na visão geral e nos relatórios
- TanStack Table nas tabelas com ordenação e paginação
- Formik e Yup nos formulários
- i18next com detecção do idioma do navegador

## Requisitos

- Node.js 20 ou mais novo
- npm 10 ou mais novo

## Como rodar

```bash
npm install
npm run dev
```

O servidor de desenvolvimento imprime a URL local. A conta demo é:

```
bibliotecario@acervo.com
demo123
```

Os campos já vêm preenchidos na tela de login. Todos os dados ficam no `localStorage`, então o que você alterar sobrevive ao recarregar — e "Recarregar dados" nas Configurações devolve a semente.

## Build de produção

```bash
npm run build
```

Roda a checagem de tipos e escreve o pacote de produção em `dist/`. Para ver localmente, `npm run preview`.

## Estrutura do projeto

```
src/
├── components/{app,layout,lb,ui}/
├── data/              types.ts, mock.ts, query.ts
├── i18n/locales/      en.json, es.json, pt-BR.json
├── pages/{public,app}/
└── stores/            auth.ts, ui.ts, library.ts (Zustand + persist)
```

É no `query.ts` que a biblioteca de fato acontece: `availableCopies`, `dueDateFor`, `canRenew`, `fineFor`, `holdQueue` e `promoteHold`. As páginas leem dali e desenham — nenhuma tela calcula número por conta própria.

## Tema e customização

O Tailwind CSS v4 é configurado em CSS, não num arquivo de configuração JavaScript. A folha de estilo importa o Tailwind, declara a variante escura e define os tokens dentro do `@theme`: a família Outfit, breakpoints extras e a escala da marca (`--color-brand-25` a `--color-brand-950`). Os tokens semânticos de superfície usam o prefixo `--tx-`. O modo escuro é uma classe na raiz, alternada em runtime e persistida. Cor e ícone de assunto são dado, então acrescentar um assunto é mexer em dado, não em template. Prazos, multa por dia e validade da reserva vivem num objeto `Rules`, editável nas Configurações.

## Internacionalização

Três idiomas acompanham o template: inglês, espanhol e português do Brasil. O idioma do navegador é detectado no primeiro carregamento e o seletor do cabeçalho guarda a escolha. Os plurais usam as regras CLDR do idioma ativo, então as contagens saem certas nos três. Datas, moeda e durações são formatadas por idioma.

## O mesmo sistema em outras tecnologias

O mesmo sistema existe em cinco tecnologias, todas com as mesmas telas e a mesma identidade visual, e todas gratuitas:

- Vue 3.5: https://github.com/danilo62x/library-vue3
- Angular 19: https://github.com/danilo62x/library-angular
- Laravel 11 + Blade: https://github.com/danilo62x/library-laravel
- HTML estático: https://github.com/danilo62x/library-html

O catálogo completo de templates grátis e pagos está em https://template.dev.br

## Apoie este projeto

Este template é gratuito e licenciado sob MIT. Se ele te poupar tempo, você pode apoiar o trabalho com uma doação em https://template.dev.br/doar?template=library-react

## Licença

[MIT](./LICENSE), copyright 2026 Danilo Quinelato.
