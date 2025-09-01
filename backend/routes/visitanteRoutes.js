const express = require('express');
const router = express.Router();
const visitanteController = require('../controllers/visitanteController');

router.get('/', visitanteController.getAll);
router.get('/adulto/:codigo_adulto', visitanteController.getByAdulto);
router.post('/', visitanteController.create);
router.put('/:id', visitanteController.update);
router.delete('/:id', visitanteController.delete);

module.exports = router;
