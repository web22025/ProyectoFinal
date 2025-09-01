import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Swal from 'sweetalert2';

const LoginX = () => {
    // Renderizar página de login
    const [credentials, setCredentials] = useState({
        username: '',
        password: ''
    });
    const [loading, setLoading] = useState(false);
    const { login, isAuthenticated } = useAuth();

    // Redirigir al dashboard si ya está autenticado
    if (isAuthenticated) {
        return <Navigate to="/dashboard" replace />;
    }

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setCredentials(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        // Enviar formulario de login
        if (!credentials.username || !credentials.password) {
            Swal.fire({
                icon: 'warning',
                title: 'Campos requeridos',
                text: 'Por favor completa todos los campos',
                confirmButtonColor: '#667eea'
            });
            return;
        }

        setLoading(true);

        try {
            await login(credentials);
            Swal.fire({
                icon: 'success',
                title: '¡Bienvenido!',
                text: 'Has iniciado sesión correctamente',
                confirmButtonColor: '#667eea',
                timer: 2000,
                timerProgressBar: true
            });
        } catch (error) {
            // Manejar errores de autenticación
            Swal.fire({
                icon: 'error',
                title: 'Error de autenticación',
                text: error.response?.data?.message || 'Credenciales inválidas',
                confirmButtonColor: '#667eea'
            });
        } finally {
            setLoading(false);
        }
    };

    const showDemoCredentials = () => {
        Swal.fire({
            title: 'Usuarios disponibles del sistema',
            html: `
                <div class="text-start">
                    <h6 class="text-danger">Administradores:</h6>
                    <p><strong>marco.campos</strong> - Marco Campos Torres (Director General)</p>
                    <p><strong>megan.castro</strong> - Megan Castro Ramirez (Subdirectora)</p>
                    
                    <h6 class="text-warning mt-3">Personal de Enfermería:</h6>
                    <p><strong>krisly.mayorga</strong> - Krisly Mayorga Cerda (Jefa de Enfermería)</p>
                    <p><strong>sofia.gutierrez</strong> - Sofía Gutiérrez Flores (Enfermera Especialista)</p>
                    
                    <h6 class="text-info mt-3">Usuario de Consulta:</h6>
                    <p><strong>cristian.aguilar</strong> - Cristian Aguilar Cerna (Asistente de Información)</p>
                    
                    <hr>
                    <p class="text-center"><strong>Contraseña para todos:</strong> <code>admin123</code></p>
                    
                    <div class="alert alert-info mt-3">
                        <strong>Permisos por rol:</strong><br>
                        Admin: Control total del sistema<br>
                        Enfermería: Gestión médica y cuidados<br>
                        Consulta: Solo lectura e información
                    </div>
                </div>
            `,
            icon: 'info',
            confirmButtonText: 'Entendido',
            confirmButtonColor: '#667eea',
            width: '600px'
        });
    };

    return (
        <div className="login-container">
            <div className="login-card">
                <div className="text-center mb-4">
                    <i className="bi bi-heart-pulse display-4 text-primary"></i>
                    <h2 className="login-title">Centro Adultos Mayores</h2>
                    <p className="text-muted">Iniciar Sesión en el Sistema</p>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="mb-3">
                        <label htmlFor="username" className="form-label">
                            <i className="bi bi-person me-2"></i>Usuario
                        </label>
                        <input
                            type="text"
                            className="form-control"
                            id="username"
                            name="username"
                            value={credentials.username}
                            onChange={handleInputChange}
                            placeholder="Ingresa tu usuario"
                            disabled={loading}
                        />
                    </div>

                    <div className="mb-3">
                        <label htmlFor="password" className="form-label">
                            <i className="bi bi-lock me-2"></i>Contraseña
                        </label>
                        <input
                            type="password"
                            className="form-control"
                            id="password"
                            name="password"
                            value={credentials.password}
                            onChange={handleInputChange}
                            placeholder="Ingresa tu contraseña"
                            disabled={loading}
                        />
                    </div>

                    <button
                        type="submit"
                        className="btn-standard-success w-100 mb-3"
                        disabled={loading}
                    >
                        {loading ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                                Iniciando sesión...
                            </>
                        ) : (
                            <>
                                <i className="bi bi-box-arrow-in-right me-2"></i>
                                Iniciar Sesión
                            </>
                        )}
                    </button>
                </form>

                <div className="text-center">
                    <button
                        type="button"
                        className="btn-standard-secondary btn-sm"
                        onClick={showDemoCredentials}
                    >
                        <i className="bi bi-info-circle me-1"></i>
                        Ver credenciales de demo
                    </button>
                </div>

                <hr />

                <div className="text-center">
                    <small className="text-muted">
                        <i className="bi bi-shield-check me-1"></i>
                        Sistema seguro y confiable
                    </small>
                </div>
            </div>
        </div>
    );
};

export default LoginX;
