import { alertaService, medicamentoService } from '../api';

class NotificationService {
    constructor() {
        this.listeners = [];
        this.notifications = [];
        this.isPolling = false;
        this.pollInterval = null;
        this.lastCheck = new Date();
    }

    // Agregar listener para notificaciones
    addListener(callback) {
        this.listeners.push(callback);
        return () => {
            this.listeners = this.listeners.filter(listener => listener !== callback);
        };
    }

    // Notificar a todos los listeners
    notifyListeners(notification) {
        this.listeners.forEach(listener => {
            try {
                listener(notification);
            } catch (error) {
                console.error('Error in notification listener:', error);
            }
        });
    }

    // Agregar notificación
    addNotification(notification) {
        const newNotification = {
            id: Date.now() + Math.random(),
            timestamp: new Date(),
            read: false,
            ...notification
        };

        this.notifications.unshift(newNotification);
        
        // Mantener máximo 50 notificaciones
        if (this.notifications.length > 50) {
            this.notifications = this.notifications.slice(0, 50);
        }

        this.notifyListeners({
            type: 'NEW_NOTIFICATION',
            notification: newNotification,
            totalUnread: this.getUnreadCount()
        });

        return newNotification;
    }

    // Marcar notificación como leída
    markAsRead(notificationId) {
        const notification = this.notifications.find(n => n.id === notificationId);
        if (notification && !notification.read) {
            notification.read = true;
            this.notifyListeners({
                type: 'NOTIFICATION_READ',
                notificationId,
                totalUnread: this.getUnreadCount()
            });
        }
    }

    // Marcar todas como leídas
    markAllAsRead() {
        const unreadCount = this.getUnreadCount();
        if (unreadCount > 0) {
            this.notifications.forEach(n => n.read = true);
            this.notifyListeners({
                type: 'ALL_NOTIFICATIONS_READ',
                totalUnread: 0
            });
        }
    }

    // Obtener conteo de no leídas
    getUnreadCount() {
        return this.notifications.filter(n => !n.read).length;
    }

    // Obtener todas las notificaciones
    getNotifications() {
        return this.notifications;
    }

    // Obtener notificaciones no leídas
    getUnreadNotifications() {
        return this.notifications.filter(n => !n.read);
    }

    // Eliminar notificación
    removeNotification(notificationId) {
        this.notifications = this.notifications.filter(n => n.id !== notificationId);
        this.notifyListeners({
            type: 'NOTIFICATION_REMOVED',
            notificationId,
            totalUnread: this.getUnreadCount()
        });
    }

    // Limpiar notificaciones antiguas (más de 7 días)
    cleanOldNotifications() {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        
        const initialCount = this.notifications.length;
        this.notifications = this.notifications.filter(
            n => new Date(n.timestamp) > sevenDaysAgo
        );
        
        if (this.notifications.length < initialCount) {
            this.notifyListeners({
                type: 'NOTIFICATIONS_CLEANED',
                totalUnread: this.getUnreadCount()
            });
        }
    }

    // Verificar nuevas alertas médicas
    async checkMedicalAlerts() {
        try {
            const response = await alertaService.getCriticas();
            if (response.success && response.data) {
                const criticalAlerts = Array.isArray(response.data) ? response.data : [];
                
                criticalAlerts.forEach(alert => {
                    const alertTime = new Date(alert.fecha_creacion);
                    if (alertTime > this.lastCheck) {
                        this.addNotification({
                            type: 'MEDICAL_ALERT',
                            priority: 'critical',
                            title: '🚨 Alerta Médica Crítica',
                            message: alert.titulo || 'Nueva alerta médica crítica',
                            details: alert.descripcion,
                            patientName: alert.adulto_mayor,
                            actionUrl: '/alertas',
                            sound: true,
                            persistent: true
                        });
                    }
                });
            }
        } catch (error) {
            console.error('Error checking medical alerts:', error);
        }
    }

