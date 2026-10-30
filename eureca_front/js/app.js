// Controller principal da aplicação
const app = {
  // Estado da aplicação
  userCoords: null,
  hospitais: [],
  chartInstance: null,

  /**
   * Inicialização do Sistema
   */
  init() {
    // Clona os dados mockados para o estado local
    this.hospitais = [...HOSPITAIS_DATA];

    // Tenta carregar geolocalização ao iniciar
    this.getLocation();

    // Inicia a escuta do WebSocket para os dados do ESP32/Maquete
    this.conectarWebSocket();

    // Primeiras renderizações
    this.renderHospitais();
  },

  /**
   * Obtém a geolocalização do usuário via GPS do Navegador
   */
  getLocation() {
    const btnText = document.getElementById("btn-gps-text");
    const locationStatus = document.getElementById("location-status");
    const locationBanner = document.getElementById("location-banner");

    if (!navigator.geolocation) {
      alert("Geolocalização não é suportada pelo seu navegador.");
      return;
    }

    btnText.innerText = "Buscando GPS...";

    navigator.geolocation.getCurrentPosition(
      (position) => {
        this.userCoords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };

        btnText.innerText = "Localização Ativa";
        locationStatus.innerText = `📍 GPS Detectado (${this.userCoords.lat.toFixed(2)}, ${this.userCoords.lng.toFixed(2)})`;
        locationBanner.classList.remove("hidden");

        // Calcula a distância para todos os hospitais
        this.recalcularDistancias();

        // Limpa seletores de cidade e reordena por proximidade
        document.getElementById("select-uf").value = "";
        document.getElementById("select-cidade").value = "";
        document.getElementById("select-cidade").disabled = true;
        document.getElementById("select-sort").value = "distancia";

        this.renderHospitais();
      },
      (error) => {
        console.warn("GPS não autorizado ou indisponível:", error.message);
        btnText.innerText = "Minha Localização";
        locationStatus.innerText =
          "⚠️ Não foi possível obter o GPS. Selecione o estado e cidade.";
        locationBanner.classList.remove("hidden");
      },
    );
  },

  /**
   * Recalcula a distância dos hospitais em relação às coordenadas do usuário
   */
  recalcularDistancias() {
    if (!this.userCoords) return;

    this.hospitais.forEach((h) => {
      h.distanciaKm = utils.calcularDistanciaKm(
        this.userCoords.lat,
        this.userCoords.lng,
        h.lat,
        h.lng,
      );
    });
  },

  /**
   * Evento ao alterar o Select de Estado (UF)
   */
  onUfChange() {
    const uf = document.getElementById("select-uf").value;
    const selectCidade = document.getElementById("select-cidade");

    selectCidade.innerHTML = '<option value="">Selecione a Cidade</option>';

    if (uf && CIDADES_POR_UF[uf]) {
      selectCidade.disabled = false;
      CIDADES_POR_UF[uf].forEach((cidade) => {
        const option = document.createElement("option");
        option.value = cidade;
        option.innerText = cidade;
        selectCidade.appendChild(option);
      });
    } else {
      selectCidade.disabled = true;
    }

    this.renderHospitais();
  },

  /**
   * Evento ao alterar o Select de Cidade
   */
  onCidadeChange() {
    this.renderHospitais();
  },

  /**
   * Reseta todos os filtros para o estado inicial
   */
  resetFilters() {
    document.getElementById("select-uf").value = "";
    document.getElementById("select-cidade").value = "";
    document.getElementById("select-cidade").disabled = true;
    document.getElementById("select-tipo").value = "todos";
    document.getElementById("location-banner").classList.add("hidden");
    document.getElementById("btn-gps-text").innerText = "Minha Localização";
    this.userCoords = null;

    this.renderHospitais();
  },

  /**
   * Aplica Filtros e Ordenação na Lista de Hospitais
   */
  getHospitaisFiltrados() {
    const uf = document.getElementById("select-uf").value;
    const cidade = document.getElementById("select-cidade").value;
    const tipo = document.getElementById("select-tipo").value;
    const sort = document.getElementById("select-sort").value;

    return this.hospitais
      .filter((h) => {
        if (uf && h.uf !== uf) return false;
        if (cidade && h.cidade !== cidade) return false;
        if (tipo !== "todos" && h.tipo !== tipo) return false;
        return true;
      })
      .sort((a, b) => {
        if (sort === "espera") return a.tempoEsperaMin - b.tempoEsperaMin;
        if (sort === "fila") return a.pessoasAguardando - b.pessoasAguardando;
        if (sort === "distancia") {
          return (a.distanciaKm || 999) - (b.distanciaKm || 999);
        }
        return 0;
      });
  },

  /**
   * Renderiza os Cards dos Hospitais no Grid HTML
   */
  renderHospitais() {
    const grid = document.getElementById("hospital-grid");
    const emptyState = document.getElementById("empty-state");
    const countBadge = document.getElementById("hospital-count");

    const lista = this.getHospitaisFiltrados();

    countBadge.innerText = lista.length;
    grid.innerHTML = "";

    if (lista.length === 0) {
      grid.classList.add("hidden");
      emptyState.classList.remove("hidden");
      return;
    }

    grid.classList.remove("hidden");
    emptyState.classList.add("hidden");

    lista.forEach((h) => {
      const status = utils.getStatusEspera(h.tempoEsperaMin);
      const card = document.createElement("div");

      card.className =
        "bg-black/90 border border-slate-800 hover:border-teal-500/50 rounded-2xl p-7 sm:p-8 shadow-2xl hover:shadow-teal-500/10 transition-all duration-300 cursor-pointer flex flex-col justify-between group";
      card.onclick = () => this.openModal(h.id);

      card.innerHTML = `
        <div>
          <!-- Header do Card -->
          <div class="flex items-start justify-between gap-3 mb-4">
            <div>
              <span class="text-xs font-extrabold uppercase tracking-wider px-2.5 py-1 rounded bg-slate-900 text-slate-300 border border-slate-800">
                ${h.tipo}
              </span>
              <h3 class="text-xl font-bold text-white group-hover:text-teal-300 transition-colors mt-2.5 leading-tight">
                ${h.nome}
              </h3>
              <p class="text-sm text-slate-400 mt-1.5 flex items-center">
                📍 ${h.endereco}
              </p>
            </div>
            
            ${
              h.distanciaKm
                ? `
              <span class="text-xs font-mono font-bold bg-teal-500/10 text-teal-300 border border-teal-500/20 px-2.5 py-1.5 rounded-lg whitespace-nowrap">
                ${h.distanciaKm.toFixed(1)} km
              </span>
            `
                : ""
            }
          </div>

          <!-- Métricas Principais -->
          <div class="grid grid-cols-2 gap-4 my-6">
            
            <!-- Tempo de Espera -->
            <div class="bg-slate-950 p-4 rounded-xl border border-slate-900">
              <span class="text-xs text-slate-400 font-medium block mb-1">Tempo de Espera</span>
              <span class="text-2xl font-black ${status.colorClass}">
                ${utils.formatarTempo(h.tempoEsperaMin)}
              </span>
            </div>

            <!-- Fila -->
            <div class="bg-slate-950 p-4 rounded-xl border border-slate-900">
              <span class="text-xs text-slate-400 font-medium block mb-1">Na Recepção</span>
              <span class="text-2xl font-black text-slate-100">
                ${h.pessoasAguardando} <span class="text-xs font-normal text-slate-400">pessoas</span>
              </span>
            </div>

          </div>
        </div>

        <!-- Rodapé do Card -->
        <div class="pt-4 border-t border-slate-900 flex items-center justify-between">
          <span class="text-xs font-medium px-3 py-1 rounded-full border ${status.badgeClass}">
            ● ${status.label}
          </span>
          <span class="text-sm text-teal-400 font-bold group-hover:translate-x-1 transition-transform flex items-center">
            Ver detalhes →
          </span>
        </div>
      `;

      grid.appendChild(card);
    });
  },

  /**
   * Abre o Modal com Detalhes da Unidade
   */
  openModal(id) {
    const h = this.hospitais.find((item) => item.id === id);
    if (!h) return;

    document.getElementById("modal-nome").innerText = h.nome;
    document.getElementById("modal-tipo").innerText = h.tipo;
    document.getElementById("modal-cidade").innerText = `${h.cidade} / ${h.uf}`;
    document.getElementById("modal-endereco").innerText = h.endereco;

    document.getElementById("modal-tempo").innerText = utils.formatarTempo(
      h.tempoEsperaMin,
    );
    document.getElementById("modal-pessoas").innerText =
      `${h.pessoasAguardando} pessoas`;

    // Capacidade %
    const maxCap = h.capacidadeMax || 60;
    const percCapacidade = Math.round((h.pessoasAguardando / maxCap) * 100);
    document.getElementById("modal-capacidade").innerText =
      `${percCapacidade}%`;

    // Triagem (Manchester)
    const triagem = h.triagem || { vermelho: 0, amarelo: 0, verde: 0 };
    const totalTriagem =
      triagem.vermelho + triagem.amarelo + triagem.verde || 1;

    document.getElementById("modal-manchester-red").innerText =
      `${triagem.vermelho} pessoas`;
    document.getElementById("bar-manchester-red").style.width =
      `${(triagem.vermelho / totalTriagem) * 100}%`;

    document.getElementById("modal-manchester-yellow").innerText =
      `${triagem.amarelo} pessoas`;
    document.getElementById("bar-manchester-yellow").style.width =
      `${(triagem.amarelo / totalTriagem) * 100}%`;

    document.getElementById("modal-manchester-green").innerText =
      `${triagem.verde} pessoas`;
    document.getElementById("bar-manchester-green").style.width =
      `${(triagem.verde / totalTriagem) * 100}%`;

    document.getElementById("modal-details").classList.remove("hidden");

    // Renderiza o Gráfico de Pico
    const chartDados = h.historicoPico || h.chartData || [0, 0, 0, 0, 0, 0, 0];
    this.renderChart(chartDados);
  },

  /**
   * Fecha o Modal
   */
  closeModal() {
    document.getElementById("modal-details").classList.add("hidden");
  },

  /**
   * Renderiza o Gráfico com Chart.js
   */
  renderChart(dados) {
    const ctx = document.getElementById("chart-hourly").getContext("2d");

    if (this.chartInstance) {
      this.chartInstance.destroy();
    }

    this.chartInstance = new Chart(ctx, {
      type: "line",
      data: {
        labels: ["08:00", "10:00", "12:00", "14:00", "16:00", "18:00", "20:00"],
        datasets: [
          {
            label: "Média de Pessoas",
            data: dados,
            borderColor: "#14b8a6",
            backgroundColor: "rgba(20, 184, 166, 0.1)",
            fill: true,
            tension: 0.4,
            borderWidth: 2,
            pointBackgroundColor: "#14b8a6",
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
        },
        scales: {
          x: {
            grid: { color: "rgba(255, 255, 255, 0.05)" },
            ticks: { color: "#94a3b8", font: { size: 10 } },
          },
          y: {
            grid: { color: "rgba(255, 255, 255, 0.05)" },
            ticks: { color: "#94a3b8", font: { size: 10 } },
          },
        },
      },
    });
  },

  /**
   * Conecta ao Servidor WebSocket para receber dados do ESP32 / Maquete
   */
  conectarWebSocket() {
    const socket = io("http://localhost:3000");

    socket.on("connect", () => {
      console.log("Conectado ao servidor da maquete via WebSocket!");
    });

    socket.on("atualizacao-maquete", (dados) => {
      console.log("Dados recebidos da maquete:", dados);
      this.receberDadosMaquete(dados);
    });
  },

  /**
   * Atualiza os dados do Hospital Fluxo Vital em tempo real na interface
   */
  receberDadosMaquete(dados) {
    const hospital = this.hospitais.find((h) => h.id === dados.hospital_id);

    if (hospital) {
      hospital.pessoasAguardando = dados.pessoasAguardando;
      hospital.tempoEsperaMin = dados.tempoEsperaMin;

      // Se o modal estiver aberto para este hospital, atualiza os textos de dentro do modal também
      const modalNome = document.getElementById("modal-nome");
      if (
        !document
          .getElementById("modal-details")
          .classList.contains("hidden") &&
        modalNome.innerText === hospital.nome
      ) {
        document.getElementById("modal-pessoas").innerText =
          `${dados.pessoasAguardando} pessoas`;
        document.getElementById("modal-tempo").innerText = utils.formatarTempo(
          dados.tempoEsperaMin,
        );
      }

      // Re-renderiza os cards na tela
      this.renderHospitais();
    }
  },
};

// Inicialização da Aplicação ao carregar o DOM
document.addEventListener("DOMContentLoaded", () => {
  app.init();
});
