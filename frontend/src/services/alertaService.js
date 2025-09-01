import api from '../api';

const API_URL = '/alertas';

export const alertaService = {
  getAll: async () => {
    const res = await api.get(API_URL);
    return res.data;
  },
  
  getCriticas: async () => {
    const res = await api.get(`${API_URL}/criticas`);
    return res.data;
  },
  
  getEstadisticas: async () => {
    const res = await api.get(`${API_URL}/estadisticas`);
    return res.data;
  },
  
  marcarVista: async (tipo_alerta, referencia_id) => {
    const res = await api.post(`${API_URL}/marcar-vista`, {
      tipo_alerta,
      referencia_id
    });
    return res.data;
  }
};
