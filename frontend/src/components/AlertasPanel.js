import React, { useState, useEffect } from 'react';
import { alertaService } from '../services/alertaService';
import { apiUtils } from '../services/api';

const AlertasPanel = ({ showOnlyCount = false, maxAlertas = 5 }) => {
    const [alertas, setAlertas] = useState([]);
    const [estadisticas, setEstadisticas] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);

    useEffect(() => {
        loadAlertas();
        // Actualizar alertas cada 30 segundos
        const interval = setInterval(loadAlertas, 30000);
        return () => clearInterval(interval);
    }, []);

    const loadAlertas = async () => {
        try {
            const [alertasRes, statsRes] = await Promise.all([
                alertaService.getCriticas(),
                alertaService.getEstadisticas()
            ]);
            
            if (alertasRes.success) {
                setAlertas(alertasRes.data || []);
            }
            if (statsRes.success) {
                setEstadisticas(statsRes.data);
            }
        } catch (error) {
            console.error('Error cargando alertas:', error);
        } finally {
            setLoading(false);
        }
    };

    const getAlertIcon = (nivel) => {
        switch (nivel) {
            case 'danger': return 'bi-exclamation-triangle-fill text-danger';
            case 'warning': return 'bi-exclamation-triangle text-warning';
            case 'info': return 'bi-info-circle text-info';
            default: return 'bi-bell text-secondary';
        }
    };

    const getAlertClass = (nivel) => {
        switch (nivel) {
            case 'danger': return 'alert-danger';
            case 'warning': return 'alert-warning';
            case 'info': return 'alert-info';
            default: return 'alert-secondary';
        }
    };

    const formatFecha = (fecha) => {
        return new Date(fecha).toLocaleDateString('es-ES');
    };

    const getTotalAlertas = () => {
        return alertas.length;
    };

    const getTotalCriticas = () => {
        return alertas.filter(a => a.nivel === 'danger').length;
    };

    if (showOnlyCount) {
        return (
            <div className="d-flex align-items-center">
                <button 
                    className="btn-standard-danger btn-view position-relative"
                    onClick={() => setShowModal(true)}
                    title="Ver alertas del sistema"
                >
                    <i className="bi bi-bell"></i>
                    {getTotalAlertas() > 0 && (
                        <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                            {getTotalAlertas()}
                            <span className="visually-hidden">alertas no leídas</span>
                        </span>
                    )}
                </button>
                
                {/* Modal de alertas */}
                {showModal && (
                    <div className="modal show d-block" tabIndex="-1">
                        <div className="modal-dialog modal-lg">
                            <div className="modal-content">
                                <div className="modal-header">
                                    <h5 className="modal-title">
                                        <i className="bi bi-bell me-2"></i>
                                        Alertas del Sistema
                                    </h5>
                                    <button 
                                        type="button" 
                                        className="btn-close" 
                                        onClick={() => setShowModal(false)}
                                    ></button>
                                </div>
                                <div className="modal-body" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                                    <AlertasPanel showOnlyCount={false} />
                                </div>
                                <div className="modal-footer">
                                    <button 
                                        type="button" 
                                        className="btn-standard-secondary" 
                                        onClick={() => setShowModal(false)}
                                    >
                                        Cerrar
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    if (loading) {
        return (
            <div className="card">
                <div className="card-body text-center">
                    <div className="spinner-border" role="status">
                        <span className="visually-hidden">Cargando alertas...</span>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="section">
            <div className="section-header">
                <h5>
                    <i className="bi bi-bell me-2"></i>
                    Alertas del Sistema
                </h5>
                <button 
                    className="btn-standard-primary btn-view"
                    onClick={loadAlertas}
                    title="Actualizar alertas"
                >
                    <i className="bi bi-arrow-clockwise"></i>
                </button>
            </div>
            <div className="section-body">
                {estadisticas && (
                    <div className="px-2 py-2 bg-light border-bottom rounded mb-3">
                        <div className="row text-center">
                            <div className="col">
                                <div className="text-danger fw-bold">{estadisticas.pagos_vencidos || 0}</div>
                                <small className="text-muted">Pagos Vencidos</small>
                            </div>
                            <div className="col">
                                <div className="text-warning fw-bold">{estadisticas.medicamentos_vencen || 0}</div>
                                <small className="text-muted">Medicamentos</small>
                            </div>
                            <div className="col">
                                <div className="text-info fw-bold">{estadisticas.visitantes_pendientes || 0}</div>
                                <small className="text-muted">Pendientes</small>
                            </div>
                        </div>
                        <div className="text-center mt-2">
                            <small className="text-muted">
                                <i className="bi bi-info-circle me-1"></i>
                                Mostrando {alertas.length} alerta{alertas.length !== 1 ? 's' : ''} más crítica{alertas.length !== 1 ? 's' : ''}
                            </small>
                        </div>
                    </div>
                )}

                {alertas.length === 0 ? (
                    <div className="empty-state">
                        <i className="bi bi-check-circle"></i>
                        <h6>Sin alertas críticas</h6>
                        <p>El sistema está funcionando correctamente</p>
                    </div>
                ) : (
                    <div className="list-group list-group-flush">
                        {alertas.slice(0, maxAlertas).map((alerta, index) => (
                            <div 
                                key={`${alerta.tipo_alerta}-${alerta.referencia_id}-${index}`}
                                className={`list-group-item ${getAlertClass(alerta.nivel)} border-0`}
                            >
                                <div className="d-flex align-items-start">
                                    <i className={`${getAlertIcon(alerta.nivel)} me-2 mt-1`}></i>
                                    <div className="flex-grow-1">
                                        <h6 className="mb-1">{alerta.titulo}</h6>
                                        <p className="mb-1 small">{alerta.mensaje}</p>
                                        <div className="d-flex justify-content-between align-items-center">
                                            <small className="text-muted">
                                                {alerta.nombre_paciente && (
                                                    <>
                                                        <i className="bi bi-person me-1"></i>
                                                        {alerta.nombre_paciente}
                                                    </>
                                                )}
                                            </small>
                                            <small className="text-muted">
                                                <i className="bi bi-calendar me-1"></i>
                                                {formatFecha(alerta.fecha_limite)}
                                            </small>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                        
                        {alertas.length > maxAlertas && (
                            <div className="list-group-item text-center border-0">
                                <small className="text-muted">
                                    Y {alertas.length - maxAlertas} alertas más...
                                </small>
                            </div>
                        )}
                    </div>
                )}
                
                {alertas.length > 0 && (
                    <div className="text-center mt-3">
                        <button 
                            className="btn-standard-primary btn-view"
                            onClick={() => setShowModal(true)}
                        >
                            Ver todas las alertas ({alertas.length})
                        </button>
                    </div>
                )}
            </div>
            
            {/* Modal para mostrar todas las alertas */}
            {showModal && (
                <div className="modal show d-block" tabIndex="-1">
                    <div className="modal-dialog modal-xl">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">
                                    <i className="bi bi-list-check me-2"></i>
                                    Todas las Alertas del Sistema ({alertas.length})
                                </h5>
                                <button 
                                    type="button" 
                                    className="btn-close" 
                                    onClick={() => setShowModal(false)}
                                ></button>
                            </div>
                            <div className="modal-body" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                                <div className="table-responsive">
                                    <table className="table table-striped">
                                        <thead className="table-dark">
                                            <tr>
                                                <th>Nivel</th>
                                                <th>Tipo</th>
                                                <th>Mensaje</th>
                                                <th>Paciente</th>
                                                <th>Fecha</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {alertas.map((alerta, index) => (
                                                <tr key={`modal-${alerta.tipo_alerta}-${alerta.referencia_id}-${index}`}>
                                                    <td>
                                                        <i className={getAlertIcon(alerta.nivel)}></i>
                                                    </td>
                                                    <td>
                                                        <span className={`badge bg-${alerta.nivel === 'danger' ? 'danger' : alerta.nivel === 'warning' ? 'warning' : 'info'}`}>
                                                            {alerta.titulo}
                                                        </span>
                                                    </td>
                                                    <td className="small">{alerta.mensaje}</td>
                                                    <td>{alerta.nombre_paciente}</td>
                                                    <td>{formatFecha(alerta.fecha_limite)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button 
                                    type="button" 
                                    className="btn-standard-secondary" 
                                    onClick={() => setShowModal(false)}
                                >
                                    Cerrar
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AlertasPanel;
