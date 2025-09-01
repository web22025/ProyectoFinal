import api from '../api';

export const revisionDiariaService = {
    // Obtener revisiones por adulto mayor
    getByAdulto: async (codigoAdulto, dias = 30) => {
        try {
            const response = await api.get(`/revision-diaria/adulto/${codigoAdulto}?dias=${dias}`);
            return response.data;
        } catch (error) {
            console.error('Error obteniendo revisiones diarias:', error);
            throw error;
        }
    },

    // Crear nueva revisión diaria
    create: async (revisionData) => {
        try {
            const response = await api.post('/revision-diaria', revisionData);
            return response.data;
        } catch (error) {
            console.error('Error creando revisión diaria:', error);
            throw error;
        }
    },

    // Actualizar revisión diaria
    update: async (idRevision, revisionData) => {
        try {
            const response = await api.put(`/revision-diaria/${idRevision}`, revisionData);
            return response.data;
        } catch (error) {
            console.error('Error actualizando revisión diaria:', error);
            throw error;
        }
    },

    // Obtener revisiones pendientes para hoy
    getPendientes: async () => {
        try {
            const response = await api.get('/revision-diaria/pendientes');
            return response.data;
        } catch (error) {
            console.error('Error obteniendo revisiones pendientes:', error);
            throw error;
        }
    },

    // Obtener estadísticas de revisiones
    getStats: async () => {
        try {
            const response = await api.get('/revision-diaria/stats');
            return response.data;
        } catch (error) {
            console.error('Error obteniendo estadísticas:', error);
            throw error;
        }
    },

    // Eliminar revisión diaria
    delete: async (idRevision) => {
        try {
            const response = await api.delete(`/revision-diaria/${idRevision}`);
            return response.data;
        } catch (error) {
            console.error('Error eliminando revisión diaria:', error);
            throw error;
        }
    }
};