// Objeto namespace para utilitários
const utils = {
  /**
   * Calcula a distância em quilômetros entre dois pontos geográficos (Fórmula de Haversine)
   */
  calcularDistanciaKm(lat1, lon1, lat2, lon2) {
    const R = 6371; // Raio da Terra em km
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) *
        Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  },

  /**
   * Retorna formatação e cores dependendo do tempo de espera
   */
  getStatusEspera(minutos) {
    if (minutos <= 30) {
      return {
        label: "Atendimento Rápido",
        badgeClass: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
        colorClass: "text-emerald-400",
        bgLight: "bg-emerald-500",
      };
    } else if (minutos <= 60) {
      return {
        label: "Espera Moderada",
        badgeClass: "bg-amber-500/10 text-amber-400 border-amber-500/20",
        colorClass: "text-amber-400",
        bgLight: "bg-amber-500",
      };
    } else {
      return {
        label: "Alta Demanda",
        badgeClass: "bg-red-500/10 text-red-400 border-red-500/20",
        colorClass: "text-red-400",
        bgLight: "bg-red-500",
      };
    }
  },

  /**
   * Formata minutos para exibição em horas e minutos
   */
  formatarTempo(minutos) {
    if (minutos < 60) {
      return `${minutos} min`;
    }
    const horas = Math.floor(minutos / 60);
    const restMin = minutos % 60;
    return `${horas}h ${restMin}min`;
  },
};
