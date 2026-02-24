const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const db = require('./models/database');

// Importar rutas
const clienteRoutes = require('./routes/clienteRoutes');
const marcaRoutes = require('./routes/marcaRoutes');
const fotoRoutes = require('./routes/fotoRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// ============================================
// CONFIGURACIÓN DE VISTAS (¡IMPORTANTE!)
// ============================================
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ============================================
// CONFIGURACIÓN DE MIDDLEWARES
// ============================================
app.use(express.static('public'));
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// ============================================
// RUTAS DE API
// ============================================
app.use('/api/clientes', clienteRoutes);
app.use('/api/marcas', marcaRoutes);
app.use('/api/fotos', fotoRoutes);

// ============================================
// RUTAS PRINCIPALES
// ============================================

// Página Principal
app.get('/', (req, res) => {
    const query = `
        SELECT o.id, o.estado, o.fecha_ingreso, o.fecha_mantenimiento, o.descripcion, o.costo,
               c.nombre as cliente, c.telefono, a.placa, a.modelo, a.kilometraje, m.nombre as marca, a.id as auto_id
        FROM ordenes o
        JOIN autos a ON o.auto_id = a.id
        JOIN clientes c ON a.cliente_id = c.id
        JOIN marcas m ON a.marca_id = m.id
        ORDER BY o.fecha_ingreso DESC
    `;
    db.all(query, [], (err, rows) => {
        if (err) {
            console.error('Error en consulta:', err.message);
            return res.status(500).send('Error en la base de datos');
        }
        const hoy = new Date();
        const alertas = rows.filter(r => {
            const fechaMant = new Date(r.fecha_mantenimiento);
            return fechaMant <= hoy && r.estado !== 'Finalizado';
        });
        res.render('index', { ordenes: rows, alertas: alertas });
    });
});

// Ingresar Auto
app.post('/ingresar-auto', (req, res) => {
    console.log('📥 Datos recibidos:', req.body);
    
    const { clienteId, marcaId, modelo, placa, color, anio, kilometraje, descripcion, fechaMantenimiento } = req.body;
    
    if(!clienteId || !marcaId || !placa) {
        return res.status(400).send('Faltan datos requeridos (Cliente, Marca o Placa)');
    }

    db.run(`INSERT INTO autos (cliente_id, marca_id, modelo, placa, color, anio, kilometraje) 
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [clienteId, marcaId, modelo, placa, color || null, anio || null, kilometraje || 0], 
        function(err) {
            if (err) {
                console.error("❌ Error DB:", err.message);
                if(err.message.includes('UNIQUE constraint failed: autos.placa')) {
                    return res.status(400).send('ERROR: La placa ' + placa + ' ya está registrada.');
                }
                return res.status(500).send('Error: ' + err.message);
            }
            
            const autoId = this.lastID;
            console.log('✅ Auto creado con ID:', autoId);
            
            db.run("INSERT INTO ordenes (auto_id, descripcion, fecha_mantenimiento, estado) VALUES (?, ?, ?, 'Ingresado')",
                [autoId, descripcion, fechaMantenimiento], function(err) {
                    if(err) return res.status(500).send('Error al crear la orden');
                    res.redirect('/');
                });
        });
});

// Actualizar Estado
app.post('/actualizar-estado/:id', (req, res) => {
    console.log('========================================');
    console.log('📥 REQ.PARAMS:', req.params);
    console.log('📥 REQ.BODY:', req.body);
    console.log('📥 REQ.URL:', req.url);
    console.log('========================================');
    const { estado, costo } = req.body;
    const id = req.params.id;
    
    console.log(`🔄 Actualizando orden ID: ${id} a estado: ${estado}`);
    
    // Validar que el ID sea numérico
    if (!id || isNaN(id)) {
        return res.status(400).send('ID de orden inválido');
    }
    
    // Validar estado
    const estadosValidos = ['Ingresado', 'En Proceso', 'Finalizado'];
    if (!estadosValidos.includes(estado)) {
        return res.status(400).send('Estado inválido');
    }
    
    let sql = "UPDATE ordenes SET estado = ? WHERE id = ?";
    let params = [estado, id]; // ← IMPORTANTE: Filtrar por ID específico
    
    if (estado === 'Finalizado') {
        sql = "UPDATE ordenes SET estado = ?, fecha_finalizacion = CURRENT_TIMESTAMP WHERE id = ?";
        if (costo) {
            sql = "UPDATE ordenes SET estado = ?, fecha_finalizacion = CURRENT_TIMESTAMP, costo = ? WHERE id = ?";
            params = [estado, costo, id];
        }
    }
    
    db.run(sql, params, function(err) {
        if (err) {
            console.error('❌ Error al actualizar:', err.message);
            return res.status(500).send('Error al actualizar estado');
        }
        
        if (this.changes === 0) {
            console.log('⚠️ No se encontró la orden con ID:', id);
            return res.status(404).send('Orden no encontrada');
        }
        
        console.log('✅ Orden actualizada correctamente');
        res.redirect('/');
    });
});

// ============================================
// INICIAR SERVIDOR
// ============================================
app.listen(PORT, () => {
    console.log(`🚗 Servidor corriendo en http://localhost:${PORT}`);
    console.log(`📁 Vistas configuradas en: ${path.join(__dirname, 'views')}`);
});