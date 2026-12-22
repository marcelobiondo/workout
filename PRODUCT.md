# Produto — Workout

**A complexidade fica na montagem da ficha. A simplicidade fica na execução.**

## Escopo
- Hoje: saudação; janela móvel de sete dias com hoje à direita; contexto do último treino; cards de fichas.
- Fichas: criação, edição, duplicação, arquivamento, cor no calendário (sete cores fixas ou sorteio entre 250 cores adicionais), múltiplos grupos de exercícios (incluindo Cardio).
- Editor: grupo → exercício → carga → séries → repetições; para Cardio, duração em minutos. Catálogo de nomes com opção de exercício personalizado. Ilustração padrão para todos os exercícios do catálogo, com ampliação ao tocar na miniatura. Foto personalizada tem preferência e continua disponível para exercícios personalizados. Capa da ficha opcional. Descanso entre séries configurável por ficha (0–600 segundos, padrão 60; 0 desativa). Cada ficha tem uma capa padrão escolhida de forma estável entre cinco fotos; a capa personalizada é privada à conta.
- Treino ativo: hero com a capa da ficha e topbar transparente no topo; iniciar automaticamente registra data/local, exibe a ficha e permite um check por exercício ou expandir o card para registrar séries individuais. O check geral conclui todas; marcar todas as séries conclui o exercício automaticamente. Ao marcar uma série não final, inicia o descanso configurado; pausar, retomar, acrescentar 15 segundos ou pular. O timer usa o relógio do dispositivo, persiste localmente durante uma sessão e não é um alarme em segundo plano. Cardio mantém check único. Concluir finaliza mesmo com exercícios pendentes (com confirmação).
- Histórico: calendário mensal, dias com identificadores coloridos das fichas, estado de atividade e detalhe de exercícios. Alterações a fichas não reescrevem sessões.
- Contas privadas: e-mails previamente autorizados, fichas, cargas, imagens e histórico separados por usuário.
- Preferências: modo claro e escuro; foto de capa personalizada por conta, com imagem padrão de academia; instalação PWA.
- Uma ficha pode ser utilizada qualquer dia e várias vezes. Uma sessão pode ser retomada ao reabrir. Apenas uma sessão ativa por usuário.

## Fora do escopo inicial
Prescrição automática, calendário obrigatório de treinos, registro individual de carga/repetições por série, cronômetro obrigatório, calorias, ranking, gamificação, recomendações, análise avançada de performance, cadastro público e execução offline. Não incluir exemplos fictícios de treino como se fossem registros pessoais.

## Identidade visual
Workout, interface Carbon com foco em legibilidade e interação de uma mão.

- Capas personalizadas da Home e das fichas: ajuste de enquadramento antes de confirmar uma nova foto e reposicionamento posterior sem novo upload. O ajuste da ficha é aplicado ao salvar a ficha e acompanha sua foto ao duplicá-la.

- Abertura animada e entrada sutil da Home na primeira renderização do aplicativo.
- Ao concluir um treino com sucesso, apresentar celebração com resumo de exercícios marcados e tempo decorrido; permitir voltar à Home ou consultar o histórico.
- O usuário pode excluir definitivamente um treino concluído no seu histórico, após confirmar. O registro e seus checks são removidos, sem excluir a ficha ou os outros treinos; treinos ativos continuam utilizando Cancelar treino.
