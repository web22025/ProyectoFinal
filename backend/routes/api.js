const express = require('express');
const router = express.Router();
const historialMedicoRoutes = require('./historialMedicoRoutes');
const trabajadorRoutes = require('./trabajadorRoutes');
const rolesRoutes = require('./rolesRoutes');
const auditoriaRoutes = require('./auditoriaRoutes');
// RUTAS DE HISTORIAL MÉDICO
router.use('/historial-medico', historialMedicoRoutes);

// Importar controladores
const authController = require('../controllers/authController');
const adultoMayorController = require('../controllers/adultoMayorController');
const medicamentoController = require('../controllers/medicamentoController');
const visitanteController = require('../controllers/visitanteController');
const contactoFamiliarRoutes = require('./contactoFamiliarRoutes');
const contactosRoutes = require('./contactos.routes');
const pagoController = require('../controllers/pagoController');
const alertaController = require('../controllers/alertaController');

console.log('🔍 Verificando controladores importados:');
console.log('authController:', typeof authController);
console.log('adultoMayorController:', typeof adultoMayorController);
console.log('medicamentoController:', typeof medicamentoController);
console.log('visitanteController:', typeof visitanteController);
console.log('pagoController:', typeof pagoController);

console.log('🔍 Verificando funciones de pagoController:');
console.log('pagoController.getAll:', typeof pagoController.getAll);
console.log('pagoController.getPendientes:', typeof pagoController.getPendientes);
console.log('pagoController.getResumenFinanciero:', typeof pagoController.getResumenFinanciero);

// Importar middlewares
const { 
    authenticateToken, 
    requireAuth, 
    requireAdmin, 
    requireAdminOrNurse,
    requireAuthForAlertas 
} = require('../middlewares/auth');

// Importar middlewares de auditoría
const { 
    auditLogin, 
    auditDataChange, 
    auditPasswordChange,
    auditPermissionChange
} = require('../middlewares/audit');

// RUTAS DE AUTENTICACIÓN (públicas)

router.post('/auth/login', auditLogin, authController.login);
router.get('/auth/verify', authenticateToken, authController.verifyToken);
router.get('/auth/workers', authenticateToken, requireAuth, authController.getWorkers);

// RUTAS DE ADULTOS MAYORES

router.get('/adultos-mayores', authenticateToken, requireAuth, adultoMayorController.getAll);
router.get('/adultos-mayores/stats', authenticateToken, requireAuth, adultoMayorController.getStats);
router.get('/adultos-mayores/:codigo', authenticateToken, requireAuth, adultoMayorController.getByCode);
router.post('/adultos-mayores', authenticateToken, requireAdminOrNurse, auditDataChange('adulto_mayor', {
    extractRecordId: (req, res, responseData) => req.body.codigo,
    level: 'HIGH'
}), adultoMayorController.create);
router.put('/adultos-mayores/:codigo', authenticateToken, requireAdminOrNurse, auditDataChange('adulto_mayor', {
    extractRecordId: (req, res, responseData) => req.params.codigo,
    level: 'HIGH'
}), adultoMayorController.update);
router.delete('/adultos-mayores/:codigo', authenticateToken, requireAdmin, auditDataChange('adulto_mayor', {
    extractRecordId: (req, res, responseData) => req.params.codigo,
    level: 'CRITICAL'
}), adultoMayorController.delete);

// RUTAS DE MEDICAMENTOS - Solo admin y enfermería

router.get('/medicamentos', authenticateToken, requireAdminOrNurse, medicamentoController.getAll);
router.get('/medicamentos/expiring', authenticateToken, requireAdminOrNurse, medicamentoController.getExpiringSoon);
router.get('/medicamentos/adulto/:codigo_adulto', authenticateToken, requireAdminOrNurse, medicamentoController.getByAdulto);
router.post('/medicamentos', authenticateToken, requireAdminOrNurse, auditDataChange('medicamento', {
    extractRecordId: (req, res, responseData) => responseData?.data?.id || req.body.id,
    level: 'MEDIUM'
}), medicamentoController.create);
router.put('/medicamentos/:id', authenticateToken, requireAdminOrNurse, auditDataChange('medicamento', {
    extractRecordId: (req, res, responseData) => req.params.id,
    level: 'MEDIUM'
}), medicamentoController.update);
router.delete('/medicamentos/:id', authenticateToken, requireAdmin, auditDataChange('medicamento', {
    extractRecordId: (req, res, responseData) => req.params.id,
    level: 'HIGH'
}), medicamentoController.delete);

// RUTAS DE VISITANTES Y VISITAS

router.get('/visitas', authenticateToken, requireAuth, visitanteController.getAll);
router.get('/visitas/activas', authenticateToken, requireAuth, visitanteController.getVisitasActivas);
router.get('/visitas/adulto/:codigo_adulto', authenticateToken, requireAuth, visitanteController.getByAdulto);
router.get('/parentescos', authenticateToken, requireAuth, visitanteController.getParentescos);
router.get('/visitantes', authenticateToken, requireAuth, visitanteController.getVisitantes);
router.get('/visitantes/:id', authenticateToken, requireAuth, visitanteController.getById);
router.put('/visitantes/:id', authenticateToken, requireAdminOrNurse, auditDataChange('visitante', {
    extractRecordId: (req, res, responseData) => req.params.id,
    level: 'MEDIUM'
}), visitanteController.update);
router.post('/visitantes', authenticateToken, requireAdminOrNurse, auditDataChange('visitante', {
    extractRecordId: (req, res, responseData) => responseData?.data?.id || req.body.id,
    level: 'MEDIUM'
}), visitanteController.createVisitante);
router.post('/visitas/entrada', authenticateToken, requireAdminOrNurse, auditDataChange('registro', {
    extractRecordId: (req, res, responseData) => responseData?.data?.id,
    level: 'LOW'
}), visitanteController.registrarEntrada);
router.post('/visitas/salida', authenticateToken, requireAdminOrNurse, auditDataChange('registro', {
    extractRecordId: (req, res, responseData) => responseData?.data?.id,
    level: 'LOW'
}), visitanteController.registrarSalida);
router.put('/visitantes/:id/autorizacion', authenticateToken, requireAdmin, auditDataChange('visitante', {
    extractRecordId: (req, res, responseData) => req.params.id,
    level: 'HIGH'
}), visitanteController.updateAutorizacion);

