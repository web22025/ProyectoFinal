import React, { useState, useEffect } from 'react';
import { alertaService } from '../api';

const MedicalAlertsPanel = () => {
    const [alertas, setAlertas] = useState([]);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        criticas: 0,
        importantes: 0,
        informativas: 0
    });

    useEffect(() => {
        loadAlertas();
    }, []);

    const loadAlertas = async () => {
        try {
            setLoading(true);
            const response = await alertaService.getAll();
            if (response.success) {
                const alertasData = response.data || [];
                setAlertas(alertasData.slice(0, 10)); // Solo las primeras 10

                // Calcular estadísticas
                const stats = alertasData.reduce((acc, alerta) => {
                    if (alerta.nivel === 'CRITICA') acc.criticas++;
                    else if (alerta.nivel === 'IMPORTANTE') acc.importantes++;
                    else acc.informativas++;
                    return acc;
                }, { criticas: 0, importantes: 0, informativas: 0 });

                setStats(stats);
            }
        } catch (error) {
            console.error('Error cargando alertas médicas:', error);
        } finally {
            setLoading(false);
        }
    };

    const getNivelBadgeClass = (nivel) => {
        switch (nivel) {
            case 'CRITICA':
                return 'bg-danger';
            case 'IMPORTANTE':
                return 'bg-warning';
            default:
                return 'bg-info';
        }
    };

    const getNivelIcon = (nivel) => {
        switch (nivel) {
            case 'CRITICA':
                return 'bi-exclamation-triangle-fill';
            case 'IMPORTANTE':
                return 'bi-exclamation-circle-fill';
            default:
                return 'bi-info-circle-fill';
        }
    };

    const formatTimeAgo = (fecha) => {
        const now = new Date();
        const alertDate = new Date(fecha);
        const diffMs = now - alertDate;
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffDays = Math.floor(diffHours / 24);

        if (diffDays > 0) {
            return `hace ${diffDays} día${diffDays > 1 ? 's' : ''}`;
        } else if (diffHours > 0) {
            return `hace ${diffHours} hora${diffHours > 1 ? 's' : ''}`;
        } else {
            return 'hace unos minutos';
        }
    };

    if (loading) {
        return (
            <div className="card">
                <div className="card-header">
                    <h6 className="mb-0">
                        <i className="bi bi-shield-exclamation me-2"></i>
                        Alertas Médicas
                    </h6>
                </div>
                <div className="card-body text-center">
                    <div className="spinner-border spinner-border-sm text-primary" role="status">
                        <span className="visually-hidden">Cargando...</span>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="card">
            <div className="card-header d-flex justify-content-between align-items-center">
                <h6 className="mb-0">
                    <i className="bi bi-shield-exclamation me-2"></i>
                    Alertas Médicas Pendientes
                </h6>
                <button 
                    className="btn btn-sm btn-outline-primary"
                    onClick={loadAlertas}
                >
                    <i className="bi bi-arrow-clockwise"></i>
                </button>
            </div>
            <div className="card-body">
                {/* Estadísticas rápidas */}
                <div className="row mb-3">
                    <div className="col-4 text-center">
                        <div className="border-end">
                            <h5 className="text-danger mb-1">{stats.criticas}</h5>
                            <small className="text-muted">Críticas</small>
                        </div>
                    </div>
                    <div className="col-4 text-center">
                        <div className="border-end">
                            <h5 className="text-warning mb-1">{stats.importantes}</h5>
                            <small className="text-muted">Importantes</small>
                        </div>
                    </div>
                    <div className="col-4 text-center">
                        <h5 className="text-info mb-1">{stats.informativas}</h5>
                        <small className="text-muted">Informativas</small>
                    </div>
                </div>

                {/* Lista de alertas */}
                {alertas.length === 0 ? (
                    <div className="text-center py-4">
                        <i className="bi bi-check-circle-fill text-success" style={{ fontSize: '2rem' }}></i>
                        <h6 className="mt-2 text-success">¡Sin alertas pendientes!</h6>
                        <p className="text-muted mb-0">Todas las alertas han sido atendidas</p>
                    </div>
                ) : (
                    <div className="list-group list-group-flush">
                        {alertas.map((alerta, index) => (
                            <div key={alerta.id || index} className="list-group-item px-0 py-2">
                                <div className="d-flex justify-content-between align-items-start">
                                    <div className="flex-grow-1">
                                        <div className="d-flex align-items-center mb-1">
                                            <i className={`bi ${getNivelIcon(alerta.nivel)} me-2`}></i>
                                            <span className={`badge ${getNivelBadgeClass(alerta.nivel)} me-2`}>
                                                {alerta.nivel}
                                            </span>
                                            <small className="text-muted">
                                                {formatTimeAgo(alerta.fecha_creacion)}
                                            </small>
                                        </div>
                                        <h6 className="mb-1 fw-bold">{alerta.titulo}</h6>
                                        <p className="mb-1 text-muted small">
                                            {alerta.descripcion}
                                        </p>
                                        {alerta.adulto_mayor && (
                                            <small className="text-primary">
                                                <i className="bi bi-person me-1"></i>
                                                {alerta.adulto_mayor}
                                            </small>
                                        )}
                                    </div>
                                    <div className="ms-2">
                                        {!alerta.vista && (
                                            <span className="badge bg-primary rounded-pill">Nueva</span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {alertas.length > 0 && (
                    <div className="text-center mt-3">
                        <button className="btn btn-sm btn-outline-primary">
                            <i className="bi bi-eye me-1"></i>
                            Ver todas las alertas
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default MedicalAlertsPanel;