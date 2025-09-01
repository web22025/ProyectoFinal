import api from '../api';

const API_URL = '/contactos-familiares';

export const contactoFamiliarService = {
  getAll: async () => {
    const res = await api.get(API_URL);
    return res.data;
  },
  getByAdulto: async (codigo_adulto) => {
    const res = await api.get(`${API_URL}/adulto/${codigo_adulto}`);
    return res.data;
  },
  create: async (data) => {
    const res = await api.post(API_URL, data);
    return res.data;
  },
  update: async (id, data) => {
    const res = await api.put(`${API_URL}/${id}`, data);
    return res.data;
  },
  delete: async (id) => {
    const res = await api.delete(`${API_URL}/${id}`);
    return res.data;
  }
};
