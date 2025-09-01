// rolesService.js
import api from '../api';

const API_URL = '/roles';

export const rolesService = {
  // Obtener todos los roles
  getAll: async (params = {}) => {
    const res = await api.get(API_URL, { params });
    return res.data;
  },

  // Obtener rol por ID
  getById: async (id) => {
    const res = await api.get(`${API_URL}/${id}`);
    return res.data;
  },

  // Crear nuevo rol
  create: async (rolData) => {
    const res = await api.post(API_URL, rolData);
    return res.data;
  },

  // Actualizar rol
  update: async (id, rolData) => {
    const res = await api.put(`${API_URL}/${id}`, rolData);
    return res.data;
  },

  // Eliminar rol (soft delete)
  delete: async (id) => {
    const res = await api.delete(`${API_URL}/${id}`);
    return res.data;
  },

  // Reactivar rol
  reactivate: async (id) => {
    const res = await api.put(`${API_URL}/${id}/reactivate`);
    return res.data;
  },

  // Clonar rol
  clone: async (id, cloneData) => {
    const res = await api.post(`${API_URL}/${id}/clone`, cloneData);
    return res.data;
  },

  // Obtener permisos del sistema
  getSystemPermissions: async () => {
    const res = await api.get(`${API_URL}/permissions`);
    return res.data;
  },

  // Verificar permiso de usuario
  hasPermission: async (userId, permission) => {
    const res = await api.get(`${API_URL}/check/${userId}/${permission}`);
    return res.data;
  },

  // Obtener estadísticas
  getStats: async () => {
    const res = await api.get(`${API_URL}/stats`);
    return res.data;
  }
};