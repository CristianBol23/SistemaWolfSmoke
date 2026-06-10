const { db } = require("./database");

db.serialize(() => {
    // Productos
    db.run(`
        CREATE TABLE IF NOT EXISTS productos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nombre TEXT,
            referencia TEXT
        )
    `);

    // Variantes
    db.run(`
        CREATE TABLE IF NOT EXISTS variantes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            producto_id INTEGER,
            sabor TEXT,
            stock INTEGER DEFAULT 0,
            FOREIGN KEY(producto_id) REFERENCES productos(id)
        )
    `);

    // Proveedores
    db.run(`
        CREATE TABLE IF NOT EXISTS proveedores (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nombre TEXT,
            ciudad TEXT
        )
    `);

    // Compras
    db.run(`
        CREATE TABLE IF NOT EXISTS compras (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            proveedor_id INTEGER,
            fecha TEXT,
            costoEnvio REAL,
            total REAL DEFAULT 0
        )
    `);

    // DETALLE COMPRA
    db.run(`
        CREATE TABLE IF NOT EXISTS detalle_compra (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            compra_id INTEGER,
            producto_id INTEGER,
            cajas INTEGER,
            unidades_por_caja INTEGER,
            costo_caja REAL 
        )
    `);

    // RECEPCION (lo que realmente llegó)
    db.run(`
        CREATE TABLE IF NOT EXISTS recepciones (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            compra_id INTEGER,
            fecha TEXT
        )
    `);

    // DETALLE RECEPCION (por sabores)
    db.run(`
        CREATE TABLE IF NOT EXISTS detalle_recepcion (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            recepcion_id INTEGER,
            variante_id INTEGER,
            cantidad INTEGER,
            costo_unitario REAL
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS ventas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            fecha TEXT,
            total REAL,
            metodo_pago TEXT,
            ganancia_domicilio REAL DEFAULT 0,
            ganancia REAL
        )
    `);

    
    db.run(`
        CREATE TABLE IF NOT EXISTS detalle_venta (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            venta_id INTEGER,
            variante_id INTEGER,
            cantidad INTEGER,
            precio_unitario REAL   
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS gastos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            fecha TEXT,
            tipo TEXT,
            descripcion TEXT,
            valor REAL
        )
    `);

    // Garantías / Devoluciones
    db.run(`
        CREATE TABLE IF NOT EXISTS garantias (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            venta_id INTEGER,
            detalle_venta_id INTEGER,
            variante_id INTEGER,
            cantidad INTEGER DEFAULT 1,
            tipo TEXT,
            estado TEXT DEFAULT 'pendiente',
            motivo TEXT,
            monto_reembolso REAL DEFAULT 0,
            nueva_variante_id INTEGER,
            excedente REAL DEFAULT 0,
            diferencia_reembolso REAL DEFAULT 0,
            fecha TEXT,
            FOREIGN KEY(venta_id) REFERENCES ventas(id),
            FOREIGN KEY(variante_id) REFERENCES variantes(id)
        )
    `);

    console.log("Tablas creadas");
});