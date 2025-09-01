// trabajadorService.js
import api from '../api';

const API_URL = '/trabajadores';

export const trabajadorService = {
  // Obtener todos los trabajadores
  getAll: async (params = {}) => {
    const res = await api.get(API_URL, { params });
    return res.data;
  },

  // Obtener trabajador por ID
  getById: async (id) => {
    const res = await api.get(`${API_URL}/${id}`);
    return res.data;
  },

  // Crear nuevo trabajador
  create: async (trabajadorData) => {
    const res = await api.post(API_URL, trabajadorData);
    return res.data;
  },

  // Actualizar trabajador
  update: async (id, trabajadorData) => {
    const res = await api.put(`${API_URL}/${id}`, trabajadorData);
    return res.data;
  },

  // Eliminar trabajador (soft delete)
  delete: async (id) => {
    const res = await api.delete(`${API_URL}/${id}`);
    return res.data;
  },

  // Reactivar trabajador
  reactivate: async (id) => {
    const res = await api.put(`${API_URL}/${id}/reactivate`);
    return res.data;
  },

  // Cambiar contraseña
  changePassword: async (id, passwordData) => {
    const res = await api.put(`${API_URL}/${id}/password`, passwordData);
    return res.data;
  },

  // Obtener estadísticas
  getStats: async () => {
    const res = await api.get(`${API_URL}/stats`);
    return res.data;
  },

  // Obtener roles disponibles
  getRoles: async () => {
    const res = await api.get(`${API_URL}/roles`);
    return res.data;
  },

  // Obtener rutas disponibles
  getRutas: async () => {
    const res = await api.get(`${API_URL}/rutas`);
    return res.data;
  }
};
