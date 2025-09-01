import axios from 'axios';
import Swal from 'sweetalert2';

// Configuración base de Axios
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

const api = axios.create({
    baseURL: API_BASE_URL,
    timeout: 30000,
    headers: {
        'Content-Type': 'application/json'
    }
});

// Interceptor para añadir token automáticamente
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Interceptor para manejar respuestas y errores
api.interceptors.response.use(
    (response) => {
        return response;
    },
    (error) => {
        // Log detallado para depuración
        if (error && error.response) {
            console.error('[AXIOS][RESPONSE ERROR] URL:', error.config?.url);
            console.error('[AXIOS][RESPONSE ERROR] Method:', error.config?.method);
            console.error('[AXIOS][RESPONSE ERROR] Status:', error.response.status);
            console.error('[AXIOS][RESPONSE ERROR] Data:', error.response.data);
        } else {
            console.error('[AXIOS][RESPONSE ERROR] Error sin response:', error);
        }

        // Manejar errores de autenticación
        if (error.response?.status === 401) {
            console.warn('[AXIOS][401] Endpoint que responde 401:', error.config?.url);
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login';
            return Promise.reject(error);
        }

        // Manejar errores de autorización
        if (error.response?.status === 403) {
            Swal.fire({
                icon: 'error',
                title: 'Acceso Denegado',
                text: error.response.data.message || 'No tienes permisos para realizar esta acción',
                confirmButtonColor: '#667eea'
            });
            return Promise.reject(error);
        }

        // Manejar errores de conflicto (duplicados)
        if (error.response?.status === 409) {
            Swal.fire({
                icon: 'warning',
                title: 'Registro Duplicado',
                text: error.response.data.message || 'Ya existe un registro con los mismos datos',
                confirmButtonColor: '#667eea',
                footer: 'Verifica que el código y cédula sean únicos'
            });
            return Promise.reject(error);
        }

        // Manejar otros errores
        const errorMessage = error.response?.data?.message || 'Error de conexión con el servidor';
        Swal.fire({
            icon: 'error',
            title: 'Error',
            text: errorMessage,
            confirmButtonColor: '#667eea'
        });

        return Promise.reject(error);
    }
);

// SERVICIOS DE AUTENTICACIÓN

export const authService = {
    login: async (credentials) => {
        const response = await api.post('/auth/login', credentials);
        return response.data;
    },

    verifyToken: async () => {
        console.log('[authService] verifyToken llamado');
        const response = await api.get('/auth/verify');
        console.log('[authService] Respuesta de /auth/verify:', response);
        return response.data;
    },

    logout: () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
    },

    getCurrentUser: () => {
        const user = localStorage.getItem('user');
        return user ? JSON.parse(user) : null;
    },

    isAuthenticated: () => {
        const token = localStorage.getItem('token');
        return !!token;
    },

    hasRole: (role) => {
        const user = authService.getCurrentUser();
        return user && user.role === role;
    },

    hasAnyRole: (roles) => {
        const user = authService.getCurrentUser();
        return user && roles.includes(user.role);
    }
};

// SERVICIOS DE ADULTOS MAYORES

export const adultoMayorService = {
    getAll: async () => {
        const response = await api.get('/adultos-mayores');
        return response.data;
    },

    getById: async (codigo) => {
        const response = await api.get(`/adultos-mayores/${codigo}`);
        return response.data;
    },

    getByCode: async (codigo) => {
        const response = await api.get(`/adultos-mayores/${codigo}`);
        return response.data;
    },

    create: async (data) => {
        const response = await api.post('/adultos-mayores', data);
        return response.data;
    },

    update: async (codigo, data) => {
        const response = await api.put(`/adultos-mayores/${codigo}`, data);
        return response.data;
    },

    delete: async (codigo) => {
        const response = await api.delete(`/adultos-mayores/${codigo}`);
        return response.data;
    },

    getStats: async () => {
        const response = await api.get('/adultos-mayores/stats');
        return response.data;
    }
};

// SERVICIOS DE MEDICAMENTOS

export const medicamentoService = {
    getAll: async () => {
        const response = await api.get('/medicamentos');
        return response.data;
    },

    getByAdulto: async (codigoAdulto) => {
        const response = await api.get(`/medicamentos/adulto/${codigoAdulto}`);
        return response.data;
    },

    getExpiringSoon: async () => {
        const response = await api.get('/medicamentos/expiring');
        return response.data;
    },

    create: async (data) => {
        const response = await api.post('/medicamentos', data);
        return response.data;
    },

    update: async (id, data) => {
        const response = await api.put(`/medicamentos/${id}`, data);
        return response.data;
    },

    delete: async (id) => {
        const response = await api.delete(`/medicamentos/${id}`);
        return response.data;
    }
};

