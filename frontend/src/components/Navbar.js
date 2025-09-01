import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AlertasPanel from './AlertasPanel';
import NotificationBell from './NotificationBell';
import '../styles/professional-theme.css';

const Navbar = () => {
    const { user, logout, hasRole, hasAnyRole } = useAuth();
    const [showUserMenu, setShowUserMenu] = useState(false);
    const dropdownRef = useRef(null);
    const buttonRef = useRef(null);

    // Manejo mejorado del dropdown de usuario
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target) &&
                buttonRef.current && !buttonRef.current.contains(event.target)) {
                setShowUserMenu(false);
            }
        };

        const handleEscapeKey = (event) => {
            if (event.key === 'Escape') {
                setShowUserMenu(false);
                buttonRef.current?.focus();
            }
        };

        const handleKeyNavigation = (event) => {
            if (!showUserMenu) return;

            const menuItems = dropdownRef.current?.querySelectorAll('[role="menuitem"]');
            if (!menuItems) return;

            const currentIndex = Array.from(menuItems).findIndex(item => item === document.activeElement);

            if (event.key === 'ArrowDown') {
                event.preventDefault();
                const nextIndex = currentIndex < menuItems.length - 1 ? currentIndex + 1 : 0;
                menuItems[nextIndex].focus();
            } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                const prevIndex = currentIndex > 0 ? currentIndex - 1 : menuItems.length - 1;
                menuItems[prevIndex].focus();
            } else if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                document.activeElement.click();
            }
        };

        if (showUserMenu) {
            document.addEventListener('mousedown', handleClickOutside);
            document.addEventListener('keydown', handleEscapeKey);
            document.addEventListener('keydown', handleKeyNavigation);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleEscapeKey);
            document.removeEventListener('keydown', handleKeyNavigation);
        };
    }, [showUserMenu]);

    const toggleUserMenu = () => {
        setShowUserMenu(prev => !prev);
    };

    const closeUserMenu = () => {
        setShowUserMenu(false);
    };

    const handleLogout = () => {
        console.log('handleLogout ejecutado');
        console.log('Función logout disponible:', typeof logout);
        closeUserMenu();
        logout();
    };

    return (
        <nav className="modern-navbar navbar navbar-expand-lg" style={{
            background: 'var(--surface)',
            boxShadow: 'var(--shadow-lg)',
            borderBottom: '1px solid var(--border)',
            padding: 'var(--space-md) 0',
            backdropFilter: 'blur(20px)',
            position: 'sticky',
            top: 0,
            zIndex: 'var(--z-sticky)'
        }}>
            <div className="container-fluid">
                <Link className="navbar-brand d-flex align-items-center" to="/dashboard" style={{
                    color: 'var(--text-primary)',
                    textDecoration: 'none',
                    transition: 'all var(--transition-fast)'
                }}>
                    <div style={{
                        width: '3rem',
                        height: '3rem',
                        background: 'var(--gradient-primary)',
                        borderRadius: 'var(--radius-xl)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 'var(--space-md)',
                        color: 'white',
                        fontSize: '1.25rem',
                        boxShadow: 'var(--shadow-md)',
                        transition: 'all var(--transition-fast)'
                    }}>
                        🏥
                    </div>
                    <div>
                        <div style={{
                            fontFamily: 'var(--font-family-display)',
                            fontSize: 'var(--font-size-lg)',
                            fontWeight: 'var(--font-weight-bold)',
                            background: 'var(--gradient-primary)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                            backgroundClip: 'text',
                            lineHeight: 'var(--line-height-tight)'
                        }}>
                            Centro de Adultos Mayores
                        </div>
                        <div style={{
                            fontSize: 'var(--font-size-xs)',
                            color: 'var(--text-muted)',
                            fontWeight: 'var(--font-weight-medium)'
                        }}>
                            Sistema de Gestión Integral
                        </div>
                    </div>
                </Link>

                <button 
                    className="navbar-toggler" 
                    type="button" 
                    data-bs-toggle="collapse" 
                    data-bs-target="#navbarNav"
                >
                    <span className="navbar-toggler-icon"></span>
                </button>

                <div className="collapse navbar-collapse" id="navbarNav" style={{ overflow: 'visible' }}>
                    <div className="navbar-nav ms-auto align-items-center">
                        {/* Search Bar */}
                        <div className="nav-item me-4 d-none d-lg-block">
                            <div style={{ position: 'relative' }}>
                                <input 
                                    type="text" 
                                    className="modern-input" 
                                    placeholder="Buscar paciente, medicamento..."
                                    style={{
                                        width: '100%',
                                        maxWidth: '280px',
                                        paddingLeft: 'var(--space-xl)',
                                        fontSize: 'var(--font-size-sm)',
                                        background: 'var(--gray-50)',
                                        border: '1px solid var(--border)'
                                    }}
                                />
                                <i 
                                    className="bi bi-search" 
                                    style={{
                                        position: 'absolute',
                                        left: 'var(--space-md)',
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        color: 'var(--text-muted)'
                                    }}
                                />
                            </div>
                        </div>

                        {/* Panel de notificaciones */}
                        <div className="nav-item me-3">
                            <NotificationBell />
                        </div>
                        
                        {/* Botón de consulta pública de historial */}
                        <div className="nav-item me-3 d-none d-md-block">
                            <Link 
                                to="/consulta-historial" 
                                className="modern-btn modern-btn-outline"
                                style={{
                                    fontSize: 'var(--font-size-sm)',
                                    padding: 'var(--space-sm) var(--space-md)'
                                }}
                            >
                                <i className="bi bi-search me-2"></i>
                                Consultar Historial
                            </Link>
                        </div>
                        
                        {/* User Menu */}
                        <div className="nav-item dropdown" style={{ position: 'relative', overflow: 'visible' }}>
                            <button 
                                ref={buttonRef}
                                className="modern-btn modern-btn-ghost d-flex align-items-center"
                                style={{
                                    padding: 'var(--space-sm) var(--space-md)',
                                    background: showUserMenu ? 'var(--primary-50)' : 'var(--gray-50)',
                                    border: `1px solid ${showUserMenu ? 'var(--primary-300)' : 'var(--border)'}`,
                                    borderRadius: 'var(--radius-xl)',
                                    transition: 'all var(--transition-fast)'
                                }}
                                onClick={toggleUserMenu}
                                aria-expanded={showUserMenu}
                                aria-haspopup="true"
                                aria-label="Menú de usuario"
                            >
                                <div style={{
                                    width: '2.5rem',
                                    height: '2.5rem',
                                    background: 'var(--gradient-secondary)',
                                    borderRadius: '50%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: 'white',
                                    marginRight: 'var(--space-sm)',
                                    fontSize: 'var(--font-size-sm)',
                                    fontWeight: 'var(--font-weight-bold)'
                                }}>
                                    {(user?.name || user?.username)?.charAt(0)?.toUpperCase()}
                                </div>
                                <div className="text-start d-none d-lg-block">
                                    <div style={{ 
                                        fontSize: 'var(--font-size-sm)', 
                                        fontWeight: 'var(--font-weight-semibold)',
                                        color: 'var(--text-primary)',
                                        lineHeight: 'var(--line-height-tight)'
                                    }}>
                                        {user?.name || user?.username}
                                    </div>
                                    <div style={{
                                        fontSize: 'var(--font-size-xs)',
                                        color: 'var(--text-muted)',
                                        textTransform: 'capitalize'
                                    }}>
                                        {user?.role}
                                    </div>
                                </div>
                                <i className="bi bi-chevron-down ms-2" style={{
                                    fontSize: 'var(--font-size-xs)',
                                    color: 'var(--text-muted)',
                                    transition: 'transform var(--transition-fast)',
                                    transform: showUserMenu ? 'rotate(180deg)' : 'rotate(0deg)'
                                }}></i>
                            </button>
                            
                            {showUserMenu && (
                                <div 
                                    ref={dropdownRef}
                                    className="user-dropdown-menu"
                                    style={{
                                        position: 'absolute',
                                        top: '100%',
                                        right: 0,
                                        marginTop: 'var(--space-xs)',
                                        background: 'var(--surface)',
                                        border: '1px solid var(--border)',
                                        borderRadius: 'var(--radius-xl)',
                                        boxShadow: 'var(--shadow-xl)',
                                        minWidth: '220px',
                                        overflow: 'hidden',
                                        zIndex: 9999
                                    }}
                                    role="menu"
                                    aria-labelledby="user-menu-button"
                                >
                                    {/* User Info Header */}
                                    <div style={{
                                        padding: 'var(--space-lg)',
                                        background: 'var(--gradient-primary)',
                                        color: 'white'
                                    }}>
                                        <div style={{
                                            fontWeight: 'var(--font-weight-semibold)',
                                            fontSize: 'var(--font-size-sm)'
                                        }}>
                                            {user?.name || user?.username}
                                        </div>
                                        <div style={{
                                            fontSize: 'var(--font-size-xs)',
                                            opacity: 0.9
                                        }}>
                                            {user?.email || 'usuario@sistema.com'}
                                        </div>
                                    </div>
                                    
                                    {/* Menu Items */}
                                    <div style={{ padding: 'var(--space-sm)' }}>
                                        <Link 
                                            to="/perfil" 
                                            onClick={closeUserMenu}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 'var(--space-sm)',
                                                padding: 'var(--space-sm) var(--space-md)',
                                                color: 'var(--text-secondary)',
                                                textDecoration: 'none',
                                                borderRadius: 'var(--radius-lg)',
                                                fontSize: 'var(--font-size-sm)',
                                                transition: 'all var(--transition-fast)'
                                            }}
                                            onMouseEnter={(e) => {
                                                e.target.style.background = 'var(--primary-50)';
                                                e.target.style.color = 'var(--primary-700)';
                                            }}
                                            onMouseLeave={(e) => {
                                                e.target.style.background = 'transparent';
                                                e.target.style.color = 'var(--text-secondary)';
                                            }}
                                            role="menuitem"
                                            tabIndex={showUserMenu ? 0 : -1}
                                        >
                                            <i className="bi bi-person"></i>
                                            Mi Perfil
                                        </Link>
                                        
                                        <Link 
                                            to="/configuracion" 
                                            onClick={closeUserMenu}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 'var(--space-sm)',
                                                padding: 'var(--space-sm) var(--space-md)',
                                                color: 'var(--text-secondary)',
                                                textDecoration: 'none',
                                                borderRadius: 'var(--radius-lg)',
                                                fontSize: 'var(--font-size-sm)',
                                                transition: 'all var(--transition-fast)'
                                            }}
                                            onMouseEnter={(e) => {
                                                e.target.style.background = 'var(--primary-50)';
                                                e.target.style.color = 'var(--primary-700)';
                                            }}
                                            onMouseLeave={(e) => {
                                                e.target.style.background = 'transparent';
                                                e.target.style.color = 'var(--text-secondary)';
                                            }}
                                            role="menuitem"
                                            tabIndex={showUserMenu ? 0 : -1}
                                        >
                                            <i className="bi bi-gear"></i>
                                            Configuración
                                        </Link>
                                        
                                        <hr style={{
                                            margin: 'var(--space-sm) 0',
                                            border: 'none',
                                            borderTop: '1px solid var(--border)'
                                        }} />
                                        
                                        <button 
                                            onClick={handleLogout}
                                            role="menuitem"
                                            tabIndex={showUserMenu ? 0 : -1}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 'var(--space-sm)',
                                                padding: 'var(--space-sm) var(--space-md)',
                                                color: 'var(--error)',
                                                background: 'transparent',
                                                border: 'none',
                                                borderRadius: 'var(--radius-lg)',
                                                fontSize: 'var(--font-size-sm)',
                                                cursor: 'pointer',
                                                width: '100%',
                                                textAlign: 'left',
                                                transition: 'all var(--transition-fast)'
                                            }}
                                            onMouseEnter={(e) => {
                                                e.target.style.background = '#fee2e2';
                                            }}
                                            onMouseLeave={(e) => {
                                                e.target.style.background = 'transparent';
                                            }}
                                        >
                                            <i className="bi bi-box-arrow-right"></i>
                                            Cerrar Sesión
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
