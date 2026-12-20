# Workout

Webapp pessoal de fichas de treino, mobile-first, em português. React, TypeScript, IBM Carbon, Cloudflare Workers + D1 + Access.

## O produto

1. Consulte os últimos sete dias, com hoje à direita.
2. Escolha livremente uma ficha, sem calendário obrigatório.
3. Marque uma vez cada exercício realizado.
4. Conclua o treino, preservando a carga e a composição da ficha naquele dia.

A ficha suporta múltiplos grupos musculares, exercícios do catálogo ou personalizados, carga opcional em kg, séries, repetições e imagem opcional. O histórico guarda um snapshot imutável da ficha; arquivar ou editar uma ficha não altera sessões passadas.

## Desenvolvimento

Requer Node.js 22.13+ (Node 26 também suporta os testes). Para o primeiro build em uma máquina com acesso ao npm:

```sh
npm install
npm test
npm run typecheck
npm run build
```

O teste usa SQLite em memória e não acessa o banco de produção. Ele testa a validação do modelo, o ciclo de treino, o snapshot, o cancelamento, o fuso brasileiro e a barreira de autenticação, preservação na migração e isolamento entre contas. A autenticação real é testada após a criação da política Access e a configuração das variáveis no Worker.

O frontend é SPA Vite com Carbon oficial. O Worker usa D1 e assets estáticos. O modo local com `npm run db:local` e `npm run dev` não desativa autenticação: é preciso fornecer uma identidade Access válida para testar a API completa no runtime. Não há bypass de desenvolvimento em produção.

## Infraestrutura e primeiro deploy

O repositório está preparado para **workout** e o banco D1 **workout-db** já criado. O binding e o UUID estão em `wrangler.jsonc`. O UUID é um identificador, não uma credencial. Não colocar senhas ou tokens no Git.

1. No dashboard Cloudflare, abra **Workers & Pages → Criar aplicativo → GitHub**.
2. Autorize **apenas** o repositório `marcelobiondo/workout` e selecione-o.
3. Nome do Worker: `workout`. Branch de produção: `main`. Diretório raiz: `/`.
4. Build: `npm run build`. Comando de deploy: `npm run deploy`. O deploy mantém as variáveis configuradas no dashboard. A primeira instalação de dependências ocorre no build da Cloudflare.
5. Aplique as migrações em `migrations/` ao D1. Preferencialmente, em um ambiente com Wrangler autenticado, execute `npm run db:remote`. Alternativamente, use o Console SQL do banco no dashboard, executando as instruções do arquivo na ordem apresentada. A migração inicial é idempotente; as seguintes devem ser aplicadas apenas uma vez e registradas em d1_migrations. Confirme as tabelas templates, sessions, session_checks e photos.
6. Habilite **Access apenas neste Worker, para todo o tráfego, incluindo produção**. Permita somente os e-mails individuais do proprietário e dos usuários autorizados. Não configure uma política global para a conta. Não use a opção “Everyone”.
7. No Zero Trust, copie o **Application Audience (AUD)** da aplicação criada e o endereço da equipe (por exemplo, `https://nome-da-equipe.cloudflareaccess.com`).
8. Em **Worker → Configurações → Variáveis e segredos**, adicione as variáveis de texto:
   - `ACCESS_TEAM_DOMAIN`: URL HTTPS da equipe Cloudflare Access, sem barra final.
   - `ACCESS_AUD`: AUD da aplicação Workout.
   - `OWNER_EMAIL`: e-mail original do proprietário (não alterar; preserva a identidade dos dados anteriores à migração).
   - `ADDITIONAL_EMAILS`: lista explícita de e-mails adicionais autorizados, separada por vírgulas; não usar domínios inteiros.
9. Em **Settings → Domains & Routes → Add → Custom Domain**, adicione `workout.marcelobiondo.com.br`. Requer zona ativa na conta e hostname livre. A Cloudflare cria DNS/HTTPS. Não altere domínios de outros projetos. Depois de associar o domínio, registre o custom domain também em `wrangler.jsonc` para mantê-lo como infraestrutura versionada.
10. Valide acesso: uma janela anônima precisa apresentar a tela Access. Após autenticação, a home deve carregar vazia, criar uma ficha, concluir um treino e apresentar o histórico. Verifique também que a API rejeita chamadas não autenticadas.
11. No iPhone: Safari → Compartilhar → Adicionar à Tela de Início.

### Segurança e dados

- Access protege a aplicação; para defesa em profundidade a API verifica a assinatura JWT, o emissor da equipe, audiência, expiração e e-mail.
- Sem essas configurações, a API retorna 503 e não entrega dados. A página estática não contém fichas do usuário.
- Mutações exigem origem igual à do aplicativo. Queries usam parâmetros.
- Apenas um treino ativo por usuário. Fichas, sessões, checks e imagens são filtrados pela identidade verificada no servidor.
- A finalização preserva os exercícios efetivamente marcados, inclusive quando incompletos. Cancelamento remove a sessão da lista visível sem apagar o registro.
- Imagens são processadas no navegador para JPEG de até 384 px, enviadas e entregues pela API privada. A biblioteca inicial contém nomes de exercícios, não fotos de terceiros; o usuário pode adicionar os próprios arquivos. Uma biblioteca ilustrada original pode ser incorporada posteriormente.
- PWA instalável. Requer conexão para ler e salvar dados; não há cache de dados privados nem sincronização offline nesta versão.
- Tema guardado localmente; treinos e imagens persistem no D1. Fuso do dia do treino: America/Sao_Paulo.

## Migração multiusuário

A migração `0002_multiuser.sql` atribui todos os registros existentes exclusivamente ao proprietário original. Novas contas começam vazias. Antes de habilitar outro e-mail, aplicar a migração, publicar e verificar a versão multiusuário; depois adicionar o endereço exato tanto em `ADDITIONAL_EMAILS` quanto na política Access do Workout. Não voltar a implantar uma versão anterior ao isolamento multiusuário quando existirem dados de mais de uma conta. O botão Sair encerra a sessão Cloudflare Access; isso também pode afetar outras aplicações protegidas no mesmo time.

## Design

Veja [DESIGN.md](DESIGN.md) e [PRODUCT.md](PRODUCT.md).