// SERVICIOS DE VISITAS

export const visitaService = {
    getAll: async () => {
        const response = await api.get('/visitas');
        return response.data;
    },

    getActivas: async () => {
        const response = await api.get('/visitas/activas');
        return response.data;
    },

    getByAdulto: async (codigoAdulto) => {
        const response = await api.get(`/visitas/adulto/${codigoAdulto}`);
        return response.data;
    },

    createVisitante: async (data) => {
        const response = await api.post('/visitantes', data);
        return response.data;
    },

    registrarEntrada: async (visitanteId) => {
        const response = await api.post('/visitas/entrada', { visitante_id: visitanteId });
        return response.data;
    },

    registrarSalida: async (registroId) => {
        const response = await api.post('/visitas/salida', { registro_id: registroId });
        return response.data;
    },

    updateAutorizacion: async (id, autorizacion) => {
        const response = await api.put(`/visitantes/${id}/autorizacion`, { autorizacion });
        return response.data;
    },

    getParentescos: async () => {
        const response = await api.get('/parentescos');
        return response.data;
    }
};

// SERVICIOS DE ALERTAS

export const alertaService = {
    getAll: async () => {
        const response = await api.get('/alertas');
        return response.data;
    },

    getCriticas: async () => {
        const response = await api.get('/alertas/criticas');
        return response.data;
    },

    getEstadisticas: async () => {
        const response = await api.get('/alertas/estadisticas');
        return response.data;
    },

    marcarVista: async (id) => {
        const response = await api.post('/alertas/marcar-vista', { alerta_id: id });
        return response.data;
    }
};

// SERVICIOS DE PAGOS

export const pagoService = {
    getAll: async () => {
        const response = await api.get('/pagos');
        return response.data;
    },

    getPendientes: async () => {
        const response = await api.get('/pagos/pendientes');
        return response.data;
    },

    getByAdulto: async (codigoAdulto) => {
        const response = await api.get(`/pagos/adulto/${codigoAdulto}`);
        return response.data;
    },

    getResumen: async () => {
        const response = await api.get('/pagos/resumen');
        return response.data;
    },

    create: async (data) => {
        const response = await api.post('/pagos', data);
        return response.data;
    },

    update: async (id, data) => {
        const response = await api.put(`/pagos/${id}`, data);
        return response.data;
    },

    marcarPagado: async (id, fechaPago) => {
        const response = await api.put(`/pagos/${id}/marcar-pagado`, { fecha_pago: fechaPago });
        return response.data;
    },

    delete: async (id) => {
        const response = await api.delete(`/pagos/${id}`);
        return response.data;
    }
};

// UTILIDADES

export const apiUtils = {
    formatDate: (dateString) => {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleDateString('es-ES');
    },

    formatDateTime: (dateString) => {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleString('es-ES');
    },

    formatCurrency: (amount) => {
        if (!amount) return '₡0';
        return new Intl.NumberFormat('es-CR', {
            style: 'currency',
            currency: 'CRC'
        }).format(amount);
    },

    getStatusBadgeClass: (status) => {
        switch (status?.toLowerCase()) {
            case 'pagado':
                return 'badge bg-success';
            case 'pendiente':
                return 'badge bg-warning text-dark';
            case 'autorizado':
                return 'badge bg-success';
            case 'no autorizado':
                return 'badge bg-danger';
            default:
                return 'badge bg-secondary';
        }
    },

    showSuccessAlert: (message) => {
        Swal.fire({
            icon: 'success',
            title: '¡Éxito!',
            text: message,
            confirmButtonColor: '#667eea',
            timer: 3000,
            timerProgressBar: true
        });
    },

    showErrorAlert: (message) => {
        Swal.fire({
            icon: 'error',
            title: 'Error',
            text: message,
            confirmButtonColor: '#667eea'
        });
    },

    showConfirmDialog: async (message, confirmText = 'Sí, eliminar') => {
        const result = await Swal.fire({
            title: '¿Estás seguro?',
            text: message,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#6c757d',
            confirmButtonText: confirmText,
            cancelButtonText: 'Cancelar'
        });
        return result.isConfirmed;
    }
};

export default api;
