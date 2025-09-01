import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, requiredRoles = [] }) => {
    const { isAuthenticated, canAccess, loading } = useAuth();

    if (loading) {
        return (
            <div className="loading-overlay">
                <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Cargando...</span>
                </div>
            </div>
        );
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    if (requiredRoles.length > 0 && !canAccess(requiredRoles)) {
        return (
            <div className="container-fluid">
                <div className="row justify-content-center">
                    <div className="col-md-6">
                        <div className="card mt-5">
                            <div className="card-body text-center">
                                <i className="bi bi-shield-exclamation display-1 text-warning"></i>
                                <h3 className="mt-3">Acceso Denegado</h3>
                                <p className="text-muted">
                                    No tienes permisos para acceder a esta sección.
                                </p>
                                <button 
                                    className="btn btn-primary"
                                    onClick={() => window.history.back()}
                                >
                                    Volver
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return children;
};

export default ProtectedRoute;
