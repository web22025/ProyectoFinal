import React, { useEffect, useState } from 'react';
import { useNotifications } from '../context/NotificationContext';

const NotificationToast = ({ notification, onClose, onAction }) => {
    const [isVisible, setIsVisible] = useState(false);
    const [isExiting, setIsExiting] = useState(false);

    useEffect(() => {
        // Mostrar toast con animación
        setTimeout(() => setIsVisible(true), 100);

        // Auto-cerrar después de un tiempo (excepto si es persistente)
        if (!notification.persistent) {
            const timeout = notification.priority === 'critical' ? 10000 : 5000;
            const timer = setTimeout(() => {
                handleClose();
            }, timeout);
            return () => clearTimeout(timer);
        }
    }, [notification.persistent, notification.priority]);

    const handleClose = () => {
        setIsExiting(true);
        setTimeout(() => {
            onClose(notification.id);
        }, 300);
    };

    const handleAction = () => {
        if (notification.actionUrl && onAction) {
            onAction(notification.actionUrl);
        }
        handleClose();
    };

    const getToastClass = () => {
        let baseClass = `toast-notification ${isVisible ? 'show' : ''} ${isExiting ? 'hide' : ''}`;
        
        switch (notification.priority) {
            case 'critical':
                return `${baseClass} toast-critical`;
            case 'high':
                return `${baseClass} toast-high`;
            case 'medium':
                return `${baseClass} toast-medium`;
            default:
                return `${baseClass} toast-info`;
        }
    };

    const getIcon = () => {
        switch (notification.type) {
            case 'MEDICAL_ALERT':
                return 'bi-shield-exclamation';
            case 'MEDICATION_EXPIRING':
                return 'bi-capsule';
            case 'REMINDER':
                return 'bi-bell';
            default:
                return 'bi-info-circle';
        }
    };

    return (
        <div className={getToastClass()}>
            <div className="toast-content">
                <div className="toast-header">
                    <i className={`bi ${getIcon()} toast-icon`}></i>
                    <span className="toast-title">{notification.title}</span>
                    <button
                        type="button"
                        className="toast-close"
                        onClick={handleClose}
                        aria-label="Close"
                    >
                        <i className="bi bi-x"></i>
                    </button>
                </div>
                
                <div className="toast-body">
                    <p className="toast-message">{notification.message}</p>
                    
                    {notification.details && (
                        <p className="toast-details">{notification.details}</p>
                    )}
                    
                    {notification.patientName && (
                        <div className="toast-patient">
                            <i className="bi bi-person-circle me-1"></i>
                            <span>{notification.patientName}</span>
                        </div>
                    )}
                </div>
                
                {notification.actionUrl && (
                    <div className="toast-actions">
                        <button
                            type="button"
                            className="btn btn-sm btn-outline-primary"
                            onClick={handleAction}
                        >
                            Ver detalles
                        </button>
                    </div>
                )}
            </div>
            
            {!notification.persistent && (
                <div className="toast-progress">
                    <div className="toast-progress-bar"></div>
                </div>
            )}
        </div>
    );
};

const NotificationToastContainer = () => {
    const { notifications } = useNotifications();
    const [activeToasts, setActiveToasts] = useState([]);

    useEffect(() => {
        // Mostrar solo las notificaciones más recientes como toasts
        const recentNotifications = notifications
            .filter(n => !n.read && n.showAsToast !== false)
            .slice(0, 3) // Máximo 3 toasts activos
            .map(n => ({ ...n, showAsToast: true }));

        setActiveToasts(recentNotifications);
    }, [notifications]);

    const handleCloseToast = (notificationId) => {
        setActiveToasts(prev => prev.filter(t => t.id !== notificationId));
    };

    const handleToastAction = (actionUrl) => {
        // Navegar a la URL especificada
        if (actionUrl && window.location) {
            window.location.hash = actionUrl;
        }
    };

    return (
        <div className="toast-container">
            {activeToasts.map((notification) => (
                <NotificationToast
                    key={notification.id}
                    notification={notification}
                    onClose={handleCloseToast}
                    onAction={handleToastAction}
                />
            ))}
        </div>
    );
};

export { NotificationToast, NotificationToastContainer };
export default NotificationToastContainer;