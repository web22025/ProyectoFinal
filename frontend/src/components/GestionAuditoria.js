import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { auditoriaService } from '../services/auditoriaService';

const GestionAuditoria = () => {
    const { user, hasRole } = useAuth();
    const [auditoriaLogs, setAuditoriaLogs] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    
    // Filtros
    const [filtros, setFiltros] = useState({
        accion: '',
        nivel: '',
        tabla_afectada: '',
        fecha_inicio: '',
        fecha_fin: '',
        usuario_id: '',
        page: 1,
        limit: 50
    });
    
    // Estados para modales
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showExportModal, setShowExportModal] = useState(false);
    const [showCleanupModal, setShowCleanupModal] = useState(false);
    const [selectedLog, setSelectedLog] = useState(null);
    const [timeline, setTimeline] = useState([]);
    
    // Estados para export/cleanup
    const [exportParams, setExportParams] = useState({
        formato: 'json',
        fecha_inicio: '',
        fecha_fin: '',
        nivel: '',
        incluir_datos: true
    });
    
    const [cleanupParams, setCleanupParams] = useState({
        dias_antiguedad: 180,
        nivel: 'LOW',
        confirmar: false
    });

    // Solo administradores pueden acceder
    const canAccess = hasRole('admin');

    useEffect(() => {
        if (canAccess) {
            loadData();
        }
    }, [canAccess, filtros]);

    const loadData = async () => {
        try {
            setLoading(true);
            setError(null);
            
            const [auditoriaRes, statsRes] = await Promise.all([
                auditoriaService.getAll(filtros),
                auditoriaService.getStats()
            ]);

            if (auditoriaRes.success) {
                setAuditoriaLogs(auditoriaRes.data.auditorias || auditoriaRes.data.logs || []);
            }
            
            if (statsRes.success) {
                setStats(statsRes.data);
            }

        } catch (error) {
            console.error('Error cargando datos de auditoría:', error);
            setError('Error cargando los datos de auditoría');
        } finally {
            setLoading(false);
        }
    };

    const getNivelBadgeClass = (nivel) => {
        switch (nivel?.toUpperCase()) {
            case 'CRITICAL': return 'bg-danger';
            case 'HIGH': return 'bg-warning';
            case 'MEDIUM': return 'bg-info';
            case 'LOW': return 'bg-success';
            default: return 'bg-secondary';
        }
    };

    const getAccionIcon = (accion) => {
        switch (accion?.toUpperCase()) {
            case 'CREATE': return 'bi bi-plus-circle';
            case 'UPDATE': return 'bi bi-pencil';
            case 'DELETE': return 'bi bi-trash';
            case 'LOGIN': return 'bi bi-box-arrow-in-right';
            case 'LOGOUT': return 'bi bi-box-arrow-left';
            default: return 'bi bi-activity';
        }
    };

    const handleFiltroChange = (e) => {
        const { name, value } = e.target;
        setFiltros(prev => ({
            ...prev,
            [name]: value,
            page: 1 // Reset page cuando cambian filtros
        }));
    };

    const limpiarFiltros = () => {
        setFiltros({
            accion: '',
            nivel: '',
            tabla_afectada: '',
            fecha_inicio: '',
            fecha_fin: '',
            usuario_id: '',
            page: 1,
            limit: 50
        });
    };

    const openDetailModal = async (log) => {
        setSelectedLog(log);
        
        // Por ahora, no cargar timeline ya que no está implementado en el backend
        setTimeline([]);
        
        setShowDetailModal(true);
    };

    const handleExport = async (e) => {
        e.preventDefault();
        try {
            const response = await auditoriaService.exportLogs(exportParams);
            
            if (exportParams.formato === 'csv') {
                // Crear descarga de archivo CSV
                const url = window.URL.createObjectURL(new Blob([response]));
                const link = document.createElement('a');
                link.href = url;
                link.setAttribute('download', `auditoria_${new Date().toISOString().split('T')[0]}.csv`);
                document.body.appendChild(link);
                link.click();
                link.remove();
            } else {
                // Mostrar JSON en una nueva ventana
                const dataStr = JSON.stringify(response, null, 2);
                const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
                const exportFileDefaultName = `auditoria_${new Date().toISOString().split('T')[0]}.json`;
                const linkElement = document.createElement('a');
                linkElement.setAttribute('href', dataUri);
                linkElement.setAttribute('download', exportFileDefaultName);
                linkElement.click();
            }
            
            alert('Exportación completada exitosamente');
            setShowExportModal(false);
        } catch (error) {
            console.error('Error exportando:', error);
            alert('Error en la exportación');
        }
    };

    const handleCleanup = async (e) => {
        e.preventDefault();
        
        if (!cleanupParams.confirmar) {
            alert('Debes confirmar la operación de limpieza');
            return;
        }
        
        try {
            const response = await auditoriaService.cleanupOldLogs(cleanupParams);
            if (response.success) {
                alert(`Limpieza completada. ${response.deletedCount} registros eliminados`);
                setShowCleanupModal(false);
                loadData(); // Recargar datos
            } else {
                alert('Error: ' + response.message);
            }
        } catch (error) {
            console.error('Error en limpieza:', error);
            alert('Error realizando la limpieza');
        }
    };

    const formatFecha = (fecha) => {
        return new Date(fecha).toLocaleString('es-ES');
    };


    if (!canAccess) {
        return (
            <div className="container-fluid">
                <div className="alert alert-danger">
                    <h4>Acceso Denegado</h4>
                    <p>No tienes permisos para acceder a esta sección. Solo los administradores pueden ver los logs de auditoría.</p>
                </div>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
                <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Cargando...</span>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="container-fluid">
                <div className="alert alert-danger">
                    <h4>Error</h4>
                    <p>{error}</p>
                    <button className="btn-standard-primary" onClick={loadData}>
                        Reintentar
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="container-fluid">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h2>
                    <i className="bi bi-shield-check me-2"></i>
                    Auditoría del Sistema
                </h2>
                <div className="d-flex gap-2">
                    <button 
                        className="btn-standard-primary btn-view"
                        onClick={() => setShowExportModal(true)}
                    >
                        <i className="bi bi-download me-2"></i>
                        Exportar
                    </button>
                    <button 
                        className="btn-standard-danger btn-delete"
                        onClick={() => setShowCleanupModal(true)}
                    >
                        <i className="bi bi-trash3 me-2"></i>
                        Limpiar
                    </button>
                </div>
            </div>

            {/* Estadísticas rápidas */}
            {stats && (
                <div className="row mb-4">
                    <div className="col-md-3">
                        <div className="card">
                            <div className="card-body text-center">
                                <h5 className="card-title">Total Eventos</h5>
                                <h2 className="text-primary">{stats.total}</h2>
                            </div>
                        </div>
                    </div>
                    <div className="col-md-3">
                        <div className="card">
                            <div className="card-body text-center">
                                <h5 className="card-title">Críticos</h5>
                                <h2 className="text-danger">{stats.criticos || 0}</h2>
                            </div>
                        </div>
                    </div>
                    <div className="col-md-3">
                        <div className="card">
                            <div className="card-body text-center">
                                <h5 className="card-title">Hoy</h5>
                                <h2 className="text-info">{stats.hoy || 0}</h2>
                            </div>
                        </div>
                    </div>
                    <div className="col-md-3">
                        <div className="card">
                            <div className="card-body text-center">
                                <h5 className="card-title">Esta Semana</h5>
                                <h2 className="text-success">{stats.semana || 0}</h2>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Filtros */}
            <div className="card mb-4">
                <div className="card-header">
                    <h5 className="mb-0">Filtros de Búsqueda</h5>
                </div>
                <div className="card-body">
                    <div className="row">
                        <div className="col-md-2">
                            <div className="mb-3">
                                <label className="form-label">Acción</label>
                                <select
                                    className="form-control"
                                    name="accion"
                                    value={filtros.accion}
                                    onChange={handleFiltroChange}
                                >
                                    <option value="">Todas</option>
                                    <option value="CREATE">Crear</option>
                                    <option value="UPDATE">Actualizar</option>
                                    <option value="DELETE">Eliminar</option>
                                    <option value="LOGIN">Login</option>
                                    <option value="LOGOUT">Logout</option>
                                </select>
                            </div>
                        </div>
                        <div className="col-md-2">
                            <div className="mb-3">
                                <label className="form-label">Nivel</label>
                                <select
                                    className="form-control"
                                    name="nivel"
                                    value={filtros.nivel}
                                    onChange={handleFiltroChange}
                                >
                                    <option value="">Todos</option>
                                    <option value="CRITICAL">Crítico</option>
                                    <option value="HIGH">Alto</option>
                                    <option value="MEDIUM">Medio</option>
                                    <option value="LOW">Bajo</option>
                                </select>
                            </div>
                        </div>
                        <div className="col-md-2">
                            <div className="mb-3">
                                <label className="form-label">Tabla</label>
                                <input
                                    type="text"
                                    className="form-control"
                                    name="tabla_afectada"
                                    value={filtros.tabla_afectada}
                                    onChange={handleFiltroChange}
                                    placeholder="ej: trabajador"
                                />
                            </div>
                        </div>
                        <div className="col-md-2">
                            <div className="mb-3">
                                <label className="form-label">Fecha Inicio</label>
                                <input
                                    type="date"
                                    className="form-control"
                                    name="fecha_inicio"
                                    value={filtros.fecha_inicio}
                                    onChange={handleFiltroChange}
                                />
                            </div>
                        </div>
                        <div className="col-md-2">
                            <div className="mb-3">
                                <label className="form-label">Fecha Fin</label>
                                <input
                                    type="date"
                                    className="form-control"
                                    name="fecha_fin"
                                    value={filtros.fecha_fin}
                                    onChange={handleFiltroChange}
                                />
                            </div>
                        </div>
                        <div className="col-md-2">
                            <div className="mb-3">
                                <label className="form-label">&nbsp;</label>
                                <div>
                                    <button 
                                        className="btn-standard-secondary btn-sm"
                                        onClick={limpiarFiltros}
                                    >
                                        <i className="bi bi-x-circle me-1"></i>
                                        Limpiar
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Tabla de logs de auditoría */}
            <div className="card">
                <div className="card-header">
                    <h5 className="mb-0">Registro de Auditoría</h5>
                </div>
                <div className="card-body">
                    <div className="table-responsive">
                        <table className="table table-striped table-hover">
                            <thead className="table-dark">
                                <tr>
                                    <th>Fecha</th>
                                    <th>Acción</th>
                                    <th>Nivel</th>
                                    <th>Usuario</th>
                                    <th>Tabla</th>
                                    <th>Descripción</th>
                                    <th>IP</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(auditoriaLogs || []).map(log => (
                                    <tr key={log.id}>
                                        <td>
                                            <small>{formatFecha(log.fecha_creacion)}</small>
                                        </td>
                                        <td>
                                            <i className={`${getAccionIcon(log.accion)} me-1`}></i>
                                            <small>{log.accion}</small>
                                        </td>
                                        <td>
                                            <span className={`badge ${getNivelBadgeClass(log.nivel)}`}>
                                                {log.nivel}
                                            </span>
                                        </td>
                                        <td>
                                            <small>{log.nombre_completo || 'Sistema'}</small>
                                        </td>
                                        <td>
                                            <small>{log.tabla_afectada || '-'}</small>
                                        </td>
                                        <td>
                                            <small title={log.descripcion}>
                                                {log.descripcion?.length > 50 
                                                    ? log.descripcion.substring(0, 50) + '...' 
                                                    : log.descripcion}
                                            </small>
                                        </td>
                                        <td>
                                            <small>{log.ip_address || '-'}</small>
                                        </td>
                                        <td>
                                            <button
                                                className="btn-standard-primary btn-view"
                                                title="Ver detalles"
                                                onClick={() => openDetailModal(log)}
                                            >
                                                <i className="bi bi-eye"></i>
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    
                    {(auditoriaLogs || []).length === 0 && (
                        <div className="text-center py-4">
                            <i className="bi bi-search display-4 text-muted"></i>
                            <p className="text-muted mt-2">No se encontraron registros con los filtros aplicados</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Modal Detalle de Log */}
            {showDetailModal && selectedLog && (
                <div className="modal show" style={{ display: 'block' }}>
                    <div className="modal-dialog modal-xl">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">
                                    <i className={`${getAccionIcon(selectedLog.accion)} me-2`}></i>
                                    Detalle de Evento de Auditoría
                                </h5>
                                <button 
                                    type="button" 
                                    className="btn-close"
                                    onClick={() => setShowDetailModal(false)}
                                ></button>
                            </div>
                            <div className="modal-body">
                                <div className="row">
                                    <div className="col-md-6">
                                        <h6>Información General</h6>
                                        <table className="table table-sm">
                                            <tbody>
                                                <tr>
                                                    <td><strong>ID:</strong></td>
                                                    <td>{selectedLog.id}</td>
                                                </tr>
                                                <tr>
                                                    <td><strong>Fecha:</strong></td>
                                                    <td>{formatFecha(selectedLog.fecha_creacion)}</td>
                                                </tr>
                                                <tr>
                                                    <td><strong>Acción:</strong></td>
                                                    <td>
                                                        <i className={`${getAccionIcon(selectedLog.accion)} me-1`}></i>
                                                        {selectedLog.accion}
                                                    </td>
                                                </tr>
                                                <tr>
                                                    <td><strong>Nivel:</strong></td>
                                                    <td>
                                                        <span className={`badge ${getNivelBadgeClass(selectedLog.nivel)}`}>
                                                            {selectedLog.nivel}
                                                        </span>
                                                    </td>
                                                </tr>
                                                <tr>
                                                    <td><strong>Usuario:</strong></td>
                                                    <td>{selectedLog.nombre_completo || 'Sistema'}</td>
                                                </tr>
                                                <tr>
                                                    <td><strong>Tabla Afectada:</strong></td>
                                                    <td>{selectedLog.tabla_afectada || '-'}</td>
                                                </tr>
                                                <tr>
                                                    <td><strong>Registro ID:</strong></td>
                                                    <td>{selectedLog.registro_id || '-'}</td>
                                                </tr>
                                                <tr>
                                                    <td><strong>IP Address:</strong></td>
                                                    <td>{selectedLog.ip_address || '-'}</td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>
                                    <div className="col-md-6">
                                        <h6>Descripción</h6>
                                        <div className="border p-3 mb-3" style={{maxHeight: '200px', overflowY: 'auto'}}>
                                            {selectedLog.descripcion}
                                        </div>
                                        
                                        {selectedLog.user_agent && (
                                            <>
                                                <h6>User Agent</h6>
                                                <div className="border p-2 mb-3" style={{fontSize: '0.8em', maxHeight: '100px', overflowY: 'auto'}}>
                                                    {selectedLog.user_agent}
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>
                                
                                {(selectedLog.datos_anteriores || selectedLog.datos_nuevos) && (
                                    <div className="row mt-3">
                                        {selectedLog.datos_anteriores && (
                                            <div className="col-md-6">
                                                <h6>Datos Anteriores</h6>
                                                <pre className="border p-3" style={{maxHeight: '300px', overflowY: 'auto', fontSize: '0.8em'}}>
                                                    {(() => {
                                                        try {
                                                            const data = typeof selectedLog.datos_anteriores === 'string' 
                                                                ? JSON.parse(selectedLog.datos_anteriores) 
                                                                : selectedLog.datos_anteriores;
                                                            return JSON.stringify(data, null, 2);
                                                        } catch (error) {
                                                            return selectedLog.datos_anteriores;
                                                        }
                                                    })()}
                                                </pre>
                                            </div>
                                        )}
                                        {selectedLog.datos_nuevos && (
                                            <div className="col-md-6">
                                                <h6>Datos Nuevos</h6>
                                                <pre className="border p-3" style={{maxHeight: '300px', overflowY: 'auto', fontSize: '0.8em'}}>
                                                    {(() => {
                                                        try {
                                                            const data = typeof selectedLog.datos_nuevos === 'string' 
                                                                ? JSON.parse(selectedLog.datos_nuevos) 
                                                                : selectedLog.datos_nuevos;
                                                            return JSON.stringify(data, null, 2);
                                                        } catch (error) {
                                                            return selectedLog.datos_nuevos;
                                                        }
                                                    })()}
                                                </pre>
                                            </div>
                                        )}
                                    </div>
                                )}
                                
                                {timeline.length > 0 && (
                                    <div className="mt-3">
                                        <h6>Timeline del Registro</h6>
                                        <div className="timeline-container" style={{maxHeight: '300px', overflowY: 'auto'}}>
                                            {timeline.map((event, index) => (
                                                <div key={index} className="border-start border-2 ps-3 pb-3">
                                                    <div className="d-flex justify-content-between">
                                                        <span className={`badge ${getNivelBadgeClass(event.nivel)}`}>
                                                            {event.accion}
                                                        </span>
                                                        <small className="text-muted">
                                                            {formatFecha(event.fecha_creacion)}
                                                        </small>
                                                    </div>
                                                    <p className="mb-0 mt-1">{event.descripcion}</p>
                                                    <small className="text-muted">
                                                        Por: {event.nombre_completo || 'Sistema'}
                                                    </small>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                            <div className="modal-footer">
                                <button 
                                    type="button" 
                                    className="btn-standard-secondary"
                                    onClick={() => setShowDetailModal(false)}
                                >
                                    Cerrar
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Export */}
            {showExportModal && (
                <div className="modal show" style={{ display: 'block' }}>
                    <div className="modal-dialog">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">Exportar Logs de Auditoría</h5>
                                <button 
                                    type="button" 
                                    className="btn-close"
                                    onClick={() => setShowExportModal(false)}
                                ></button>
                            </div>
                            <form onSubmit={handleExport}>
                                <div className="modal-body">
                                    <div className="mb-3">
                                        <label className="form-label">Formato</label>
                                        <select
                                            className="form-control"
                                            value={exportParams.formato}
                                            onChange={(e) => setExportParams(prev => ({...prev, formato: e.target.value}))}
                                        >
                                            <option value="json">JSON</option>
                                            <option value="csv">CSV</option>
                                        </select>
                                    </div>
                                    <div className="row">
                                        <div className="col-md-6">
                                            <div className="mb-3">
                                                <label className="form-label">Fecha Inicio</label>
                                                <input
                                                    type="date"
                                                    className="form-control"
                                                    value={exportParams.fecha_inicio}
                                                    onChange={(e) => setExportParams(prev => ({...prev, fecha_inicio: e.target.value}))}
                                                />
                                            </div>
                                        </div>
                                        <div className="col-md-6">
                                            <div className="mb-3">
                                                <label className="form-label">Fecha Fin</label>
                                                <input
                                                    type="date"
                                                    className="form-control"
                                                    value={exportParams.fecha_fin}
                                                    onChange={(e) => setExportParams(prev => ({...prev, fecha_fin: e.target.value}))}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label">Nivel Mínimo</label>
                                        <select
                                            className="form-control"
                                            value={exportParams.nivel}
                                            onChange={(e) => setExportParams(prev => ({...prev, nivel: e.target.value}))}
                                        >
                                            <option value="">Todos</option>
                                            <option value="CRITICAL">Crítico</option>
                                            <option value="HIGH">Alto</option>
                                            <option value="MEDIUM">Medio</option>
                                            <option value="LOW">Bajo</option>
                                        </select>
                                    </div>
                                    <div className="form-check">
                                        <input
                                            className="form-check-input"
                                            type="checkbox"
                                            checked={exportParams.incluir_datos}
                                            onChange={(e) => setExportParams(prev => ({...prev, incluir_datos: e.target.checked}))}
                                        />
                                        <label className="form-check-label">
                                            Incluir datos detallados (antes/después)
                                        </label>
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button 
                                        type="button" 
                                        className="btn-standard-secondary"
                                        onClick={() => setShowExportModal(false)}
                                    >
                                        Cancelar
                                    </button>
                                    <button type="submit" className="btn-standard-success">
                                        <i className="bi bi-download me-2"></i>
                                        Exportar
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Cleanup */}
            {showCleanupModal && (
                <div className="modal show" style={{ display: 'block' }}>
                    <div className="modal-dialog">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">Limpiar Logs Antiguos</h5>
                                <button 
                                    type="button" 
                                    className="btn-close"
                                    onClick={() => setShowCleanupModal(false)}
                                ></button>
                            </div>
                            <form onSubmit={handleCleanup}>
                                <div className="modal-body">
                                    <div className="alert alert-warning">
                                        <i className="bi bi-exclamation-triangle me-2"></i>
                                        Esta acción eliminará permanentemente los logs antiguos. No se puede deshacer.
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label">Días de Antigüedad</label>
                                        <input
                                            type="number"
                                            className="form-control"
                                            value={cleanupParams.dias_antiguedad}
                                            onChange={(e) => setCleanupParams(prev => ({...prev, dias_antiguedad: parseInt(e.target.value)}))}
                                            min="30"
                                            max="3650"
                                        />
                                        <div className="form-text">
                                            Se eliminarán logs más antiguos de {cleanupParams.dias_antiguedad} días
                                        </div>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label">Nivel Máximo a Eliminar</label>
                                        <select
                                            className="form-control"
                                            value={cleanupParams.nivel}
                                            onChange={(e) => setCleanupParams(prev => ({...prev, nivel: e.target.value}))}
                                        >
                                            <option value="LOW">Solo Bajo</option>
                                            <option value="MEDIUM">Hasta Medio</option>
                                            <option value="HIGH">Hasta Alto</option>
                                        </select>
                                        <div className="form-text">
                                            Los logs CRITICAL nunca se eliminan automáticamente
                                        </div>
                                    </div>
                                    <div className="form-check">
                                        <input
                                            className="form-check-input"
                                            type="checkbox"
                                            checked={cleanupParams.confirmar}
                                            onChange={(e) => setCleanupParams(prev => ({...prev, confirmar: e.target.checked}))}
                                        />
                                        <label className="form-check-label">
                                            Confirmo que quiero eliminar estos registros permanentemente
                                        </label>
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button 
                                        type="button" 
                                        className="btn-standard-secondary"
                                        onClick={() => setShowCleanupModal(false)}
                                    >
                                        Cancelar
                                    </button>
                                    <button 
                                        type="submit" 
                                        className="btn-standard-danger btn-delete"
                                        disabled={!cleanupParams.confirmar}
                                    >
                                        <i className="bi bi-trash3 me-2"></i>
                                        Limpiar Logs
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default GestionAuditoria;