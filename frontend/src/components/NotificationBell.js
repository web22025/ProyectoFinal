import React, { useState, useRef, useEffect } from 'react';
import { useNotifications } from '../context/NotificationContext';

const NotificationBell = ({ position = 'topbar' }) => {
    const {
        notifications,
        unreadCount,
        markAsRead,
        markAllAsRead,
        removeNotification,
        soundEnabled,
        toggleSound,
        requestNotificationPermission
    } = useNotifications();
    
    const [isOpen, setIsOpen] = useState(false);
    const [showSettings, setShowSettings] = useState(false);
    const dropdownRef = useRef(null);

    // Cerrar dropdown al hacer clic fuera
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
                setShowSettings(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const toggleDropdown = () => {
        setIsOpen(!isOpen);
        setShowSettings(false);
    };

    const handleMarkAllRead = () => {
        markAllAsRead();
    };

    const handleNotificationClick = (notification) => {
        if (!notification.read) {
            markAsRead(notification.id);
        }
        
        // Navegar a la URL de acción si existe
        if (notification.actionUrl) {
            window.location.hash = notification.actionUrl;
            setIsOpen(false);
        }
    };

    const handleRemoveNotification = (e, notificationId) => {
        e.stopPropagation();
        removeNotification(notificationId);
    };

    const formatTimeAgo = (timestamp) => {
        const now = new Date();
        const time = new Date(timestamp);
        const diffMs = now - time;
        const diffMinutes = Math.floor(diffMs / (1000 * 60));
        const diffHours = Math.floor(diffMinutes / 60);
        const diffDays = Math.floor(diffHours / 24);

        if (diffDays > 0) {
            return `hace ${diffDays} día${diffDays > 1 ? 's' : ''}`;
        } else if (diffHours > 0) {
            return `hace ${diffHours} hora${diffHours > 1 ? 's' : ''}`;
        } else if (diffMinutes > 0) {
            return `hace ${diffMinutes} minuto${diffMinutes > 1 ? 's' : ''}`;
        } else {
            return 'ahora mismo';
        }
    };

    const getNotificationIcon = (type) => {
        switch (type) {
            case 'MEDICAL_ALERT':
                return 'bi-shield-exclamation text-danger';
            case 'MEDICATION_EXPIRING':
                return 'bi-capsule text-warning';
            case 'REMINDER':
                return 'bi-bell text-info';
            default:
                return 'bi-info-circle text-primary';
        }
    };

    const getPriorityBadge = (priority) => {
        switch (priority) {
            case 'critical':
                return 'badge bg-danger';
            case 'high':
                return 'badge bg-warning';
            case 'medium':
                return 'badge bg-info';
            default:
                return 'badge bg-secondary';
        }
    };

    const handleRequestPermissions = async () => {
        const granted = await requestNotificationPermission();
        if (granted) {
            alert('Permisos de notificación concedidos');
        } else {
            alert('Permisos de notificación denegados');
        }
    };

    const recentNotifications = notifications.slice(0, 10); // Mostrar últimas 10

    return (
        <div className="notification-bell" ref={dropdownRef}>
            <button
                type="button"
                className="btn btn-link position-relative p-2"
                onClick={toggleDropdown}
                title="Notificaciones"
            >
                <i className={`bi bi-bell${unreadCount > 0 ? '-fill' : ''} fs-5`}></i>
                {unreadCount > 0 && (
                    <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                        {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                )}
            </button>

            {isOpen && (
                <div className="notification-dropdown">
                    <div className="notification-header">
                        <div className="d-flex justify-content-between align-items-center">
                            <h6 className="mb-0">
                                <i className="bi bi-bell me-2"></i>
                                Notificaciones
                            </h6>
                            <div className="dropdown-actions">
                                <button
                                    type="button"
                                    className="btn btn-sm btn-outline-secondary me-1"
                                    onClick={() => setShowSettings(!showSettings)}
                                    title="Configuración"
                                >
                                    <i className="bi bi-gear"></i>
                                </button>
                                {unreadCount > 0 && (
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-outline-primary"
                                        onClick={handleMarkAllRead}
                                        title="Marcar todas como leídas"
                                    >
                                        <i className="bi bi-check-all"></i>
                                    </button>
                                )}
                            </div>
                        </div>
                        
                        {unreadCount > 0 && (
                            <small className="text-muted">
                                {unreadCount} notificación{unreadCount > 1 ? 'es' : ''} sin leer
                            </small>
                        )}
                    </div>

                    {showSettings && (
                        <div className="notification-settings">
                            <div className="d-flex justify-content-between align-items-center py-2">
                                <span>Sonidos</span>
                                <div className="form-check form-switch">
                                    <input
                                        className="form-check-input"
                                        type="checkbox"
                                        id="soundToggle"
                                        checked={soundEnabled}
                                        onChange={toggleSound}
                                    />
                                </div>
                            </div>
                            <button
                                type="button"
                                className="btn btn-sm btn-outline-info w-100"
                                onClick={handleRequestPermissions}
                            >
                                <i className="bi bi-shield-check me-1"></i>
                                Activar notificaciones del navegador
                            </button>
                        </div>
                    )}

                    <div className="notification-list">
                        {recentNotifications.length === 0 ? (
                            <div className="notification-empty">
                                <i className="bi bi-bell-slash"></i>
                                <p>No hay notificaciones</p>
                            </div>
                        ) : (
                            recentNotifications.map((notification) => (
                                <div
                                    key={notification.id}
                                    className={`notification-item ${!notification.read ? 'unread' : ''}`}
                                    onClick={() => handleNotificationClick(notification)}
                                >
                                    <div className="notification-content">
                                        <div className="notification-main">
                                            <div className="notification-icon">
                                                <i className={`bi ${getNotificationIcon(notification.type)}`}></i>
                                            </div>
                                            <div className="notification-text">
                                                <div className="notification-title">
                                                    {notification.title}
                                                    <span className={getPriorityBadge(notification.priority)}>
                                                        {notification.priority}
                                                    </span>
                                                </div>
                                                <div className="notification-message">
                                                    {notification.message}
                                                </div>
                                                {notification.details && (
                                                    <div className="notification-details">
                                                        {notification.details}
                                                    </div>
                                                )}
                                                <div className="notification-meta">
                                                    <small className="text-muted">
                                                        {formatTimeAgo(notification.timestamp)}
                                                    </small>
                                                    {notification.patientName && (
                                                        <small className="text-primary ms-2">
                                                            <i className="bi bi-person me-1"></i>
                                                            {notification.patientName}
                                                        </small>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            className="btn btn-sm btn-outline-danger notification-remove"
                                            onClick={(e) => handleRemoveNotification(e, notification.id)}
                                            title="Eliminar notificación"
                                        >
                                            <i className="bi bi-x"></i>
                                        </button>
                                    </div>
                                    {!notification.read && <div className="unread-indicator"></div>}
                                </div>
                            ))
                        )}
                    </div>

                    {notifications.length > 10 && (
                        <div className="notification-footer">
                            <button
                                type="button"
                                className="btn btn-sm btn-link w-100"
                                onClick={() => {
                                    window.location.hash = '/notificaciones';
                                    setIsOpen(false);
                                }}
                            >
                                Ver todas las notificaciones
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default NotificationBell;