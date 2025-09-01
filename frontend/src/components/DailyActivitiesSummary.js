import React, { useState, useEffect } from 'react';
import { visitaService, medicamentoService, pagoService } from '../api';

const DailyActivitiesSummary = () => {
    const [activities, setActivities] = useState({
        visitasHoy: 0,
        nuevosRegistros: 0,
        medicamentosAdministrados: 0,
        pagosRecibidos: 0,
        visitasActuales: 0
    });
    const [recentActivities, setRecentActivities] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadDailyActivities();
        // Actualizar cada 5 minutos
        const interval = setInterval(loadDailyActivities, 5 * 60 * 1000);
        return () => clearInterval(interval);
    }, []);

    const loadDailyActivities = async () => {
        try {
            setLoading(true);
            
            // Simular datos de actividades diarias basados en los servicios existentes
            const today = new Date();
            const startOfDay = new Date(today.setHours(0, 0, 0, 0));

            // Cargar visitas activas
            try {
                const visitasResponse = await visitaService.getActivas();
                if (visitasResponse.success) {
                    const visitas = visitasResponse.data || [];
                    setActivities(prev => ({
                        ...prev,
                        visitasActuales: visitas.length,
                        visitasHoy: visitas.filter(v => 
                            new Date(v.fecha_entrada) >= startOfDay
                        ).length
                    }));
                }
            } catch (error) {
                console.log('Error cargando visitas:', error.message);
            }

            // Simular actividades recientes
            const mockRecentActivities = [
                {
                    id: 1,
                    type: 'visita_entrada',
                    title: 'Nueva visita registrada',
                    description: 'María González ingresó para visitar a Juan Pérez',
                    time: new Date(Date.now() - 15 * 60 * 1000), // hace 15 minutos
                    icon: 'bi-door-open',
                    color: 'success'
                },
                {
                    id: 2,
                    type: 'medicamento',
                    title: 'Medicamento administrado',
                    description: 'Aspirina administrada a Ana López',
                    time: new Date(Date.now() - 45 * 60 * 1000), // hace 45 minutos
                    icon: 'bi-capsule',
                    color: 'info'
                },
                {
                    id: 3,
                    type: 'pago',
                    title: 'Pago registrado',
                    description: 'Pago mensual recibido - ₡50,000',
                    time: new Date(Date.now() - 90 * 60 * 1000), // hace 1.5 horas
                    icon: 'bi-credit-card',
                    color: 'warning'
                },
                {
                    id: 4,
                    type: 'alerta',
                    title: 'Alerta médica resuelta',
                    description: 'Recordatorio de medicamento completado',
                    time: new Date(Date.now() - 2 * 60 * 60 * 1000), // hace 2 horas
                    icon: 'bi-check-circle',
                    color: 'primary'
                }
            ];

            setRecentActivities(mockRecentActivities);

            // Simular otras estadísticas
            setActivities(prev => ({
                ...prev,
                nuevosRegistros: Math.floor(Math.random() * 5) + 1,
                medicamentosAdministrados: Math.floor(Math.random() * 15) + 5,
                pagosRecibidos: Math.floor(Math.random() * 8) + 2
            }));

        } catch (error) {
            console.error('Error cargando actividades diarias:', error);
        } finally {
            setLoading(false);
        }
    };

    const formatTimeAgo = (time) => {
        const now = new Date();
        const diffMs = now - time;
        const diffMinutes = Math.floor(diffMs / (1000 * 60));
        const diffHours = Math.floor(diffMinutes / 60);

        if (diffHours > 0) {
            return `hace ${diffHours} hora${diffHours > 1 ? 's' : ''}`;
        } else if (diffMinutes > 0) {
            return `hace ${diffMinutes} minuto${diffMinutes > 1 ? 's' : ''}`;
        } else {
            return 'ahora mismo';
        }
    };

    const getProgressPercentage = () => {
        const now = new Date();
        const hours = now.getHours();
        const minutes = now.getMinutes();
        const totalMinutes = hours * 60 + minutes;
        const dayMinutes = 24 * 60;
        return Math.round((totalMinutes / dayMinutes) * 100);
    };

    if (loading) {
        return (
            <div className="card">
                <div className="card-header">
                    <h6 className="mb-0">
                        <i className="bi bi-calendar-day me-2"></i>
                        Resumen de Actividades Diarias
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
                    <i className="bi bi-calendar-day me-2"></i>
                    Resumen de Actividades Diarias
                </h6>
                <div className="d-flex align-items-center">
                    <small className="text-muted me-2">
                        {new Date().toLocaleDateString('es-ES')}
                    </small>
                    <button 
                        className="btn btn-sm btn-outline-primary"
                        onClick={loadDailyActivities}
                    >
                        <i className="bi bi-arrow-clockwise"></i>
                    </button>
                </div>
            </div>
            <div className="card-body">
                {/* Progreso del día */}
                <div className="mb-4">
                    <div className="d-flex justify-content-between mb-2">
                        <small className="text-muted">Progreso del día</small>
                        <small className="text-muted">{getProgressPercentage()}%</small>
                    </div>
                    <div className="progress" style={{ height: '6px' }}>
                        <div 
                            className="progress-bar"
                            role="progressbar" 
                            style={{ width: `${getProgressPercentage()}%` }}
                        ></div>
                    </div>
                </div>

                {/* Estadísticas del día */}
                <div className="row mb-4">
                    <div className="col-6 col-md-3 mb-3">
                        <div className="text-center">
                            <div className="rounded-circle bg-success bg-opacity-10 d-inline-flex align-items-center justify-content-center" 
                                 style={{ width: '48px', height: '48px' }}>
                                <i className="bi bi-door-open text-success"></i>
                            </div>
                            <div className="mt-2">
                                <h5 className="mb-1">{activities.visitasHoy}</h5>
                                <small className="text-muted">Visitas Hoy</small>
                            </div>
                        </div>
                    </div>
                    <div className="col-6 col-md-3 mb-3">
                        <div className="text-center">
                            <div className="rounded-circle bg-info bg-opacity-10 d-inline-flex align-items-center justify-content-center" 
                                 style={{ width: '48px', height: '48px' }}>
                                <i className="bi bi-capsule text-info"></i>
                            </div>
                            <div className="mt-2">
                                <h5 className="mb-1">{activities.medicamentosAdministrados}</h5>
                                <small className="text-muted">Medicamentos</small>
                            </div>
                        </div>
                    </div>
                    <div className="col-6 col-md-3 mb-3">
                        <div className="text-center">
                            <div className="rounded-circle bg-warning bg-opacity-10 d-inline-flex align-items-center justify-content-center" 
                                 style={{ width: '48px', height: '48px' }}>
                                <i className="bi bi-credit-card text-warning"></i>
                            </div>
                            <div className="mt-2">
                                <h5 className="mb-1">{activities.pagosRecibidos}</h5>
                                <small className="text-muted">Pagos</small>
                            </div>
                        </div>
                    </div>
                    <div className="col-6 col-md-3 mb-3">
                        <div className="text-center">
                            <div className="rounded-circle bg-primary bg-opacity-10 d-inline-flex align-items-center justify-content-center" 
                                 style={{ width: '48px', height: '48px' }}>
                                <i className="bi bi-person-plus text-primary"></i>
                            </div>
                            <div className="mt-2">
                                <h5 className="mb-1">{activities.nuevosRegistros}</h5>
                                <small className="text-muted">Nuevos</small>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Actividades recientes */}
                <div>
                    <h6 className="mb-3">
                        <i className="bi bi-clock-history me-2"></i>
                        Actividad Reciente
                    </h6>
                    <div className="timeline">
                        {recentActivities.map((activity) => (
                            <div key={activity.id} className="timeline-item">
                                <div className="d-flex">
                                    <div className="flex-shrink-0">
                                        <div className={`rounded-circle bg-${activity.color} bg-opacity-10 d-inline-flex align-items-center justify-content-center`} 
                                             style={{ width: '32px', height: '32px' }}>
                                            <i className={`bi ${activity.icon} text-${activity.color}`} style={{ fontSize: '12px' }}></i>
                                        </div>
                                    </div>
                                    <div className="flex-grow-1 ms-3">
                                        <div className="d-flex justify-content-between align-items-start">
                                            <div>
                                                <h6 className="mb-1" style={{ fontSize: '14px' }}>
                                                    {activity.title}
                                                </h6>
                                                <p className="mb-1 text-muted" style={{ fontSize: '12px' }}>
                                                    {activity.description}
                                                </p>
                                            </div>
                                            <small className="text-muted">
                                                {formatTimeAgo(activity.time)}
                                            </small>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DailyActivitiesSummary;