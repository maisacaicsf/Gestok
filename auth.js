/* =========================================
   GESTOK
   AUTENTICAÇÃO CENTRAL
   FIREBASE AUTH + FIRESTORE
========================================= */


/* =========================================
   CHAVES DE CACHE LOCAL
   -----------------------------------------
   IMPORTANTE:
   localStorage NÃO é autenticação.
   Serve apenas como espelho dos dados.
========================================= */

const GESTOK_CONTA = "gestok_conta";
const GESTOK_SESSAO = "gestok_sessao";

/* SEGURANÇA: remove senhas que versões antigas gravaram no navegador. */
(function limparSenhaLegadaGestok() {
    try {
        localStorage.removeItem("gestok_senha");
        var bruto = localStorage.getItem(GESTOK_CONTA);
        if (bruto) {
            var conta = JSON.parse(bruto);
            if (conta && Object.prototype.hasOwnProperty.call(conta, "senha")) {
                delete conta.senha;
                localStorage.setItem(GESTOK_CONTA, JSON.stringify(conta));
            }
        }
    } catch (e) { }
})();

/* =========================================
   CONTEXTO CENTRAL DO GESTOK
   -----------------------------------------
   Guarda temporariamente as informações
   essenciais da sessão atual.

   IMPORTANTE:
   Isso NÃO substitui o Firebase Auth.
   O Firebase continua sendo a autoridade.
========================================= */

let gestokContexto = null;


/* =========================================
   DEFINIR CONTEXTO
========================================= */

function definirContextoGestok(
    usuario,
    conta
) {

    if (
        !usuario ||
        !usuario.uid ||
        !conta ||
        !conta.lojaId
    ) {

        gestokContexto = null;

        return null;

    }


    gestokContexto = {

        uid:
            usuario.uid,

        lojaId:
            conta.lojaId,

        codigoLoja:
            conta.codigoLoja || "",

        usuario:
            conta.usuario || "",

        nome:
            conta.nome || "",

        email:
            conta.email || usuario.email || "",

        carregadoEm:
            Date.now()

    };


    return gestokContexto;

}


/* =========================================
   OBTER CONTEXTO
========================================= */

function obterContextoGestok() {

    return gestokContexto;

}


/* =========================================
   OBTER LOJA ATUAL
========================================= */

function obterLojaAtualGestok() {

    return (
        gestokContexto?.lojaId ||
        null
    );

}


/* =========================================
   OBTER UID ATUAL DO CONTEXTO
========================================= */

function obterUidAtualGestok() {

    return (
        gestokContexto?.uid ||
        null
    );

}


/* =========================================
   VERIFICAR CONTEXTO
========================================= */

function contextoGestokCarregado() {

    return Boolean(
        gestokContexto &&
        gestokContexto.uid &&
        gestokContexto.lojaId
    );

}
/* =========================================
   NORMALIZAR ASSINATURA (Timestamp -> ISO)
   -----------------------------------------
   O Firestore devolve datas como Timestamp.
   O espelho local usa texto ISO, que é o
   formato lido por assinaturaAtivaGestok().
========================================= */

function normalizarAssinaturaGestok(assinatura) {

    if (!assinatura || typeof assinatura !== "object") {

        return null;

    }

    const copia = Object.assign({}, assinatura);

    ["inicio", "vencimento"].forEach(function (campo) {

        const valor = copia[campo];

        if (valor && typeof valor.toDate === "function") {

            try {

                copia[campo] = valor.toDate().toISOString();

            } catch (erro) {

                copia[campo] = null;

            }

        }

    });

    return copia;

}


/* =========================================
   OBTER CONTA LOCAL
========================================= */

function obterContaGestok() {

    try {

        const dados =
            localStorage.getItem(
                GESTOK_CONTA
            );

        if (!dados) {
            return null;
        }

        const conta =
            JSON.parse(dados);

        return (
            conta &&
            typeof conta === "object"
        )
            ? conta
            : null;

    } catch (erro) {

        console.error(
            "Erro ao carregar conta local:",
            erro
        );

        return null;

    }

}


/* =========================================
   OBTER SESSÃO LOCAL
========================================= */

function obterSessaoGestok() {

    try {

        const dados =
            localStorage.getItem(
                GESTOK_SESSAO
            );

        if (!dados) {
            return null;
        }

        const sessao =
            JSON.parse(dados);

        return (
            sessao &&
            typeof sessao === "object"
        )
            ? sessao
            : null;

    } catch (erro) {

        return null;

    }

}


/* =========================================
   USUÁRIO FIREBASE ATUAL
========================================= */

function usuarioFirebaseAtualGestok() {

    if (
        typeof firebase === "undefined" ||
        !firebase.auth
    ) {

        return null;

    }

    return (
        firebase.auth().currentUser ||
        null
    );

}


/* =========================================
   UID FIREBASE ATUAL
========================================= */

function uidFirebaseAtualGestok() {

    const usuario =
        usuarioFirebaseAtualGestok();

    return usuario
        ? usuario.uid
        : null;

}


/* =========================================
   VERIFICAR AUTENTICAÇÃO FIREBASE
========================================= */

function usuarioLogadoGestok() {

    return Boolean(
        usuarioFirebaseAtualGestok()
    );

}


/* =========================================
   OBSERVAR AUTENTICAÇÃO
========================================= */

/* =========================================
   OBSERVAR AUTENTICAÇÃO
   -----------------------------------------
   Restaura o contexto quando o Firebase
   recupera automaticamente a sessão.
========================================= */

