const express = require('express');
const router = express.Router();
const abastecimentoController = require('../controllers/abastecimentoController');
const postosController = require('../controllers/postosController');

router.get('/postos', postosController.buscar);
router.get('/saidas', abastecimentoController.saidas);
router.get('/', abastecimentoController.listar);
router.post('/', abastecimentoController.registrar);

module.exports = router;
