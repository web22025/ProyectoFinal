// adultoMayorService.js
import api from '../api';

const API_URL = '/adultos-mayores';

export const adultoMayorService = {
  getAll: async () => {
    const res = await api.get(API_URL);
    return res.data;
  },
  getById: async (codigo) => {
    const res = await api.get(`${API_URL}/${codigo}`);
    return res.data;
  },
  create: async (data) => {
    const res = await api.post(API_URL, data);
    return res.data;
  },
  update: async (codigo, data) => {
    const res = await api.put(`${API_URL}/${codigo}`, data);
    return res.data;
  },
  delete: async (codigo) => {
    const res = await api.delete(`${API_URL}/${codigo}`);
    return res.data;
  },
  getStats: async () => {
    const res = await api.get(`${API_URL}/stats`);
    return res.data;
  }
};

export default adultoMayorService;