function observarAutenticacaoGestok(callback) {

    if (
        typeof firebase === "undefined" ||
        !firebase.auth
    ) {

        return null;

    }


    return firebase
        .auth()
        .onAuthStateChanged(
            async function (usuario) {

                /* =====================================
                   SEM USUÁRIO
                ===================================== */

                if (!usuario) {

                    gestokContexto = null;

                    if (
                        typeof callback === "function"
                    ) {

                        callback(null);

                    }

                    return;

                }


                /* =====================================
                   TENTAR RESTAURAR PELO CACHE
                ===================================== */

                const sessao =
                    obterSessaoGestok();


                const conta =
                    obterContaGestok();


                if (
                    sessao &&
                    conta &&
                    sessao.firebaseUid === usuario.uid &&
                    conta.firebaseUid === usuario.uid &&
                    conta.lojaId
                ) {

                    definirContextoGestok(
                        usuario,
                        conta
                    );


                    if (
                        typeof callback === "function"
                    ) {

                        callback(usuario);

                    }

                    return;

                }


                /* =====================================
                   SEM CACHE VÁLIDO
                   BUSCAR INFORMAÇÕES DO USUÁRIO
                ===================================== */

                try {

                    const db =
                        firebase.firestore();


                    const lojasSnap =
                        await db
                            .collection("lojas")
                            .get();


                    let lojaEncontrada =
                        null;


                    let usuarioEncontrado =
                        null;


                    for (
                        const lojaDoc
                        of lojasSnap.docs
                    ) {

                        const usuarioSnap =
                            await lojaDoc
                                .ref
                                .collection("usuarios")
                                .doc(usuario.uid)
                                .get();


                        if (
                            usuarioSnap.exists
                        ) {

                            lojaEncontrada =
                                lojaDoc;


                            usuarioEncontrado =
                                usuarioSnap.data();


                            break;

                        }

                    }


                    /* =====================================
                       LOJA ENCONTRADA
                    ===================================== */

                    if (
                        lojaEncontrada &&
                        usuarioEncontrado
                    ) {

                        const loja =
                            lojaEncontrada.data();


                        const contaRestaurada = {

                            firebaseUid:
                                usuario.uid,

                            lojaId:
                                lojaEncontrada.id,

                            nome:
                                loja.nome || "",

                            email:
                                usuario.email || "",

                            usuario:
                                usuarioEncontrado.usuario || "",

                            codigoLoja:
                                loja.codigo || "",

                            assinatura:
                                normalizarAssinaturaGestok(loja.assinatura) || {

                                    plano:
                                        "Gestok",

                                    valor:
                                        30,

                                    dias:
                                        30,

                                    inicio:
                                        null,

                                    vencimento:
                                        null,

                                    status:
                                        "aguardando_pagamento",

                                    pagamento:
                                        "pendente"

                                }

                        };


                        localStorage.setItem(

                            GESTOK_CONTA,

                            JSON.stringify(
                                contaRestaurada
                            )

                        );


                        definirContextoGestok(

                            usuario,

                            contaRestaurada

                        );

                    }


                } catch (erro) {

                    console.error(
                        "Erro ao restaurar contexto Gestok:",
                        erro
                    );

                }


                /* =====================================
                   CALLBACK DA PÁGINA
                ===================================== */

                if (
                    typeof callback === "function"
                ) {

                    callback(usuario);

                }

            }

        );

}


/* =========================================
   GERAR CÓDIGO DA LOJA
========================================= */

async function gerarCodigoLojaGestok(usuario = "") {

    if (
        typeof firebase === "undefined" ||
        !firebase.firestore
    ) {

        throw new Error(
            "Firebase Firestore não foi carregado."
        );

    }


    const db =
        firebase.firestore();


    usuario =
        String(usuario || "")
            .trim()
            .toLowerCase();


    /* -----------------------------------------
       O cadastro não pode consultar toda a
       coleção lojas, pois as regras de segurança
       impedem uma consulta global.

       Usamos o documento de acesso como teste
       rápido de disponibilidade da combinação
       Código + Usuário.
    ----------------------------------------- */

    for (let tentativa = 0; tentativa < 50; tentativa++) {

        const sorteio =
            new Uint32Array(1);
        window.crypto.getRandomValues(sorteio);
        const codigo =
            String(
                1000 +
                (sorteio[0] % 9000)
            );


        if (!usuario) {
            return codigo;
        }


        const acessoSnap =
            await db
                .collection("acessos")
                .doc(`${codigo}_${usuario}`)
                .get();


        if (!acessoSnap.exists) {

            return codigo;

        }

    }


    throw new Error(
        "Não foi possível gerar um código de loja disponível."
    );

}

/* =========================================
   PAGAMENTO APROVADO
========================================= */

/* =========================================
   PAGAMENTO / TESTE GRATUITO
========================================= */

function pagamentoAprovadoGestok(
    conta = obterContaGestok()
) {

    if (
        !conta ||
        !conta.assinatura
    ) {

        return false;

    }


    const assinatura =
        conta.assinatura;


    /* =====================================
       TESTE GRATUITO DE 30 DIAS
    ===================================== */

    if (
        assinatura.status ===
            "teste_gratis" &&
        assinatura.pagamento ===
            "gratis"
    ) {

        return true;

    }


    /* =====================================
       ASSINATURA PAGA
    ===================================== */

    return (
        assinatura.status ===
            "ativa" &&

        assinatura.pagamento ===
            "aprovado"
    );

}


/* =========================================
   ASSINATURA ATIVA
========================================= */

function assinaturaAtivaGestok(
    conta = obterContaGestok()
) {

    if (
        !pagamentoAprovadoGestok(conta)
    ) {

        return false;

    }


    if (
        !conta.assinatura.vencimento
    ) {

        return false;

    }


    const vencimento =
        new Date(
            conta.assinatura.vencimento
        ).getTime();


    return (

        Number.isFinite(vencimento) &&

        vencimento > Date.now()

    );

}


/* =========================================
   CRIAR CONTA
========================================= */

/* =========================================
   ETAPA 1 — CRIAR USUÁRIO + ENVIAR VERIFICAÇÃO
   -----------------------------------------
   NÃO cria a loja/teste grátis aqui.
   A loja só nasce depois que o e-mail for
   confirmado (ver finalizarCadastroGestok).
========================================= */

