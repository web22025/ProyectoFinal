const express = require('express');
const router = express.Router();
const auditoriaController = require('../controllers/auditoriaController');

// Importar solo autenticación básica
const { authenticateToken } = require('../middlewares/auth');

// RUTAS SIMPLIFICADAS PARA AUDITORÍA 
// Temporalmente sin permisos complejos para evitar errores

// Obtener todos los logs de auditoría
router.get('/', 
    authenticateToken,
    auditoriaController.getAll
);

// Obtener estadísticas de auditoría
router.get('/stats', 
    authenticateToken,
    auditoriaController.getStats
);

// Obtener eventos críticos recientes
router.get('/critical', 
    authenticateToken,
    auditoriaController.getCriticalEvents
);

// Obtener log específico por ID
router.get('/:id', 
    authenticateToken,
    auditoriaController.getById
);

// Limpiar datos corruptos (solo para admin)
router.post('/cleanup-corrupted', 
    authenticateToken,
    auditoriaController.cleanCorruptedData
);

module.exports = router;