// RUTAS DE PAGOS - Solo admin y enfermería

router.get('/pagos', authenticateToken, requireAdminOrNurse, pagoController.getAll);
router.get('/pagos/pendientes', authenticateToken, requireAdminOrNurse, pagoController.getPendientes);
router.get('/pagos/resumen', authenticateToken, requireAdminOrNurse, pagoController.getResumenFinanciero);
router.get('/pagos/adulto/:codigo_adulto', authenticateToken, requireAdminOrNurse, pagoController.getByAdulto);
router.get('/pagos/saldo/:codigo_adulto', authenticateToken, requireAdminOrNurse, pagoController.getSaldoByAdulto);
router.post('/pagos', authenticateToken, requireAdminOrNurse, auditDataChange('pago', {
    extractRecordId: (req, res, responseData) => responseData?.data?.id || req.body.id,
    level: 'HIGH'
}), pagoController.create);
router.post('/pagos/subsidio', authenticateToken, requireAdminOrNurse, auditDataChange('pago', {
    extractRecordId: (req, res, responseData) => responseData?.data?.id,
    level: 'HIGH'
}), pagoController.createSubsidio);
// Ruta original con middlewares
router.put('/pagos/:id', authenticateToken, requireAdminOrNurse, auditDataChange('pago', {
    extractRecordId: (req, res, responseData) => req.params.id,
    level: 'HIGH'
}), pagoController.update);
router.put('/pagos/:id/marcar-pagado', authenticateToken, requireAdminOrNurse, auditDataChange('pago', {
    extractRecordId: (req, res, responseData) => req.params.id,
    level: 'MEDIUM'
}), pagoController.marcarPagado);
router.delete('/pagos/:id', authenticateToken, requireAdmin, auditDataChange('pago', {
    extractRecordId: (req, res, responseData) => req.params.id,
    level: 'CRITICAL'
}), pagoController.delete);

// RUTAS DE ALERTAS
// Middleware temporal para alertas que permite empleados
const requireAuthAlertas = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ success: false, message: 'No autenticado' });
    }
    const allowedRoles = ['admin', 'enfermeria', 'consulta', 'empleado'];
    if (!allowedRoles.includes(req.user.role)) {
        return res.status(403).json({ 
            success: false, 
            message: 'Sin permisos para alertas',
            userRole: req.user.role,
            requiredRoles: allowedRoles
        });
    }
    next();
};

router.get('/alertas', authenticateToken, requireAuthAlertas, alertaController.getAll);
router.get('/alertas/criticas', authenticateToken, requireAuthAlertas, alertaController.getCriticas);
router.get('/alertas/estadisticas', authenticateToken, requireAuthAlertas, alertaController.getEstadisticas);
router.post('/alertas/marcar-vista', authenticateToken, requireAuthAlertas, auditDataChange('alerta', {
    extractRecordId: (req, res, responseData) => req.body.alerta_id,
    level: 'LOW'
}), alertaController.marcarVista);

// RUTAS DE TRABAJADORES
router.use('/trabajadores', trabajadorRoutes);

// RUTAS DE ROLES Y PERMISOS
router.use('/roles', rolesRoutes);

// RUTAS DE AUDITORÍA
router.use('/auditoria', auditoriaRoutes);

// RUTAS DE CONTACTOS FAMILIARES
router.use('/contactos-familiares', contactoFamiliarRoutes);

// RUTAS DE CONTACTOS (nueva implementación)
router.use('/', contactosRoutes);

// ===============================================
// NUEVAS RUTAS MÉDICAS (SEGURAS - NO TOCAN EXISTENTES)
// ===============================================

// Importar nuevas rutas médicas
const datosGeneralesRoutes = require('./datosGeneralesRoutes');
const revisionDiariaRoutes = require('./revisionDiariaRoutes');
const pesoAlturaRoutes = require('./pesoAlturaRoutes');

// RUTAS DE DATOS GENERALES MÉDICOS
router.use('/datos-generales', datosGeneralesRoutes);

// RUTAS DE REVISIONES DIARIAS
router.use('/revision-diaria', revisionDiariaRoutes);

// RUTAS DE PESO Y ALTURA
router.use('/peso-altura', pesoAlturaRoutes);

// ===============================================

// RUTA DE HEALTH CHECK

router.get('/health', (req, res) => {
    res.json({
        success: true,
        message: 'API funcionando correctamente',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development'
    });
});

// MIDDLEWARE PARA RUTAS NO ENCONTRADAS

router.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        message: 'Ruta no encontrada',
        path: req.originalUrl,
        method: req.method
    });
});

module.exports = router;
