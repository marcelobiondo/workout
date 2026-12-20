# Publicação — Workout

O Worker `workout` publica a branch `main` em `https://workout.marcelobiondo.com.br` pelo Cloudflare Workers Builds.

## Configuração
- Diretório raiz: `/`.
- Build: `npm run build`.
- Deploy: `npm run deploy` (preserva variáveis configuradas no painel).
- Banco D1: binding `DB`, banco `workout-db`.
- Acesso privado: Cloudflare Access, com o domínio personalizado protegido. Não ativar URLs públicas alternativas sem revisar a autenticação.

## Verificação depois de publicar
1. Confirmar no painel de implantações que a build da branch `main` terminou com sucesso e que a versão está ativa.
2. Após autenticar, verificar a Home, Fichas, Histórico e a retomada de um treino ativo.
3. No celular, verificar barra superior e navegação inferior com fundos opacos durante a rolagem. No desktop (a partir de 1056 px), verificar a navegação superior e os layouts de múltiplas colunas.
4. Confirmar que os dados existentes continuam acessíveis.

## Se uma publicação não iniciar
- Em Workers & Pages > workout > Configurações > Compilações, conferir se a integração Git está conectada.
- No GitHub, verificar se o aplicativo Cloudflare Workers and Pages tem acesso ao repositório `workout`.
- Após restabelecer a conexão, disparar uma nova build da branch `main`. Não repetir uma build de um commit antigo para publicar uma revisão nova.
- Não recriar o Worker, o banco D1 ou a política Access para resolver problemas da integração Git.
