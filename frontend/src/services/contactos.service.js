import api from '../api';

class ContactosService {
    // Obtener contactos de un adulto mayor con búsqueda y paginación
    async getContactosByAdulto(id_adulto, { search = '', page = 1, pageSize = 10 } = {}) {
        try {
            // Construir parámetros de query
            const params = new URLSearchParams();
            if (search) params.append('search', search);
            params.append('page', page.toString());
            params.append('pageSize', pageSize.toString());
            
            const queryString = params.toString();
            const url = `/debug/adultos/${id_adulto}/contactos${queryString ? `?${queryString}` : ''}`;
            
            const response = await api.get(url);
            return {
                success: true,
                data: response.data.data || [],
                total: response.data.total || 0
            };
        } catch (error) {
            console.error('Error obteniendo contactos:', error);
            if (error.response?.status === 404) {
                return { success: true, data: [], total: 0 };
            }
            throw error;
        }
    }

    // Crear nuevo contacto
    async createContacto(id_adulto, contactoData) {
        try {
            // Preparar datos según estructura esperada por el backend
            const apiData = {
                nombre_completo: contactoData.nombre_completo || `${contactoData.nombre || ''} ${contactoData.apellido || ''}`.trim(),
                parentesco: contactoData.parentesco || null,
                telefono1: contactoData.telefono1 || contactoData.telefono || null,
                telefono2: contactoData.telefono2 || null,
                correo: contactoData.correo || null,
                es_emergencia: Boolean(contactoData.es_emergencia)
            };
            
            const response = await api.post(`/adultos/${id_adulto}/contactos`, apiData);
            return {
                success: true,
                data: response.data
            };
        } catch (error) {
            console.error('Error creando contacto:', error);
            throw error;
        }
    }

    // Actualizar contacto existente
    async updateContacto(id_contacto, contactoData) {
        try {
            // Preparar datos según estructura esperada por el backend
            const apiData = {
                nombre_completo: contactoData.nombre_completo || `${contactoData.nombre || ''} ${contactoData.apellido || ''}`.trim(),
                parentesco: contactoData.parentesco || null,
                telefono1: contactoData.telefono1 || contactoData.telefono || null,
                telefono2: contactoData.telefono2 || null,
                correo: contactoData.correo || null,
                es_emergencia: Boolean(contactoData.es_emergencia)
            };
            
            const response = await api.put(`/contactos/${id_contacto}`, apiData);
            return {
                success: true,
                data: response.data
            };
        } catch (error) {
            console.error('Error actualizando contacto:', error);
            throw error;
        }
    }

    // Eliminar contacto
    async deleteContacto(id_contacto) {
        try {
            const response = await api.delete(`/contactos/${id_contacto}`);
            return {
                success: true,
                data: response.data
            };
        } catch (error) {
            console.error('Error eliminando contacto:', error);
            throw error;
        }
    }

    // Buscar contactos para autocompletado (devuelve solo los básicos)
    async searchContactosForAutocomplete(id_adulto, search) {
        try {
            const response = await this.getContactosByAdulto(id_adulto, { 
                search, 
                page: 1, 
                pageSize: 10 
            });
            return response.data || [];
        } catch (error) {
            console.error('Error buscando contactos para autocompletado:', error);
            return [];
        }
    }

    // Validaciones del lado cliente
    validateContacto(contacto) {
        const errors = {};

        // Validar nombre completo
        if (!contacto.nombre_completo?.trim()) {
            errors.nombre_completo = 'Nombre completo es requerido';
        } else if (contacto.nombre_completo.trim().length < 2) {
            errors.nombre_completo = 'El nombre debe tener al menos 2 caracteres';
        }

        // Validar correo si se proporciona
        if (contacto.correo && contacto.correo.trim()) {
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contacto.correo.trim())) {
                errors.correo = 'Formato de correo inválido';
            }
        }

        // Validar teléfonos si se proporcionan
        const phoneRegex = /^[\d\s\-\+\(\)]{7,15}$/;
        if (contacto.telefono1 && contacto.telefono1.trim()) {
            if (!phoneRegex.test(contacto.telefono1.trim())) {
                errors.telefono1 = 'Formato de teléfono inválido (7-15 dígitos)';
            }
        }

        if (contacto.telefono2 && contacto.telefono2.trim()) {
            if (!phoneRegex.test(contacto.telefono2.trim())) {
                errors.telefono2 = 'Formato de teléfono inválido (7-15 dígitos)';
            }
        }

        return {
            isValid: Object.keys(errors).length === 0,
            errors
        };
    }
}

export default new ContactosService();