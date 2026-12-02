/* =========================================
   GESTOK - SCANNER DE CÓDIGO DE BARRAS (CÂMERA)
   -----------------------------------------
   Lê código de barras / QR Code pela câmera do celular.

   - Usa o leitor nativo do navegador (BarcodeDetector)
     quando existe (Chrome/Edge no Android): não baixa nada.
   - Se não existir (ex.: iPhone), baixa UMA vez a biblioteca
     ZXing, só no primeiro uso, e o service worker guarda.
   - A câmera só liga quando a pessoa toca no botão e desliga
     ao fechar, ao trocar de aba ou ao sair da página.
   - Nenhuma imagem é enviada ou gravada: tudo no aparelho.

   USO EM UMA TELA (sem escrever JS):
     <input data-scan="preencher">           preenche o campo
     <input data-scan="enter">               preenche e aperta Enter
     data-scan-continuo                      não fecha após ler (PDV)
     data-scan-ancora=".seletor"             onde encaixar o botão
     data-scan-espelho="idDoElemento"        mostra aqui o aviso da tela

   USO POR JS:
     GestokScanner.abrir({ aoLer: function (codigo) { ... }, continuo: false });
========================================= */

(function () {

    "use strict";

    if (window.GestokScanner) {
        return;
    }

    /* Para guardar a biblioteca dentro do projeto (sem CDN), baixe este arquivo,
       salve em componentes/zxing.min.js e troque o endereço abaixo por "../componentes/zxing.min.js" */
    var ZXING_URL = "https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js";

    var FORMATOS = ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "itf", "qr_code"];

    var INTERVALO_MS = 120;   /* ~8 leituras por segundo: leve para bateria e plano de dados */
    var REPETIR_MS = 2500;    /* ignora o mesmo código lido de novo dentro deste tempo */

    var ICONE_CAMERA =
        '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" ' +
        'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/>' +
        '<path d="M7 12h10"/></svg>';

    var ativo = null;
    var zxingPromessa = null;


    /* ---------- estilos (injetados uma vez) ---------- */

    function injetarCSS() {

        if (document.getElementById("gks-css")) {
            return;
        }

        var css =
            ".gks-wrap{position:relative;display:block}" +
            ".gks-btn{position:absolute;right:8px;top:50%;transform:translateY(-50%);width:38px;height:38px;border:0;border-radius:10px;" +
                "background:var(--gk-primaria-clara,#eef3fd);color:var(--gk-primaria-escura2,#3155a5);cursor:pointer;display:flex;" +
                "align-items:center;justify-content:center;padding:0;z-index:2}" +
            ".gks-btn:hover{filter:brightness(.96)}" +
            ".gks-btn svg{width:20px;height:20px}" +
            ".gks-overlay{position:fixed;inset:0;z-index:99999;background:#000;display:flex;flex-direction:column;" +
                "font-family:inherit;color:#fff;touch-action:manipulation}" +
            ".gks-topo{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:max(12px,env(safe-area-inset-top)) 16px 12px;" +
                "background:rgba(0,0,0,.55);position:relative;z-index:2}" +
            ".gks-titulo{font-size:15px;font-weight:700}" +
            ".gks-fechar{border:0;background:rgba(255,255,255,.16);color:#fff;width:40px;height:40px;border-radius:50%;font-size:22px;cursor:pointer}" +
            ".gks-palco{position:relative;flex:1;min-height:0;overflow:hidden}" +
            ".gks-video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}" +
            ".gks-mira{position:absolute;left:50%;top:50%;width:min(80vw,420px);height:min(34vw,180px);min-height:110px;transform:translate(-50%,-50%);" +
                "border:3px solid rgba(255,255,255,.9);border-radius:16px;box-shadow:0 0 0 9999px rgba(0,0,0,.45);pointer-events:none}" +
            ".gks-mira::after{content:\"\";position:absolute;left:8px;right:8px;top:50%;height:2px;background:#ef4444;opacity:.85}" +
            ".gks-base{padding:14px 16px max(16px,env(safe-area-inset-bottom));background:rgba(0,0,0,.6);display:flex;flex-direction:column;" +
                "gap:12px;align-items:center;position:relative;z-index:2}" +
            ".gks-status{font-size:14px;text-align:center;min-height:20px;max-width:100%;overflow-wrap:anywhere}" +
            ".gks-status.ok{color:#86efac}" +
            ".gks-status.erro{color:#fca5a5}" +
            ".gks-acoes{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}" +
            ".gks-acoes button{border:0;border-radius:12px;padding:11px 20px;font-family:inherit;font-size:14px;font-weight:700;cursor:pointer;" +
                "background:rgba(255,255,255,.18);color:#fff}" +
            ".gks-acoes button.gks-principal{background:var(--gk-primaria,#2563eb)}" +
            ".gks-acoes button.gks-lig{background:#facc15;color:#1e293b}" +
            ".gks-msg{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:28px;text-align:center;" +
                "font-size:15px;line-height:1.5;z-index:1}";

        var estilo = document.createElement("style");

        estilo.id = "gks-css";

        estilo.textContent = css;

        document.head.appendChild(estilo);

    }


    /* ---------- biblioteca de reserva (só se precisar) ---------- */

    function carregarZXing() {

        if (window.ZXing) {
            return Promise.resolve();
        }

        if (!zxingPromessa) {

            zxingPromessa = new Promise(function (ok, erro) {

                var s = document.createElement("script");

                s.src = ZXING_URL;

                s.async = true;

                s.onload = ok;

                s.onerror = function () {
                    zxingPromessa = null;
                    erro(new Error("zxing"));
                };

                document.head.appendChild(s);

            });

        }

        return zxingPromessa;

    }

    function criarLeitorZXing() {

        var Z = window.ZXing;

        var dicas = new Map();

        dicas.set(Z.DecodeHintType.POSSIBLE_FORMATS, [
            Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8,
            Z.BarcodeFormat.UPC_A, Z.BarcodeFormat.UPC_E,
            Z.BarcodeFormat.CODE_128, Z.BarcodeFormat.CODE_39,
            Z.BarcodeFormat.ITF, Z.BarcodeFormat.QR_CODE
        ]);

        dicas.set(Z.DecodeHintType.TRY_HARDER, true);

        var leitor = new Z.MultiFormatReader();

        leitor.setHints(dicas);

        var canvas = document.createElement("canvas");

        var ctx = canvas.getContext("2d", { willReadFrequently: true });

        /* lê só a faixa central do vídeo (onde fica a mira): mais rápido e mais preciso */
        return function (video) {

            var vw = video.videoWidth;
            var vh = video.videoHeight;

            if (!vw || !vh) {
                return null;
            }

            var sw = Math.round(vw * 0.8);
            var sh = Math.round(vh * 0.6);
            var sx = Math.round((vw - sw) / 2);
            var sy = Math.round((vh - sh) / 2);
            var escala = Math.min(1, 800 / sw);

            canvas.width = Math.round(sw * escala);
            canvas.height = Math.round(sh * escala);

            ctx.drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);

            try {

                var fonte = new Z.HTMLCanvasElementLuminanceSource(canvas);

                var mapa = new Z.BinaryBitmap(new Z.HybridBinarizer(fonte));

                return leitor.decode(mapa).getText();

            } catch (e) {

                return null; /* nenhum código nesta imagem */

            }

        };

    }

    function criarLeitorNativo() {

        if (!("BarcodeDetector" in window)) {
            return Promise.resolve(null);
        }

        var suportados = window.BarcodeDetector.getSupportedFormats
            ? window.BarcodeDetector.getSupportedFormats()
            : Promise.resolve(FORMATOS);

        return suportados.then(function (lista) {

            var usar = FORMATOS.filter(function (f) { return lista.indexOf(f) !== -1; });

            if (!usar.length) {
                return null;
            }

            var detector = new window.BarcodeDetector({ formats: usar });

            return function (video) {

                return detector.detect(video).then(function (r) {
                    return r && r[0] ? r[0].rawValue : null;
                });

            };

        }).catch(function () {
            return null;
        });

    }


    /* ---------- tela da câmera ---------- */

    function abrir(opcoes) {

        opcoes = opcoes || {};

        if (ativo) {
            return;
        }

        injetarCSS();

        var continuo = !!opcoes.continuo;

        var estado = {
            parado: false,
            stream: null,
            timer: null,
            ultimo: "",
            ultimoEm: 0,
            lidos: 0,
            lanterna: false,
            overflowAnterior: document.body.style.overflow
        };

        ativo = estado;

        var overlay = document.createElement("div");

        overlay.className = "gks-overlay";

        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.setAttribute("aria-label", "Ler código pela câmera");

        overlay.innerHTML =
            '<div class="gks-topo">' +
                '<span class="gks-titulo">' + (opcoes.titulo || "Aponte para o código de barras") + '</span>' +
                '<button type="button" class="gks-fechar" aria-label="Fechar">×</button>' +
            '</div>' +
            '<div class="gks-palco">' +
                '<video class="gks-video" playsinline muted autoplay></video>' +
                '<div class="gks-mira"></div>' +
            '</div>' +
            '<div class="gks-base">' +
                '<div class="gks-status" aria-live="polite">Iniciando a câmera...</div>' +
                '<div class="gks-acoes">' +
                    '<button type="button" class="gks-lig" hidden>Lanterna</button>' +
                    (continuo ? '<button type="button" class="gks-principal gks-concluir">Concluir</button>' : '') +
                '</div>' +
            '</div>';

        /* evita que a tela de trás roube o foco / abra o teclado enquanto a câmera está aberta */
        ["click", "mousedown", "touchstart", "pointerdown", "keydown"].forEach(function (nome) {
            overlay.addEventListener(nome, function (e) { e.stopPropagation(); });
        });

        document.body.appendChild(overlay);

        document.body.style.overflow = "hidden";

        var video = overlay.querySelector(".gks-video");
        var status = overlay.querySelector(".gks-status");
        var botaoLanterna = overlay.querySelector(".gks-lig");
        var botaoConcluir = overlay.querySelector(".gks-concluir");

        function mensagem(texto, classe) {
            status.textContent = texto;
            status.className = "gks-status" + (classe ? " " + classe : "");
        }

        function erroNaTela(texto) {

            var caixa = document.createElement("div");

            caixa.className = "gks-msg";

            caixa.textContent = texto;

            overlay.querySelector(".gks-palco").appendChild(caixa);

            overlay.querySelector(".gks-mira").hidden = true;

            mensagem("");

        }

        function fechar() {

            if (estado.parado) {
                return;
            }

            estado.parado = true;

            clearTimeout(estado.timer);

            if (estado.stream) {
                estado.stream.getTracks().forEach(function (t) { t.stop(); });
            }

            video.srcObject = null;

            document.body.style.overflow = estado.overflowAnterior;

            document.removeEventListener("keydown", aoTeclar, true);
            document.removeEventListener("visibilitychange", aoEsconder);
            window.removeEventListener("pagehide", fechar);

            overlay.remove();

            ativo = null;

            if (typeof opcoes.aoFechar === "function") {
                opcoes.aoFechar();
            }

        }

        function aoTeclar(e) {
            if (e.key === "Escape") {
                e.preventDefault();
                fechar();
            }
        }

        function aoEsconder() {
            if (document.hidden) {
                fechar(); /* aba em segundo plano: desliga a câmera */
            }
        }

        document.addEventListener("keydown", aoTeclar, true);
        document.addEventListener("visibilitychange", aoEsconder);
        window.addEventListener("pagehide", fechar);

        overlay.querySelector(".gks-fechar").addEventListener("click", fechar);

        if (botaoConcluir) {
            botaoConcluir.addEventListener("click", fechar);
        }

        function tratar(bruto) {

            var codigo = String(bruto || "").trim();

            if (!codigo) {
                return;
            }

            var agora = Date.now();

            if (codigo === estado.ultimo && agora - estado.ultimoEm < REPETIR_MS) {
                return;
            }

            estado.ultimo = codigo;
            estado.ultimoEm = agora;
            estado.lidos += 1;

            if (navigator.vibrate) {
                navigator.vibrate(60);
            }

            try {
                if (typeof opcoes.aoLer === "function") {
                    opcoes.aoLer(codigo);
                }
            } catch (e) {
                console.error("[Gestok] Erro ao tratar leitura:", e);
            }

            if (!continuo) {
                fechar();
                return;
            }

            mensagem("Lido: " + codigo + "  (" + estado.lidos + (estado.lidos === 1 ? " leitura)" : " leituras)"), "ok");

            /* mostra aqui o aviso que a própria tela deu (ex.: nome do produto ou "não encontrado") */
            if (opcoes.espelho) {

                setTimeout(function () {

                    var origem = document.getElementById(opcoes.espelho);

                    if (origem && origem.textContent.trim() && !estado.parado) {

                        mensagem(origem.textContent.trim(), origem.classList.contains("erro") ? "erro" : "ok");

                    }

                }, 120);

            }

        }

        /* ---- liga a câmera ---- */

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {

            erroNaTela("A câmera não está disponível aqui. Abra o Gestok pelo endereço seguro (https) em um navegador atualizado.");

            return;

        }

        navigator.mediaDevices.getUserMedia({
            audio: false,
            video: {
                facingMode: { ideal: "environment" },
                width: { ideal: 1280 },
                height: { ideal: 720 }
            }
        }).then(function (stream) {

            if (estado.parado) {
                stream.getTracks().forEach(function (t) { t.stop(); });
                return null;
            }

            estado.stream = stream;

            video.srcObject = stream;

            var faixa = stream.getVideoTracks()[0];

            /* lanterna só aparece se o aparelho tiver */
            try {

                var cap = faixa && faixa.getCapabilities ? faixa.getCapabilities() : null;

                if (cap && cap.torch) {

                    botaoLanterna.hidden = false;

                    botaoLanterna.addEventListener("click", function () {

                        estado.lanterna = !estado.lanterna;

                        faixa.applyConstraints({ advanced: [{ torch: estado.lanterna }] }).catch(function () {
                            estado.lanterna = false;
                        });

                    });

                }

            } catch (e) { }

            return video.play().catch(function () { });

        }).then(function () {

            if (estado.parado) {
                return null;
            }

            return criarLeitorNativo();

        }).then(function (nativo) {

            if (estado.parado) {
                return null;
            }

            if (nativo) {
                return nativo;
            }

            mensagem("Preparando o leitor...");

            return carregarZXing().then(criarLeitorZXing);

        }).then(function (ler) {

            if (!ler || estado.parado) {
                return;
            }

            mensagem(continuo ? "Aponte para os códigos, um por vez" : "Centralize o código dentro da moldura");

            function ciclo() {

                if (estado.parado) {
                    return;
                }

                var agendar = function () {
                    if (!estado.parado) {
                        estado.timer = setTimeout(ciclo, INTERVALO_MS);
                    }
                };

                if (video.readyState < 2) {
                    agendar();
                    return;
                }

                Promise.resolve()
                    .then(function () { return ler(video); })
                    .catch(function () { return null; })
                    .then(function (codigo) {

                        if (codigo && !estado.parado) {
                            tratar(codigo);
                        }

                        agendar();

                    });

            }

            ciclo();

        }).catch(function (erro) {

            if (estado.parado) {
                return;
            }

            var nome = erro && erro.name;

            if (nome === "NotAllowedError" || nome === "SecurityError") {
                erroNaTela("Permissão da câmera negada. Libere a câmera para o Gestok nas configurações do navegador e tente de novo.");
            } else if (nome === "NotFoundError" || nome === "OverconstrainedError") {
                erroNaTela("Nenhuma câmera foi encontrada neste aparelho.");
            } else if (nome === "NotReadableError") {
                erroNaTela("A câmera está em uso por outro aplicativo. Feche-o e tente de novo.");
            } else if (erro && erro.message === "zxing") {
                erroNaTela("Não foi possível carregar o leitor. Verifique a internet e tente de novo.");
            } else {
                erroNaTela("Não foi possível iniciar a câmera.");
            }

        });

    }


    /* ---------- botão automático nos campos com data-scan ---------- */

    function disparar(input, tipo) {
        input.dispatchEvent(new Event(tipo, { bubbles: true }));
    }

    function anexar(input) {

        if (!input || input.__gksAnexado) {
            return;
        }

        input.__gksAnexado = true;

        injetarCSS();

        var modo = input.getAttribute("data-scan") || "preencher";
        var continuo = input.hasAttribute("data-scan-continuo");
        var espelho = input.getAttribute("data-scan-espelho") || "";
        var seletorAncora = input.getAttribute("data-scan-ancora");

        var ancora = seletorAncora ? input.closest(seletorAncora) : null;

        if (!ancora) {

            ancora = document.createElement("div");

            ancora.className = "gks-wrap";

            input.parentNode.insertBefore(ancora, input);

            ancora.appendChild(input);

        }

        var botao = document.createElement("button");

        botao.type = "button";

        botao.className = "gks-btn";

        botao.title = "Ler com a câmera";

        botao.setAttribute("aria-label", "Ler código com a câmera");

        botao.innerHTML = ICONE_CAMERA;

        ancora.appendChild(botao);

        /* espaço para o botão não ficar por cima do texto */
        input.style.paddingRight = "56px";

        botao.addEventListener("click", function () {

            /* sem teclado na tela enquanto a câmera estiver aberta (a tela pode devolver o foco ao campo) */
            var modoAnterior = input.getAttribute("inputmode");

            input.setAttribute("inputmode", "none");

            abrir({
                continuo: continuo,
                espelho: espelho,
                aoLer: function (codigo) {

                    input.value = codigo;

                    if (modo === "enter") {

                        input.dispatchEvent(new KeyboardEvent("keydown", {
                            key: "Enter",
                            code: "Enter",
                            keyCode: 13,
                            which: 13,
                            bubbles: true,
                            cancelable: true
                        }));

                    } else {

                        disparar(input, "input");
                        disparar(input, "change");

                    }

                },
                aoFechar: function () {

                    if (modoAnterior === null) {
                        input.removeAttribute("inputmode");
                    } else {
                        input.setAttribute("inputmode", modoAnterior);
                    }

                }
            });

        });

    }

    function iniciar() {

        var campos = document.querySelectorAll("input[data-scan]");

        for (var i = 0; i < campos.length; i++) {
            anexar(campos[i]);
        }

    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", iniciar);
    } else {
        iniciar();
    }


    window.GestokScanner = {
        abrir: abrir,
        anexar: anexar,
        icone: ICONE_CAMERA,
        disponivel: function () {
            return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
        }
    };

})();
