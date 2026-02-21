const db = require('../models/database');

exports.getAllMarcas = (req, res) => {
    db.all("SELECT * FROM marcas ORDER BY nombre ASC", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, data: rows });
    });
};

exports.getMarcaById = (req, res) => {
    const { id } = req.params;
    db.get("SELECT * FROM marcas WHERE id = ?", [id], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!row) return res.status(404).json({ success: false, message: 'Marca no encontrada' });
        res.json({ success: true, data: row });
    });
};

exports.createMarca = (req, res) => {
    const { nombre } = req.body;
    
    if (!nombre) {
        return res.status(400).json({ success: false, message: 'El nombre de la marca es requerido' });
    }

    db.run("INSERT INTO marcas (nombre) VALUES (?)", [nombre], function(err) {
        if (err) {
            if (err.message.includes('UNIQUE constraint failed')) {
                return res.status(400).json({ success: false, message: 'La marca ya está registrada' });
            }
            return res.status(500).json({ error: err.message });
        }
        // CORRECCIÓN AQUÍ: Objeto bien formado
        res.status(201).json({ 
            success: true, 
            message: 'Marca creada exitosamente',
            data: { id: this.lastID, nombre }
        });
    });
};

exports.updateMarca = (req, res) => {
    const { id } = req.params;
    const { nombre } = req.body;

    db.run("UPDATE marcas SET nombre = ? WHERE id = ?", [nombre, id], function(err) {
        if (err) {
            if (err.message.includes('UNIQUE constraint failed')) {
                return res.status(400).json({ success: false, message: 'El nombre de la marca ya está en uso' });
            }
            return res.status(500).json({ error: err.message });
        }
        if (this.changes === 0) {
            return res.status(404).json({ success: false, message: 'Marca no encontrada' });
        }
        res.json({ success: true, message: 'Marca actualizada exitosamente' });
    });
};

exports.deleteMarca = (req, res) => {
    const { id } = req.params;

    db.get("SELECT COUNT(*) as count FROM autos WHERE marca_id = ?", [id], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (row.count > 0) {
            return res.status(400).json({ 
                success: false, 
                message: `No se puede eliminar. Hay ${row.count} auto(s) con esta marca` 
            });
        }

        db.run("DELETE FROM marcas WHERE id = ?", [id], function(err) {
            if (err) return res.status(500).json({ error: err.message });
            if (this.changes === 0) {
                return res.status(404).json({ success: false, message: 'Marca no encontrada' });
            }
            res.json({ success: true, message: 'Marca eliminada exitosamente' });
        });
    });
};