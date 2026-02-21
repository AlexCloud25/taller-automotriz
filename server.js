const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const db = require('./models/database');

// Importar rutas
const clienteRoutes = require('./routes/clienteRoutes');
const marcaRoutes = require('./routes/marcaRoutes');


console.log('Cliente Routes:', typeof clienteRoutes); // Debe decir 'function'
console.log('Marca Routes:', typeof marcaRoutes);     // Debe decir 'function'

//app.use('/api/clientes', clienteRoutes);
//app.use('/api/marcas', marcaRoutes);

const app = express();
const PORT = process.env.PORT || 3000;

// Configuración
app.set('view engine', 'ejs');
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json()); // Para APIs
app.use(express.static('public'));

// Rutas de API
app.use('/api/clientes', clienteRoutes);
app.use('/api/marcas', marcaRoutes);

// Ruta Principal
app.get('/', (req, res) => {
    const query = `
        SELECT o.id, o.estado, o.fecha_ingreso, o.fecha_mantenimiento, o.descripcion, o.costo,
               c.nombre as cliente, c.telefono, a.placa, a.modelo, m.nombre as marca
        FROM ordenes o
        JOIN autos a ON o.auto_id = a.id
        JOIN clientes c ON a.cliente_id = c.id
        JOIN marcas m ON a.marca_id = m.id
        ORDER BY o.fecha_ingreso DESC
    `;
    db.all(query, [], (err, rows) => {
        if (err) return console.error(err.message);
        const hoy = new Date();
        const alertas = rows.filter(r => {
            const fechaMant = new Date(r.fecha_mantenimiento);
            return fechaMant <= hoy && r.estado !== 'Finalizado';
        });
        res.render('index', { ordenes: rows, alertas: alertas });
    });
});

// Ingresar Auto (Formulario)
// En server.js, busca la ruta app.post('/ingresar-auto'...) y reemplázala por:

app.post('/ingresar-auto', (req, res) => {
    const { clienteId, marcaId, modelo, placa, color, anio, descripcion, fechaMantenimiento } = req.body;
    
    console.log('📥 Datos recibidos:', req.body);
    
    // Validación estricta
    if(!clienteId || !marcaId || !placa) {
        console.log('❌ Faltan datos:', { clienteId, marcaId, placa });
        return res.status(400).send(`
            <div style="padding: 20px; font-family: sans-serif;">
                <h2 style="color: red;">⚠️ Faltan datos obligatorios</h2>
                <p><strong>Cliente ID:</strong> ${clienteId || 'Falta'}</p>
                <p><strong>Marca ID:</strong> ${marcaId || 'Falta'}</p>
                <p><strong>Placa:</strong> ${placa || 'Falta'}</p>
                <a href="/" style="background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">← Volver</a>
            </div>
        `);
    }

    db.run("INSERT INTO autos (cliente_id, marca_id, modelo, placa, color, anio) VALUES (?, ?, ?, ?, ?, ?)",
        [clienteId, marcaId, modelo, placa, color || null, anio || null], function(err) {
            if (err) {
                console.error("❌ Error DB:", err.message);
                if(err.message.includes('UNIQUE constraint failed: autos.placa')) {
                    return res.status(400).send(`
                        <div style="padding: 20px; font-family: sans-serif;">
                            <h2 style="color: red;">🚗 Placa Duplicada</h2>
                            <p>La placa <strong>${placa}</strong> ya está registrada.</p>
                            <a href="/" style="background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">← Volver</a>
                        </div>
                    `);
                }
                return res.status(500).send('Error interno: ' + err.message);
            }
            
            const autoId = this.lastID;
            console.log('✅ Auto creado con ID:', autoId);
            
            db.run("INSERT INTO ordenes (auto_id, descripcion, fecha_mantenimiento, estado) VALUES (?, ?, ?, 'Ingresado')",
                [autoId, descripcion, fechaMantenimiento], function(err) {
                    if(err) {
                        console.error('❌ Error orden:', err);
                        return res.status(500).send('Error al crear la orden');
                    }
                    console.log('✅ Orden creada, redirigiendo...');
                    res.redirect('/');
                });
        });
});

// Actualizar Estado
app.post('/actualizar-estado/:id', (req, res) => {
    const { estado, costo } = req.body;
    const id = req.params.id;
    let sql = "UPDATE ordenes SET estado = ?";
    let params = [estado];
    
    if (estado === 'Finalizado') {
        sql += ", fecha_finalizacion = CURRENT_TIMESTAMP";
        if (costo) {
            sql += ", costo = ?";
            params.push(costo);
        }
    }
    
    db.run(sql, params, () => res.redirect('/'));
});

app.listen(PORT, () => {
    console.log(`🚗 Servidor corriendo en http://localhost:${PORT}`);
    console.log(`📡 APIs disponibles:`);
    console.log(`   - GET/POST/PUT/DELETE /api/clientes`);
    console.log(`   - GET/POST/PUT/DELETE /api/marcas`);
});