async function criarContaGestok(

    nome,

    email,

    usuario,

    senha

) {

    nome =
        String(nome || "")
            .trim();

    email =
        String(email || "")
            .trim()
            .toLowerCase();

    usuario =
        String(usuario || "")
            .trim()
            .toLowerCase();

    senha =
        String(senha || "");


    /* -----------------------------------------
       VALIDAÇÕES
    ----------------------------------------- */

    if (!nome) {

        return {

            ok: false,

            mensagem:
                "Digite o nome da empresa."

        };

    }


    if (!email) {

        return {

            ok: false,

            mensagem:
                "Digite seu e-mail."

        };

    }


    if (!usuario) {

        return {

            ok: false,

            mensagem:
                "Digite um nome de usuário."

        };

    }


    if (senha.length < 6) {

        return {

            ok: false,

            mensagem:
                "A senha precisa ter pelo menos 6 caracteres."

        };

    }


    if (
        typeof firebase === "undefined" ||
        !firebase.auth ||
        !firebase.firestore
    ) {

        return {

            ok: false,

            mensagem:
                "Firebase não foi carregado corretamente."

        };

    }


    let usuarioFirebase =
        null;


    try {

        /* =====================================
           1. CRIAR USUÁRIO NO FIREBASE AUTH
        ===================================== */

        const credencial =
            await firebase
                .auth()
                .createUserWithEmailAndPassword(
                    email,
                    senha
                );


        usuarioFirebase =
            credencial.user;


        if (
            !usuarioFirebase ||
            !usuarioFirebase.uid
        ) {

            throw new Error(
                "O Firebase não retornou o UID do usuário."
            );

        }


        const uid =
            usuarioFirebase.uid;


        console.log(
            "Usuário Firebase criado:",
            uid
        );


        /* =====================================
           2. ENVIAR E-MAIL DE VERIFICAÇÃO
           -----------------------------------
           Enquanto não for confirmado, a loja
           (e o teste grátis) não é criada —
           isso é o que impede multiplicar
           testes grátis com e-mails descartáveis
           sem nem precisar acessar a caixa de entrada.
        ===================================== */

        await usuarioFirebase.sendEmailVerification();


        /* =====================================
           3. GUARDAR OS DADOS PENDENTES
           -----------------------------------
           Guardado no Firestore (não só no
           navegador) para sobreviver a troca de
           aba/dispositivo enquanto o usuário vai
           confirmar o e-mail.
        ===================================== */

        const db =
            firebase.firestore();

        await db
            .collection("pendentesCadastro")
            .doc(uid)
            .set({

                nome:
                    nome,

                email:
                    email,

                usuario:
                    usuario,

                criadoEm:
                    firebase.firestore.FieldValue
                        .serverTimestamp()

            });


        return {

            ok: true,

            precisaVerificarEmail:
                true,

            email:
                email,

            nome:
                nome,

            usuario:
                usuario

        };


    } catch (erro) {

        console.error(
            "Erro ao criar conta Gestok:",
            erro
        );


        /* =====================================
           SE ALGO FALHAR DEPOIS DO AUTH,
           REMOVE O USUÁRIO CRIADO
        ===================================== */

        if (
            usuarioFirebase &&
            usuarioFirebase.uid
        ) {

            try {

                await usuarioFirebase.delete();

                console.log(
                    "Usuário Firebase removido após falha."
                );

            } catch (erroDelete) {

                console.error(
                    "Não foi possível remover usuário Firebase:",
                    erroDelete
                );

            }

        }


        return {

            ok: false,

            mensagem:
                mensagemErroFirebaseGestok(
                    erro
                ),

            erro:
                erro

        };

    }

}


/* =========================================
   REENVIAR E-MAIL DE VERIFICAÇÃO
   -----------------------------------------
   Cooldown simples no navegador (60s) só
   para evitar clique repetido; o Firebase
   também tem seu próprio limite de envio.
========================================= */

const GESTOK_REENVIO_VERIFICACAO =
    "gestok_reenvio_verificacao_em";

async function reenviarVerificacaoEmailGestok() {

    const usuarioFirebase =
        firebase.auth().currentUser;

    if (!usuarioFirebase) {

        return {

            ok: false,

            mensagem:
                "Você precisa estar com a conta aberta para reenviar o e-mail."

        };

    }

    try {

        const ultimoEnvio =
            Number(
                sessionStorage.getItem(
                    GESTOK_REENVIO_VERIFICACAO
                )
            ) || 0;

        const agora =
            Date.now();

        if (agora - ultimoEnvio < 60000) {

            return {

                ok: false,

                mensagem:
                    "Aguarde um pouco antes de pedir um novo e-mail."

            };

        }

        await usuarioFirebase.sendEmailVerification();

        sessionStorage.setItem(
            GESTOK_REENVIO_VERIFICACAO,
            String(agora)
        );

        return {

            ok: true,

            mensagem:
                "E-mail de verificação reenviado."

        };

    } catch (erro) {

        console.error(
            "Erro ao reenviar verificação:",
            erro
        );

        return {

            ok: false,

            mensagem:
                mensagemErroFirebaseGestok(erro)

        };

    }

}


/* =========================================
   CONFERIR SE O E-MAIL JÁ FOI VERIFICADO
   -----------------------------------------
   Recarrega o usuário do Firebase Auth e, se
   confirmado, força a atualização do token
   (necessário para as regras do Firestore
   enxergarem email_verified = true).
========================================= */

async function verificarEmailVerificadoGestok() {

    const usuarioFirebase =
        firebase.auth().currentUser;

    if (!usuarioFirebase) {
        return false;
    }

    try {

        await usuarioFirebase.reload();

        if (usuarioFirebase.emailVerified) {

            await usuarioFirebase.getIdToken(true);

            return true;

        }

        return false;

    } catch (erro) {

        console.error(
            "Erro ao verificar e-mail:",
            erro
        );

        return false;

    }

}


/* =========================================
   ETAPA 2 — CRIAR A LOJA (TESTE GRÁTIS)
   -----------------------------------------
   Só roda depois do e-mail confirmado.
   Idempotente: se a loja já existir para
   este dono, não cria outra (permite clicar
   "continuar" mais de uma vez sem duplicar).
========================================= */

/* =========================================
   CRIAÇÃO DA LOJA (TESTE GRÁTIS)
   -----------------------------------------
   Compartilhada entre o cadastro por e-mail
   (depois do e-mail confirmado) e o cadastro
   pelo Google (e-mail já vem verificado pelo
   próprio Google, então pode chamar direto).

   Idempotente: se já existir loja para este
   dono, não cria outra — devolve a existente.
========================================= */

