// auditoriaService.js
import api from '../api';

const API_URL = '/auditoria';

export const auditoriaService = {
  // Obtener todos los logs de auditoría
  getAll: async (params = {}) => {
    const res = await api.get(API_URL, { params });
    return res.data;
  },

  // Obtener detalles de un evento específico
  getById: async (id) => {
    const res = await api.get(`${API_URL}/${id}`);
    return res.data;
  },

  // Obtener estadísticas de auditoría
  getStats: async (params = {}) => {
    const res = await api.get(`${API_URL}/stats`, { params });
    return res.data;
  },

  // Obtener eventos críticos
  getCriticalEvents: async (params = {}) => {
    const res = await api.get(`${API_URL}/critical`, { params });
    return res.data;
  },

  // Obtener timeline de un registro específico (funcionalidad pendiente)
  // getTimelineForRecord: async (tabla, registroId) => {
  //   const res = await api.get(`${API_URL}/timeline/${tabla}/${registroId}`);
  //   return res.data;
  // },

  // Exportar logs
  exportLogs: async (params = {}) => {
    const res = await api.get(`${API_URL}/export`, { 
      params,
      responseType: params.formato === 'csv' ? 'blob' : 'json'
    });
    return res.data;
  },

  // Limpiar logs antiguos
  cleanupOldLogs: async (cleanupData) => {
    const res = await api.post(`${API_URL}/cleanup`, cleanupData);
    return res.data;
  },

  // Limpiar datos JSON corruptos
  cleanupCorruptedData: async () => {
    const res = await api.post(`${API_URL}/cleanup-corrupted`);
    return res.data;
  }
};