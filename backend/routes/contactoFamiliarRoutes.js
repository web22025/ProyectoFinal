const express = require('express');
const router = express.Router();
const contactoFamiliarController = require('../controllers/contactoFamiliarController');

// Importar middlewares de autenticación
const { 
    authenticateToken, 
    requireAuth, 
    requireAdmin, 
    requireAdminOrNurse 
} = require('../middlewares/auth');

// Importar middlewares de auditoría
const { 
    auditDataChange 
} = require('../middlewares/audit');

router.get('/', authenticateToken, requireAuth, contactoFamiliarController.getAll);
router.get('/adulto/:codigo_adulto', authenticateToken, requireAuth, contactoFamiliarController.getByAdulto);
router.post('/', authenticateToken, requireAdminOrNurse, auditDataChange('contacto', {
    extractRecordId: (req, res, responseData) => responseData?.data?.id || req.body.id,
    level: 'MEDIUM'
}), contactoFamiliarController.create);
router.put('/:id', authenticateToken, requireAdminOrNurse, auditDataChange('contacto', {
    extractRecordId: (req, res, responseData) => req.params.id,
    level: 'MEDIUM'
}), contactoFamiliarController.update);
router.delete('/:id', authenticateToken, requireAdmin, auditDataChange('contacto', {
    extractRecordId: (req, res, responseData) => req.params.id,
    level: 'HIGH'
}), contactoFamiliarController.delete);

module.exports = router;
