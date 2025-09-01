const express = require('express');
const router = express.Router();
const historialMedicoController = require('../controllers/historialMedicoController');
const { 
    authenticateToken, 
    requireAdminOrNurse, 
    requireAdmin 
} = require('../middlewares/auth');

// Importar middlewares de auditoría
const { 
    auditDataChange 
} = require('../middlewares/audit');

// Todas las rutas de historial médico requieren autenticación
// Las de consulta requieren rol de admin o enfermería
// Las de modificación requieren rol de admin o enfermería
// Las de eliminación requieren rol de admin

// RUTAS BÁSICAS
router.get('/', authenticateToken, requireAdminOrNurse, historialMedicoController.getAll);
router.get('/adulto/:codigo_adulto', authenticateToken, requireAdminOrNurse, historialMedicoController.getByAdulto);

// RUTA PRINCIPAL RF #3 - Consulta integral por cédula
router.get('/cedula/:cedula', authenticateToken, requireAdminOrNurse, historialMedicoController.getByCedula);

// RUTAS AVANZADAS RF #3 - Funcionalidades adicionales
router.get('/estadisticas/:cedula', authenticateToken, requireAdminOrNurse, historialMedicoController.getResumenEstadistico);
router.get('/buscar', authenticateToken, requireAdminOrNurse, historialMedicoController.buscarAvanzado);
router.get('/exportar/:cedula', authenticateToken, requireAdminOrNurse, historialMedicoController.exportarHistorial);

// RUTAS DE MODIFICACIÓN
router.post('/', authenticateToken, requireAdminOrNurse, auditDataChange('historial_medico', {
    extractRecordId: (req, res, responseData) => responseData?.data?.id || req.body.id,
    level: 'HIGH'
}), historialMedicoController.create);
router.put('/:id', authenticateToken, requireAdminOrNurse, auditDataChange('historial_medico', {
    extractRecordId: (req, res, responseData) => req.params.id,
    level: 'HIGH'
}), historialMedicoController.update);
router.delete('/:id', authenticateToken, requireAdmin, auditDataChange('historial_medico', {
    extractRecordId: (req, res, responseData) => req.params.id,
    level: 'CRITICAL'
}), historialMedicoController.delete);

module.exports = router;
