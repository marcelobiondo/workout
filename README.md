# Workout.

**Suas fichas, seu ritmo.**

Workout é um aplicativo pessoal de treinos pensado para simplificar a rotina na academia. Você monta suas próprias fichas, escolhe o que treinar no dia e acompanha seu histórico — sem depender de uma divisão semanal fixa ou de registrar cada série.

> A complexidade fica na montagem da ficha. A simplicidade fica na execução.

[Acessar o Workout](https://workout.marcelobiondo.com.br) · Acesso privado

## Como funciona

1. **Monte suas fichas:** combine grupos de exercícios e escolha cargas, séries, repetições ou duração para cardio.
2. **Escolha o treino do dia:** consulte os últimos sete dias e decida qual ficha faz sentido para hoje.
3. **Treine:** marque cada exercício uma única vez, quando terminar.
4. **Conclua:** registre a sessão e acompanhe sua evolução pelo histórico.

## Funcionalidades

- Fichas personalizadas com múltiplos grupos de exercícios, inclusive cardio, e capas fotográficas.
- Catálogo de exercícios, cadastro personalizado e imagens opcionais.
- Criação, edição, duplicação e arquivamento de fichas.
- Treino ativo com checklist e indicador de progresso.
- Calendário de atividades com identificação visual das fichas.
- Histórico que preserva as cargas e os exercícios de cada sessão, mesmo após editar a ficha.
- Contas individuais com dados e histórico separados.
- Temas claro e escuro, com interface responsiva para celular e desktop.

## Design e experiência

O Workout é mobile-first e utiliza o **Carbon Design System**, da IBM, como base para sua interface. A experiência prioriza legibilidade, navegação simples e ações fáceis de alcançar durante o treino.

É uma Progressive Web App (PWA), que pode ser adicionada à tela inicial do iOS e do Android, sem passar pelas lojas de aplicativos. Nesta versão, é necessária conexão com a internet para consultar e salvar os dados.

## Tecnologia

- **Frontend:** React, TypeScript e Vite.
- **Design system:** IBM Carbon.
- **Backend:** Cloudflare Workers e D1.
- **Autenticação:** Cloudflare Access.

## Desenvolvimento

Requer Node.js 22.13 ou superior.

```bash
npm install
npm test
npm run typecheck
npm run build
```

Os testes utilizam um banco SQLite em memória, sem acessar dados de produção.

## Design system

[Storybook do Workout](https://workout.marcelobiondo.com.br/storybook/) — catálogo privado de componentes, foundations e patterns do app, com os temas claro e escuro. Para desenvolver localmente após `npm install`, execute `npm run storybook` e abra `http://localhost:6006`.

## Documentação

- [Produto](PRODUCT.md) — proposta, escopo e regras de negócio.
- [Design](DESIGN.md) — interface, responsividade e acessibilidade.

---

Projeto pessoal de Marcelo Biondo.

### Notificações Web Push
- Menu hambúrguer → Preferências → Notificações. Ative no dispositivo, autorize no navegador e use “Enviar notificação de teste”.
- No iOS/iPadOS 16.4+, abra o PWA instalado na Tela de Início.
- Inscrições são individuais por conta e dispositivo. Desativar cancela o aparelho atual. A identidade VAPID é gerada no servidor e persistida no D1 privado; não exporte as chaves nem registre endpoints em logs.
- Por enquanto, não há rotina automática de treino: apenas o envio de teste iniciado pelo usuário.
