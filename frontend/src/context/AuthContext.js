import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../api';

const AuthContext = createContext();

export const useAuth = () => {
    const context = useContext(AuthContext);
    console.log('useAuth hook ejecutado. Context:', context);
    if (!context) {
        throw new Error('useAuth debe ser usado dentro de un AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    console.log('AuthProvider renderizado');
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    useEffect(() => {
        initializeAuth();
    }, []);

    const initializeAuth = async () => {
        try {
            setLoading(true);
            const token = localStorage.getItem('token');
            const userData = localStorage.getItem('user');

            if (token && userData) {
                // Verificar si el token aún es válido
                try {
                    await authService.verifyToken();
                    const parsedUser = JSON.parse(userData);
                    setUser(parsedUser);
                    setIsAuthenticated(true);
                } catch (error) {
                    // Token inválido, limpiar datos
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    setUser(null);
                    setIsAuthenticated(false);
                    // Mostrar alerta clara al usuario
                    window.alert('Tu sesión ha expirado o el token es inválido. Por favor, inicia sesión nuevamente.');
                }
            }
        } catch (error) {
            console.error('Error inicializando autenticación:', error);
            setUser(null);
            setIsAuthenticated(false);
        } finally {
            setLoading(false);
        }
    };

    const login = async (credentials) => {
        console.log('AuthContext login() llamado con:', credentials);
        try {
            setLoading(true);
            const response = await authService.login(credentials);
            console.log('Respuesta de authService.login:', response);
            if (response.success) {
                const { token, user: userData } = response.data;
                // Guardar en localStorage
                localStorage.setItem('token', token);
                localStorage.setItem('user', JSON.stringify(userData));
                // Actualizar estado
                setUser(userData);
                setIsAuthenticated(true);
                // Redirigir a la página principal
                window.location.href = '/';
                return response;
            } else {
                throw new Error(response.message || 'Error en el login');
            }
        } catch (error) {
            console.error('Error en login:', error);
            throw error;
        } finally {
            setLoading(false);
        }
    };

    const logout = () => {
        console.log('Función logout ejecutada');
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
        setIsAuthenticated(false);
        console.log('Estado limpiado, intentando navegar a /login');
        navigate('/login');
    };

    const hasRole = (role) => {
        return user && user.role === role;
    };

    const hasAnyRole = (roles) => {
        return user && roles.includes(user.role);
    };

    const canAccess = (requiredRoles) => {
        if (!requiredRoles || requiredRoles.length === 0) return true;
        return hasAnyRole(requiredRoles);
    };

    const value = {
        user,
        isAuthenticated,
        loading,
        login,
        logout,
        hasRole,
        hasAnyRole,
        canAccess
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

// Exportar AuthContext para uso directo
export { AuthContext };
