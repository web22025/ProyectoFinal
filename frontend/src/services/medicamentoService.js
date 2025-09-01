import api from '../api';

const medicamentoService = {
    // Obtener todos los medicamentos
    getAll: () => api.get('/medicamentos'),
    
    // Obtener medicamento por ID
    getById: (id) => api.get(`/medicamentos/${id}`),
    
    // Obtener medicamentos por adulto mayor
    getByAdulto: (codigoAdulto) => api.get(`/medicamentos/adulto/${codigoAdulto}`),
    
    // Obtener medicamentos próximos a vencer
    getExpiring: () => api.get('/medicamentos/expiring'),
    
    // Crear nuevo medicamento
    create: (data) => api.post('/medicamentos', data),
    
    // Actualizar medicamento
    update: (id, data) => api.put(`/medicamentos/${id}`, data),
    
    // Eliminar medicamento
    delete: (id) => api.delete(`/medicamentos/${id}`)
};

export default medicamentoService;