async function criarLojaParaUsuarioGestok(

    usuarioFirebase,

    nome,

    usuario

) {

    const uid =
        usuarioFirebase.uid;

    const db =
        firebase.firestore();


    /* =====================================
       PEQUENA ESPERA PARA O TOKEN PROPAGAR
       -----------------------------------
       Logo após reload()+getIdToken(true) (ou
       logo após o popup do Google), o Firestore
       às vezes ainda usa a conexão com o token
       antigo por uma fração de segundo. Isso
       evita um "permission-denied" passageiro.
    ===================================== */

    async function comNovaTentativa(tarefa) {

        try {

            return await tarefa();

        } catch (erro) {

            if (erro?.code !== "permission-denied") {
                throw erro;
            }

            await usuarioFirebase.getIdToken(true);

            await new Promise(function (resolve) {
                setTimeout(resolve, 1200);
            });

            return await tarefa();

        }

    }

    try {

        /* =====================================
           JÁ EXISTE LOJA PARA ESTE DONO?
        ===================================== */

        const lojaExistente =
            await comNovaTentativa(function () {

                return db
                    .collection("lojas")
                    .where("donoUid", "==", uid)
                    .limit(1)
                    .get();

            });

        if (!lojaExistente.empty) {

            const lojaDoc =
                lojaExistente.docs[0];

            await db
                .collection("pendentesCadastro")
                .doc(uid)
                .delete()
                .catch(function () {});

            return {

                ok: true,

                jaExistia:
                    true,

                lojaId:
                    lojaDoc.id

            };

        }

        nome =
            String(nome || "").trim();

        usuario =
            String(usuario || "")
                .trim()
                .toLowerCase();

        if (!nome) {

            return {

                ok: false,

                mensagem:
                    "Digite o nome da empresa."

            };

        }

        if (!usuario) {

            return {

                ok: false,

                mensagem:
                    "Digite um nome de usuário."

            };

        }

        const email =
            usuarioFirebase.email;


        /* =====================================
           GERAR CÓDIGO DA LOJA
        ===================================== */

        const codigoLoja =
            await gerarCodigoLojaGestok(usuario);


        /* =====================================
           CRIAR DOCUMENTO DA LOJA
        ===================================== */

        const lojaRef =
            db
                .collection("lojas")
                .doc();


        const agora =
            firebase.firestore.FieldValue
                .serverTimestamp();
        const inicioTeste =
            new Date();

        const vencimentoTeste =
            new Date(inicioTeste);

        vencimentoTeste.setDate(
            vencimentoTeste.getDate() + 30
        );

        await comNovaTentativa(function () {

            return lojaRef.set({

                nome:
                    nome,

                codigo:
                    codigoLoja,

                donoUid:
                    uid,

                email:
                    email,

                criadaEm:
                    agora,

                assinatura: {

                    plano:
                        "Gestok",

                    valor:
                        30,

                    dias:
                        30,

                    tipo:
                        "teste_gratis",

                    inicio:
                        inicioTeste,

                    vencimento:
                        vencimentoTeste,

                    status:
                        "teste_gratis",

                    pagamento:
                        "gratis"

                }

            });

        });


        console.log(
            "Loja criada:",
            lojaRef.id
        );


        /* =====================================
           CRIAR USUÁRIO DENTRO DA LOJA
        ===================================== */

        await lojaRef
            .collection("usuarios")
            .doc(uid)
            .set({

                uid:
                    uid,

                lojaId:
                    lojaRef.id,

                codigoLoja:
                    codigoLoja,

                nome:
                    nome,

                email:
                    email,

                usuario:
                    usuario,

                perfil:
                    "proprietario",

                criadoEm:
                    agora

            });


        /* =====================================
           CRIAR ÍNDICE DE LOGIN
           -----------------------------------
           Mesmo para quem entra pelo Google,
           isso mantém o login por Código da
           Loja + Usuário disponível também
           (ex.: outro dispositivo sem Google).
        ===================================== */

        await db
            .collection("acessos")
            .doc(
                `${codigoLoja}_${usuario}`
            )
            .set({

                lojaId:
                    lojaRef.id,

                uid:
                    uid,

                codigoLoja:
                    codigoLoja,

                usuario:
                    usuario,

                emailAuth:
                    email

            });


        /* =====================================
           ESPELHO LOCAL
           NÃO É AUTENTICAÇÃO
        ===================================== */

        const conta = {

            firebaseUid:
                uid,

            lojaId:
                lojaRef.id,

            nome:
                nome,

            email:
                email,

            usuario:
                usuario,

            codigoLoja:
                codigoLoja,

            assinatura: {

                plano:
                    "Gestok",

                valor:
                    30,

                dias:
                    30,

                tipo:
                    "teste_gratis",

                inicio:
                    inicioTeste.toISOString(),

                vencimento:
                    vencimentoTeste.toISOString(),

                status:
                    "teste_gratis",

                pagamento:
                    "gratis"

            },

            criadaEm:
                new Date().toISOString()

        };


        localStorage.setItem(

            GESTOK_CONTA,

            JSON.stringify(conta)

        );


        localStorage.setItem(

            GESTOK_SESSAO,

            JSON.stringify({

                logado:
                    true,

                firebaseUid:
                    uid,

                lojaId:
                    lojaRef.id,

                codigoLoja:
                    codigoLoja,

                usuario:
                    usuario,

                loginEm:
                    new Date().toISOString()

            })

        );

        /* =====================================
        DEFINIR CONTEXTO IMEDIATAMENTE
        ===================================== */

        definirContextoGestok(
            usuarioFirebase,
            conta
        );


        /* =====================================
           LIMPAR PENDÊNCIA (fluxo por e-mail)
        ===================================== */

        await db
            .collection("pendentesCadastro")
            .doc(uid)
            .delete()
            .catch(function () {});


        return {

            ok: true,

            conta:
                conta,

            usuario:
                usuarioFirebase

        };


    } catch (erro) {

        console.error(
            "Erro ao criar loja Gestok:",
            erro
        );

        return {

            ok: false,

            mensagem:
                mensagemErroFirebaseGestok(
                    erro
                ),

            erro:
                erro

        };

    }

}


/* =========================================
   ETAPA 2 (CADASTRO POR E-MAIL) — CRIAR A LOJA
   -----------------------------------------
   Só roda depois do e-mail confirmado.
========================================= */

