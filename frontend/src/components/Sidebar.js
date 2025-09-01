import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../styles/professional-theme.css';

const Sidebar = () => {
    const location = useLocation();
    const { hasAnyRole, user } = useAuth();

    const menuSections = [
        {
            title: 'Principal',
            items: [
                {
                    path: '/dashboard',
                    icon: 'bi-speedometer2',
                    label: 'Dashboard',
                    roles: ['admin', 'enfermeria', 'consulta'],
                    description: 'Vista general del sistema'
                }
            ]
        },
        {
            title: 'Gestión de Pacientes',
            items: [
                {
                    path: '/adultos-mayores',
                    icon: 'bi-people',
                    label: 'Adultos Mayores',
                    roles: ['admin', 'enfermeria', 'consulta'],
                    description: 'Gestión de residentes'
                },
                {
                    path: '/gestion-medica',
                    icon: 'bi-heart-pulse',
                    label: 'Gestión Médica Integral',
                    roles: ['admin', 'enfermeria', 'consulta'],
                    description: '🏥 RF #3 - Historial completo, revisiones y consulta por cédula'
                },
                {
                    path: '/medicamentos',
                    icon: 'bi-capsule',
                    label: 'Medicamentos',
                    roles: ['admin', 'enfermeria'],
                    description: 'Control farmacológico'
                }
            ]
        },
        {
            title: 'Operaciones',
            items: [
                {
                    path: '/visitas',
                    icon: 'bi-door-open',
                    label: 'Registro de Visitas',
                    roles: ['admin', 'enfermeria', 'consulta'],
                    description: 'Control de visitantes'
                },
                {
                    path: '/pagos',
                    icon: 'bi-credit-card',
                    label: 'Pagos',
                    roles: ['admin'],
                    description: 'Gestión financiera'
                },
            ]
        },
        {
            title: 'Administración',
            items: [
                {
                    path: '/personal',
                    icon: 'bi-people-fill',
                    label: 'Gestión de Personal',
                    roles: ['admin', 'enfermeria', 'consulta'],
                    description: 'Empleados y trabajadores'
                },
                {
                    path: '/auditoria',
                    icon: 'bi-shield-check',
                    label: 'Auditoría',
                    roles: ['admin'],
                    description: 'Registro de actividades'
                },
                {
                    path: '/roles',
                    icon: 'bi-shield-lock',
                    label: 'Roles y Permisos',
                    roles: ['admin'],
                    description: 'Control de acceso'
                }
            ]
        }
    ];

    return (
        <div className="col-md-3 col-lg-2 d-md-block modern-sidebar collapse" style={{
            background: 'var(--surface)',
            boxShadow: 'var(--shadow-lg)',
            borderRight: '1px solid var(--border)',
            minHeight: '100vh'
        }}>
            <div className="position-sticky fade-in-left" style={{ top: '0', padding: 'var(--space-lg) 0' }}>
                {/* Logo y nombre del centro */}
                <div style={{ 
                    padding: '0 var(--space-lg)', 
                    marginBottom: 'var(--space-xl)',
                    textAlign: 'center'
                }}>
                    <div style={{
                        width: '60px',
                        height: '60px',
                        background: 'var(--gradient-primary)',
                        borderRadius: 'var(--radius-2xl)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.5rem',
                        color: 'white',
                        margin: '0 auto var(--space-md)',
                        boxShadow: 'var(--shadow-lg)'
                    }}>
                        <i className="bi bi-heart-pulse"></i>
                    </div>
                    <h6 style={{
                        fontFamily: 'var(--font-family-display)',
                        fontWeight: 'var(--font-weight-bold)',
                        fontSize: 'var(--font-size-sm)',
                        color: 'var(--text-primary)',
                        margin: 0,
                        lineHeight: 'var(--line-height-tight)'
                    }}>
                        Centro de
                    </h6>
                    <p style={{
                        fontSize: 'var(--font-size-xs)',
                        color: 'var(--text-secondary)',
                        margin: 0,
                        fontWeight: 'var(--font-weight-medium)'
                    }}>
                        Adultos Mayores
                    </p>
                </div>

                {/* Menú de navegación por secciones */}
                <div style={{ padding: '0 var(--space-md)' }}>
                    {menuSections.map((section, sectionIndex) => {
                        // Solo mostrar opciones que el usuario puede usar
                        const visibleItems = section.items.filter(item => hasAnyRole(item.roles));
                        
                        if (visibleItems.length === 0) return null;
                        
                        return (
                            <div key={section.title} style={{ marginBottom: 'var(--space-xl)' }}>
                                <h6 style={{ 
                                    color: 'var(--text-muted)', 
                                    textTransform: 'uppercase', 
                                    fontSize: 'var(--font-size-xs)',
                                    fontWeight: 'var(--font-weight-semibold)',
                                    letterSpacing: '0.05em',
                                    marginBottom: 'var(--space-md)',
                                    paddingLeft: 'var(--space-sm)'
                                }}>
                                    {section.title}
                                </h6>
                                
                                <nav>
                                    {visibleItems.map((item) => {
                                        const isActive = location.pathname === item.path;
                                        
                                        return (
                                            <Link
                                                key={item.path}
                                                className={`modern-nav-link ${isActive ? 'active' : ''}`}
                                                to={item.path}
                                                style={{
                                                    marginBottom: 'var(--space-xs)',
                                                    padding: 'var(--space-sm) var(--space-md)',
                                                    borderRadius: 'var(--radius-lg)',
                                                    textDecoration: 'none',
                                                    fontSize: 'var(--font-size-sm)',
                                                    fontWeight: isActive ? 'var(--font-weight-semibold)' : 'var(--font-weight-medium)',
                                                    position: 'relative'
                                                }}
                                                title={item.description}
                                            >
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)' }}>
                                                    <i className={`bi ${item.icon}`} style={{ 
                                                        fontSize: '1.1rem',
                                                        width: '20px',
                                                        textAlign: 'center'
                                                    }}></i>
                                                    <span style={{ flex: 1 }}>{item.label}</span>
                                                    {isActive && (
                                                        <div style={{
                                                            width: '6px',
                                                            height: '6px',
                                                            borderRadius: '50%',
                                                            background: 'currentColor'
                                                        }} />
                                                    )}
                                                </div>
                                            </Link>
                                        );
                                    })}
                                </nav>
                            </div>
                        );
                    })}
                </div>

                {/* Información de seguridad del sistema */}
                <div style={{ 
                    padding: '0 var(--space-lg)',
                    marginTop: 'var(--space-xl)',
                    borderTop: '1px solid var(--border)',
                    paddingTop: 'var(--space-lg)'
                }}>
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-sm)',
                        padding: 'var(--space-sm)',
                        background: 'var(--secondary-50)',
                        borderRadius: 'var(--radius-lg)',
                        border: '1px solid var(--secondary-200)'
                    }}>
                        <i className="bi bi-shield-check" style={{ 
                            color: 'var(--secondary-600)',
                            fontSize: 'var(--font-size-sm)'
                        }}></i>
                        <div>
                            <div style={{
                                fontSize: 'var(--font-size-xs)',
                                fontWeight: 'var(--font-weight-semibold)',
                                color: 'var(--secondary-700)'
                            }}>
                                Sistema Seguro
                            </div>
                            <div style={{
                                fontSize: 'var(--font-size-xs)',
                                color: 'var(--secondary-600)'
                            }}>
                                Protegido 24/7
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Sidebar;
