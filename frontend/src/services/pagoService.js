import api from '../api';

const API_URL = '/pagos';

export const pagoService = {
  getAll: async () => {
    const res = await api.get(API_URL);
    return res.data;
  },
  getByAdulto: async (codigo_adulto) => {
    const res = await api.get(`${API_URL}/adulto/${codigo_adulto}`);
    return res.data;
  },
  getPendientes: async () => {
    const res = await api.get(`${API_URL}/pendientes`);
    return res.data;
  },
  getResumenFinanciero: async () => {
    const res = await api.get(`${API_URL}/resumen`);
    return res.data;
  },
  getSaldoByAdulto: async (codigo_adulto) => {
    const res = await api.get(`${API_URL}/saldo/${codigo_adulto}`);
    return res.data;
  },
  create: async (data) => {
    const res = await api.post(API_URL, data);
    return res.data;
  },
  createSubsidio: async (data) => {
    const res = await api.post(`${API_URL}/subsidio`, data);
    return res.data;
  },
  update: async (id, data) => {
    console.log('🔧 Actualizando pago ID:', id);
    console.log('📝 Datos enviados al backend:', data);
    const res = await api.put(`${API_URL}/${id}`, data);
    return res.data;
  },
  delete: async (id) => {
    const res = await api.delete(`${API_URL}/${id}`);
    return res.data;
  },
  marcarPagado: async (id) => {
    const res = await api.put(`${API_URL}/${id}/marcar-pagado`);
    return res.data;
  }
};
