const express = require('express');
const router = express.Router();
const contactosController = require('../controllers/contactos.controller');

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

// Endpoints de prueba sin autenticación
router.get('/test', contactosController.test);

// GET /api/adultos/:id_adulto/contactos?search=&page=&pageSize=
// Versión temporal sin autenticación para debug
router.get('/debug/adultos/:id_adulto/contactos', 
    contactosController.getContactosByAdulto
);

// Versión original con autenticación
router.get('/adultos/:id_adulto/contactos', 
    authenticateToken, 
    requireAuth, 
    contactosController.getContactosByAdulto
);

// POST /api/adultos/:id_adulto/contactos
router.post('/adultos/:id_adulto/contactos', 
    authenticateToken, 
    requireAdminOrNurse, 
    auditDataChange('contacto', {
        extractRecordId: (req, res, responseData) => responseData?.id_contacto,
        level: 'MEDIUM'
    }),
    contactosController.createContacto
);

// PUT /api/contactos/:id_contacto
router.put('/contactos/:id_contacto', 
    authenticateToken, 
    requireAdminOrNurse, 
    auditDataChange('contacto', {
        extractRecordId: (req, res, responseData) => req.params.id_contacto,
        level: 'MEDIUM'
    }),
    contactosController.updateContacto
);

// DELETE /api/contactos/:id_contacto
router.delete('/contactos/:id_contacto', 
    authenticateToken, 
    requireAdmin, 
    auditDataChange('contacto', {
        extractRecordId: (req, res, responseData) => req.params.id_contacto,
        level: 'HIGH'
    }),
    contactosController.deleteContacto
);

module.exports = router;