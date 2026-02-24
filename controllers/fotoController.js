const db = require('../models/database');
const fs = require('fs');
const path = require('path');

// ✅ Subir foto
exports.uploadFoto = (req, res) => {
    const { auto_id } = req.body;
    
    console.log('📥 Archivo recibido:', req.file); 
    if (!req.file) {
        console.error('❌ No se recibió ningún archivo');
        return res.status(400).json({ success: false, message: 'No se subió ninguna imagen' });
    }
    
    // 2. Verificar si llegó el ID del auto
    console.log('🚗 Auto ID:', auto_id);
    if (!auto_id) {
        fs.unlinkSync(req.file.path); // Borrar archivo huérfano
        return res.status(400).json({ success: false, message: 'Falta el ID del auto' });
    }

    const ruta = '/uploads/autos/' + req.file.filename;

    db.run("INSERT INTO fotos (auto_id, ruta) VALUES (?, ?)", [auto_id, ruta], function(err) {
        if (err) {
            fs.unlinkSync(req.file.path);
            return res.status(500).json({ error: err.message });
        }
        
        res.json({ 
            success: true, 
            message: 'Foto subida exitosamente',
            data: { id: this.lastID, ruta, auto_id }
        });
    });
};

// ✅ Obtener fotos de un auto
exports.getFotosByAuto = (req, res) => {
    const { auto_id } = req.params;
    
    db.all("SELECT * FROM fotos WHERE auto_id = ? ORDER BY fecha_subida DESC", [auto_id], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, data: rows });
    });
};

// ✅ Eliminar foto
exports.deleteFoto = (req, res) => {
    const { id } = req.params;
    
    db.get("SELECT * FROM fotos WHERE id = ?", [id], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!row) return res.status(404).json({ success: false, message: 'Foto no encontrada' });
        
        // Eliminar archivo físico
        const filePath = path.join(__dirname, '../public', row.ruta);
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
        
        db.run("DELETE FROM fotos WHERE id = ?", [id], function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, message: 'Foto eliminada exitosamente' });
        });
    });
};

// ✅ Actualizar kilometraje
exports.updateKilometraje = (req, res) => {
    const { auto_id, kilometraje } = req.body;
    
    if (!auto_id || kilometraje === undefined) {
        return res.status(400).json({ success: false, message: 'Datos incompletos' });
    }

    db.run("UPDATE autos SET kilometraje = ? WHERE id = ?", [kilometraje, auto_id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, message: 'Kilometraje actualizado' });
    });
};