async function finalizarCadastroGestok(

    nomeParam,

    usuarioParam

) {

    const usuarioFirebase =
        firebase.auth().currentUser;

    if (!usuarioFirebase) {

        return {

            ok: false,

            mensagem:
                "Sessão expirada. Faça login novamente para continuar o cadastro."

        };

    }

    const confirmado =
        await verificarEmailVerificadoGestok();

    if (!confirmado) {

        return {

            ok: false,

            precisaVerificarEmail:
                true,

            mensagem:
                "Confirme o link enviado para o seu e-mail antes de continuar."

        };

    }

    const db =
        firebase.firestore();

    /* =====================================
       RECUPERAR NOME/USUÁRIO PENDENTES
       (usa o que veio por parâmetro; se não
       vier, busca o que foi salvo na etapa 1)
    ===================================== */

    let nome =
        String(nomeParam || "").trim();

    let usuario =
        String(usuarioParam || "")
            .trim()
            .toLowerCase();

    if (!nome || !usuario) {

        const pendenteSnap =
            await db
                .collection("pendentesCadastro")
                .doc(usuarioFirebase.uid)
                .get()
                .catch(function () {
                    return null;
                });

        if (!pendenteSnap || !pendenteSnap.exists) {

            return {

                ok: false,

                mensagem:
                    "Não encontramos os dados do seu cadastro. Preencha o formulário novamente."

            };

        }

        const pendente =
            pendenteSnap.data();

        nome =
            nome || pendente.nome;

        usuario =
            usuario || pendente.usuario;

    }

    return await criarLojaParaUsuarioGestok(
        usuarioFirebase,
        nome,
        usuario
    );

}


/* =========================================
   LOGIN / CADASTRO COM O GOOGLE
   -----------------------------------------
   O Google já verifica o e-mail, então:
   - quem já tem loja (donoUid == uid): entra
     direto, sem Código da Loja/Usuário/senha.
   - quem é novo: devolve novoCadastro:true
     para a tela pedir Nome da empresa + Usuário
     e então chamar concluirCadastroGoogleGestok.
========================================= */

async function entrarComGoogleGestok() {

    if (
        typeof firebase === "undefined" ||
        !firebase.auth
    ) {

        return {

            ok: false,

            mensagem:
                "Firebase não foi carregado corretamente."

        };

    }

    try {

        const provedor =
            new firebase.auth.GoogleAuthProvider();

        const resultado =
            await firebase
                .auth()
                .signInWithPopup(provedor);

        const usuarioFirebase =
            resultado.user;

        if (!usuarioFirebase) {

            return {

                ok: false,

                mensagem:
                    "Não foi possível autenticar com o Google."

            };

        }

        const uid =
            usuarioFirebase.uid;

        const db =
            firebase.firestore();


        /* =====================================
           JÁ TEM LOJA? (conta antiga)
        ===================================== */

        const lojaSnap =
            await db
                .collection("lojas")
                .where("donoUid", "==", uid)
                .limit(1)
                .get();

        if (lojaSnap.empty) {

            /* =================================
               CONTA NOVA — FALTA NOME + USUÁRIO
               Fica autenticado; a tela seguinte
               chama concluirCadastroGoogleGestok.
            ================================= */

            const emailLocal =
                String(usuarioFirebase.email || "")
                    .split("@")[0]
                    .toLowerCase()
                    .replace(/[^a-z0-9._-]/g, "")
                    .slice(0, 20) || "usuario";

            return {

                ok: true,

                novoCadastro:
                    true,

                email:
                    usuarioFirebase.email,

                nomeSugerido:
                    usuarioFirebase.displayName || "",

                usuarioSugerido:
                    emailLocal

            };

        }


        /* =====================================
           CONTA EXISTENTE — MONTAR CONTEXTO
        ===================================== */

        const lojaDoc =
            lojaSnap.docs[0];

        const loja =
            lojaDoc.data();

        const usuarioDocSnap =
            await lojaDoc.ref
                .collection("usuarios")
                .doc(uid)
                .get();

        const usuarioDoc =
            usuarioDocSnap.exists
                ? usuarioDocSnap.data()
                : {};

        const conta = {

            firebaseUid:
                uid,

            lojaId:
                lojaDoc.id,

            nome:
                loja.nome || "",

            email:
                usuarioFirebase.email || "",

            usuario:
                usuarioDoc.usuario || "",

            codigoLoja:
                loja.codigo || "",

            assinatura:
                normalizarAssinaturaGestok(loja.assinatura) || {

                    plano:
                        "Gestok",

                    valor:
                        30,

                    dias:
                        30,

                    inicio:
                        null,

                    vencimento:
                        null,

                    status:
                        "aguardando_pagamento",

                    pagamento:
                        "pendente"

                }

        };

        localStorage.setItem(

            GESTOK_CONTA,

            JSON.stringify(conta)

        );

        localStorage.setItem(

            GESTOK_SESSAO,

            JSON.stringify({

                logado:
                    true,

                firebaseUid:
                    uid,

                lojaId:
                    lojaDoc.id,

                codigoLoja:
                    conta.codigoLoja,

                usuario:
                    conta.usuario,

                loginEm:
                    new Date().toISOString()

            })

        );

        definirContextoGestok(
            usuarioFirebase,
            conta
        );

        await precarregrarDashboardGestok(
            conta.lojaId
        );

        return {

            ok: true,

            novoCadastro:
                false,

            conta:
                conta,

            usuario:
                usuarioFirebase

        };

    } catch (erro) {

        console.error(
            "Erro ao entrar com Google:",
            erro
        );

        return {

            ok: false,

            mensagem:
                mensagemErroFirebaseGestok(
                    erro
                ),

            erro:
                erro

        };

    }

}


/* =========================================
   FINALIZAR O CADASTRO DEPOIS DO GOOGLE
   -----------------------------------------
   Chamada pela tela de "Nome da empresa +
   Usuário" exibida quando entrarComGoogleGestok
   devolve novoCadastro:true.
========================================= */

async function concluirCadastroGoogleGestok(

    nome,

    usuario

) {

    const usuarioFirebase =
        firebase.auth().currentUser;

    if (!usuarioFirebase) {

        return {

            ok: false,

            mensagem:
                "Sessão expirada. Entre com o Google novamente."

        };

    }

    return await criarLojaParaUsuarioGestok(
        usuarioFirebase,
        nome,
        usuario
    );

}


/* =========================================
   CACHE RÁPIDO DO DASHBOARD
   -----------------------------------------
   Guarda somente os números necessários
   para a primeira pintura da tela.
   O Firestore continua sendo a fonte oficial.
========================================= */

function chaveCacheDashboardGestok(lojaId) {

    return `gestok_dashboard_cache_${lojaId}`;

}


