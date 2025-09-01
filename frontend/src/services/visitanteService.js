// Servicio de Visitantes y Registro de Visitas
import api from '../api';

export const visitanteService = {
  // Listado de visitas (histórico)
  getAll: async () => {
    const res = await api.get('/visitas');
    return res.data;
  },
  // Visitas activas (sin salida)
  getActivas: async () => {
    const res = await api.get('/visitas/activas');
    return res.data;
  },
  // Visitas por adulto
  getByAdulto: async (codigo_adulto) => {
    const res = await api.get(`/visitas/adulto/${codigo_adulto}`);
    return res.data;
  },
  // Registrar entrada de un visitante
  registrarEntrada: async (visitante_id) => {
    const res = await api.post('/visitas/entrada', { visitante_id });
    return res.data;
  },
  // Registrar salida
  registrarSalida: async (registro_id) => {
    const res = await api.post('/visitas/salida', { registro_id });
    return res.data;
  },
  // Listar visitantes (para selector)
  listarVisitantes: async () => {
    const res = await api.get('/visitantes');
    return res.data;
  },
  
  // Obtener visitante por ID
  getById: async (id) => {
    const res = await api.get(`/visitantes/${id}`);
    return res.data;
  },
  
  // Actualizar visitante
  update: async (id, data) => {
    const res = await api.put(`/visitantes/${id}`, data);
    return res.data;
  }
};
 
