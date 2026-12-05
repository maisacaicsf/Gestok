/* =========================================
   GESTOK
   SIDEBAR UNIVERSAL
   CAMINHOS AUTOMÁTICOS
========================================= */

(function () {

    "use strict";


    /* =====================================
       DESCOBRIR CAMINHO DA RAIZ
    ===================================== */

    function obterPrefixoGestok() {

        const caminho =
            window.location.pathname
                .replace(/\\/g, "/");


        const partes =
            caminho.split("/");


        /* Ignora barras no final (ex.: /validade/) */
        while (partes.length > 0 && partes[partes.length - 1] === "") {
            partes.pop();
        }

        /*
         * Remove o nome do arquivo
         */

        if (
            partes.length > 0 &&
            partes[partes.length - 1]
                .includes(".")
        ) {

            partes.pop();

        }


        /*
         * Descobre quantas pastas existem
         * depois da raiz do projeto.
         *
         * Exemplos:
         *
         * /ESTOQUE/entrada/
         * → ../
         *
         * /ESTOQUE/produtos/
         * → ../
         *
         * /ESTOQUE/produtos/consulta/
         * → ../../
         */


        let profundidade = 0;


        /*
         * Procuramos as pastas conhecidas
         * do Gestok.
         */

        const pastasGestok = [

            "sistema",
            "entrada",
            "saida",
            "produtos",
            "movimentacoes",
            "relatorios",
            "solicitacoes",
            "perfil",
            "suporte",
            "redes_sociais",
            "operadores",
            "login",
            "cadastro",
            "planos",
            "validade",
            "fornecedores",
            "vendas",
            "pagamento"

        ];


        let indiceGestok = -1;


        for (
            let i = partes.length - 1;
            i >= 0;
            i--
        ) {

            if (
                pastasGestok.includes(
                    partes[i].toLowerCase()
                )
            ) {

                indiceGestok = i;

                break;

            }

        }


        /*
         * Se encontrou uma pasta do Gestok,
         * tudo que vier depois dela indica
         * a profundidade.
         */

        if (indiceGestok !== -1) {

            profundidade =
                partes.length -
                indiceGestok;

        }


        /*
         * Para páginas dentro da pasta
         * produtos/consulta:
         *
         * /ESTOQUE/produtos/consulta/
         *
         * precisamos subir duas vezes.
         */

        let prefixo = "";


        for (
            let i = 0;
            i < profundidade;
            i++
        ) {

            prefixo += "../";

        }


        return prefixo;

    }


    /* =====================================
       GERAR URL
    ===================================== */

    function urlGestok(caminho) {

        const prefixo =
            obterPrefixoGestok();

        return prefixo + caminho;

    }


    /* =====================================
       HTML DA SIDEBAR
    ===================================== */

    function criarHTMLSidebar() {

        return `

            <div
                id="sidebarOverlay"
                class="sidebar-overlay"
            ></div>


            <aside
                id="gestokSidebar"
                class="gestok-sidebar"
            >


                <!-- =========================
                     TOPO
                ========================== -->

                <div class="sidebar-top">

                    <div class="gestok-brand">

                        <div class="brand-icon">
                            G
                        </div>

                        <div class="brand-text">

                            <strong>
                                Gestok
                            </strong>

                            <small>
                                Gestão de estoque
                            </small>

                        </div>

                    </div>


                    <button
                        type="button"
                        id="sidebarClose"
                        class="sidebar-close"
                        aria-label="Fechar menu"
                    >
                        ×
                    </button>

                </div>


                <!-- =========================
                     NAVEGAÇÃO
                ========================== -->

                <nav class="sidebar-navigation">


                    <!-- PRINCIPAL -->

                    <div class="sidebar-section-title">
                        PRINCIPAL
                    </div>


                    <a
                        href="${urlGestok("sistema/index.html")}"
                        class="sidebar-nav-item"
                        data-page="dashboard"
                    >

                        <span class="sidebar-nav-icon">
                            ⌂
                        </span>

                        <span>
                            Dashboard
                        </span>

                    </a>


                    <!-- ESTOQUE -->

                    <div class="sidebar-section-title">
                        ESTOQUE
                    </div>


                    <a
                        href="${urlGestok("produtos/consulta/index.html")}"
                        class="sidebar-nav-item"
                        data-page="produtos"
                    >

                        <span class="sidebar-nav-icon">
                            ▣
                        </span>

                        <span>
                            Produtos
                        </span>

                    </a>


                    <!-- CRIAR PRODUTO -->

                    <a
                        href="${urlGestok("produtos/index.html#novo")}"
                        class="sidebar-nav-item sidebar-create-product"
                        data-page="produtos-novo"
                    >

                        <span class="sidebar-create-icon">
                            ＋
                        </span>

                        <span class="sidebar-create-text">

                            <strong>
                                Criar produto
                            </strong>

                            <small>
                                Novo item no estoque
                            </small>

                        </span>

                    </a>


                    <!-- ENTRADA -->

                    <a href="${urlGestok("vendas/index.html#pdv")}" class="sidebar-nav-item" data-page="pdv">
                        <span class="sidebar-nav-icon">▰</span><span>Pdv Não Fiscal</span>
                    </a>

                    <a href="${urlGestok("vendas/index.html#historico")}" class="sidebar-nav-item" data-page="historico-vendas">
                        <span class="sidebar-nav-icon">▥</span><span>Histórico de Vendas</span>
                    </a>


                    <a
                        href="${urlGestok("entrada/index.html")}"
                        class="sidebar-nav-item"
                        data-page="entrada"
                    >

                        <span class="sidebar-nav-icon">
                            ↓
                        </span>

                        <span>
                            Entrada
                        </span>

                    </a>


                    <!-- SAÍDA -->

                    <a
                        href="${urlGestok("saida/index.html")}"
                        class="sidebar-nav-item"
                        data-page="saida"
                    >

                        <span class="sidebar-nav-icon">
                            ↑
                        </span>

                        <span>
                            Saída
                        </span>

                    </a>


                    <!-- GESTÃO -->

                    <div class="sidebar-section-title">
                        GESTÃO
                    </div>


                    <a
                        href="${urlGestok("movimentacoes/index.html")}"
                        class="sidebar-nav-item"
                        data-page="movimentacoes"
                    >

                        <span class="sidebar-nav-icon">
                            ↕
                        </span>

                        <span>
                            Movimentações
                        </span>

                    </a>


                    <a
                        href="${urlGestok("relatorios/index.html")}"
                        class="sidebar-nav-item"
                        data-page="relatorios"
                    >

                        <span class="sidebar-nav-icon">
                            ▤
                        </span>

                        <span>
                            Relatórios
                        </span>

                    </a>


                    <a
                        href="${urlGestok("solicitacoes/index.html")}"
                        class="sidebar-nav-item"
                        data-page="solicitacoes"
                    >

                        <span class="sidebar-nav-icon">
                            ✓
                        </span>

                        <span>
                            Solicitações
                        </span>

                    </a>


                    <a
                        href="${urlGestok("fornecedores/index.html")}"
                        class="sidebar-nav-item"
                        data-page="fornecedores"
                    >

                        <span class="sidebar-nav-icon">
                            ⛟
                        </span>

                        <span>
                            Fornecedores
                        </span>

                    </a>


                    <a
                        href="${urlGestok("validade/index.html")}"
                        class="sidebar-nav-item"
                        data-page="validade"
                    >

                        <span class="sidebar-nav-icon">
                            ⧖
                        </span>

                        <span>
                            Validade
                        </span>

                    </a>


                    <!-- EQUIPE -->

                    <div class="sidebar-section-title">
                        EQUIPE
                    </div>


                    <a
                        href="${urlGestok("operadores/index.html")}"
                        class="sidebar-nav-item"
                        data-page="operadores"
                    >

                        <span class="sidebar-nav-icon">
                            ♙
                        </span>

                        <span>
                            Operadores
                        </span>

                    </a>


                    <!-- AJUDA -->

                    <div class="sidebar-section-title">
                        AJUDA
                    </div>


                    <a
                        href="${urlGestok("perfil/index.html")}"
                        class="sidebar-nav-item"
                        data-page="perfil"
                    >

                        <span class="sidebar-nav-icon">
                            ●
                        </span>

                        <span>
                            Perfil
                        </span>

                    </a>


                    <a
                        href="${urlGestok("suporte/index.html")}"
                        class="sidebar-nav-item"
                        data-page="suporte"
                    >

                        <span class="sidebar-nav-icon">
                            ?
                        </span>

                        <span>
                            Suporte
                        </span>

                    </a>
                    <a
                    href="${urlGestok("redes_sociais/index.html")}"
                    class="sidebar-nav-item"
                    data-page="redes_sociais"
                >
                    <span class="sidebar-nav-icon">
                        ◎
                    </span>

                    <span>
                        Redes Sociais
                    </span>
                </a>


                </nav>


                <!-- =========================
                     RODAPÉ
                ========================== -->

                <div class="sidebar-bottom">

                    <div class="system-status">

                        <span class="status-dot"></span>

                        <div>

                            <strong>
                                Sistema ativo
                            </strong>

                            <small>
                                Todos os serviços funcionando
                            </small>

                        </div>

                    </div>

                </div>


            </aside>

        `;

    }


    /* =====================================
       CRIAR SIDEBAR
    ===================================== */

    function criarSidebar() {

        const container =
            document.getElementById(
                "gestok-sidebar-container"
            );


        if (!container) {

            console.error(
                "Gestok: container da sidebar não encontrado."
            );

            return;

        }


        container.innerHTML =
            criarHTMLSidebar();


        configurarMenu();

        criarBarraInferior();

    }


    /* =====================================
       CONFIGURAR MENU
    ===================================== */

    function configurarMenu() {

        const menuButton =
            document.getElementById(
                "menuButton"
            );

        const sidebar =
            document.getElementById(
                "gestokSidebar"
            );

        const overlay =
            document.getElementById(
                "sidebarOverlay"
            );

        const closeButton =
            document.getElementById(
                "sidebarClose"
            );


        if (
            !menuButton ||
            !sidebar
        ) {

            console.error(
                "Gestok: elementos da sidebar não encontrados."
            );

            return;

        }


        /* =================================
           ABRIR
        ================================= */

        menuButton.addEventListener(
            "click",
            function (event) {

                event.preventDefault();

                event.stopPropagation();


                sidebar.classList.add(
                    "active"
                );


                if (overlay) {

                    overlay.classList.add(
                        "active"
                    );

                }


                document.body.style.overflow =
                    "hidden";

                rolarParaItemAtivo();

            }
        );


        /* =================================
           FECHAR
        ================================= */

        function fecharMenu() {

            sidebar.classList.remove(
                "active"
            );


            if (overlay) {

                overlay.classList.remove(
                    "active"
                );

            }


            document.body.style.overflow =
                "";

        }


        if (closeButton) {

            closeButton.addEventListener(
                "click",
                fecharMenu
            );

        }


        if (overlay) {

            overlay.addEventListener(
                "click",
                fecharMenu
            );

        }


        /* =================================
           FECHAR AO NAVEGAR
        ================================= */

        sidebar.querySelectorAll(".sidebar-nav-item").forEach(function (item) {

            item.addEventListener("click", function () {
                fecharMenu();
            });

        });


        /* =================================
           ESC
        ================================= */

        document.addEventListener(
            "keydown",
            function (event) {

                if (
                    event.key === "Escape"
                ) {

                    fecharMenu();

                }

            }
        );


        /* =================================
           MARCAR PÁGINA
        ================================= */

        marcarPaginaAtual();

        rolarParaItemAtivo();

    }


    /* =====================================
       ROLAR O MENU ATÉ O ITEM SELECIONADO
       (ex.: estando em Redes Sociais, o menu
       abre já mostrando Redes Sociais)
    ===================================== */

    function rolarParaItemAtivo() {

        const ativo =
            document.querySelector(
                "#gestokSidebar .sidebar-nav-item.active"
            );

        if (!ativo) {
            return;
        }

        /* Pequeno atraso para o menu já estar visível */
        requestAnimationFrame(function () {

            ativo.scrollIntoView({
                block: "center",
                inline: "nearest"
            });

        });

    }


    /* =====================================
       PÁGINA ATUAL
    ===================================== */

    function marcarPaginaAtual() {

        const caminho =
            window.location.pathname
                .toLowerCase();


        const itens =
            document.querySelectorAll(
                ".sidebar-nav-item"
            );


        itens.forEach(function (item) {

            const pagina =
                item.dataset.page;


            item.classList.remove(
                "active"
            );


            if (
                pagina === "dashboard" &&
                caminho.includes("/sistema/")
            ) {

                item.classList.add(
                    "active"
                );

            }


            if (
                pagina === "entrada" &&
                caminho.includes("/entrada/")
            ) {

                item.classList.add(
                    "active"
                );

            }

            if (
                pagina === "validade" &&
                caminho.includes("/validade/")
            ) {
                item.classList.add(
                    "active"
                );
            }

            if (
                pagina === "fornecedores" &&
                caminho.includes("/fornecedores/")
            ) {
                item.classList.add(
                    "active"
                );
            }

            if (caminho.includes("/vendas/")) {
                const historico = window.location.hash === "#historico";
                if ((pagina === "historico-vendas" && historico) || (pagina === "pdv" && !historico)) {
                    item.classList.add("active");
                }
            }


            if (
                pagina === "saida" &&
                caminho.includes("/saida/")
            ) {

                item.classList.add(
                    "active"
                );

            }


            if (
                pagina === "produtos" &&
                caminho.includes("/produtos/consulta/")
            ) {

                item.classList.add(
                    "active"
                );

            }


            if (
                pagina === "movimentacoes" &&
                caminho.includes("/movimentacoes/")
            ) {

                item.classList.add(
                    "active"
                );

            }


            if (
                pagina === "relatorios" &&
                caminho.includes("/relatorios/")
            ) {

                item.classList.add(
                    "active"
                );

            }


            if (
                pagina === "solicitacoes" &&
                caminho.includes("/solicitacoes/")
            ) {

                item.classList.add(
                    "active"
                );

            }


            if (
                pagina === "operadores" &&
                caminho.includes("/operadores/")
            ) {

                item.classList.add(
                    "active"
                );

            }


            if (
                pagina === "perfil" &&
                caminho.includes("/perfil/")
            ) {

                item.classList.add(
                    "active"
                );

            }


            if (
                pagina === "suporte" &&
                caminho.includes("/suporte/")
            ) {

                item.classList.add(
                    "active"
                );

            }
            if (
                pagina === "redes_sociais" &&
                caminho.includes("/redes_sociais/")
            ) {

                item.classList.add(
                    "active"
                );
            }
        });

    }


    /* Atualiza a opção selecionada ao alternar entre #pdv e #historico
       sem recarregar a página. */
    window.addEventListener("hashchange", marcarPaginaAtual);


    /* =====================================
       BARRA INFERIOR (celular) - estilo app
       Início | Produtos | Vendas | Estoque | Menu
       Só aparece em telas estreitas (CSS) e
       acompanha a opção marcada no menu lateral.
    ===================================== */

    function criarBarraInferior() {

        if (document.getElementById("gkAbas")) {
            return;
        }

        function svg(caminhos) {
            return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
                'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + caminhos + '</svg>';
        }

        const icones = {
            inicio: svg('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>'),
            produtos: svg('<path d="M21 8 12 3 3 8v8l9 5 9-5V8z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v8"/>'),
            vendas: svg('<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.8L21 7H6"/>'),
            estoque: svg('<path d="M7 4v14"/><path d="m3 14 4 4 4-4"/><path d="M17 20V6"/><path d="m13 10 4-4 4 4"/>'),
            menu: svg('<path d="M4 6h16M4 12h16M4 18h16"/>'),
            entrada: svg('<path d="M12 4v12"/><path d="m6 11 6 6 6-6"/><path d="M5 20h14"/>'),
            saida: svg('<path d="M12 20V8"/><path d="m6 13 6-6 6 6"/><path d="M5 4h14"/>'),
            movimentacoes: svg('<path d="M4 8h14"/><path d="m14 4 4 4-4 4"/><path d="M20 16H6"/><path d="m10 12-4 4 4 4"/>'),
            validade: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')
        };

        /* qual aba acende para cada opção do menu lateral */
        const paginaParaAba = {
            "dashboard": "inicio",
            "produtos": "produtos",
            "produtos-novo": "produtos",
            "pdv": "vendas",
            "historico-vendas": "vendas",
            "entrada": "estoque",
            "saida": "estoque",
            "movimentacoes": "estoque",
            "validade": "estoque"
        };

        const links = [
            { id: "inicio", rotulo: "Início", href: urlGestok("sistema/index.html") },
            { id: "produtos", rotulo: "Produtos", href: urlGestok("produtos/consulta/index.html") },
            { id: "vendas", rotulo: "Vendas", href: urlGestok("vendas/index.html#pdv") }
        ];

        const folha = [
            { id: "entrada", rotulo: "Entrada", href: urlGestok("entrada/index.html") },
            { id: "saida", rotulo: "Saída", href: urlGestok("saida/index.html") },
            { id: "movimentacoes", rotulo: "Movimentações", href: urlGestok("movimentacoes/index.html") },
            { id: "validade", rotulo: "Validade", href: urlGestok("validade/index.html") }
        ];

        function abaLink(a) {
            return '<a class="gk-aba" data-aba="' + a.id + '" href="' + a.href + '">' +
                icones[a.id] + '<span>' + a.rotulo + '</span></a>';
        }

        const nav = document.createElement("nav");

        nav.className = "gk-abas";
        nav.id = "gkAbas";
        nav.setAttribute("aria-label", "Navegação principal");

        nav.innerHTML =
            abaLink(links[0]) + abaLink(links[1]) + abaLink(links[2]) +
            '<button type="button" class="gk-aba" data-aba="estoque" aria-haspopup="true" aria-expanded="false">' +
                icones.estoque + '<span>Estoque</span></button>' +
            '<button type="button" class="gk-aba" data-aba="menu">' +
                icones.menu + '<span>Menu</span></button>';

        const fundo = document.createElement("div");

        fundo.className = "gk-abas-fundo";
        fundo.id = "gkAbasFundo";
        fundo.hidden = true;

        const painel = document.createElement("div");

        painel.className = "gk-folha";
        painel.id = "gkFolha";
        painel.hidden = true;
        painel.setAttribute("role", "menu");
        painel.setAttribute("aria-label", "Estoque");

        painel.innerHTML = folha.map(function (a) {
            return '<a role="menuitem" data-aba="' + a.id + '" href="' + a.href + '">' + icones[a.id] + '<span>' + a.rotulo + '</span></a>';
        }).join("");

        document.body.appendChild(fundo);
        document.body.appendChild(painel);
        document.body.appendChild(nav);

        document.body.classList.add("gk-abas-on");

        const botaoEstoque = nav.querySelector('button[data-aba="estoque"]');
        const botaoMenu = nav.querySelector('button[data-aba="menu"]');

        function fecharFolha() {
            painel.hidden = true;
            fundo.hidden = true;
            botaoEstoque.setAttribute("aria-expanded", "false");
        }

        function alternarFolha() {

            const abrir = painel.hidden;

            painel.hidden = !abrir;
            fundo.hidden = !abrir;
            botaoEstoque.setAttribute("aria-expanded", abrir ? "true" : "false");

        }

        botaoEstoque.addEventListener("click", alternarFolha);
        fundo.addEventListener("click", fecharFolha);

        painel.addEventListener("click", function (e) {
            if (e.target.closest("a")) { fecharFolha(); }
        });

        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape") { fecharFolha(); }
        });

        /* "Menu" abre o menu lateral completo (o mesmo do botão ☰ do topo) */
        botaoMenu.addEventListener("click", function () {

            fecharFolha();

            const botaoTopo = document.getElementById("menuButton");

            if (botaoTopo) {
                botaoTopo.click();
                return;
            }

            const lateral = document.getElementById("gestokSidebar");
            const veu = document.getElementById("sidebarOverlay");

            if (lateral) { lateral.classList.add("active"); }
            if (veu) { veu.classList.add("active"); }

            document.body.style.overflow = "hidden";

        });

        /* acende a aba da página atual, usando o que o menu lateral já marcou */
        function atualizarAbas() {

            const marcado = document.querySelector("#gestokSidebar .sidebar-nav-item.active");

            const aba = marcado ? (paginaParaAba[marcado.dataset.page] || "") : "";

            nav.querySelectorAll(".gk-aba").forEach(function (el) {

                const ativa = el.dataset.aba === aba;

                el.classList.toggle("ativa", ativa);

                if (el.tagName === "A") {
                    if (ativa) { el.setAttribute("aria-current", "page"); }
                    else { el.removeAttribute("aria-current"); }
                }

            });

            painel.querySelectorAll("a").forEach(function (el) {
                el.classList.toggle("ativa", marcado && el.dataset.aba === marcado.dataset.page);
            });

        }

        atualizarAbas();

        window.addEventListener("hashchange", function () {
            fecharFolha();
            setTimeout(atualizarAbas, 0);
        });

        /* teclado aberto no Android: esconde a barra para não sobrar espaço em cima dele */
        if (window.visualViewport) {

            let alturaMax = window.visualViewport.height;
            let larguraAnterior = window.innerWidth;

            window.visualViewport.addEventListener("resize", function () {

                if (window.innerWidth !== larguraAnterior) {
                    larguraAnterior = window.innerWidth;
                    alturaMax = window.visualViewport.height;
                }

                alturaMax = Math.max(alturaMax, window.visualViewport.height);

                document.body.classList.toggle("gk-abas-oculta", window.visualViewport.height < alturaMax * 0.75);

            });

        }

    }

    /* =====================================
       INICIAR
    ===================================== */

    if (
        document.readyState === "loading"
    ) {

        document.addEventListener(
            "DOMContentLoaded",
            criarSidebar
        );

    } else {

        criarSidebar();

    }

})();