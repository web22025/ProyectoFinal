const express = require('express');
const router = express.Router();
const revisionDiariaController = require('../controllers/revisionDiariaController');
const { authenticateToken } = require('../middlewares/auth');
const { requireAnyPermission } = require('../middlewares/permissions');

// Aplicar autenticación a todas las rutas
router.use(authenticateToken);

// GET /api/revision-diaria/stats - Obtener estadísticas de revisiones
router.get('/stats', 
    requireAnyPermission('admin.full_access', 'adultos_mayores.read'), 
    revisionDiariaController.getStats
);

// GET /api/revision-diaria/pendientes - Obtener revisiones pendientes para hoy
router.get('/pendientes', 
    requireAnyPermission('admin.full_access', 'adultos_mayores.read'), 
    revisionDiariaController.getTodayPending
);

// GET /api/revision-diaria/adulto/:codigo_adulto - Obtener revisiones por adulto mayor
router.get('/adulto/:codigo_adulto', 
    requireAnyPermission('admin.full_access', 'adultos_mayores.read'), 
    revisionDiariaController.getByAdulto
);

// POST /api/revision-diaria - Crear nueva revisión diaria
router.post('/', 
    requireAnyPermission('admin.full_access', 'adultos_mayores.create'), 
    revisionDiariaController.create
);

// PUT /api/revision-diaria/:id_revision - Actualizar revisión diaria
router.put('/:id_revision', 
    requireAnyPermission('admin.full_access', 'adultos_mayores.update'), 
    revisionDiariaController.update
);

// DELETE /api/revision-diaria/:id_revision - Eliminar revisión diaria (solo admin)
router.delete('/:id_revision', 
    requireAnyPermission('admin.full_access'), 
    revisionDiariaController.delete
);

module.exports = router;