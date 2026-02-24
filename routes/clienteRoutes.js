const express = require('express');
const router = express.Router();
const clienteController = require('../controllers/clienteController');

// GET /api/clientes - Listar todos
router.get('/', clienteController.getAllClientes);

// 🔍 GET /api/clientes/search - Buscar clientes
router.get('/search', clienteController.searchClientes);

// 🚗 GET /api/clientes/:cliente_id/autos - Obtener autos del cliente
router.get('/:cliente_id/autos', clienteController.getAutosByCliente);

// GET /api/clientes/:id - Obtener por ID
router.get('/:id', clienteController.getClienteById);

// GET /api/clientes/cedula/:cedula - Buscar por cédula
router.get('/cedula/:cedula', clienteController.getClienteByCedula);

// POST /api/clientes - Crear nuevo
router.post('/', clienteController.createCliente);

// PUT /api/clientes/:id - Actualizar
router.put('/:id', clienteController.updateCliente);

// DELETE /api/clientes/:id - Eliminar
router.delete('/:id', clienteController.deleteCliente);

module.exports = router;