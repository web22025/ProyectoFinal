const express = require('express');
const router = express.Router();
const pagoController = require('../controllers/pagoController');
const { requireAuth, requireAdminOrNurse, requireAdmin } = require('../middlewares/auth');

// Obtener todos los pagos
router.get('/', requireAuth, pagoController.getAll);
// Obtener pagos por adulto mayor
router.get('/adulto/:codigo_adulto', requireAuth, pagoController.getByAdulto);
// Crear nuevo pago
router.post('/', requireAdminOrNurse, pagoController.create);
// Actualizar pago
router.put('/:id', requireAdminOrNurse, pagoController.update);
// Eliminar pago
router.delete('/:id', requireAdmin, pagoController.delete);
// Marcar pago como pagado
router.put('/:id/marcar-pagado', requireAdminOrNurse, pagoController.marcarPagado);

module.exports = router;
