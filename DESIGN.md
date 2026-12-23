# Workout — Design system

Base oficial: @carbon/react. Temas Gray 100 (padrão) e Gray 10. Não recriar tokens de cor e tipografia dos componentes: utilizar as variáveis CSS contextuais do Carbon e seus componentes React.

## Layout
- Mobile-first, uma coluna abaixo de 672 px. A partir de md (672 px), 8 colunas e fichas em duas colunas. A partir de lg (1056 px), grid Carbon de 16 colunas e conteúdo até 1440 px. Home: calendário 6 colunas / fichas 10; histórico: calendário e detalhe 8/8; fichas em 3 colunas. Em xlg (1312 px), cards da Home em duas colunas.
- Espaço lateral padrão de 20 px; respeitar safe areas do iOS.
- Navegação inferior fixa no mobile/tablet: Hoje, Fichas, Histórico. No desktop (lg+), os mesmos destinos ficam na top bar; durante edição/detalhe/treino ativo há retorno claro e ação de conclusão dedicada. Header e navegação usam superfícies opacas do tema Carbon e respeitam as safe areas; apenas no topo de Hoje e do treino ativo o header fica transparente sobre a capa.
- Hoje: hero fotográfico de largura total, saudação junto à base com degradê para o fundo do tema, sem controles sobre a foto. As preferências (tema, troca e restauração da imagem da Home) ficam na drawer lateral direita, acionada pelo menu hambúrguer do header; ao rolar, o header volta à superfície opaca.
- Treino ativo: hero com capa da ficha, título, grupos, voltar e status; a topbar volta à superfície opaca durante scroll. Cinco fotos padrão distribuídas por UUID de ficha, com opção de personalização somente na criação e edição da ficha.
- Cabeçalhos de página 28–40 px, títulos de seção 20 px, carga em destaque junto ao check. No desktop, treino ativo tem lista à esquerda, progresso e conclusão à direita; editor agrupa exercícios em duas colunas.
- Grids de calendário de 7 colunas, hoje à direita na Home, dias anteriores com círculos coloridos.
- Cards com linha lateral referente à cor da ficha e cantos de 8 px. Use `--workout-radius` para a forma dos componentes. Header, hero de largura total e navegação fixa permanecem de ponta a ponta. Checkboxes mantêm o desenho Carbon.
- Botões de texto usam o token Carbon body-compact-02 (16 px), com texto e ícone centralizados como um conjunto, ícone na sequência e espaçamento de 8 px. Variantes, foco e estados do Carbon são preservados. Botões exclusivamente de ícone ficam inalterados.
- Seletor de cor da ficha usa as sete cores do calendário; O último swatch, em degradê multicolorido, sorteia uma cor distinta entre 250 opções adicionais e mostra a cor selecionada no centro. As sete cores fixas continuam disponíveis.
- Alvos de toque principais de no mínimo 44px. Ações de remoção e cancelamento pedem confirmação.

## Estado e acessibilidade
- Status iniciado/concluído por texto e cor, não somente cor.
- Cards de exercícios mantêm o check geral; toque no título/foto ou chevron para expandir séries individuais. O check geral fica indeterminado durante progresso parcial e completo ao marcar todas. Cardio continua simples. O histórico oferece o mesmo detalhe, somente leitura.
- Timer de descanso aparece acima das ações de concluir/cancelar, com posição sticky no mobile e no rail desktop. Contagem regressiva, pausar/retomar, +15 s e pular; ao vencer, estado de conclusão. Tokens Carbon e raio de 8 px.
- Indicador de progresso acessível; todos os controles têm rótulos.
- O botão de marcar fica desabilitado enquanto persistimos a alteração; falhas são visíveis.
- Exercícios do catálogo têm uma ilustração de referência original gerada por IA, com foto personalizada prioritária. A miniatura é um botão independente da expansão das séries; abre um modal com título, imagem ampliada, fechamento por botão, Escape ou backdrop. Exercícios personalizados sem correspondência segura ou foto própria mantêm o ícone neutro.
- Ilustrações ilustram a identidade do movimento, não substituem instrução de técnica. Atlases JPEG com células proporcionais são reutilizados na miniatura e no modal; não há migração de dados nem upload privado necessário para o catálogo.
- Campos obrigatórios são validados tanto no cliente quanto no servidor.
- Histórico contém o snapshot das cargas originais.

## Marca
Wordmark Workout com ponto azul, três barras inclinadas. Ícones PWA PNG de 192px e 512px, originais, gerados de forma determinística. Sem marcas de terceiros na identidade.

## Storybook e arquitetura
- `src/design-system/styles/_foundation.scss`: importação oficial do Carbon, temas e base compartilhada; não duplicar os tokens de cor, tipografia ou espaçamento.
- `src/design-system/styles/_shape.scss`: camada de personalização dos componentes Workout, aplicada após o Carbon (raio de 8 px e layout/tipografia dos botões).
- `src/design-system/patterns.tsx`: componentes reais do produto, reutilizados nas stories. `SettingsDrawer.tsx` contém a drawer modal de preferências, com foco contido, Escape e fechamento por backdrop. As stories usam apenas fixtures fictícias, sem requisições de API ou dados pessoais.
- `src/design-system/stories/`: catálogo de foundations, componentes Carbon e patterns do Workout. Alternar Gray 10/100 pelo seletor Tema.
- `npm run storybook`: ambiente de trabalho local. `npm run build-storybook`: catálogo estático. O build de produção inclui o catálogo em `dist/storybook`.

### Enquadramento das capas
O padrão **CoverFramingDialog** permite movimentar a foto com toque/mouse, ajustar zoom de 100% a 300%, usar controles de posição acessíveis pelo teclado e restaurar o enquadramento inicial. O preview aproxima a proporção e o degradê do hero em cada breakpoint. O ponto focal e o zoom são normalizados e reaplicados no hero e nas prévias; não há recorte destrutivo. O modal utiliza os tokens, botões e sliders Carbon e o raio local de 8 px.

### Motion e feedback de conclusão
- **Abertura:** marca animada em CSS no HTML inicial, barras escalonadas e entrada do lettering. O bootstrap corre em paralelo; a abertura tem duração breve e libera a tela de carregamento se a rede demorar. O retorno de um PWA que continua em memória não reinicia a animação.
- **Home:** foto e saudação, calendário e cartões entram em sequência apenas na primeira revelação. Os movimentos são sutis e não alteram o layout.
- **Conclusão:** círculo, traçado progressivo do check, partículas discretas e resumo do registro confirmado pela API. O resumo usa contagem real e duração entre início e término; ações de Home e Histórico ficam disponíveis.
- **Exclusão de treino:** ação destrutiva na página de detalhes, com diálogo de confirmação, foco inicial em Cancelar, botão danger e erro apresentado dentro do diálogo. Não exclui a ficha.
- As animações respeitam `prefers-reduced-motion`, usam tokens Carbon e não adicionam bibliotecas de animação.

- Notificações: na seção Preferências do menu lateral, o Toggle Carbon representa a inscrição neste dispositivo, com orientação para permissão bloqueada e iOS fora da Tela de Início. Teste manual disponível somente após ativação.