    // Verificar medicamentos por vencer
    async checkMedicationExpiration() {
        try {
            const response = await medicamentoService.getExpiringSoon();
            if (response.success && response.data) {
                const expiringMeds = Array.isArray(response.data) ? response.data : [];
                
                expiringMeds.forEach(med => {
                    const expirationDate = new Date(med.fecha_fin);
                    const today = new Date();
                    const daysUntilExpiration = Math.ceil((expirationDate - today) / (1000 * 60 * 60 * 24));
                    
                    if (daysUntilExpiration <= 7 && daysUntilExpiration > 0) {
                        this.addNotification({
                            type: 'MEDICATION_EXPIRING',
                            priority: daysUntilExpiration <= 3 ? 'high' : 'medium',
                            title: '💊 Medicamento por Vencer',
                            message: `${med.nombre_del_medicamento} vence en ${daysUntilExpiration} día${daysUntilExpiration > 1 ? 's' : ''}`,
                            details: `Paciente: ${med.nombre_adulto}`,
                            patientName: med.nombre_adulto,
                            medicationName: med.nombre_del_medicamento,
                            expirationDate: med.fecha_fin,
                            actionUrl: '/medicamentos',
                            sound: daysUntilExpiration <= 3
                        });
                    }
                });
            }
        } catch (error) {
            console.error('Error checking medication expiration:', error);
        }
    }

    // Crear recordatorios automáticos
    createReminder(reminderData) {
        const reminder = {
            type: 'REMINDER',
            priority: reminderData.priority || 'medium',
            title: '🔔 ' + (reminderData.title || 'Recordatorio'),
            message: reminderData.message,
            details: reminderData.details,
            actionUrl: reminderData.actionUrl,
            sound: reminderData.sound || false,
            scheduledFor: reminderData.scheduledFor || new Date(),
            ...reminderData
        };

        if (reminder.scheduledFor <= new Date()) {
            this.addNotification(reminder);
        } else {
            // Programar recordatorio para más tarde
            const delay = new Date(reminder.scheduledFor) - new Date();
            setTimeout(() => {
                this.addNotification(reminder);
            }, delay);
        }

        return reminder;
    }

    // Iniciar polling para notificaciones en tiempo real
    startPolling(intervalMs = 60000) { // 1 minuto por defecto
        if (this.isPolling) return;

        this.isPolling = true;
        this.lastCheck = new Date();

        // Verificación inmediata
        this.performChecks();

        // Configurar intervalo
        this.pollInterval = setInterval(() => {
            this.performChecks();
        }, intervalMs);

        console.log('🔔 Notification polling started');
    }

    // Detener polling
    stopPolling() {
        if (this.pollInterval) {
            clearInterval(this.pollInterval);
            this.pollInterval = null;
        }
        this.isPolling = false;
        console.log('🔔 Notification polling stopped');
    }

    // Realizar todas las verificaciones
    async performChecks() {
        try {
            await Promise.all([
                this.checkMedicalAlerts(),
                this.checkMedicationExpiration()
            ]);
            
            this.lastCheck = new Date();
            
            // Limpiar notificaciones antiguas cada hora
            if (Math.random() < 0.1) { // 10% de probabilidad
                this.cleanOldNotifications();
            }
        } catch (error) {
            console.error('Error performing notification checks:', error);
        }
    }

    // Crear notificaciones de prueba (para desarrollo)
    createTestNotifications() {
        const testNotifications = [
            {
                type: 'MEDICAL_ALERT',
                priority: 'critical',
                title: '🚨 Alerta Médica Crítica',
                message: 'Presión arterial elevada detectada',
                details: 'El paciente Juan Pérez presenta lecturas de presión arterial de 180/120',
                patientName: 'Juan Pérez',
                sound: true,
                persistent: true
            },
            {
                type: 'MEDICATION_EXPIRING',
                priority: 'high',
                title: '💊 Medicamento por Vencer',
                message: 'Aspirina vence en 2 días',
                details: 'Paciente: María González',
                patientName: 'María González',
                medicationName: 'Aspirina',
                sound: true
            },
            {
                type: 'REMINDER',
                priority: 'medium',
                title: '🔔 Recordatorio de Cita',
                message: 'Cita médica programada para mañana',
                details: 'Dr. López - 10:00 AM',
                sound: false
            }
        ];

        testNotifications.forEach(notification => {
            this.addNotification(notification);
        });
    }
}

// Instancia singleton
const notificationService = new NotificationService();

export default notificationService;