require("dotenv").config();
const { db, isPostgres } = require("./database");

const tables = [
    `CREATE TABLE IF NOT EXISTS productos (
        id {{SERIAL}},
        nombre TEXT,
        referencia TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS variantes (
        id {{SERIAL}},
        producto_id INTEGER,
        sabor TEXT,
        stock INTEGER DEFAULT 0,
        FOREIGN KEY(producto_id) REFERENCES productos(id)
    )`,
    `CREATE TABLE IF NOT EXISTS proveedores (
        id {{SERIAL}},
        nombre TEXT,
        ciudad TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS compras (
        id {{SERIAL}},
        proveedor_id INTEGER,
        fecha TEXT,
        costoEnvio DOUBLE PRECISION,
        total DOUBLE PRECISION DEFAULT 0
    )`,
    `CREATE TABLE IF NOT EXISTS detalle_compra (
        id {{SERIAL}},
        compra_id INTEGER,
        producto_id INTEGER,
        cajas INTEGER,
        unidades_por_caja INTEGER,
        costo_caja DOUBLE PRECISION
    )`,
    `CREATE TABLE IF NOT EXISTS recepciones (
        id {{SERIAL}},
        compra_id INTEGER,
        fecha TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS detalle_recepcion (
        id {{SERIAL}},
        recepcion_id INTEGER,
        variante_id INTEGER,
        cantidad INTEGER,
        costo_unitario DOUBLE PRECISION
    )`,
    `CREATE TABLE IF NOT EXISTS ventas (
        id {{SERIAL}},
        fecha TEXT,
        total DOUBLE PRECISION,
        metodo_pago TEXT,
        ganancia_domicilio DOUBLE PRECISION DEFAULT 0,
        ganancia DOUBLE PRECISION
    )`,
    `CREATE TABLE IF NOT EXISTS detalle_venta (
        id {{SERIAL}},
        venta_id INTEGER,
        variante_id INTEGER,
        cantidad INTEGER,
        precio_unitario DOUBLE PRECISION
    )`,
    `CREATE TABLE IF NOT EXISTS gastos (
        id {{SERIAL}},
        fecha TEXT,
        tipo TEXT,
        descripcion TEXT,
        valor DOUBLE PRECISION
    )`,
    `CREATE TABLE IF NOT EXISTS garantias (
        id {{SERIAL}},
        venta_id INTEGER,
        detalle_venta_id INTEGER,
        variante_id INTEGER,
        cantidad INTEGER DEFAULT 1,
        tipo TEXT,
        estado TEXT DEFAULT 'pendiente',
        motivo TEXT,
        monto_reembolso DOUBLE PRECISION DEFAULT 0,
        nueva_variante_id INTEGER,
        excedente DOUBLE PRECISION DEFAULT 0,
        diferencia_reembolso DOUBLE PRECISION DEFAULT 0,
        metodo_pago_reembolso TEXT,
        metodo_pago_excedente TEXT,
        fecha TEXT,
        FOREIGN KEY(venta_id) REFERENCES ventas(id),
        FOREIGN KEY(variante_id) REFERENCES variantes(id)
    )`,
    `CREATE TABLE IF NOT EXISTS bolsillos (
        id {{SERIAL}},
        tipo TEXT NOT NULL,
        nombre TEXT,
        producto_id INTEGER,
        saldo_nequi DOUBLE PRECISION DEFAULT 0,
        saldo_efectivo DOUBLE PRECISION DEFAULT 0,
        FOREIGN KEY(producto_id) REFERENCES productos(id)
    )`,
    `CREATE TABLE IF NOT EXISTS movimientos_bolsillo (
        id {{SERIAL}},
        bolsillo_id INTEGER NOT NULL,
        tipo TEXT NOT NULL,
        monto DOUBLE PRECISION NOT NULL,
        metodo_pago TEXT NOT NULL,
        descripcion TEXT,
        fecha TEXT NOT NULL,
        FOREIGN KEY(bolsillo_id) REFERENCES bolsillos(id)
    )`
];

const initDB = async () => {
    const serialPlaceholder = isPostgres
        ? "SERIAL PRIMARY KEY"
        : "INTEGER PRIMARY KEY AUTOINCREMENT";

    if (isPostgres) {
        // PostgreSQL: ejecutar queries secuencialmente con pool.query
        for (const sql of tables) {
            const pgSql = sql.replace(/\{\{SERIAL\}\}/g, serialPlaceholder);
            try {
                await db.query(pgSql);
            } catch (err) {
                console.error("Error al crear tabla en PostgreSQL:", err.message);
            }
        }
        try { await db.query(`ALTER TABLE garantias ADD COLUMN metodo_pago_reembolso TEXT`); } catch(e){}
        try { await db.query(`ALTER TABLE garantias ADD COLUMN metodo_pago_excedente TEXT`); } catch(e){}
        console.log("Tablas creadas en PostgreSQL");
    } else {
        // SQLite: usar db.serialize + db.run
        db.serialize(() => {
            for (const sql of tables) {
                const sqliteSql = sql.replace(/\{\{SERIAL\}\}/g, serialPlaceholder)
                    .replace(/DOUBLE PRECISION/g, "REAL");
                db.run(sqliteSql);
            }
            db.run(`ALTER TABLE garantias ADD COLUMN metodo_pago_reembolso TEXT`, () => {});
            db.run(`ALTER TABLE garantias ADD COLUMN metodo_pago_excedente TEXT`, () => {});
            console.log("Tablas creadas en SQLite");
        });
    }
};

initDB();