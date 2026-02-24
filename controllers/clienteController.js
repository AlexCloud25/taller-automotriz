const db = require('../models/database');

// ✅ Obtener todos los clientes
exports.getAllClientes = (req, res) => {
    db.all("SELECT * FROM clientes ORDER BY nombre ASC", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, data: rows });
    });
};

// ✅ Obtener cliente por ID
exports.getClienteById = (req, res) => {
    const { id } = req.params;
    db.get("SELECT * FROM clientes WHERE id = ?", [id], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!row) return res.status(404).json({ success: false, message: 'Cliente no encontrado' });
        res.json({ success: true, data: row });
    });
};

// ✅ Buscar cliente por cédula
exports.getClienteByCedula = (req, res) => {
    const { cedula } = req.params;
    db.get("SELECT * FROM clientes WHERE cedula = ?", [cedula], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!row) return res.status(404).json({ success: false, message: 'Cliente no encontrado' });
        res.json({ success: true, data: row });
    });
};

// ✅ Crear nuevo cliente
exports.createCliente = (req, res) => {
    const { nombre, cedula, telefono, email } = req.body;
    
    if (!nombre || !cedula) {
        return res.status(400).json({ success: false, message: 'Nombre y cédula son requeridos' });
    }

    db.run(
        "INSERT INTO clientes (nombre, cedula, telefono, email) VALUES (?, ?, ?, ?)",
        [nombre, cedula, telefono, email],
        function(err) {
            if (err) {
                if (err.message.includes('UNIQUE constraint failed')) {
                    return res.status(400).json({ success: false, message: 'La cédula ya está registrada' });
                }
                return res.status(500).json({ error: err.message });
            }
            res.status(201).json({ 
                success: true, 
                message: 'Cliente creado exitosamente',
                data: { id: this.lastID, nombre, cedula, telefono, email }
            });
        }
    );
};

// ✅ Actualizar cliente
exports.updateCliente = (req, res) => {
    const { id } = req.params;
    const { nombre, cedula, telefono, email } = req.body;

    db.run(
        "UPDATE clientes SET nombre = ?, cedula = ?, telefono = ?, email = ? WHERE id = ?",
        [nombre, cedula, telefono, email, id],
        function(err) {
            if (err) {
                if (err.message.includes('UNIQUE constraint failed')) {
                    return res.status(400).json({ success: false, message: 'La cédula ya está en uso por otro cliente' });
                }
                return res.status(500).json({ error: err.message });
            }
            if (this.changes === 0) {
                return res.status(404).json({ success: false, message: 'Cliente no encontrado' });
            }
            res.json({ success: true, message: 'Cliente actualizado exitosamente' });
        }
    );
};

// ✅ Eliminar cliente
exports.deleteCliente = (req, res) => {
    const { id } = req.params;

    // Verificar si tiene autos asociados
    db.get("SELECT COUNT(*) as count FROM autos WHERE cliente_id = ?", [id], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (row.count > 0) {
            return res.status(400).json({ 
                success: false, 
                message: `No se puede eliminar. El cliente tiene ${row.count} auto(s) registrado(s)` 
            });
        }

        db.run("DELETE FROM clientes WHERE id = ?", [id], function(err) {
            if (err) return res.status(500).json({ error: err.message });
            if (this.changes === 0) {
                return res.status(404).json({ success: false, message: 'Cliente no encontrado' });
            }
            res.json({ success: true, message: 'Cliente eliminado exitosamente' });
        });
    });
};

// ✅ Buscar cliente por nombre, cédula o teléfono
exports.searchClientes = (req, res) => {
    const { query } = req.query;
    
    if (!query || query.trim().length < 2) {
        return res.json({ success: true, data: [] });
    }
    
    const searchTerm = `%${query.trim()}%`;
    
    const sql = `
        SELECT * FROM clientes 
        WHERE nombre LIKE ? 
           OR cedula LIKE ? 
           OR telefono LIKE ?
        ORDER BY nombre ASC
        LIMIT 10
    `;
    
    db.all(sql, [searchTerm, searchTerm, searchTerm], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, data: rows });
    });
};

// ✅ Obtener autos de un cliente
exports.getAutosByCliente = (req, res) => {
    const { cliente_id } = req.params;
    
    const sql = `
        SELECT a.*, m.nombre as marca, 
               (SELECT estado FROM ordenes WHERE auto_id = a.id ORDER BY fecha_ingreso DESC LIMIT 1) as ultimo_estado
        FROM autos a
        JOIN marcas m ON a.marca_id = m.id
        WHERE a.cliente_id = ?
        ORDER BY a.id DESC
    `;
    
    db.all(sql, [cliente_id], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, data: rows });
    });
};