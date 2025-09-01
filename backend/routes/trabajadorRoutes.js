const express = require('express');
const router = express.Router();
const trabajadorController = require('../controllers/trabajadorController');

// Importar middlewares de autenticación
const { 
    authenticateToken, 
    requireAuth, 
    requireAdmin, 
    requireAdminOrNurse 
} = require('../middlewares/auth');

// Importar middlewares de auditoría
const { 
    auditDataChange, 
    auditPasswordChange 
} = require('../middlewares/audit');

// RUTAS PARA TRABAJADORES

// Obtener todos los trabajadores (con paginación y filtros)
router.get('/', authenticateToken, requireAuth, trabajadorController.getAll);

// Obtener estadísticas de trabajadores
router.get('/stats', authenticateToken, requireAdmin, trabajadorController.getStats);

// Obtener roles disponibles
router.get('/roles', authenticateToken, requireAuth, trabajadorController.getRoles);

// Obtener rutas disponibles  
router.get('/rutas', authenticateToken, requireAuth, trabajadorController.getRutas);

// Obtener trabajador por ID
router.get('/:id', authenticateToken, requireAuth, trabajadorController.getById);

// Crear nuevo trabajador (solo administradores)
router.post('/', authenticateToken, requireAdmin, auditDataChange('trabajador'), trabajadorController.create);

// Actualizar trabajador (solo administradores)
router.put('/:id', authenticateToken, requireAdmin, auditDataChange('trabajador'), trabajadorController.update);

// Cambiar contraseña de trabajador
router.put('/:id/password', authenticateToken, requireAuth, auditPasswordChange, trabajadorController.changePassword);

// Reactivar trabajador
router.put('/:id/reactivate', authenticateToken, requireAdmin, auditDataChange('trabajador'), trabajadorController.reactivate);

// Eliminar trabajador (soft delete - solo administradores)
router.delete('/:id', authenticateToken, requireAdmin, auditDataChange('trabajador'), trabajadorController.delete);

module.exports = router;