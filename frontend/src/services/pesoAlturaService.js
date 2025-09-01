import { apiUtils } from './apiUtils';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

export const pesoAlturaService = {
    // Obtener historial por adulto mayor
    getByAdulto: async (codigoAdulto, limite = 10) => {
        try {
            const response = await fetch(`${API_BASE_URL}/peso-altura/adulto/${codigoAdulto}?limite=${limite}`, {
                method: 'GET',
                headers: apiUtils.getAuthHeaders(),
            });
            
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Error obteniendo historial peso/altura:', error);
            throw error;
        }
    },

    // Obtener último registro por adulto mayor
    getLatestByAdulto: async (codigoAdulto) => {
        try {
            const response = await fetch(`${API_BASE_URL}/peso-altura/adulto/${codigoAdulto}/ultimo`, {
                method: 'GET',
                headers: apiUtils.getAuthHeaders(),
            });
            
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Error obteniendo último peso/altura:', error);
            throw error;
        }
    },

    // Obtener estadísticas por adulto mayor
    getStatsByAdulto: async (codigoAdulto) => {
        try {
            const response = await fetch(`${API_BASE_URL}/peso-altura/adulto/${codigoAdulto}/stats`, {
                method: 'GET',
                headers: apiUtils.getAuthHeaders(),
            });
            
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Error obteniendo estadísticas peso/altura:', error);
            throw error;
        }
    },

    // Crear nuevo registro
    create: async (pesoAlturaData) => {
        try {
            const response = await fetch(`${API_BASE_URL}/peso-altura`, {
                method: 'POST',
                headers: apiUtils.getAuthHeaders(),
                body: JSON.stringify(pesoAlturaData),
            });
            
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Error creando registro peso/altura:', error);
            throw error;
        }
    },

    // Actualizar registro
    update: async (id, pesoAlturaData) => {
        try {
            const response = await fetch(`${API_BASE_URL}/peso-altura/${id}`, {
                method: 'PUT',
                headers: apiUtils.getAuthHeaders(),
                body: JSON.stringify(pesoAlturaData),
            });
            
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Error actualizando registro peso/altura:', error);
            throw error;
        }
    },

    // Eliminar registro
    delete: async (id) => {
        try {
            const response = await fetch(`${API_BASE_URL}/peso-altura/${id}`, {
                method: 'DELETE',
                headers: apiUtils.getAuthHeaders(),
            });
            
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Error eliminando registro peso/altura:', error);
            throw error;
        }
    }
};