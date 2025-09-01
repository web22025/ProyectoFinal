import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { adultoMayorService, pagoService, medicamentoService, visitaService } from '../api';
import { useAuth } from '../context/AuthContext';
import AlertasPanel from './AlertasPanel';
import MedicalAlertsPanel from './MedicalAlertsPanel';
import OccupancyChart from './OccupancyChart';
import DailyActivitiesSummary from './DailyActivitiesSummary';
import Kpi from './Kpi';
import '../styles/theme.css';
import '../styles/professional-theme.css';

const Dashboard = () => {
    const [stats, setStats] = useState({
        totalAdultos: 0,
        totalHombres: 0,
        totalMujeres: 0,
        pagosPendientes: 0,
        visitasHoy: 0
    });
    const [resumenFinanciero, setResumenFinanciero] = useState({
        totalPendiente: 0,
        totalPagado: 0,
        pagosPendientes: 0,
        pagosVencidos: 0
    });
    const [medicamentosVencen, setMedicamentosVencen] = useState([]);
    const [visitasActivas, setVisitasActivas] = useState([]);
    const [loading, setLoading] = useState(true);
    const [lastUpdate, setLastUpdate] = useState(new Date());
    const [autoRefresh, setAutoRefresh] = useState(true);
    const intervalRef = useRef(null);
    const { user, hasRole, hasAnyRole } = useAuth();

    // Permisos según el rol - importante para proteger datos médicos
    const getPermisosUsuario = () => {
        const permisos = {
            admin: [
                'Ver todos los datos del sistema',
                'Crear, editar y eliminar registros',
                'Gestionar usuarios y trabajadores',
                'Acceso completo a pagos y subsidios',
                'Gestión completa de alertas',
                'Configuración del sistema'
            ],
            enfermeria: [
                'Ver todos los pacientes y medicamentos',
                'Crear y editar registros médicos',
                'Gestionar visitas y medicamentos',
                'Crear pagos y registrar subsidios',
                'Ver y gestionar alertas',
                'Consulta de historiales médicos'
            ],
            consulta: [
                'Ver información básica de pacientes',
                'Consultar contactos familiares',
                'Ver información de visitas',
                'Ver alertas del sistema',
                'Solo lectura en módulos permitidos'
            ],
            empleado: [
                'Ver información de pacientes',
                'Consultar y gestionar visitas',
                'Ver alertas del sistema',
                'Acceso a datos operativos',
                'Gestión básica de registros'
            ]
        };
        return permisos[user?.role] || [];
    };

    useEffect(() => {
        loadDashboardData();
        
        // Refrescar datos cada 30 segundos si está habilitado
        if (autoRefresh) {
            intervalRef.current = setInterval(() => {
                loadDashboardData(true); // refrescar sin mostrar spinner
            }, 30000);
        }
        
        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }
        };
    }, [autoRefresh]);

    const loadDashboardData = async (silent = false) => {
        try {
            if (!silent) {
                setLoading(true);
            }
            
            // Cargar diferentes datos según el rol del usuario
            if (hasAnyRole(['admin', 'enfermeria', 'empleado'])) {
                // Obtener números generales del centro
                try {
                    const statsResponse = await adultoMayorService.getStats();
                    if (statsResponse.success) {
                        setStats(statsResponse.data);
                    }
                } catch (error) {
                    console.log('Error cargando estadísticas:', error.message);
                }

                // Obtener información de pagos y finanzas
                try {
                    const financeResponse = await pagoService.getResumen();
                    if (financeResponse.success) {
                        // Datos financieros cargados correctamente
                        setResumenFinanciero(financeResponse.data);
                    }
                } catch (error) {
                    console.log('Error cargando resumen financiero:', error.message);
                }

                // Revisar medicamentos próximos a vencer
                try {
                    const medicamentosResponse = await medicamentoService.getExpiringSoon();
                    if (medicamentosResponse.success) {
                        setMedicamentosVencen(medicamentosResponse.data);
                    }
                } catch (error) {
                    console.log('Error cargando medicamentos:', error.message);
                }

                // Obtener visitantes que están actualmente en el centro
                try {
                    const visitasResponse = await visitaService.getActivas();
                    if (visitasResponse.success) {
                        setVisitasActivas(visitasResponse.data);
                    }
                } catch (error) {
                    console.log('Error cargando visitas:', error.message);
                }
            } else if (hasRole('consulta')) {
                // Usuarios de consulta solo ven estadísticas básicas
                try {
                    const statsResponse = await adultoMayorService.getStats();
                    if (statsResponse.success) {
                        setStats(statsResponse.data);
                    }
                } catch (error) {
                    console.log('Error cargando estadísticas:', error.message);
                }
                
                // También pueden ver quién está de visita
                try {
                    const visitasResponse = await visitaService.getActivas();
                    if (visitasResponse.success) {
                        setVisitasActivas(visitasResponse.data);
                    }
                } catch (error) {
                    console.log('Error cargando visitas:', error.message);
                }
            }

        } catch (error) {
            console.error('Error cargando datos del dashboard:', error);
        } finally {
            if (!silent) {
                setLoading(false);
            }
            setLastUpdate(new Date());
        }
    };

    if (loading) {
        return (
            <div className="d-flex flex-column justify-content-center align-items-center" style={{ 
                minHeight: '400px',
                background: 'var(--background)'
            }}>
                <div className="modern-spinner mb-3"></div>
                <h5 className="text-gradient">Cargando dashboard...</h5>
                <p style={{ color: 'var(--text-muted)' }}>Obteniendo datos del sistema</p>
            </div>
        );
    }

        return (
            <div className="fade-in-up" style={{ background: 'var(--background)', minHeight: '100vh', padding: 'var(--space-lg)' }}>
                {/* Encabezado principal del dashboard */}
                <div className="row mb-4">
                    <div className="col-12">
                        <div className="modern-card modern-card-elevated" style={{ 
                            background: 'var(--gradient-primary)',
                            color: 'white',
                            border: 'none',
                            borderRadius: 'var(--radius-2xl)',
                            boxShadow: 'var(--shadow-2xl)'
                        }}>
                            <div className="modern-card-body">
                                <div className="row align-items-center">
                                    <div className="col-md-6">
                                        <div className="d-flex align-items-center">
                                            <div style={{
                                                width: '4rem',
                                                height: '4rem',
                                                background: 'rgba(255, 255, 255, 0.15)',
                                                borderRadius: 'var(--radius-2xl)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                fontSize: '2rem',
                                                marginRight: 'var(--space-lg)',
                                                backdropFilter: 'blur(10px)',
                                                border: '1px solid rgba(255, 255, 255, 0.2)'
                                            }}>
                                                <i className="bi bi-heart-pulse"></i>
                                            </div>
                                            <div>
                                                <h1 className="mb-2 text-shadow" style={{
                                                    fontFamily: 'var(--font-family-display)',
                                                    fontSize: 'var(--font-size-3xl)',
                                                    fontWeight: 'var(--font-weight-bold)',
                                                    lineHeight: 'var(--line-height-tight)'
                                                }}>
                                                    ¡Bienvenido, {user?.name || user?.username}!
                                                </h1>
                                                <div className="mb-3">
                                                    <span className="modern-badge badge-success-modern me-2" style={{
                                                        background: 'rgba(255, 255, 255, 0.9)',
                                                        color: 'var(--primary-700)',
                                                        fontWeight: 'var(--font-weight-semibold)'
                                                    }}>{user?.role}</span>
                                                    <span className="modern-badge" style={{ 
                                                        background: 'rgba(255, 255, 255, 0.15)', 
                                                        color: 'white',
                                                        border: '1px solid rgba(255, 255, 255, 0.2)'
                                                    }}>
                                                        Centro de Adultos Mayores
                                                    </span>
                                                </div>
                                                <p style={{ 
                                                    color: 'rgba(255, 255, 255, 0.85)',
                                                    fontSize: 'var(--font-size-sm)',
                                                    fontWeight: 'var(--font-weight-medium)'
                                                }}>
                                                    📅 {new Date().toLocaleDateString('es-ES', { 
                                                        weekday: 'long', 
                                                        year: 'numeric', 
                                                        month: 'long', 
                                                        day: 'numeric' 
                                                    })}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="col-md-3">
                                        <div className="d-flex flex-column align-items-end">
                                            <div className="d-flex align-items-center mb-2">
                                                <div className="form-check form-switch me-3">
                                                    <input 
                                                        className="form-check-input" 
                                                        type="checkbox" 
                                                        id="autoRefreshSwitch"
                                                        checked={autoRefresh}
                                                        onChange={(e) => setAutoRefresh(e.target.checked)}
                                                    />
                                                    <label className="form-check-label text-white" htmlFor="autoRefreshSwitch">
                                                        <small>Actualización automática</small>
                                                    </label>
                                                </div>
                                                <button 
                                                    className="btn-standard-secondary"
                                                    style={{
                                                        background: 'rgba(255, 255, 255, 0.1)',
                                                        color: 'white',
                                                        border: '1px solid rgba(255, 255, 255, 0.2)',
                                                        backdropFilter: 'blur(10px)',
                                                        borderRadius: 'var(--radius-lg)',
                                                        padding: 'var(--space-sm)'
                                                    }}
                                                    onClick={() => loadDashboardData()}
                                                    disabled={loading}
                                                >
                                                    <i className={`bi bi-arrow-clockwise ${loading ? 'modern-spin' : ''}`}></i>
                                                </button>
                                            </div>
                                            <small style={{ color: 'rgba(255, 255, 255, 0.8)' }}>
                                                Última actualización: {lastUpdate.toLocaleTimeString('es-ES')}
                                            </small>
                                        </div>
                                    </div>
                                    <div className="col-md-3">
                                        <div className="dropdown">
                                            <button 
                                                className="btn-standard-primary w-100"
                                                style={{
                                                    background: 'rgba(255, 255, 255, 0.1)',
                                                    color: 'white',
                                                    border: '1px solid rgba(255, 255, 255, 0.2)',
                                                    backdropFilter: 'blur(10px)'
                                                }} 
                                                type="button" 
                                                data-bs-toggle="dropdown"
                                            >
                                                <i className="bi bi-shield-check me-2"></i>
                                                Ver mis permisos
                                            </button>
                                            <ul className="dropdown-menu dropdown-menu-end" style={{ minWidth: '300px' }}>
                                                <li><h6 className="dropdown-header">Permisos de {user?.role}</h6></li>
                                                {getPermisosUsuario().map((permiso, index) => (
                                                    <li key={index}>
                                                        <span className="dropdown-item-text">
                                                            <i className="bi bi-check-circle text-success me-2"></i>
                                                            <small>{permiso}</small>
                                                        </span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>            {/* Tarjetas con números importantes */}
            <div className="modern-grid modern-grid-4 stagger-children mb-4">
                <Kpi
                    icon="bi bi-people"
                    label="Total Adultos Mayores"
                    value={stats.totalAdultos || 0}
                    tone="brand"
                />
                
                <Kpi
                    icon="bi bi-person-check"
                    label="Hombres"
                    value={stats.totalHombres || 0}
                    tone="ok"
                />
                
                <Kpi
                    icon="bi bi-person-hearts"
                    label="Mujeres"
                    value={stats.totalMujeres || 0}
                    tone="warn"
                />
                
                <Kpi
                    icon="bi bi-door-open"
                    label="Visitas Activas"
                    value={visitasActivas.length || 0}
                    tone="brand"
                />
            </div>

            {/* Información financiera - solo para administradores y enfermería */}
            {hasAnyRole(['admin', 'enfermeria']) && (
                <div className="kpi-grid">
                    <Kpi
                        icon="bi bi-exclamation-triangle"
                        label="Total Pendiente"
                        value={resumenFinanciero.total_pendiente ? `₡${resumenFinanciero.total_pendiente.toLocaleString()}` : '₡0'}
                        tone="warn"
                    />
                    
                    <Kpi
                        icon="bi bi-check-circle"
                        label="Total Pagado"
                        value={resumenFinanciero.total_pagado ? `₡${resumenFinanciero.total_pagado.toLocaleString()}` : '₡0'}
                        tone="ok"
                    />
                    
                    <Kpi
                        icon="bi bi-clock"
                        label="Pagos Pendientes"
                        value={resumenFinanciero.pagos_pendientes || 0}
                        tone="brand"
                    />
                    
                    <Kpi
                        icon="bi bi-exclamation-circle"
                        label="Pagos Vencidos"
                        value={resumenFinanciero.pagos_vencidos || 0}
                        tone="danger"
                    />
                </div>
            )}

            {/* Sección especial para usuarios de consulta */}
            {hasRole('consulta') && (
                <div className="section">
                    <div className="section-header">
                        <h5>
                            <i className="bi bi-info-circle me-2"></i>
                            Panel de Consulta
                        </h5>
                    </div>
                    <div className="section-body">
                        <p className="text-muted mb-3">
                            Tu rol de <strong>consulta</strong> te permite acceder a información básica del sistema.
                            Utiliza el menú lateral para navegar a las secciones disponibles.
                        </p>
                        <div className="row">
                            <div className="col-md-6">
                                <h6>Módulos disponibles:</h6>
                                <ul className="list-unstyled">
                                    <li><i className="bi bi-check-circle text-success me-2"></i>Adultos Mayores (solo lectura)</li>
                                    <li><i className="bi bi-check-circle text-success me-2"></i>Contactos Familiares</li>
                                    <li><i className="bi bi-check-circle text-success me-2"></i>Visitas</li>
                                    <li><i className="bi bi-check-circle text-success me-2"></i>Alertas del Sistema</li>
                                </ul>
                            </div>
                            <div className="col-md-6">
                                <h6>Acciones rápidas:</h6>
                                <div className="d-grid gap-2">
                                    <Link to="/adultos-mayores" className="btn-standard-primary btn-sm btn-view">
                                        <i className="bi bi-people me-2"></i>Ver Adultos Mayores
                                    </Link>
                                    <Link to="/contactos-familiares" className="btn-standard-primary btn-sm btn-view">
                                        <i className="bi bi-person-lines-fill me-2"></i>Ver Contactos
                                    </Link>
                                    <Link to="/visitas" className="btn-standard-primary btn-sm btn-view">
                                        <i className="bi bi-door-open me-2"></i>Ver Visitas
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Gráficos y estadísticas avanzadas */}
            {hasAnyRole(['admin', 'enfermeria']) && (
                <div className="mb-4">
                    <div className="section">
                        <div className="section-header">
                            <h5>
                                <i className="bi bi-graph-up me-2"></i>
                                Gráficos de Ocupación y Estadísticas
                            </h5>
                        </div>
                        <div className="section-body">
                            <OccupancyChart stats={stats} visitasActivas={visitasActivas} />
                        </div>
                    </div>
                </div>
            )}

            <div className="row">
                {/* Alertas médicas mejoradas */}
                <div className="col-lg-6 mb-4">
                    <MedicalAlertsPanel />
                </div>

                {/* Resumen de actividades diarias */}
                <div className="col-lg-6 mb-4">
                    <DailyActivitiesSummary />
                </div>
            </div>

            <div className="row">
                {/* Alertas del sistema */}
                <div className="col-md-6 mb-4">
                    <AlertasPanel maxAlertas={6} />
                </div>

                {/* Control de medicamentos próximos a vencer */}
                {hasAnyRole(['admin', 'enfermeria', 'empleado']) && (
                    <div className="col-md-6 mb-4">
                        <div className="section">
                            <div className="section-header">
                                <h5>
                                    <i className="bi bi-exclamation-triangle me-2"></i>
                                    Medicamentos por Vencer
                                </h5>
                                <Link to="/medicamentos" className="btn-standard-primary btn-sm btn-view">
                                    Ver todos
                                </Link>
                            </div>
                            <div className="section-body">
                                {medicamentosVencen.length === 0 ? (
                                    <div className="empty-state">
                                        <i className="bi bi-check-circle"></i>
                                        <h6>Sin medicamentos por vencer</h6>
                                        <p>Todos los medicamentos están al día</p>
                                    </div>
                                ) : (
                                    <div className="list-group list-group-flush">
                                        {medicamentosVencen.slice(0, 5).map((medicamento, index) => (
                                            <div key={index} className="list-group-item d-flex justify-content-between align-items-start">
                                                <div>
                                                    <h6 className="mb-1">{medicamento.nombre_del_medicamento}</h6>
                                                    <small className="text-muted">
                                                        {medicamento.nombre_adulto} - Vence: {new Date(medicamento.fecha_fin).toLocaleDateString('es-ES')}
                                                    </small>
                                                </div>
                                                <span className="badge warn">Vence pronto</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Visitantes que están actualmente en el centro */}
                <div className="col-md-6 mb-4">
                    <div className="section">
                        <div className="section-header">
                            <h5>
                                <i className="bi bi-door-open me-2"></i>
                                Visitas Activas
                            </h5>
                            <Link to="/visitas" className="btn-standard-primary btn-sm btn-view">
                                Ver todas
                            </Link>
                        </div>
                        <div className="section-body">
                            {visitasActivas.length === 0 ? (
                                <div className="empty-state">
                                    <i className="bi bi-door-closed"></i>
                                    <h6>Sin visitas activas</h6>
                                    <p>No hay visitantes en el hogar</p>
                                </div>
                            ) : (
                                <div className="list-group list-group-flush">
                                    {visitasActivas.slice(0, 5).map((visita, index) => (
                                        <div key={index} className="list-group-item d-flex justify-content-between align-items-start">
                                            <div>
                                                <h6 className="mb-1">{visita.nombre_visitante}</h6>
                                                <small className="text-muted">
                                                    {visita.parentesco} - Entrada: {new Date(visita.hora_entrada).toLocaleTimeString('es-ES')}
                                                </small>
                                            </div>
                                            <span className="badge ok">Activa</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Información adicional para usuarios de consulta */}
                {hasRole('consulta') && (
                    <div className="col-md-6 mb-4">
                        <div className="section">
                            <div className="section-header">
                                <h5>
                                    <i className="bi bi-graph-up me-2"></i>
                                    Resumen de Información
                                </h5>
                            </div>
                            <div className="section-body">
                                <div className="row text-center">
                                    <div className="col-6 mb-3">
                                        <div className="border-end">
                                            <h4 className="text-primary">{stats.totalAdultos}</h4>
                                            <small className="text-muted">Total Residentes</small>
                                        </div>
                                    </div>
                                    <div className="col-6 mb-3">
                                        <h4 className="text-success">{visitasActivas.length}</h4>
                                        <small className="text-muted">Visitas Hoy</small>
                                    </div>
                                </div>
                                <hr />
                                <p className="text-muted mb-0">
                                    <i className="bi bi-info-circle me-2"></i>
                                    Datos actualizados en tiempo real
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Botones de acceso rápido a módulos principales */}
            {hasAnyRole(['admin', 'enfermeria']) && (
                <div className="section">
                    <div className="section-header">
                        <h5>
                            <i className="bi bi-lightning me-2"></i>
                            Accesos Rápidos
                        </h5>
                    </div>
                    <div className="section-body">
                        <div className="row">
                            <div className="col-md-3 mb-3">
                                <Link to="/adultos-mayores" className="btn-standard-primary w-100 btn-view">
                                    <i className="bi bi-people d-block mb-2" style={{ fontSize: '2rem' }}></i>
                                    Gestionar Adultos Mayores
                                </Link>
                            </div>
                            <div className="col-md-3 mb-3">
                                <Link to="/medicamentos" className="btn-standard-primary w-100 btn-view">
                                    <i className="bi bi-capsule d-block mb-2" style={{ fontSize: '2rem' }}></i>
                                    Medicamentos
                                </Link>
                            </div>
                            <div className="col-md-3 mb-3">
                                <Link to="/visitas" className="btn-standard-primary w-100 btn-view">
                                    <i className="bi bi-door-open d-block mb-2" style={{ fontSize: '2rem' }}></i>
                                    Registro de Visitas
                                </Link>
                            </div>
                            <div className="col-md-3 mb-3">
                                <Link to="/pagos" className="btn btn-outline-warning w-100">
                                    <i className="bi bi-credit-card d-block mb-2" style={{ fontSize: '2rem' }}></i>
                                    Gestión de Pagos
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Dashboard;