function salvarCacheDashboardGestok(lojaId, produtos) {

    if (!lojaId || !Array.isArray(produtos)) {
        return;
    }

    try {

        const ativos = produtos.filter(function (produto) {
            return produto && produto.ativo !== false;
        });

        const estoqueMinimo = ativos.filter(function (produto) {

            const quantidade = Number(produto.quantidade || 0);
            const minimo = Number(produto.estoqueMinimo || 0);

            return minimo > 0 && quantidade < minimo;

        });

        const quantidadeTotal = ativos.reduce(function (total, produto) {
            return total + Number(produto.quantidade || 0);
        }, 0);

        localStorage.setItem(
            chaveCacheDashboardGestok(lojaId),
            JSON.stringify({
                produtosAtivos: ativos.length,
                estoqueMinimo: estoqueMinimo.length,
                quantidadeTotal: quantidadeTotal,
                atualizadoEm: new Date().toISOString()
            })
        );

    } catch (erro) {

        console.warn(
            "Não foi possível salvar o cache do Dashboard:",
            erro
        );

    }

}


function obterCacheDashboardGestok(lojaId) {

    if (!lojaId) {
        return null;
    }

    try {

        const dados = localStorage.getItem(
            chaveCacheDashboardGestok(lojaId)
        );

        if (!dados) {
            return null;
        }

        const cache = JSON.parse(dados);

        return cache && typeof cache === "object"
            ? cache
            : null;

    } catch (erro) {

        return null;

    }

}


async function precarregrarDashboardGestok(lojaId) {

    if (
        !lojaId ||
        typeof firebase === "undefined" ||
        !firebase.firestore
    ) {
        return null;
    }

    try {

        const snapshot = await firebase
            .firestore()
            .collection("lojas")
            .doc(lojaId)
            .collection("produtos")
            .get();

        const produtos = snapshot.docs.map(function (doc) {
            return {
                id: doc.id,
                ...doc.data()
            };
        });

        salvarCacheDashboardGestok(
            lojaId,
            produtos
        );

        return produtos;

    } catch (erro) {

        console.warn(
            "Pré-carregamento do Dashboard não concluído:",
            erro
        );

        return null;

    }

}


/* =========================================
   LOGIN
   CÓDIGO DA LOJA + USUÁRIO + SENHA
========================================= */

async function entrarGestok(

    codigoLoja,

    usuario,

    senha

) {

    codigoLoja =
        String(codigoLoja || "")
            .trim();

    usuario =
        String(usuario || "")
            .trim()
            .toLowerCase();

    senha =
        String(senha || "");


    if (!codigoLoja) {

        return {

            ok: false,

            mensagem:
                "Digite o código da loja."

        };

    }


    if (!usuario) {

        return {

            ok: false,

            mensagem:
                "Digite o usuário."

        };

    }


    if (!senha) {

        return {

            ok: false,

            mensagem:
                "Digite a senha."

        };

    }


    try {

        const db =
            firebase.firestore();


        /* =====================================
           1. LOCALIZAR ACESSO
        ===================================== */

        const acessoRef =
            db
                .collection("acessos")
                .doc(
                    `${codigoLoja}_${usuario}`
                );


        const acessoSnap =
            await acessoRef.get();


        if (!acessoSnap.exists) {

            return {

                ok: false,

                mensagem:
                    "Código da Loja ou usuário incorreto."

            };

        }


        const acesso =
            acessoSnap.data();


        if (
            !acesso.emailAuth ||
            !acesso.uid ||
            !acesso.lojaId
        ) {

            return {

                ok: false,

                mensagem:
                    "Dados de acesso da conta estão incompletos."

            };

        }


        /* =====================================
           2. LOGIN REAL NO FIREBASE AUTH
        ===================================== */

        const usuarioFirebase =
            await firebase
                .auth()
                .signInWithEmailAndPassword(

                    acesso.emailAuth,

                    senha

                );


        const user =
            usuarioFirebase.user;


        if (!user) {

            return {

                ok: false,

                mensagem:
                    "Não foi possível autenticar."

            };

        }


        /* =====================================
           3. CONFERIR UID
        ===================================== */

        if (
            user.uid !== acesso.uid
        ) {

            await firebase
                .auth()
                .signOut();


            return {

                ok: false,

                mensagem:
                    "A conta autenticada não corresponde à loja informada."

            };

        }


        /* =====================================
           4. BUSCAR LOJA
        ===================================== */

        const lojaSnap =
            await db
                .collection("lojas")
                .doc(
                    acesso.lojaId
                )
                .get();


        if (!lojaSnap.exists) {

            await firebase
                .auth()
                .signOut();


            return {

                ok: false,

                mensagem:
                    "Loja não encontrada."

            };

        }


        const loja =
            lojaSnap.data();


        /* =====================================
           5. CONFERIR DONO DA LOJA
        ===================================== */

        if (
            loja.donoUid !== user.uid
        ) {

            await firebase
                .auth()
                .signOut();


            return {

                ok: false,

                mensagem:
                    "Acesso não autorizado para esta loja."

            };

        }


        /* =====================================
           6. MONTAR CONTA LOCAL
        ===================================== */

        const conta = {

            firebaseUid:
                user.uid,

            lojaId:
                acesso.lojaId,

            nome:
                loja.nome || "",

            email:
                user.email || acesso.emailAuth,

            usuario:
                acesso.usuario,

            codigoLoja:
                acesso.codigoLoja,

            assinatura:
                normalizarAssinaturaGestok(loja.assinatura) || {

                    plano:
                        "Gestok",

                    valor:
                        30,

                    dias:
                        30,

                    inicio:
                        null,

                    vencimento:
                        null,

                    status:
                        "aguardando_pagamento",

                    pagamento:
                        "pendente"

                }

        };


        localStorage.setItem(

            GESTOK_CONTA,

            JSON.stringify(conta)

        );


        localStorage.setItem(

            GESTOK_SESSAO,

            JSON.stringify({

                logado:
                    true,

                firebaseUid:
                    user.uid,

                lojaId:
                    acesso.lojaId,

                codigoLoja:
                    acesso.codigoLoja,

                usuario:
                    acesso.usuario,

                loginEm:
                    new Date().toISOString()

            })

        );


        /* =====================================
           DEFINIR CONTEXTO IMEDIATAMENTE
           -------------------------------------
           A página seguinte já recebe a loja
           sem precisar descobri-la novamente.
        ===================================== */

        definirContextoGestok(
            user,
            conta
        );


        /* =====================================
           PRÉ-CARREGAR DADOS DO DASHBOARD
           -------------------------------------
           Se funcionar, o Dashboard já terá
           os números no primeiro carregamento.
           Se falhar, o login continua normal.
        ===================================== */

        await precarregrarDashboardGestok(
            conta.lojaId
        );


        return {

            ok: true,

            conta:
                conta,

            usuario:
                user

        };


    } catch (erro) {

        console.error(
            "Erro ao entrar no Gestok:",
            erro
        );


        return {

            ok: false,

            mensagem:
                mensagemErroFirebaseGestok(
                    erro
                ),

            erro:
                erro

        };

    }

}


