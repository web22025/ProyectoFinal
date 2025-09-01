import React, { useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';

const ModuleDeprecated = ({ 
    oldModuleName, 
    newModulePath = '/personal', 
    newModuleName = 'Gestión de Personal',
    redirectAfter = 5 
}) => {
    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        // Auto-redirect después del tiempo especificado
        const timer = setTimeout(() => {
            navigate(newModulePath);
        }, redirectAfter * 1000);

        return () => clearTimeout(timer);
    }, [navigate, newModulePath, redirectAfter]);

    return (
        <div className="container-fluid py-5">
            <div className="row justify-content-center">
                <div className="col-md-8 col-lg-6">
                    <div className="card border-warning">
                        <div className="card-header bg-warning bg-opacity-10">
                            <h4 className="card-title mb-0">
                                <i className="bi bi-exclamation-triangle text-warning me-2"></i>
                                Módulo Desactualizado
                            </h4>
                        </div>
                        <div className="card-body text-center">
                            <div className="mb-4">
                                <i className="bi bi-arrow-repeat display-1 text-warning"></i>
                            </div>
                            
                            <h5 className="mb-3">El módulo "{oldModuleName}" ha sido unificado</h5>
                            
                            <div className="alert alert-info">
                                <h6 className="alert-heading">
                                    <i className="bi bi-info-circle me-2"></i>
                                    Mejoras implementadas:
                                </h6>
                                <ul className="list-unstyled mb-0">
                                    <li>✅ <strong>Módulo unificado:</strong> Trabajadores y Usuarios combinados</li>
                                    <li>✅ <strong>Mejor organización:</strong> Una sola interfaz para gestión de personal</li>
                                    <li>✅ <strong>Permisos escalados:</strong> Acceso basado en roles (consulta/enfermería/admin)</li>
                                    <li>✅ <strong>Funcionalidad completa:</strong> Ver, crear, editar y administrar personal</li>
                                    <li>✅ <strong>Sin duplicidad:</strong> Eliminación de datos redundantes</li>
                                </ul>
                            </div>

                            <div className="mb-4">
                                <p className="text-muted">
                                    Serás redirigido automáticamente al nuevo módulo en {redirectAfter} segundos...
                                </p>
                                <div className="progress mb-3" style={{ height: '6px' }}>
                                    <div 
                                        className="progress-bar progress-bar-striped progress-bar-animated bg-warning"
                                        role="progressbar" 
                                        style={{ 
                                            animation: `progressRedirect ${redirectAfter}s linear forwards` 
                                        }}
                                    ></div>
                                </div>
                            </div>

                            <div className="d-flex gap-3 justify-content-center">
                                <Link 
                                    to={newModulePath} 
                                    className="btn btn-primary"
                                >
                                    <i className="bi bi-arrow-right me-2"></i>
                                    Ir a {newModuleName}
                                </Link>
                                <Link 
                                    to="/dashboard" 
                                    className="btn btn-outline-secondary"
                                >
                                    <i className="bi bi-house me-2"></i>
                                    Volver al Dashboard
                                </Link>
                            </div>
                        </div>
                        <div className="card-footer bg-light">
                            <small className="text-muted">
                                <i className="bi bi-calendar3 me-1"></i>
                                Actualización: Esta mejora fue implementada para optimizar la gestión del personal
                                y eliminar la duplicidad entre módulos.
                            </small>
                        </div>
                    </div>
                </div>
            </div>

            <style jsx>{`
                @keyframes progressRedirect {
                    from { width: 0%; }
                    to { width: 100%; }
                }
            `}</style>
        </div>
    );
};

export default ModuleDeprecated;