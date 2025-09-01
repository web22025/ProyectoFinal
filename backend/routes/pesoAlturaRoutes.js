const express = require('express');
const router = express.Router();
const pesoAlturaController = require('../controllers/pesoAlturaController');
const { authenticateToken } = require('../middlewares/auth');
const { requireAnyPermission } = require('../middlewares/permissions');

// Aplicar autenticación a todas las rutas
router.use(authenticateToken);

// GET /api/peso-altura/adulto/:codigo_adulto - Obtener historial por adulto mayor
router.get('/adulto/:codigo_adulto', 
    requireAnyPermission('admin.full_access', 'adultos_mayores.read'), 
    pesoAlturaController.getByAdulto
);

// GET /api/peso-altura/adulto/:codigo_adulto/ultimo - Obtener último registro por adulto mayor
router.get('/adulto/:codigo_adulto/ultimo', 
    requireAnyPermission('admin.full_access', 'adultos_mayores.read'), 
    pesoAlturaController.getLatestByAdulto
);

// GET /api/peso-altura/adulto/:codigo_adulto/stats - Obtener estadísticas por adulto mayor
router.get('/adulto/:codigo_adulto/stats', 
    requireAnyPermission('admin.full_access', 'adultos_mayores.read'), 
    pesoAlturaController.getStatsByAdulto
);

// POST /api/peso-altura - Crear nuevo registro de peso y altura
router.post('/', 
    requireAnyPermission('admin.full_access', 'adultos_mayores.create'), 
    pesoAlturaController.create
);

// PUT /api/peso-altura/:id - Actualizar registro de peso y altura
router.put('/:id', 
    requireAnyPermission('admin.full_access', 'adultos_mayores.update'), 
    pesoAlturaController.update
);

// DELETE /api/peso-altura/:id - Eliminar registro de peso y altura (solo admin)
router.delete('/:id', 
    requireAnyPermission('admin.full_access'), 
    pesoAlturaController.delete
);

module.exports = router;