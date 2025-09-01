const express = require('express');
const router = express.Router();
const datosGeneralesController = require('../controllers/datosGeneralesController');
const { authenticateToken } = require('../middlewares/auth');
const { requireAnyPermission } = require('../middlewares/permissions');

// Aplicar autenticación a todas las rutas
router.use(authenticateToken);

// GET /api/datos-generales - Obtener todos los datos generales (solo admin)
router.get('/', 
    requireAnyPermission('admin.full_access'), 
    datosGeneralesController.getAll
);

// GET /api/datos-generales/:codigo_adulto - Obtener datos generales por adulto mayor
router.get('/:codigo_adulto', 
    requireAnyPermission('admin.full_access', 'adultos_mayores.read'), 
    datosGeneralesController.getByAdulto
);

// POST /api/datos-generales/:codigo_adulto - Crear o actualizar datos generales
router.post('/:codigo_adulto', 
    requireAnyPermission('admin.full_access', 'adultos_mayores.create'), 
    datosGeneralesController.createOrUpdate
);

// PUT /api/datos-generales/:codigo_adulto - Actualizar datos generales (alias para compatibilidad)
router.put('/:codigo_adulto', 
    requireAnyPermission('admin.full_access', 'adultos_mayores.update'), 
    datosGeneralesController.createOrUpdate
);

// DELETE /api/datos-generales/:codigo_adulto - Eliminar datos generales (solo admin)
router.delete('/:codigo_adulto', 
    requireAnyPermission('admin.full_access'), 
    datosGeneralesController.delete
);

module.exports = router;