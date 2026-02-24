const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const db = new sqlite3.Database(path.resolve(__dirname, '../taller.db'));

// Inicializar tablas
db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS clientes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL,
        cedula TEXT UNIQUE NOT NULL,
        telefono TEXT,
        email TEXT,
        fecha_registro DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS marcas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT UNIQUE NOT NULL,
        fecha_registro DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS autos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        cliente_id INTEGER NOT NULL,
        marca_id INTEGER NOT NULL,
        modelo TEXT,
        placa TEXT UNIQUE,
        color TEXT,
        anio INTEGER,
        kilometraje INTEGER DEFAULT 0,
        fotos TEXT DEFAULT '[]', 
        FOREIGN KEY(cliente_id) REFERENCES clientes(id),
        FOREIGN KEY(marca_id) REFERENCES marcas(id)
    )`);// Guardaremos rutas como JSON

    db.run(`CREATE TABLE IF NOT EXISTS ordenes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        auto_id INTEGER NOT NULL,
        estado TEXT DEFAULT 'Ingresado',
        descripcion TEXT,
        fecha_ingreso DATETIME DEFAULT CURRENT_TIMESTAMP,
        fecha_mantenimiento DATETIME,
        fecha_finalizacion DATETIME,
        costo REAL,
        FOREIGN KEY(auto_id) REFERENCES autos(id)
    )`);

    // Si la columna ya existe, ignorar el error
    db.run(`CREATE TABLE IF NOT EXISTS fotos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        auto_id INTEGER NOT NULL,
        ruta TEXT NOT NULL,
        fecha_subida DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(auto_id) REFERENCES autos(id)
    )`);
});

module.exports = db;