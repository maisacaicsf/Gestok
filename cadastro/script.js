/* =========================================
   GESTOK
   CADASTRO DE EMPRESA
========================================= */

document.addEventListener(
    "DOMContentLoaded",
    function () {


        /* =====================================
           ELEMENTOS
        ===================================== */

        const form =
            document.getElementById(
                "cadastroForm"
            );


        const mensagem =
            document.getElementById(
                "mensagemCadastro"
            );


        const botao =
            document.getElementById(
                "btnCriarConta"
            );


        if (!form) {

            console.error(
                "Formulário de cadastro não encontrado."
            );

            return;

        }


        /* =====================================
           ENVIO DO FORMULÁRIO
        ===================================== */

        form.addEventListener(
            "submit",
            async function (e) {

                e.preventDefault();


                /* =================================
                   OBTER CAMPOS
                ================================= */

                const nome =
                    document.getElementById(
                        "nome"
                    )?.value || "";


                const email =
                    document.getElementById(
                        "email"
                    )?.value || "";


                const usuario =
                    document.getElementById(
                        "usuario"
                    )?.value || "";


                const senha =
                    document.getElementById(
                        "senha"
                    )?.value || "";


                const confirmar =
                    document.getElementById(
                        "confirmarSenha"
                    )?.value || "";


                /* =================================
                   LIMPAR VALORES
                ================================= */

                const nomeLimpo =
                    nome.trim();


                const emailLimpo =
                    email.trim()
                        .toLowerCase();


                const usuarioLimpo =
                    usuario.trim()
                        .toLowerCase();


                /* =================================
                   VALIDAÇÃO DO NOME
                ================================= */

                if (!nomeLimpo) {

                    mostrarMensagem(
                        "Digite o nome da empresa.",
                        true
                    );

                    return;

                }


                /* =================================
                   VALIDAÇÃO DO E-MAIL
                ================================= */

                if (!emailLimpo) {

                    mostrarMensagem(
                        "Digite seu e-mail.",
                        true
                    );

                    return;

                }


                /* =================================
                   VALIDAÇÃO DO USUÁRIO
                ================================= */

                if (!usuarioLimpo) {

                    mostrarMensagem(
                        "Digite um nome de usuário.",
                        true
                    );

                    return;

                }


                if (
                    usuarioLimpo.length < 3
                ) {

                    mostrarMensagem(
                        "O usuário precisa ter pelo menos 3 caracteres.",
                        true
                    );

                    return;

                }


                /* =================================
                   VALIDAR USUÁRIO
                ================================= */

                const usuarioValido =
                    /^[a-z0-9._-]+$/i.test(
                        usuarioLimpo
                    );


                if (!usuarioValido) {

                    mostrarMensagem(
                        "O usuário pode conter apenas letras, números, ponto, hífen e underline.",
                        true
                    );

                    return;

                }


                /* =================================
                   VALIDAÇÃO DA SENHA
                ================================= */

                if (
                    senha.length < 6
                ) {

                    mostrarMensagem(
                        "A senha precisa ter pelo menos 6 caracteres.",
                        true
                    );

                    return;

                }


                /* =================================
                   CONFIRMAR SENHA
                ================================= */

                if (
                    senha !== confirmar
                ) {

                    mostrarMensagem(
                        "As senhas não conferem.",
                        true
                    );

                    return;

                }


                /* =================================
                   DESABILITAR BOTÃO
                ================================= */

                if (botao) {

                    botao.disabled =
                        true;

                    botao.textContent =
                        "Criando conta...";

                }


                mostrarMensagem(
                    "Criando sua conta...",
                    false
                );


                /* =================================
                   CRIAR CONTA
                ================================= */

                let resultado;


                try {

                    if (
                        typeof criarContaGestok !==
                        "function"
                    ) {

                        throw new Error(
                            "A função criarContaGestok não foi carregada."
                        );

                    }


                    resultado =
                        await criarContaGestok(

                            nomeLimpo,

                            emailLimpo,

                            usuarioLimpo,

                            senha

                        );


                } catch (erro) {

                    console.error(
                        "Erro inesperado ao criar conta:",
                        erro
                    );


                    resultado = {

                        ok: false,

                        mensagem:
                            typeof mensagemErroFirebaseGestok ===
                            "function"

                                ? mensagemErroFirebaseGestok(
                                    erro
                                )

                                : "Não foi possível criar a conta. Tente novamente."

                    };

                }


                /* =================================
                   ERRO
                ================================= */

                if (
                    !resultado ||
                    !resultado.ok
                ) {

                    mostrarMensagem(

                        resultado?.mensagem ||
                        "Não foi possível criar a conta. Tente novamente.",

                        true

                    );


                    if (botao) {

                        botao.disabled =
                            false;

                        botao.textContent =
                            "Criar minha conta →";

                    }


                    return;

                }


                /* =================================
                   SUCESSO — FALTA VERIFICAR O E-MAIL
                ================================= */

                mostrarPainelVerificacao(
                    resultado.email,
                    resultado.nome ||
                        nomeLimpo,
                    resultado.usuario ||
                        usuarioLimpo
                );

            }
        );


        /* =====================================
           PAINEL DE VERIFICAÇÃO DE E-MAIL
        ===================================== */

        const painelVerificacao =
            document.getElementById(
                "painelVerificacao"
            );

        const emailVerificacaoTexto =
            document.getElementById(
                "emailVerificacaoTexto"
            );

        const mensagemVerificacao =
            document.getElementById(
                "mensagemVerificacao"
            );

        const btnContinuarVerificacao =
            document.getElementById(
                "btnContinuarVerificacao"
            );

        const btnReenviarVerificacao =
            document.getElementById(
                "btnReenviarVerificacao"
            );

        let nomePendente =
            "";

        let usuarioPendente =
            "";

        function mostrarPainelVerificacao(
            email,
            nome,
            usuario
        ) {

            nomePendente =
                nome || "";

            usuarioPendente =
                usuario || "";

            if (form) {
                form.hidden = true;
            }

            if (painelVerificacao) {

                painelVerificacao.hidden =
                    false;

            }

            if (
                emailVerificacaoTexto &&
                email
            ) {

                emailVerificacaoTexto.textContent =
                    email;

            }

        }

        function mostrarMensagemVerificacao(
            texto,
            erro
        ) {

            if (!mensagemVerificacao) {

                alert(texto);

                return;

            }

            mensagemVerificacao.textContent =
                texto;

            mensagemVerificacao.className =
                erro
                    ? "form-message error"
                    : "form-message success";

            mensagemVerificacao.hidden =
                false;

        }

        if (btnContinuarVerificacao) {

            btnContinuarVerificacao.addEventListener(
                "click",
                async function () {

                    btnContinuarVerificacao.disabled =
                        true;

                    btnContinuarVerificacao.textContent =
                        "Verificando...";

                    try {

                        const resultadoFinal =
                            await finalizarCadastroGestok(
                                nomePendente,
                                usuarioPendente
                            );

                        if (
                            resultadoFinal &&
                            resultadoFinal.ok
                        ) {

                            mostrarMensagemVerificacao(
                                "E-mail confirmado! Entrando no sistema...",
                                false
                            );

                            setTimeout(
                                function () {

                                    window.location.href =
                                        "../sistema/index.html";

                                },
                                1200
                            );

                            return;

                        }

                        mostrarMensagemVerificacao(

                            resultadoFinal?.precisaVerificarEmail
                                ? "Ainda não encontramos a confirmação. Abra o e-mail (e o spam) e clique no link antes de continuar."
                                : (resultadoFinal?.mensagem || "Não foi possível continuar. Tente novamente."),

                            true

                        );

                    } catch (erro) {

                        console.error(
                            "Erro ao finalizar cadastro:",
                            erro
                        );

                        mostrarMensagemVerificacao(
                            "Não foi possível continuar. Tente novamente.",
                            true
                        );

                    } finally {

                        btnContinuarVerificacao.disabled =
                            false;

                        btnContinuarVerificacao.textContent =
                            "Já verifiquei, continuar →";

                    }

                }
            );

        }

        if (btnReenviarVerificacao) {

            btnReenviarVerificacao.addEventListener(
                "click",
                async function () {

                    btnReenviarVerificacao.disabled =
                        true;

                    try {

                        const resultadoReenvio =
                            await reenviarVerificacaoEmailGestok();

                        mostrarMensagemVerificacao(

                            resultadoReenvio?.mensagem ||
                                (resultadoReenvio?.ok
                                    ? "E-mail reenviado."
                                    : "Não foi possível reenviar agora."),

                            !resultadoReenvio?.ok

                        );

                    } catch (erro) {

                        console.error(
                            "Erro ao reenviar verificação:",
                            erro
                        );

                        mostrarMensagemVerificacao(
                            "Não foi possível reenviar agora.",
                            true
                        );

                    } finally {

                        setTimeout(
                            function () {

                                btnReenviarVerificacao.disabled =
                                    false;

                            },
                            60000
                        );

                    }

                }
            );

        }


        /* =====================================
           CADASTRO COM GOOGLE
        ===================================== */

        const btnGoogleCadastro =
            document.getElementById(
                "btnGoogleCadastro"
            );

        const mensagemGoogleCadastro =
            document.getElementById(
                "mensagemGoogleCadastro"
            );

        const painelCompletarGoogle =
            document.getElementById(
                "painelCompletarGoogle"
            );

        const googleNomeInput =
            document.getElementById(
                "googleNome"
            );

        const googleUsuarioInput =
            document.getElementById(
                "googleUsuario"
            );

        const mensagemCompletarGoogle =
            document.getElementById(
                "mensagemCompletarGoogle"
            );

        const btnCompletarGoogle =
            document.getElementById(
                "btnCompletarGoogle"
            );

        function mostrarMensagemEm(
            elemento,
            texto,
            erro
        ) {

            if (!elemento) {
                alert(texto);
                return;
            }

            elemento.textContent =
                texto;

            elemento.className =
                erro
                    ? "form-message error"
                    : "form-message success";

            elemento.hidden =
                false;

        }

        function mostrarPainelCompletarGoogle(
            nomeSugerido,
            usuarioSugerido
        ) {

            if (form) form.hidden = true;
            if (painelVerificacao) painelVerificacao.hidden = true;

            if (painelCompletarGoogle) {
                painelCompletarGoogle.hidden = false;
            }

            if (googleNomeInput && nomeSugerido) {
                googleNomeInput.value = nomeSugerido;
            }

            if (googleUsuarioInput && usuarioSugerido) {
                googleUsuarioInput.value = usuarioSugerido;
            }

        }

        if (btnGoogleCadastro) {

            btnGoogleCadastro.addEventListener(
                "click",
                async function () {

                    btnGoogleCadastro.disabled =
                        true;

                    try {

                        const resultado =
                            await entrarComGoogleGestok();

                        if (!resultado || !resultado.ok) {

                            mostrarMensagemEm(
                                mensagemGoogleCadastro,
                                resultado?.mensagem ||
                                    "Não foi possível continuar com o Google.",
                                true
                            );

                            return;

                        }

                        if (!resultado.novoCadastro) {

                            // Já tinha conta: só entrar.
                            mostrarMensagemEm(
                                mensagemGoogleCadastro,
                                "Você já tem uma conta. Entrando...",
                                false
                            );

                            setTimeout(function () {
                                window.location.href =
                                    "../sistema/index.html";
                            }, 800);

                            return;

                        }

                        mostrarPainelCompletarGoogle(
                            resultado.nomeSugerido,
                            resultado.usuarioSugerido
                        );

                    } catch (erro) {

                        console.error(
                            "Erro no cadastro com Google:",
                            erro
                        );

                        mostrarMensagemEm(
                            mensagemGoogleCadastro,
                            "Não foi possível continuar com o Google.",
                            true
                        );

                    } finally {

                        btnGoogleCadastro.disabled =
                            false;

                    }

                }
            );

        }

        if (btnCompletarGoogle) {

            btnCompletarGoogle.addEventListener(
                "click",
                async function () {

                    const nome =
                        (googleNomeInput?.value || "").trim();

                    const usuario =
                        (googleUsuarioInput?.value || "").trim();

                    if (!nome) {

                        mostrarMensagemEm(
                            mensagemCompletarGoogle,
                            "Digite o nome da empresa.",
                            true
                        );

                        return;

                    }

                    if (usuario.length < 3) {

                        mostrarMensagemEm(
                            mensagemCompletarGoogle,
                            "O usuário precisa ter pelo menos 3 caracteres.",
                            true
                        );

                        return;

                    }

                    btnCompletarGoogle.disabled =
                        true;

                    btnCompletarGoogle.textContent =
                        "Criando...";

                    try {

                        const resultado =
                            await concluirCadastroGoogleGestok(
                                nome,
                                usuario
                            );

                        if (!resultado || !resultado.ok) {

                            mostrarMensagemEm(
                                mensagemCompletarGoogle,
                                resultado?.mensagem ||
                                    "Não foi possível criar sua loja. Tente novamente.",
                                true
                            );

                            return;

                        }

                        mostrarMensagemEm(
                            mensagemCompletarGoogle,
                            "Loja criada! Entrando no sistema...",
                            false
                        );

                        setTimeout(function () {
                            window.location.href =
                                "../sistema/index.html";
                        }, 1000);

                    } catch (erro) {

                        console.error(
                            "Erro ao concluir cadastro com Google:",
                            erro
                        );

                        mostrarMensagemEm(
                            mensagemCompletarGoogle,
                            "Não foi possível criar sua loja. Tente novamente.",
                            true
                        );

                    } finally {

                        btnCompletarGoogle.disabled =
                            false;

                        btnCompletarGoogle.textContent =
                            "Criar minha loja →";

                    }

                }
            );

        }


        /* =====================================
           RETOMAR CADASTRO INACABADO
           -----------------------------------
           Se a pessoa recarregar esta página (ou
           voltar depois) já autenticada mas sem
           loja criada, mostra o painel de
           verificação de novo em vez do formulário,
           usando o que ficou salvo em
           "pendentesCadastro".
        ===================================== */

        if (
            typeof firebase !== "undefined" &&
            firebase.auth
        ) {

            firebase.auth().onAuthStateChanged(
                async function (usuarioFirebase) {

                    if (!usuarioFirebase) {
                        return;
                    }

                    try {

                        const db =
                            firebase.firestore();

                        const pendenteSnap =
                            await db
                                .collection("pendentesCadastro")
                                .doc(usuarioFirebase.uid)
                                .get();

                        if (pendenteSnap.exists) {

                            const pendente =
                                pendenteSnap.data();

                            mostrarPainelVerificacao(

                                usuarioFirebase.email,

                                pendente?.nome,

                                pendente?.usuario

                            );

                            return;

                        }

                        /* =============================
                           SEM PENDÊNCIA DE E-MAIL.
                           Veio pelo Google e ainda não
                           tem loja? Mostra o mini-form.
                        ============================= */

                        const ehGoogle =
                            (usuarioFirebase.providerData || [])
                                .some(function (p) {
                                    return p.providerId === "google.com";
                                });

                        if (!ehGoogle) {
                            return;
                        }

                        const lojaSnap =
                            await db
                                .collection("lojas")
                                .where("donoUid", "==", usuarioFirebase.uid)
                                .limit(1)
                                .get();

                        if (!lojaSnap.empty) {
                            // Já tem loja: nada a fazer aqui.
                            return;
                        }

                        const emailLocal =
                            String(usuarioFirebase.email || "")
                                .split("@")[0]
                                .toLowerCase()
                                .replace(/[^a-z0-9._-]/g, "")
                                .slice(0, 20) || "usuario";

                        mostrarPainelCompletarGoogle(

                            usuarioFirebase.displayName || "",

                            emailLocal

                        );

                    } catch (erro) {

                        console.error(
                            "Não foi possível conferir cadastro pendente:",
                            erro
                        );

                    }

                }
            );

        }


        /* =====================================
           MENSAGEM
        ===================================== */

        function mostrarMensagem(
            texto,
            erro
        ) {

            if (!mensagem) {

                alert(texto);

                return;

            }


            mensagem.textContent =
                texto;


            mensagem.className =
                erro
                    ? "form-message error"
                    : "form-message success";


            mensagem.hidden =
                false;

        }

    }
);