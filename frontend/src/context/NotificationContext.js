import React, { createContext, useContext, useEffect, useState } from 'react';
import notificationService from '../services/notificationService';

const NotificationContext = createContext();

export const useNotifications = () => {
    const context = useContext(NotificationContext);
    if (!context) {
        throw new Error('useNotifications must be used within a NotificationProvider');
    }
    return context;
};

export const NotificationProvider = ({ children }) => {
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [isPolling, setIsPolling] = useState(false);
    const [soundEnabled, setSoundEnabled] = useState(true);

    // Configurar listener del servicio de notificaciones
    useEffect(() => {
        const unsubscribe = notificationService.addListener((event) => {
            handleNotificationEvent(event);
        });

        // Cargar notificaciones existentes
        setNotifications(notificationService.getNotifications());
        setUnreadCount(notificationService.getUnreadCount());

        return unsubscribe;
    }, []);

    // Manejar eventos del servicio de notificaciones
    const handleNotificationEvent = (event) => {
        switch (event.type) {
            case 'NEW_NOTIFICATION':
                setNotifications(notificationService.getNotifications());
                setUnreadCount(event.totalUnread);
                
                // Reproducir sonido si está habilitado
                if (soundEnabled && event.notification.sound) {
                    playNotificationSound(event.notification.priority);
                }
                
                // Mostrar notificación del navegador si es crítica
                if (event.notification.priority === 'critical' && 'Notification' in window) {
                    if (Notification.permission === 'granted') {
                        new Notification(event.notification.title, {
                            body: event.notification.message,
                            icon: '/favicon.ico',
                            badge: '/favicon.ico',
                            tag: event.notification.id,
                            requireInteraction: true
                        });
                    }
                }
                break;

            case 'NOTIFICATION_READ':
            case 'ALL_NOTIFICATIONS_READ':
            case 'NOTIFICATIONS_CLEANED':
            case 'NOTIFICATION_REMOVED':
                setNotifications(notificationService.getNotifications());
                setUnreadCount(event.totalUnread);
                break;

            default:
                break;
        }
    };

    // Reproducir sonido de notificación
    const playNotificationSound = (priority = 'medium') => {
        try {
            const audio = new Audio();
            
            // Diferentes sonidos según la prioridad
            switch (priority) {
                case 'critical':
                    // Sonido de alerta crítica (más urgente)
                    audio.src = 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8+OZQQQKY7Dv7aJNEwtXpd/rtuQcBjaq2/LJeSsFJ3nD8N2QQAQFaLTq8qZOEwxWqN3rt+YaAjir3fHKdyoEKHnC8N2QQAQSb7Tq8qZOEwtRpto3qt+Qt+cUBTKp2/LNdigGJHfH8+OZQQQKY7Dv7aJNEwtXpN3xt+kUBTWu2/LNeTkFJnTE8N2QQgQGY7Hv7aJNEwtXpd7rt+kUBSup2/LNeSsFJHfI8+CZQAQIY7Dv7aFNEwlVpN7rt+kUBTap2/LNeSsFJHfI8+OZQAQIY7Dv7qFNEwtWpN7rt+kTBTap2/LNeSsFJHfH8+OZQAQIY7Dv7qJNEwtWpN7rt+kTBTap2/LNeSsFJHfH8+OZQAQIY7Dv7qJNEwtWpN7rt+kTBTap2/LNeSsFJHfH8+OZQAQIY7Dv7qJNEwtWpN7rt+kTBTap2/LNeSsFJHfH8+OZQAQIY7Dv7qJNEwtWpN7rt+kTBTap2/LNeSsFJHfH8+OZQAQIYrDv7qJNEwtWpN7rt+kTBTap2/LNeSsFJHfH8+OZQAQIYrDv7qJNEwtWpN7rt+kTBTap2/LNeSsFJHfH8+OZQAQIYrDv7qJNEwtWpN7rt+kTBTap2/LNeSsFJHfH8+OZQAQIY7Dv7qJNEwtWpN7rt+kTBTap2/LNeSsFJHfH8+OZQAQIY7Dv7qJNEwtWpN7rt+kTBTap2/LNeSsFJHfH8+OZQA==';
                    break;
                case 'high':
                    // Sonido de alerta alta
                    audio.src = 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8+OZQQQKY7Dv7aJNEwtXpd/rtuQcBjaq2/LJeSsFJ3nD8N2QQAQFaLTq8qZOEwxWqN3rt+YaAjir3fHKdyoEKHnC8N2QQAQSb7Tq8qZOEwtRpto3qtÇut+cUBTKp2/LNdigGJHfH8+OZQQQKY7Dv7aJNEwtXpN3xt+kUBTWu2/LNeTkFJnTE8N2QQgQGY7Hv7aJNEwtXpd7rt+kUBSup2/LNeSsFJHfI8+CZQAQIY7Dv7aFNEwlVpN7rt+kUBTap2/LNeSsFJHfI8+OZQAQIY7Dv7qFNEwtWpN7rt+kTBTap2/LNeSsFJHfH8+OZQAQIY7Dv7qJNEwtWpN7rt+kTBTap2/LNeSsFJHfH8+OZQAQIY7Dv7qJNEwtWpN7rt+kTBTap2/LNeSsFJHfH8+OZQAQIY7Dv7qJNEwtWpN7rt+kTBTap2/LNeSsFJHfH8+OZQAQIY7Dv7qJNEwtWpN7rt+kTBTap2/LNeSsFJHfH8+OZQAQIY7Dv7qJNEwtWpN7rt+kTBTap2/LNeSsFJHfH8+OZQA==';
                    break;
                default:
                    // Sonido suave para notificaciones normales
                    audio.src = 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8+OZQQQKY7Dv7aJNEwtXpd/rtuQcBjaq2/LJeSsFJ3nD8N2QQAQFaLTq8qZOEwxWqN3rt+YaAjir3fHKdyoEKHnC8N2QQAQSb7Tq8qZOEwtRpto3qt+St+cUBTKp2/LNdigGJHfH8+OZQQQKY7Dv7aJNEwtXpN3xt+kUBTWu2/LNeTkFJnTE8N2QQgQGY7Hv7aJNEwtXpd7rt+kUBSup2/LNeSsFJHfI8+CZQAQIY7Dv7aFNEwlVpN7rt+kUBTap2/LNeSsFJHfI8+OZQAQIY7Dv7qFNEwtWpN7rt+kTBTap2/LNeSsFJHfH8+OZQAQIY7Dv7qJNEwtWpN7rt+kTBTap2/LNeSsFJHfH8+OZQAQIY7Dv7qJNEwtWpN7rt+kTBTap2/LNeSsFJHfH8+OZQAQIY7Dv7qJNEwtWpN7rt+kTBTap2/LNeSsFJHfH8+OZQAQIY7Dv7qJNEwtWpN7rt+kTBTap2/LNeSsFJHfH8+OZQAQIY7Dv7qJNEwtWpN7rt+kTBTap2/LNeSsFJHfH8+OZQAQIY7Dv7qJNEwtWpN7rt+kTBTap2/LNeSsFJHfH8+OZQAQIY7Dv7qJNEwtWpN7rt+kTBTap2/LNeSsFJHfH8+OZQ==';
            }
            
            audio.volume = 0.3;
            audio.play().catch(e => console.log('Could not play notification sound:', e));
        } catch (error) {
            console.log('Error playing notification sound:', error);
        }
    };

    // Funciones del contexto
    const startPolling = (interval = 60000) => {
        notificationService.startPolling(interval);
        setIsPolling(true);
    };

    const stopPolling = () => {
        notificationService.stopPolling();
        setIsPolling(false);
    };

    const markAsRead = (notificationId) => {
        notificationService.markAsRead(notificationId);
    };

    const markAllAsRead = () => {
        notificationService.markAllAsRead();
    };

    const removeNotification = (notificationId) => {
        notificationService.removeNotification(notificationId);
    };

    const addNotification = (notification) => {
        return notificationService.addNotification(notification);
    };

    const createReminder = (reminderData) => {
        return notificationService.createReminder(reminderData);
    };

    const getNotificationsByType = (type) => {
        return notifications.filter(n => n.type === type);
    };

    const getNotificationsByPriority = (priority) => {
        return notifications.filter(n => n.priority === priority);
    };

    const toggleSound = () => {
        setSoundEnabled(!soundEnabled);
    };

    // Solicitar permisos de notificación del navegador
    const requestNotificationPermission = async () => {
        if ('Notification' in window) {
            const permission = await Notification.requestPermission();
            return permission === 'granted';
        }
        return false;
    };

    // Crear notificaciones de prueba (para desarrollo)
    const createTestNotifications = () => {
        notificationService.createTestNotifications();
    };

    const value = {
        // Estado
        notifications,
        unreadCount,
        isPolling,
        soundEnabled,

        // Funciones de control
        startPolling,
        stopPolling,
        markAsRead,
        markAllAsRead,
        removeNotification,
        addNotification,
        createReminder,

        // Funciones de filtro
        getNotificationsByType,
        getNotificationsByPriority,

        // Configuración
        toggleSound,
        requestNotificationPermission,

        // Desarrollo
        createTestNotifications
    };

    return (
        <NotificationContext.Provider value={value}>
            {children}
        </NotificationContext.Provider>
    );
};