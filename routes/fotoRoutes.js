const express = require('express');
const router = express.Router();
const fotoController = require('../controllers/fotoController');
const upload = require('../middleware/upload');

// POST /api/fotos/upload - Subir foto
router.post('/upload', upload.single('foto'), fotoController.uploadFoto);

// GET /api/fotos/auto/:auto_id - Obtener fotos de un auto
router.get('/auto/:auto_id', fotoController.getFotosByAuto);

// DELETE /api/fotos/:id - Eliminar foto
router.delete('/:id', fotoController.deleteFoto);

// PUT /api/fotos/kilometraje - Actualizar kilometraje
router.put('/kilometraje', fotoController.updateKilometraje);

module.exports = router;