/* =========================================
   APROVAR PAGAMENTO
   -----------------------------------------
   TEMPORÁRIO PARA TESTE.
   O PAGAMENTO REAL DEVERÁ SER CONFIRMADO
   PELO BACKEND/WEBHOOK.
========================================= */

async function aprovarPagamentoGestok() {

    /* =====================================
       DESATIVADA POR SEGURANÇA
       A assinatura só pode ser ativada pelo
       servidor (Cloud Functions), após a
       confirmação do pagamento. Nenhuma
       parte do sistema chamava esta função.
    ===================================== */

    return {

        ok: false,

        mensagem:
            "A ativação da assinatura é feita apenas pelo servidor de pagamentos."

    };

}


/* =========================================
   EXIGIR LOGIN
   -----------------------------------------
   IMPORTANTE:
   FIREBASE AUTH É A AUTORIDADE.
========================================= */

function exigirLoginGestok() {

    const usuario =
        usuarioFirebaseAtualGestok();


    const pagina =
        window.location.pathname
            .toLowerCase();


    const paginasPublicas = [

        "/login/index.html",

        "/cadastro/index.html",

        "/planos/index.html",

        "/apresentacao.html",

        "/index.html"

    ];


    const paginaPublica =
        paginasPublicas.some(

            function (item) {

                return pagina.endsWith(item);

            }

        );


    if (paginaPublica) {

        return true;

    }


    /* -----------------------------------------
       SEM FIREBASE AUTH
    ----------------------------------------- */

    if (!usuario) {

        window.location.replace(
            caminhoLoginGestok()
        );

        return false;

    }


    return true;

}


/* =========================================
   CAMINHO DO SISTEMA
========================================= */

function caminhoSistemaGestok() {

    return "../sistema/index.html";

}


/* =========================================
   CAMINHO DO LOGIN
========================================= */

function caminhoLoginGestok() {

    return "../login/index.html";

}


/* =========================================
   CAMINHO DO PAGAMENTO
========================================= */

function caminhoPagamentoGestok() {

    return "../pagamento/index.html";

}


/* =========================================
   SAIR
========================================= */

async function sairGestok() {

    try {

        await firebase
            .auth()
            .signOut();

    } catch (erro) {

        console.error(
            "Erro ao sair do Firebase:",
            erro
        );

    }

    localStorage.removeItem(
        "gestok_sessao"
    );

    localStorage.removeItem(
        "gestok_conta"
    );

    localStorage.removeItem(
        "gestok_nome"
    );

    localStorage.removeItem(
        "gestok_email"
    );

    localStorage.removeItem(
        "gestok_senha"
    );

    if (
        typeof definirContextoGestok ===
        "function"
    ) {

        definirContextoGestok(
            null,
            null
        );

    }

    window.location.replace(
        caminhoLoginGestok()
    );

}


/* =========================================
   DIAS RESTANTES
========================================= */

function diasRestantesGestok(

    conta =
        obterContaGestok()

) {

    if (

        !conta ||

        !conta.assinatura ||

        !conta.assinatura.vencimento

    ) {

        return 0;

    }


    const vencimento =
        new Date(
            conta.assinatura.vencimento
        ).getTime();


    if (
        !Number.isFinite(vencimento)
    ) {

        return 0;

    }


    const diferenca =
        vencimento -
        Date.now();


    return Math.max(

        0,

        Math.ceil(
            diferenca /
            86400000
        )

    );

}


/* =========================================
   MENSAGENS DE ERRO FIREBASE
========================================= */

function mensagemErroFirebaseGestok(
    erro
) {

    if (!erro) {

        return "Ocorreu um erro inesperado.";

    }


    const codigo =
        erro.code || "";


    const mensagens = {

        "auth/email-already-in-use":
            "Este e-mail já está cadastrado no Firebase.",

        "auth/invalid-email":
            "O e-mail informado é inválido.",

        "auth/weak-password":
            "A senha é muito fraca.",

        "auth/user-not-found":
            "Usuário não encontrado.",

        "auth/wrong-password":
            "Senha incorreta.",

        "auth/invalid-credential":
            "Código, usuário ou senha incorretos.",

        "auth/too-many-requests":
            "Muitas tentativas. Aguarde alguns minutos e tente novamente.",

        "auth/network-request-failed":
            "Falha de conexão com o Firebase.",

        "auth/operation-not-allowed":
            "Esse método de login não está habilitado no Firebase (confira em Authentication → Sign-in method).",

        "permission-denied":
            "O Firebase bloqueou o acesso ao Firestore pelas regras de segurança.",

        "failed-precondition":
            "O Firebase recusou a operação por uma condição não atendida.",

        "auth/account-exists-with-different-credential":
            "Já existe uma conta Gestok com este e-mail, criada com senha. Entre com Código da Loja + Usuário e senha, ou avise o suporte.",

        "auth/popup-closed-by-user":
            "A janela de login do Google foi fechada antes de terminar.",

        "auth/cancelled-popup-request":
            "Outra janela de login já estava aberta.",

        "auth/popup-blocked":
            "O navegador bloqueou a janela de login do Google. Permita pop-ups para este site e tente novamente."

    };


    if (
        mensagens[codigo]
    ) {

        return mensagens[codigo];

    }


    if (
        erro.message
    ) {

        return erro.message;

    }


    return "Ocorreu um erro ao processar a operação.";

}


/* =========================================
   VERIFICAÇÃO DE ASSINATURA A CADA PÁGINA
   -----------------------------------------
   O login já confere a assinatura, mas quem
   continua logado também precisa ser barrado
   quando o teste grátis ou o plano vencer.
   Lê a assinatura do Firestore (fonte real,
   protegida pelas regras) e atualiza o cache
   local, em vez de confiar no localStorage.
   Se houver falha de rede/permissão, NÃO
   bloqueia o usuário.
========================================= */

