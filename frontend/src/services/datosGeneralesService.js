import { apiUtils } from './apiUtils';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

export const datosGeneralesService = {
    // Obtener datos generales por adulto mayor
    getByAdulto: async (codigoAdulto) => {
        try {
            const response = await fetch(`${API_BASE_URL}/datos-generales/${codigoAdulto}`, {
                method: 'GET',
                headers: apiUtils.getAuthHeaders(),
            });
            
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Error obteniendo datos generales:', error);
            throw error;
        }
    },

    // Crear o actualizar datos generales
    createOrUpdate: async (codigoAdulto, datosGenerales) => {
        try {
            const response = await fetch(`${API_BASE_URL}/datos-generales/${codigoAdulto}`, {
                method: 'POST',
                headers: apiUtils.getAuthHeaders(),
                body: JSON.stringify(datosGenerales),
            });
            
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Error guardando datos generales:', error);
            throw error;
        }
    },

    // Obtener todos los datos generales (admin)
    getAll: async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/datos-generales`, {
                method: 'GET',
                headers: apiUtils.getAuthHeaders(),
            });
            
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Error obteniendo todos los datos generales:', error);
            throw error;
        }
    },

    // Eliminar datos generales
    delete: async (codigoAdulto) => {
        try {
            const response = await fetch(`${API_BASE_URL}/datos-generales/${codigoAdulto}`, {
                method: 'DELETE',
                headers: apiUtils.getAuthHeaders(),
            });
            
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Error eliminando datos generales:', error);
            throw error;
        }
    }
};