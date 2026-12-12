# Palácio Bebidas v2 — GitHub + Supabase + Cloudflare

Adega e delivery de Divinópolis-MG, com vitrine, sacola, pedidos e painel do
administrador sincronizando entre aparelhos pelo Supabase.

Sem as chaves do Supabase o app funciona em **Modo local** (dados só naquele
aparelho). Com as chaves, aparece o selo verde **Online — Supabase conectado**
e tudo sincroniza: cadastros, códigos de convite, produtos, estoque, pedidos,
visibilidade, chave PIX e taxa de entrega.

## Contas de teste

- Administrador: `admin@palaciobebidas.app` / `Admin123` (só existe 1 administrador)
- Cliente: `cliente@exemplo.app` / `Cliente123`
- Código de convite livre para testar um cadastro novo: `PAL-1234`

O cadastro de cliente **exige** um código de convite válido e ainda não usado.
Código errado ou já ativado não deixa cadastrar.

## Passo a passo

### 1. GitHub (onde ficam os arquivos)

1. Crie um repositório novo chamado `palacio-bebidas`.
2. Descompacte o zip e suba **só o conteúdo de dentro da pasta `project/`**
   (o `package.json`, a pasta `src`, o `index.html`, o `schema.sql` etc.).
   Não suba a pasta `project` inteira, nem `node_modules`, nem `dist`, nem `.env`.

### 2. Supabase (o banco de dados)

1. Crie um projeto novo no Supabase (pode ser o plano grátis).
2. No menu da esquerda, abra **SQL Editor**, crie uma query nova.
3. Cole o arquivo **`schema.sql` inteiro** e aperte **Run**.
   Isso cria as tabelas, as permissões e os dados iniciais.
   Pode rodar de novo se precisar: não duplica e não apaga nada.
4. Vá em **Settings → API** e copie 2 coisas:
   - **Project URL** — termina só em `.supabase.co`, **sem** `/rest/v1/` no final.
   - **anon public** — a chave pública.
   Não mande essas chaves no chat; elas vão direto no Cloudflare.

### 3. Cloudflare (onde o app fica no ar)

1. Conecte o Cloudflare no repositório `palacio-bebidas` do GitHub.
2. Build command: `npm run build`
3. Na parte de **Build**, cadastre as 2 variáveis com o nome **exato**:
   - `VITE_SUPABASE_URL` = a Project URL
   - `VITE_SUPABASE_ANON_KEY` = a chave anon public
     (atenção: termina com **EY** — `...ANON_KEY`, não `...ANON_K`)
4. Depois de salvar as variáveis, faça um **novo build/deploy**.
   Variável salva sem novo build não entra no app, e ele continua em Modo local.

### 4. Teste final

1. Abra o link que o Cloudflare deu e confira o selo verde
   **Online — Supabase conectado** na tela inicial.
2. Entre como administrador num aparelho e gere um código de convite novo.
3. No outro celular, cadastre um cliente usando esse código.
4. Faça um pedido no celular do cliente e confira se ele aparece no painel
   do administrador (e se o estoque baixou).

## Limites honestos desta versão

- O login ainda **não** é o Supabase Auth: as senhas ficam guardadas na tabela
  `profiles`. Funciona para demonstrar e operar em pequena escala, mas
  **troque as senhas das contas demo** antes de divulgar o link.
- Biometria e reconhecimento facial são **simulados**: eles só entram na conta
  que já fez login com senha **naquele aparelho**. Não leem dedo nem rosto.
- A chave PIX inicial é **de exemplo**. O administrador troca pela chave de
  verdade no painel, em **Chave PIX e Taxa de Entrega** (a taxa padrão é
  R$ 7,90 e também dá para mudar lá).
- Sem internet ou sem as chaves, o app cai para o Modo local e os dados ficam
  só naquele aparelho até voltar a conexão.