(function () {

    function caminhoPaginaGestok() {

        return window.location.pathname.toLowerCase();

    }


    function paginaIsentaAssinaturaGestok() {

        const pagina = caminhoPaginaGestok();

        const isentas = [

            "/login/",
            "/cadastro/",
            "/planos/",
            "/pagamento/",
            "/perfil/",
            "/suporte/",
            "/apresentacao.html"

        ];

        if (
            pagina === "/" ||
            pagina.endsWith("/index.html") &&
            pagina.split("/").filter(Boolean).length <= 1
        ) {

            return true;

        }

        return isentas.some(function (item) {

            return pagina.indexOf(item) !== -1;

        });

    }


    function caminhoPagamentoRelativoGestok() {

        const pagina = caminhoPaginaGestok();

        if (
            pagina.indexOf("/produtos/consulta/") !== -1 ||
            pagina.indexOf("/suporte/chamados/") !== -1
        ) {

            return "../../pagamento/index.html";

        }

        return "../pagamento/index.html";

    }


    async function verificarAssinaturaGestok(usuario) {

        try {

            if (paginaIsentaAssinaturaGestok()) {

                return;

            }

            const conta = obterContaGestok();

            if (!conta || !conta.lojaId) {

                return;

            }

            const snap =
                await firebase
                    .firestore()
                    .collection("lojas")
                    .doc(conta.lojaId)
                    .get();

            if (!snap.exists) {

                return;

            }

            const loja = snap.data();

            if (!loja || loja.donoUid !== usuario.uid) {

                return;

            }

            const assinatura =
                normalizarAssinaturaGestok(loja.assinatura) || {

                    plano: "Gestok",
                    valor: 30,
                    dias: 30,
                    inicio: null,
                    vencimento: null,
                    status: "aguardando_pagamento",
                    pagamento: "pendente"

                };

            const contaAtual =
                Object.assign({}, conta, { assinatura: assinatura });

            localStorage.setItem(
                GESTOK_CONTA,
                JSON.stringify(contaAtual)
            );

            if (!assinaturaAtivaGestok(contaAtual)) {

                window.location.replace(
                    caminhoPagamentoRelativoGestok()
                );

            }

        } catch (erro) {

            console.warn(
                "Não foi possível verificar a assinatura agora:",
                erro && erro.code
            );

        }

    }


    function iniciarVerificacaoAssinaturaGestok() {

        try {

            if (
                typeof firebase === "undefined" ||
                !firebase.apps ||
                !firebase.apps.length ||
                !firebase.auth ||
                !firebase.firestore
            ) {

                return;

            }

            let jaVerificou = false;

            firebase.auth().onAuthStateChanged(function (usuario) {

                if (!usuario || jaVerificou) {

                    return;

                }

                jaVerificou = true;

                verificarAssinaturaGestok(usuario);

            });

        } catch (erro) {

            console.warn("Verificação de assinatura indisponível.");

        }

    }


    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            iniciarVerificacaoAssinaturaGestok
        );

    } else {

        iniciarVerificacaoAssinaturaGestok();

    }

})();


/* =========================================
   AVISO DO PERÍODO GRÁTIS (tela do sistema)
   Mostra até quando vai o teste grátis e
   quanto será cobrado depois.
========================================= */

(function () {

    function mostrarAvisoTesteGratisGestok() {

        try {

            if (window.location.pathname.toLowerCase().indexOf("/sistema/") === -1) {
                return;
            }

            const conta = obterContaGestok();
            const a = conta && conta.assinatura;

            if (
                !a ||
                a.status !== "teste_gratis" ||
                a.pagamento !== "gratis" ||
                !assinaturaAtivaGestok(conta)
            ) {
                return;
            }

            try {
                if (sessionStorage.getItem("gestok_aviso_teste_fechado") === "1") {
                    return;
                }
            } catch (e) { }

            const principal = document.querySelector("main.main-content");

            if (!principal || document.getElementById("gestokAvisoTeste")) {
                return;
            }

            const vencimento = new Date(a.vencimento);
            const dias = Math.max(0, Math.ceil((vencimento.getTime() - Date.now()) / 86400000));
            const dataTxt = vencimento.toLocaleDateString("pt-BR");
            const urgente = dias <= 5;

            const caixa = document.createElement("div");
            caixa.id = "gestokAvisoTeste";
            caixa.setAttribute("role", "status");
            caixa.style.cssText =
                "display:flex;align-items:flex-start;justify-content:space-between;gap:14px;" +
                "margin:0 0 20px;padding:14px 18px;border-radius:14px;font-size:14px;line-height:1.55;" +
                "border:1px solid " + (urgente ? "#fcd9a8" : "var(--gk-primaria-borda,#cfe0fb)") + ";" +
                "background:" + (urgente ? "#fff6e8" : "#eef5ff") + ";" +
                "color:" + (urgente ? "#7a4a06" : "#1e3a6e") + ";";

            const texto = document.createElement("div");
            texto.innerHTML =
                "<strong>🎁 Você está no período grátis</strong> até <strong>" + dataTxt +
                "</strong> (" + (dias === 1 ? "1 dia restante" : dias + " dias restantes") + ").<br>" +
                "Depois dessa data, será cobrado <strong>R$ 30,00</strong> a cada 30 dias para continuar usando o Gestok. " +
                '<a href="../pagamento/index.html" style="color:inherit;font-weight:700;">Ver pagamento</a>';

            const fechar = document.createElement("button");
            fechar.type = "button";
            fechar.setAttribute("aria-label", "Fechar aviso");
            fechar.textContent = "×";
            fechar.style.cssText =
                "border:0;background:transparent;color:inherit;font-size:22px;line-height:1;cursor:pointer;padding:0 4px;";
            fechar.addEventListener("click", function () {
                caixa.remove();
                try {
                    sessionStorage.setItem("gestok_aviso_teste_fechado", "1");
                } catch (e) { }
            });

            caixa.appendChild(texto);
            caixa.appendChild(fechar);
            principal.insertBefore(caixa, principal.firstChild);

        } catch (erro) {
            console.warn("Aviso do período grátis indisponível.");
        }

    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", mostrarAvisoTesteGratisGestok);
    } else {
        mostrarAvisoTesteGratisGestok();
    }

})();
