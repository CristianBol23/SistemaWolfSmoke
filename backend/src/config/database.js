require("dotenv").config();

const path = require("path");

const isPostgres = process.env.DATABASE_URL && 
    (process.env.DATABASE_URL.startsWith("postgres://") || process.env.DATABASE_URL.startsWith("postgresql://"));

let db = null;
let dbAll, dbGet, dbRun;

if (isPostgres) {
    // ========================================
    // PostgreSQL (Producción — Supabase/Render)
    // ========================================
    const { Pool } = require("pg");
    const dns = require("dns");

    const pool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: { rejectUnauthorized: false },
        lookup: (hostname, options, callback) => {
            dns.lookup(hostname, { ...options, family: 4 }, callback);
        }
    });

    pool.on("connect", () => {
        console.log("Conectado a PostgreSQL (Supabase)");
    });

    pool.on("error", (err) => {
        console.error("Error en la conexión de PostgreSQL", err);
    });

    // Convierte placeholders de SQLite (?) a PostgreSQL ($1, $2, ...)
    const convertPlaceholders = (sql) => {
        let index = 1;
        return sql.replace(/\?/g, () => `$${index++}`);
    };

    dbAll = async (sql, params = []) => {
        const pgSql = convertPlaceholders(sql);
        const result = await pool.query(pgSql, params);
        return result.rows;
    };

    dbGet = async (sql, params = []) => {
        const pgSql = convertPlaceholders(sql);
        const result = await pool.query(pgSql, params);
        return result.rows[0] || null;
    };

    dbRun = async (sql, params = []) => {
        let pgSql = convertPlaceholders(sql);

        // Para INSERT, añadir RETURNING id automáticamente
        const isInsert = pgSql.trim().toUpperCase().startsWith("INSERT");
        if (isInsert && !pgSql.toUpperCase().includes("RETURNING")) {
            pgSql += " RETURNING id";
        }

        const result = await pool.query(pgSql, params);

        return {
            lastID: isInsert && result.rows[0] ? result.rows[0].id : null,
            changes: result.rowCount
        };
    };

    // Exponer pool para initDB
    db = pool;

} else {
    // ========================================
    // SQLite (Desarrollo Local)
    // ========================================
    const sqlite3 = require("sqlite3").verbose();

    const dbPath = path.resolve(__dirname, "../../database.sqlite");

    db = new sqlite3.Database(dbPath, (err) => {
        if (err) {
            console.error("Error al conectar la BD", err);
        } else {
            console.log("Conectado a la BD sqlite");
        }
    });

    dbAll = (sql, params = []) => new Promise((resolve, reject) => {
        db.all(sql, params, (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });

    dbGet = (sql, params = []) => new Promise((resolve, reject) => {
        db.get(sql, params, (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });

    dbRun = (sql, params = []) => new Promise((resolve, reject) => {
        db.run(sql, params, function (err) {
            if (err) reject(err);
            else resolve(this);
        });
    });
}

module.exports = {
    db,
    dbAll,
    dbGet,
    dbRun,
    isPostgres
};
