# Gestok — Notas de segurança

## Atualização v1.7.3 (e-mail verificado antes do teste grátis)
1. **Cadastro em duas etapas** (`auth.js`): `criarContaGestok()` agora só cria o usuário no
   Firebase Auth, envia o e-mail de verificação e salva nome/usuário em
   `pendentesCadastro/{uid}`. A loja/teste grátis só nasce em `finalizarCadastroGestok()`,
   chamada depois que o link do e-mail é confirmado (`verificarEmailVerificadoGestok()`).
   Isso dificulta multiplicar testes grátis com e-mails descartáveis que ninguém abre.
2. **Regra do Firestore**: `lojas/{lojaId}` só aceita `create` com
   `request.auth.token.email_verified == true`. Não afeta lojas já existentes (não é
   retroativo) nem exige nada de quem faz login numa loja já criada.
3. **Nova coleção `pendentesCadastro`**: cada usuário só lê/escreve o próprio documento
   (`request.auth.uid == uid`); é apagado assim que a loja é criada.
4. **Front-end** (`cadastro/`): depois de criar a conta, mostra uma tela pedindo para
   confirmar o e-mail, com botões "Reenviar e-mail" (cooldown de 60s) e "Já verifiquei,
   continuar". Se a pessoa recarregar a página antes de terminar, o cadastro pendente é
   retomado automaticamente (via `onAuthStateChanged` + `pendentesCadastro`).
5. **Limitação conhecida**: isso não impede contas via Gmail com "+" ou pontos
   (`fulano+1@gmail.com`), nem várias contas de e-mail reais verificadas uma a uma. Reduz
   o abuso automatizado/preguiçoso; não substitui Firebase App Check nem limite por
   IP/dispositivo, que seguem na lista de pendências abaixo.

## Atualização v1.7.2 (auditoria de segurança)
1. **Senha não é mais guardada no navegador** (`perfil/script.js`). Versões antigas gravavam em `gestok_senha`
   e `gestok_conta.senha`; o `auth.js` agora apaga isso automaticamente de quem já tinha.
2. **Assinatura exigida nas regras do Firestore**: escrita em produtos, entradas/saídas, vendas, fornecedores etc.
   só passa com assinatura `teste_gratis`/`ativa` e não vencida (1 dia de tolerância). Leitura segue liberada.
   Se `vencimento` não for Timestamp, a regra não bloqueia (falha aberta, para não trancar cliente pagante).
3. **`acessos`**: a criação agora exige que `codigoLoja` seja o código real da loja (impede reservar chaves
   alheias) e a atualização não permite trocar `codigoLoja` nem `usuario`.
4. **Código da loja** gerado com `crypto.getRandomValues` em vez de `Math.random`.
5. **Hospedagem**: `.zip`, `.rar` e `.lnk` não são mais publicados (e os arquivos soltos foram removidos);
   adicionados HSTS e Permissions-Policy.

## Ainda pendente (exige Cloud Functions / console)
- Login por Código + Usuário sem expor `emailAuth` (hoje `acessos` tem leitura pública).
- Validar a assinatura (`x-signature`) do webhook do Mercado Pago na Cloud Function.
- Firebase App Check, API key restrita aos seus domínios, Authorized domains só com o seu.
- Início do teste grátis pelo relógio do servidor; CSP (exige remover scripts/estilos inline).


## O que foi corrigido nesta versão
1. **Assinatura protegida** (`firebase/firestore.rules`): o navegador não consegue mais gravar/alterar
   `assinatura`, `donoUid` nem `codigo` na loja. Na criação, a loja só nasce como teste grátis (até ~45 dias).
2. **Índice `acessos` protegido**: só o dono da loja cria a chave, e ela precisa ser exatamente `codigoLoja_usuario`.
   Não é possível trocar `uid`/`lojaId` depois.
3. **`aprovarPagamentoGestok()` desativada** (`auth.js`): permitia ativar a assinatura pelo navegador. Ninguém a usava.
4. **Correção de datas**: `vencimento` vindo do Firestore (Timestamp) agora é convertido para ISO ao montar a conta local.
5. **Limpeza**: removidos `operadores/Nova pasta/` (cópia antiga e mais fraca) e `firebase/teste.html`.

## IMPORTANTE — publicar as regras
Alterar o arquivo não muda o Firebase. Abra **Firebase Console → Firestore Database → Regras**,
cole o conteúdo de `firebase/firestore.rules` e clique em **Publicar**.
Teste depois: cadastro de loja nova, login, recuperação de senha, cadastro de produto, entrada e saída.

## Ainda recomendado (exige Cloud Functions / console)
- `acessos` ainda tem leitura pública (necessária para o login por Código + Usuário). O ideal é resolver isso
  numa Cloud Function que não devolva o e-mail ao navegador, e usar códigos de loja mais longos que 4 dígitos.
- Ativar **Firebase App Check** e limites de cota.
- Passar o início do teste grátis para o servidor (data pelo relógio do servidor).
- Login real para operadores do PDV, com papéis (hoje só o dono acessa `operadores`).
- Cabeçalhos de segurança (CSP, X-Frame-Options) no servidor de hospedagem.

## Fluxo de assinatura (como funciona agora)
1. Cadastro → loja criada com **teste grátis de 30 dias**.
2. A cada página protegida, o sistema lê a assinatura no Firestore. Vencida ou pendente → vai para `/pagamento/`.
3. Pagamento aprovado → as Cloud Functions gravam `status: "ativa"`, `pagamento: "aprovado"` e o novo `vencimento`.
   (Esses valores exatos são os que o front espera.)
4. Páginas livres mesmo vencido: login, cadastro, planos, pagamento, perfil e suporte.

## Checklist antes de lançar
- [ ] Regras do Firestore publicadas (arquivo `firebase/firestore.rules`)
- [ ] Cloud Functions de pagamento publicadas (`paymentConfig`, `paymentStatus` e o webhook)
- [ ] Mercado Pago em **modo produção** (credenciais reais) e URL do webhook cadastrada
- [ ] Domínio do site em Authentication → Settings → Authorized domains
- [ ] Teste completo: criar conta, simular vencimento, pagar, conferir liberação

## Painel admin (login)
O painel só libera quem tem o documento `admins/{UID}` no Firestore, com `ativo: true`.
O ID do documento precisa ser EXATAMENTE o UID do usuário em Authentication (não o e-mail).
Se você apagar e recriar o usuário no Authentication, o UID muda: crie de novo o documento em `admins`.
As regras de `firebase/firestore.rules` já cobrem Gestok + admin (admins, notificacoes, leitura das lojas).
