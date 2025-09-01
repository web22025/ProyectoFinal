const express = require('express');
const router = express.Router();
const rolesController = require('../controllers/rolesController');

// Importar middlewares de autenticación
const { 
    authenticateToken, 
    requireAuth, 
    requireAdmin 
} = require('../middlewares/auth');

// Importar middlewares de auditoría
const { 
    auditPermissionChange,
    auditDataChange 
} = require('../middlewares/audit');

// RUTAS PARA GESTIÓN DE ROLES Y PERMISOS

// Obtener todos los roles (con paginación y filtros)
router.get('/', authenticateToken, requireAuth, rolesController.getAll);

// Obtener estadísticas de roles
router.get('/stats', authenticateToken, requireAdmin, rolesController.getStats);

// Obtener todos los permisos disponibles del sistema
router.get('/permissions', authenticateToken, requireAdmin, rolesController.getSystemPermissions);

// Obtener rol por ID (con permisos)
router.get('/:id', authenticateToken, requireAuth, rolesController.getById);

// Verificar si un usuario tiene un permiso específico
router.get('/check/:userId/:permission', authenticateToken, requireAuth, rolesController.hasPermission);

// Crear nuevo rol (solo administradores)
router.post('/', authenticateToken, requireAdmin, auditPermissionChange, rolesController.create);

// Clonar rol existente
router.post('/:id/clone', authenticateToken, requireAdmin, auditDataChange('roles'), rolesController.clone);

// Actualizar rol (solo administradores)
router.put('/:id', authenticateToken, requireAdmin, auditPermissionChange, rolesController.update);

// Reactivar rol
router.put('/:id/reactivate', authenticateToken, requireAdmin, auditDataChange('roles'), rolesController.reactivate);

// Eliminar rol (soft delete - solo administradores)
router.delete('/:id', authenticateToken, requireAdmin, auditDataChange('roles'), rolesController.delete);

module.exports = router;