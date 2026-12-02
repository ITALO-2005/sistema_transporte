const express = require('express');
const router = express.Router();
const veiculoController = require('../controllers/veiculoController');
const catalogoVeiculosController = require('../controllers/catalogoVeiculosController');

router.get('/catalogo/marcas', catalogoVeiculosController.marcas);
router.get('/catalogo/modelos', catalogoVeiculosController.modelos);
router.get('/catalogo/detalhes', catalogoVeiculosController.detalhes);
router.post('/', veiculoController.cadastrar);
router.get('/', veiculoController.listar);

module.exports = router;