/* =========================================================
   DESCANSO NA PRESENÇA DE DEUS
   MINISTÉRIO ATALAIA
   Arquivo: js/script.js
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {

    "use strict";

    /* =====================================================
       1. ELEMENTOS PRINCIPAIS
    ===================================================== */

    const audioAmbiente = document.getElementById("audio-ambiente");
    const audioPalavra = document.getElementById("audio-palavra");

    const nomeAmbiente = document.getElementById("nome-ambiente");
    const descricaoAmbiente = document.getElementById("descricao-ambiente");
    const iconeAmbiente = document.getElementById("icone-ambiente");

    const volumeAmbiente = document.getElementById("volume-ambiente");
    const volumePalavra = document.getElementById("volume-palavra");

    const tituloAudioAtual = document.getElementById("titulo-audio-atual");
    const referenciaAudioAtual = document.getElementById("referencia-audio-atual");

    const statusSequencia = document.getElementById("status-sequencia");
    const tempoRestante = document.getElementById("tempo-restante");

    const carrossel = document.getElementById("carrossel");
    const indicadores = document.getElementById("indicadores-carrossel");

    /* =====================================================
       2. CONFIGURAÇÕES
    ===================================================== */

    const CONFIG = {
        intervaloCarrossel: 8000,
        volumeInicialAmbiente: 0.45,
        volumeInicialPalavra: 1,
        transicaoAudio: true
    };

    let indiceSlide = 0;
    let intervaloSlides = null;

    let indiceAmbiente = 0;
    let indiceMensagem = -1;

    let sequencia = [];
    let sequenciaAtiva = false;
    let mensagemPausada = false;

    let intervaloTemporizador = null;
    let segundosRestantes = 0;

    /* =====================================================
       3. FUNÇÕES AUXILIARES
    ===================================================== */

    function atualizarStatus(texto) {
        if (statusSequencia) {
            statusSequencia.textContent = texto;
        }
    }

    function formatarTempo(segundos) {
        const minutos = Math.floor(segundos / 60);
        const restantes = segundos % 60;

        return (
            String(minutos).padStart(2, "0") +
            ":" +
            String(restantes).padStart(2, "0")
        );
    }

    function atualizarTempoRestante() {
        if (tempoRestante) {
            if (segundosRestantes > 0) {
                tempoRestante.textContent =
                    "Tempo restante: " + formatarTempo(segundosRestantes);
            } else {
                tempoRestante.textContent = "Temporizador desligado";
            }
        }
    }

    function obterAudioDaMensagem(mensagem) {
        return mensagem.dataset.audio || "";
    }

    function obterTituloDaMensagem(mensagem) {
        return mensagem.dataset.titulo ||
            mensagem.querySelector("h4")?.textContent.trim() ||
            "Mensagem bíblica";
    }

    function obterReferenciaDaMensagem(mensagem) {
        return mensagem.dataset.referencia ||
            mensagem.querySelector("p")?.textContent.trim() ||
            "";
    }

    function obterCategoria(mensagem) {
        return mensagem.closest(".accordion") ||
            mensagem.closest(".categoria");
    }

    function obterMensagensDaCategoria(categoria) {
        if (!categoria) return [];

        return Array.from(
            categoria.querySelectorAll(".mensagem[data-audio]")
        );
    }

    function todasAsMensagens() {
        return Array.from(
            document.querySelectorAll(".mensagem[data-audio]")
        );
    }

    function atualizarBotoesMensagem() {
        document.querySelectorAll(".reproduzir-mensagem").forEach(botao => {
            const mensagem = botao.closest(".mensagem");
            const tocando = mensagem?.classList.contains("tocando");

            botao.textContent = tocando ? "▶ Tocando" : "▶ Ouvir";
            botao.setAttribute("aria-pressed", tocando ? "true" : "false");
        });
    }

    function atualizarMensagemVisual(mensagemAtual) {
        document.querySelectorAll(".mensagem").forEach(mensagem => {
            mensagem.classList.remove("tocando");
        });

        if (mensagemAtual) {
            mensagemAtual.classList.add("tocando");
        }

        atualizarBotoesMensagem();
    }

    /* =====================================================
       4. CARROSSEL AUTOMÁTICO
    ===================================================== */

    if (carrossel) {

        const slides = Array.from(
            carrossel.querySelectorAll(".slide")
        );

        function mostrarSlide(indice) {
            if (!slides.length) return;

            indiceSlide =
                (indice + slides.length) % slides.length;

            slides.forEach((slide, i) => {
                const ativo = i === indiceSlide;

                slide.classList.toggle("ativo", ativo);
                slide.setAttribute("aria-hidden", String(!ativo));
            });

            if (indicadores) {
                const botoes = indicadores.querySelectorAll("button");

                botoes.forEach((botao, i) => {
                    const ativo = i === indiceSlide;

                    botao.classList.toggle("ativo", ativo);
                    botao.setAttribute("aria-current", ativo ? "true" : "false");
                });
            }
        }

        function criarIndicadores() {
            if (!indicadores) return;

            indicadores.innerHTML = "";

            slides.forEach((slide, indice) => {
                const botao = document.createElement("button");

                botao.type = "button";
                botao.setAttribute(
                    "aria-label",
                    "Mostrar imagem " + (indice + 1)
                );

                botao.addEventListener("click", () => {
                    mostrarSlide(indice);
                    reiniciarCarrossel();
                });

                indicadores.appendChild(botao);
            });
        }

        function reiniciarCarrossel() {
            clearInterval(intervaloSlides);

            intervaloSlides = setInterval(() => {
                mostrarSlide(indiceSlide + 1);
            }, CONFIG.intervaloCarrossel);
        }

        criarIndicadores();
        mostrarSlide(0);
        reiniciarCarrossel();
    }

    /* =====================================================
       5. PLAYER DE SOM AMBIENTE
    ===================================================== */

    const botoesAmbiente = Array.from(
        document.querySelectorAll(".opcao-ambiente")
    );

    const ambientes = botoesAmbiente.map(botao => ({
        arquivo: botao.dataset.audio || "",
        nome: botao.dataset.nome ||
            botao.textContent.trim(),
        descricao: botao.dataset.descricao || "",
        icone: botao.dataset.icone || "♫",
        botao: botao
    }));

    function selecionarAmbiente(indice, reproduzir = true) {

        if (!audioAmbiente || !ambientes.length) return;

        indiceAmbiente =
            (indice + ambientes.length) % ambientes.length;

        const ambiente = ambientes[indiceAmbiente];

        if (!ambiente.arquivo) {
            atualizarStatus(
                "Adicione o caminho do arquivo de áudio ambiente no HTML."
            );
            return;
        }

        ambientes.forEach(item => {
            item.botao.classList.remove("selecionado");
            item.botao.setAttribute("aria-pressed", "false");
        });

        ambiente.botao.classList.add("selecionado");
        ambiente.botao.setAttribute("aria-pressed", "true");

        if (nomeAmbiente) {
            nomeAmbiente.textContent = ambiente.nome;
        }

        if (descricaoAmbiente) {
            descricaoAmbiente.textContent = ambiente.descricao;
        }

        if (iconeAmbiente) {
            iconeAmbiente.textContent = ambiente.icone;
        }

        audioAmbiente.src = ambiente.arquivo;
        audioAmbiente.load();

        if (reproduzir) {
            audioAmbiente.play().then(() => {
                atualizarStatus("Som ambiente em reprodução.");
            }).catch(() => {
                atualizarStatus(
                    "Toque novamente no botão para iniciar o som ambiente."
                );
            });
        }
    }

    const botaoPlayAmbiente = document.getElementById("play-ambiente");

    if (botaoPlayAmbiente && audioAmbiente) {

        botaoPlayAmbiente.addEventListener("click", () => {

            if (!ambientes.length) return;

            if (!audioAmbiente.src) {
                selecionarAmbiente(indiceAmbiente);
                return;
            }

            if (audioAmbiente.paused) {
                audioAmbiente.play().catch(() => {
                    atualizarStatus("Não foi possível iniciar o som ambiente.");
                });
            } else {
                audioAmbiente.pause();
            }
        });

        audioAmbiente.addEventListener("play", () => {
            botaoPlayAmbiente.textContent = "⏸ Pausar";
        });

        audioAmbiente.addEventListener("pause", () => {
            botaoPlayAmbiente.textContent = "▶ Reproduzir";
        });
    }

    const botaoAmbienteAnterior =
        document.getElementById("ambiente-anterior");

    const botaoAmbienteProximo =
        document.getElementById("ambiente-proximo");

    if (botaoAmbienteAnterior) {
        botaoAmbienteAnterior.addEventListener("click", () => {
            selecionarAmbiente(indiceAmbiente - 1);
        });
    }

    if (botaoAmbienteProximo) {
        botaoAmbienteProximo.addEventListener("click", () => {
            selecionarAmbiente(indiceAmbiente + 1);
        });
    }

    botoesAmbiente.forEach((botao, indice) => {
        botao.addEventListener("click", () => {
            selecionarAmbiente(indice);
        });
    });

    if (volumeAmbiente && audioAmbiente) {
        audioAmbiente.volume = CONFIG.volumeInicialAmbiente;
        volumeAmbiente.value = CONFIG.volumeInicialAmbiente;

        volumeAmbiente.addEventListener("input", () => {
            audioAmbiente.volume = Number(volumeAmbiente.value);
        });
    }

    /* =====================================================
       6. PLAYER ÚNICO DAS MENSAGENS
    ===================================================== */

    if (audioPalavra) {
        audioPalavra.volume = CONFIG.volumeInicialPalavra;
    }

    if (volumePalavra && audioPalavra) {
        volumePalavra.value = CONFIG.volumeInicialPalavra;

        volumePalavra.addEventListener("input", () => {
            audioPalavra.volume = Number(volumePalavra.value);
        });
    }

    function abrirCategoria(mensagem) {

        const categoria = obterCategoria(mensagem);

        document.querySelectorAll(".accordion").forEach(item => {
            item.open = item === categoria;
        });

        if (categoria && categoria.tagName !== "DETAILS") {
            const accordion = categoria.querySelector(".accordion");

            if (accordion) {
                document.querySelectorAll(".accordion").forEach(item => {
                    item.open = item === accordion;
                });
            }
        }

        if (categoria && categoria.tagName === "DETAILS") {
            categoria.open = true;
        }
    }

    function atualizarInformacoes(mensagem) {

        const titulo = obterTituloDaMensagem(mensagem);
        const referencia = obterReferenciaDaMensagem(mensagem);

        if (tituloAudioAtual) {
            tituloAudioAtual.textContent = titulo;
        }

        if (referenciaAudioAtual) {
            referenciaAudioAtual.textContent = referencia;
        }

        atualizarMensagemVisual(mensagem);
        abrirCategoria(mensagem);

        // Atualiza os controles de mídia da tela bloqueada,
        // quando o navegador oferece suporte à Media Session.
        if ("mediaSession" in navigator) {
            try {
                navigator.mediaSession.metadata = new MediaMetadata({
                    title: titulo,
                    artist: "Ministério Atalaia",
                    album: "Descanso na Presença de Deus"
                });
            } catch (erro) {
                console.info("Media Session indisponível.", erro);
            }
        }
    }

    function reproduzirMensagem(mensagem) {

        if (!audioPalavra || !mensagem) return;

        const arquivo = obterAudioDaMensagem(mensagem);

        if (!arquivo) {
            atualizarStatus("Esta mensagem ainda não possui áudio cadastrado.");
            return;
        }

        atualizarInformacoes(mensagem);

        audioPalavra.pause();
        audioPalavra.src = arquivo;
        audioPalavra.load();

        audioPalavra.play().then(() => {
            mensagemPausada = false;
            atualizarStatus("Reproduzindo: " + obterTituloDaMensagem(mensagem));
        }).catch(() => {
            atualizarStatus(
                "Não foi possível iniciar o áudio. Verifique o arquivo e tente novamente."
            );
        });
    }

    /* =====================================================
       7. ORGANIZAÇÃO DA SEQUÊNCIA
    ===================================================== */

    function iniciarSequencia(lista, indiceInicial = 0) {

        sequencia = lista.filter(mensagem => obterAudioDaMensagem(mensagem));

        if (!sequencia.length) {
            atualizarStatus("Nenhum áudio cadastrado nesta sequência.");
            return;
        }

        sequenciaAtiva = true;
        indiceMensagem = Math.max(
            0,
            Math.min(indiceInicial, sequencia.length - 1)
        );

        reproduzirMensagem(sequencia[indiceMensagem]);
    }

    function proximaMensagem() {

        if (!sequenciaAtiva || !sequencia.length) return;

        if (indiceMensagem < sequencia.length - 1) {
            indiceMensagem++;
            reproduzirMensagem(sequencia[indiceMensagem]);
        } else {
            sequenciaAtiva = false;
            indiceMensagem = -1;
            atualizarMensagemVisual(null);
            atualizarStatus("Você chegou ao final das mensagens.");
        }
    }

    function mensagemAnterior() {

        if (!sequencia.length) return;

        if (indiceMensagem > 0) {
            indiceMensagem--;
            reproduzirMensagem(sequencia[indiceMensagem]);
        } else {
            atualizarStatus("Esta é a primeira mensagem da sequência.");
        }
    }

    /* =====================================================
       8. BOTÕES DE CADA MENSAGEM
    ===================================================== */

    document.querySelectorAll(".reproduzir-mensagem").forEach(botao => {

        botao.addEventListener("click", () => {

            const mensagem = botao.closest(".mensagem");

            if (!mensagem) return;

            // Ao escolher manualmente uma mensagem,
            // a sequência passa a seguir a ordem da categoria.
            const categoria = obterCategoria(mensagem);

            const listaCategoria = obterMensagensDaCategoria(categoria);

            iniciarSequencia(
                listaCategoria,
                listaCategoria.indexOf(mensagem)
            );
        });
    });

    /* =====================================================
       9. INICIAR TODAS AS MENSAGENS
    ===================================================== */

    const botaoIniciarTodas =
        document.getElementById("iniciar-todas");

    if (botaoIniciarTodas) {
        botaoIniciarTodas.addEventListener("click", () => {
            iniciarSequencia(todasAsMensagens());
        });
    }

    /* =====================================================
       10. INICIAR UMA CATEGORIA ESPECÍFICA
    ===================================================== */

    document.querySelectorAll(
        ".iniciar-categoria, [data-iniciar-categoria]"
    ).forEach(botao => {

        botao.addEventListener("click", () => {

            const categoria =
                botao.closest(".accordion") ||
                botao.closest(".categoria");

            const mensagens = obterMensagensDaCategoria(categoria);

            iniciarSequencia(mensagens);
        });
    });

    /* =====================================================
       11. AVANÇAR E VOLTAR
    ===================================================== */

    const botaoProxima =
        document.getElementById("mensagem-proxima");

    const botaoAnterior =
        document.getElementById("mensagem-anterior");

    if (botaoProxima) {
        botaoProxima.addEventListener("click", proximaMensagem);
    }

    if (botaoAnterior) {
        botaoAnterior.addEventListener("click", mensagemAnterior);
    }

    /* =====================================================
       12. PAUSAR E CONTINUAR
    ===================================================== */

    const botaoPausar =
        document.getElementById("pausar-sequencia");

    if (botaoPausar && audioPalavra) {

        botaoPausar.addEventListener("click", () => {

            if (audioPalavra.paused) {

                if (audioPalavra.src) {
                    audioPalavra.play().then(() => {
                        mensagemPausada = false;
                    }).catch(() => {
                        atualizarStatus("Não foi possível continuar o áudio.");
                    });
                }

            } else {
                audioPalavra.pause();
                mensagemPausada = true;
                atualizarStatus("Mensagem pausada. O som ambiente continua.");
            }
        });

        audioPalavra.addEventListener("play", () => {
            botaoPausar.textContent = "⏸ Pausar";
        });

        audioPalavra.addEventListener("pause", () => {
            botaoPausar.textContent = "▶ Continuar";
        });
    }

    /* =====================================================
       13. PARAR A SEQUÊNCIA
    ===================================================== */

    const botaoParar =
        document.getElementById("parar-sequencia");

    if (botaoParar && audioPalavra) {

        botaoParar.addEventListener("click", () => {

            audioPalavra.pause();
            audioPalavra.currentTime = 0;

            sequenciaAtiva = false;
            mensagemPausada = false;
            indiceMensagem = -1;

            atualizarMensagemVisual(null);
            atualizarStatus("Reprodução das mensagens encerrada.");
        });
    }

    /* =====================================================
       14. QUANDO UMA MENSAGEM TERMINAR
    ===================================================== */

    if (audioPalavra) {

        audioPalavra.addEventListener("ended", () => {

            if (sequenciaAtiva) {
                proximaMensagem();
            } else {
                atualizarStatus("Mensagem concluída.");
                atualizarMensagemVisual(null);
            }
        });

        audioPalavra.addEventListener("error", () => {
            atualizarStatus(
                "Erro ao carregar a narração. Verifique o caminho do arquivo de áudio."
            );
        });
    }

    /* =====================================================
       15. TEMPORIZADOR
    ===================================================== */

    function desligarTemporizador() {

        clearInterval(intervaloTemporizador);

        intervaloTemporizador = null;
        segundosRestantes = 0;

        atualizarTempoRestante();
    }

    function iniciarTemporizador(minutos) {

        desligarTemporizador();

        // Zero significa sem limite de tempo.
        if (minutos === 0) {
            atualizarStatus("Temporizador sem limite de tempo.");
            return;
        }

        segundosRestantes = minutos * 60;
        atualizarTempoRestante();

        intervaloTemporizador = setInterval(() => {

            segundosRestantes--;

            atualizarTempoRestante();

            if (segundosRestantes <= 0) {

                desligarTemporizador();

                // Ao terminar, desliga narração e ambiente.
                if (audioPalavra) {
                    audioPalavra.pause();
                    audioPalavra.currentTime = 0;
                }

                if (audioAmbiente) {
                    audioAmbiente.pause();
                    audioAmbiente.currentTime = 0;
                }

                sequenciaAtiva = false;
                indiceMensagem = -1;

                atualizarMensagemVisual(null);

                atualizarStatus(
                    "O tempo terminou. Os áudios foram desligados."
                );
            }

        }, 1000);

        atualizarStatus("Temporizador de " + minutos + " minutos iniciado.");
    }

    document.querySelectorAll(
        ".opcoes-temporizador button"
    ).forEach(botao => {

        botao.addEventListener("click", () => {

            const valor =
                botao.dataset.minutos ??
                botao.dataset.tempo ??
                botao.textContent.match(/\d+/)?.[0];

            const minutos = Number(valor);

            if (!Number.isFinite(minutos)) return;

            document.querySelectorAll(
                ".opcoes-temporizador button"
            ).forEach(item => {
                item.classList.remove("selecionado");
            });

            botao.classList.add("selecionado");

            iniciarTemporizador(minutos);
        });
    });

    /* =====================================================
       16. CONTROLES DE MÍDIA DA TELA BLOQUEADA
    ===================================================== */

    if ("mediaSession" in navigator) {

        try {

            navigator.mediaSession.setActionHandler("play", () => {
                audioPalavra?.play();
            });

            navigator.mediaSession.setActionHandler("pause", () => {
                audioPalavra?.pause();
            });

            navigator.mediaSession.setActionHandler("nexttrack", () => {
                proximaMensagem();
            });

            navigator.mediaSession.setActionHandler("previoustrack", () => {
                mensagemAnterior();
            });

        } catch (erro) {
            console.info("Alguns controles de mídia não são suportados.", erro);
        }
    }

    /* =====================================================
       17. INICIALIZAÇÃO
    ===================================================== */

    if (audioAmbiente) {
        audioAmbiente.volume = CONFIG.volumeInicialAmbiente;
    }

    if (audioPalavra) {
        audioPalavra.volume = CONFIG.volumeInicialPalavra;
    }

    atualizarTempoRestante();
    atualizarStatus("Escolha uma mensagem ou inicie a sequência.");

    console.log(
        "Descanso na Presença de Deus — Ministério Atalaia iniciado."
    );

});