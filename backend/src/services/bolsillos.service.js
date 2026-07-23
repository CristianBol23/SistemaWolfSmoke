const { dbGet, dbAll, dbRun } = require("../config/database");

const BolsillosService = {
    obtenerBolsillos: async () => {
        const bolsillos = await dbAll(`
            SELECT b.*, p.nombre as producto_nombre, p.referencia 
            FROM bolsillos b 
            LEFT JOIN productos p ON b.producto_id = p.id
        `);

        return bolsillos.map(b => {
            const nombreMostrar = b.tipo === 'referencia' ? `${b.producto_nombre} (${b.referencia})` : b.nombre;
            return {
                ...b,
                nombre_mostrar: nombreMostrar,
                saldo_total: (b.saldo_nequi || 0) + (b.saldo_efectivo || 0)
            };
        });
    },

    obtenerMovimientos: async (bolsilloId) => {
        return await dbAll(`SELECT * FROM movimientos_bolsillo WHERE bolsillo_id = ? ORDER BY fecha DESC`, [bolsilloId]);
    },

    ajustarSaldo: async (bolsilloId, { monto, metodo_pago, tipo, descripcion }) => {
        const bolsillo = await dbGet(`SELECT * FROM bolsillos WHERE id = ?`, [bolsilloId]);
        if (!bolsillo) throw new Error("Bolsillo no encontrado");

        let saldo_nequi = bolsillo.saldo_nequi || 0;
        let saldo_efectivo = bolsillo.saldo_efectivo || 0;
        const montoNum = parseFloat(monto);
        const metodoLower = metodo_pago.toLowerCase();

        if (tipo === 'egreso') {
            if (metodoLower === 'nequi' && saldo_nequi < montoNum) throw new Error("Saldo Nequi insuficiente");
            if (metodoLower === 'efectivo' && saldo_efectivo < montoNum) throw new Error("Saldo Efectivo insuficiente");
            
            if (metodoLower === 'nequi') saldo_nequi -= montoNum;
            else if (metodoLower === 'efectivo') saldo_efectivo -= montoNum;
        } else if (tipo === 'ingreso') {
            if (metodoLower === 'nequi') saldo_nequi += montoNum;
            else if (metodoLower === 'efectivo') saldo_efectivo += montoNum;
        } else {
            throw new Error("Tipo de ajuste no válido");
        }

        await dbRun(
            `UPDATE bolsillos SET saldo_nequi = ?, saldo_efectivo = ? WHERE id = ?`,
            [saldo_nequi, saldo_efectivo, bolsilloId]
        );

        await dbRun(
            `INSERT INTO movimientos_bolsillo (bolsillo_id, tipo, monto, metodo_pago, descripcion, fecha) VALUES (?, ?, ?, ?, ?, ?)`,
            [bolsilloId, tipo, montoNum, metodoLower, descripcion, new Date().toISOString()]
        );

        return await dbGet(`SELECT * FROM bolsillos WHERE id = ?`, [bolsilloId]);
    },

    inicializarBolsillos: async () => {
        let creados = 0;
        let existentes = 0;
        const fecha = new Date().toISOString();

        // 1. Bolsillos de Referencia
        const productos = await dbAll(`SELECT id FROM productos`);
        for (const p of productos) {
            const b = await dbGet(`SELECT id FROM bolsillos WHERE tipo = 'referencia' AND producto_id = ?`, [p.id]);
            if (!b) {
                const { lastID } = await dbRun(`INSERT INTO bolsillos (tipo, producto_id) VALUES (?, ?)`, ['referencia', p.id]);
                
                // Calcular historial Nequi
                const ventasNequi = await dbGet(`
                    SELECT SUM(dv.cantidad * dv.precio_unitario) as total
                    FROM detalle_venta dv
                    JOIN variantes v ON dv.variante_id = v.id
                    JOIN ventas ve ON dv.venta_id = ve.id
                    WHERE v.producto_id = ? AND LOWER(ve.metodo_pago) = 'nequi'
                `, [p.id]);

                // Calcular historial Efectivo
                const ventasEfectivo = await dbGet(`
                    SELECT SUM(dv.cantidad * dv.precio_unitario) as total
                    FROM detalle_venta dv
                    JOIN variantes v ON dv.variante_id = v.id
                    JOIN ventas ve ON dv.venta_id = ve.id
                    WHERE v.producto_id = ? AND LOWER(ve.metodo_pago) = 'efectivo'
                `, [p.id]);

                const sNequi = ventasNequi?.total || 0;
                const sEfectivo = ventasEfectivo?.total || 0;

                await dbRun(`UPDATE bolsillos SET saldo_nequi = ?, saldo_efectivo = ? WHERE id = ?`, [sNequi, sEfectivo, lastID]);

                if (sNequi > 0) {
                    await dbRun(`INSERT INTO movimientos_bolsillo (bolsillo_id, tipo, monto, metodo_pago, descripcion, fecha) VALUES (?, ?, ?, ?, ?, ?)`,
                        [lastID, 'ingreso', sNequi, 'nequi', 'Inicialización con datos históricos (Nequi)', fecha]);
                }
                if (sEfectivo > 0) {
                    await dbRun(`INSERT INTO movimientos_bolsillo (bolsillo_id, tipo, monto, metodo_pago, descripcion, fecha) VALUES (?, ?, ?, ?, ?, ?)`,
                        [lastID, 'ingreso', sEfectivo, 'efectivo', 'Inicialización con datos históricos (Efectivo)', fecha]);
                }
                creados++;
            } else {
                existentes++;
            }
        }

        // 2. Bolsillo Domicilio
        let bDom = await dbGet(`SELECT id FROM bolsillos WHERE tipo = 'domicilio'`);
        if (!bDom) {
            const { lastID } = await dbRun(`INSERT INTO bolsillos (tipo, nombre) VALUES (?, ?)`, ['domicilio', 'Domicilios']);
            
            const domNequi = await dbGet(`SELECT SUM(ganancia_domicilio) as total FROM ventas WHERE LOWER(metodo_pago) = 'nequi'`);
            const domEfectivo = await dbGet(`SELECT SUM(ganancia_domicilio) as total FROM ventas WHERE LOWER(metodo_pago) = 'efectivo'`);
            
            const sNequi = domNequi?.total || 0;
            const sEfectivo = domEfectivo?.total || 0;
            
            await dbRun(`UPDATE bolsillos SET saldo_nequi = ?, saldo_efectivo = ? WHERE id = ?`, [sNequi, sEfectivo, lastID]);
            
            if (sNequi > 0) await dbRun(`INSERT INTO movimientos_bolsillo (bolsillo_id, tipo, monto, metodo_pago, descripcion, fecha) VALUES (?, ?, ?, ?, ?, ?)`, [lastID, 'ingreso', sNequi, 'nequi', 'Inicialización con datos históricos (Nequi)', fecha]);
            if (sEfectivo > 0) await dbRun(`INSERT INTO movimientos_bolsillo (bolsillo_id, tipo, monto, metodo_pago, descripcion, fecha) VALUES (?, ?, ?, ?, ?, ?)`, [lastID, 'ingreso', sEfectivo, 'efectivo', 'Inicialización con datos históricos (Efectivo)', fecha]);
            
            creados++;
        } else {
            existentes++;
        }

        // 3. Bolsillo Ganancia
        let bGan = await dbGet(`SELECT id FROM bolsillos WHERE tipo = 'ganancia'`);
        if (!bGan) {
            const { lastID } = await dbRun(`INSERT INTO bolsillos (tipo, nombre) VALUES (?, ?)`, ['ganancia', 'Ganancia']);
            
            const ganNequi = await dbGet(`SELECT SUM(ganancia) as total FROM ventas WHERE LOWER(metodo_pago) = 'nequi'`);
            const ganEfectivo = await dbGet(`SELECT SUM(ganancia) as total FROM ventas WHERE LOWER(metodo_pago) = 'efectivo'`);
            
            const sNequi = ganNequi?.total || 0;
            const sEfectivo = ganEfectivo?.total || 0;
            
            await dbRun(`UPDATE bolsillos SET saldo_nequi = ?, saldo_efectivo = ? WHERE id = ?`, [sNequi, sEfectivo, lastID]);
            
            if (sNequi > 0) await dbRun(`INSERT INTO movimientos_bolsillo (bolsillo_id, tipo, monto, metodo_pago, descripcion, fecha) VALUES (?, ?, ?, ?, ?, ?)`, [lastID, 'ingreso', sNequi, 'nequi', 'Inicialización con datos históricos (Nequi)', fecha]);
            if (sEfectivo > 0) await dbRun(`INSERT INTO movimientos_bolsillo (bolsillo_id, tipo, monto, metodo_pago, descripcion, fecha) VALUES (?, ?, ?, ?, ?, ?)`, [lastID, 'ingreso', sEfectivo, 'efectivo', 'Inicialización con datos históricos (Efectivo)', fecha]);
            
            creados++;
        } else {
            existentes++;
        }

        return { creados, existentes, mensaje: "Inicialización completada" };
    },

    crearBolsilloPersonalizado: async ({ nombre }) => {
        const { lastID } = await dbRun(
            `INSERT INTO bolsillos (tipo, nombre, saldo_nequi, saldo_efectivo) VALUES (?, ?, ?, ?)`,
            ['personalizado', nombre, 0, 0]
        );
        return await dbGet(`SELECT * FROM bolsillos WHERE id = ?`, [lastID]);
    },

    eliminarBolsillo: async (id) => {
        const bolsillo = await dbGet(`SELECT * FROM bolsillos WHERE id = ?`, [id]);
        if (!bolsillo) throw new Error("Bolsillo no encontrado");
        if (bolsillo.tipo !== 'personalizado') throw new Error("Solo se pueden eliminar bolsillos personalizados");

        await dbRun(`DELETE FROM movimientos_bolsillo WHERE bolsillo_id = ?`, [id]);
        await dbRun(`DELETE FROM bolsillos WHERE id = ?`, [id]);

        return { message: "Bolsillo eliminado exitosamente" };
    }
};

module.exports = BolsillosService;
