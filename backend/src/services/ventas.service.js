const { dbGet, dbAll, dbRun } = require("../config/database");

const VentasService = {
    crearVenta: async ({ metodo_pago, ganancia_domicilio, productos }) => {
        const fecha = new Date().toISOString();

        // Validar stock
        for (const item of productos) {
            const row = await dbGet(`SELECT stock FROM variantes WHERE id = ?`, [item.variante_id]);
            if (!row || row.stock < item.cantidad) {
                throw new Error(`Stock insuficiente para variante ${item.variante_id}`);
            }
        }

        // Insertar venta inicial
        const { lastID: ventaId } = await dbRun(
            `INSERT INTO ventas(fecha, total, metodo_pago, ganancia_domicilio) VALUES (?, ?, ?, ?)`,
            [fecha, 0, metodo_pago, ganancia_domicilio || 0]
        );

        let total = 0;
        let gananciaTotal = 0;

        for (const item of productos) {
            const subtotal = item.cantidad * item.precio_unitario;
            total += subtotal;

            const costoRow = await dbGet(
                `SELECT costo_unitario FROM detalle_recepcion WHERE variante_id = ? ORDER BY id ASC LIMIT 1`,
                [item.variante_id]
            );

            const costo = costoRow?.costo_unitario || 0;
            const gananciaProducto = (item.precio_unitario - costo) * item.cantidad;
            gananciaTotal += gananciaProducto;

            await dbRun(
                `INSERT INTO detalle_venta (venta_id, variante_id, cantidad, precio_unitario) VALUES (?, ?, ?, ?)`,
                [ventaId, item.variante_id, item.cantidad, item.precio_unitario]
            );

            await dbRun(
                `UPDATE variantes SET stock = stock - ? WHERE id = ?`,
                [item.cantidad, item.variante_id]
            );
        }

        const totalVenta = total + (ganancia_domicilio || 0);
        const gananciaVenta = gananciaTotal + (ganancia_domicilio || 0);

        await dbRun(
            `UPDATE ventas SET total = ?, ganancia = ? WHERE id = ?`,
            [totalVenta, gananciaVenta, ventaId]
        );

        try {
            const metodoLower = metodo_pago ? metodo_pago.toLowerCase() : 'efectivo';
            for (const item of productos) {
                const varRow = await dbGet(`
                    SELECT v.producto_id, p.nombre 
                    FROM variantes v 
                    JOIN productos p ON v.producto_id = p.id 
                    WHERE v.id = ?
                `, [item.variante_id]);

                if (varRow) {
                    const subtotal = item.cantidad * item.precio_unitario;
                    const bolsillo = await dbGet(`SELECT id, saldo_nequi, saldo_efectivo FROM bolsillos WHERE tipo = 'referencia' AND producto_id = ?`, [varRow.producto_id]);
                    
                    if (bolsillo) {
                        let newNequi = bolsillo.saldo_nequi || 0;
                        let newEfectivo = bolsillo.saldo_efectivo || 0;
                        if (metodoLower === 'nequi') newNequi += subtotal;
                        else if (metodoLower === 'efectivo') newEfectivo += subtotal;

                        await dbRun(`UPDATE bolsillos SET saldo_nequi = ?, saldo_efectivo = ? WHERE id = ?`, [newNequi, newEfectivo, bolsillo.id]);
                        await dbRun(`INSERT INTO movimientos_bolsillo (bolsillo_id, tipo, monto, metodo_pago, descripcion, fecha) VALUES (?, ?, ?, ?, ?, ?)`, 
                            [bolsillo.id, 'ingreso', subtotal, metodoLower, `Venta #${ventaId} - ${varRow.nombre}`, fecha]);
                    }
                }
            }

            if (ganancia_domicilio > 0) {
                const bDom = await dbGet(`SELECT id, saldo_nequi, saldo_efectivo FROM bolsillos WHERE tipo = 'domicilio'`);
                if (bDom) {
                    let newNequi = bDom.saldo_nequi || 0;
                    let newEfectivo = bDom.saldo_efectivo || 0;
                    if (metodoLower === 'nequi') newNequi += ganancia_domicilio;
                    else if (metodoLower === 'efectivo') newEfectivo += ganancia_domicilio;

                    await dbRun(`UPDATE bolsillos SET saldo_nequi = ?, saldo_efectivo = ? WHERE id = ?`, [newNequi, newEfectivo, bDom.id]);
                    await dbRun(`INSERT INTO movimientos_bolsillo (bolsillo_id, tipo, monto, metodo_pago, descripcion, fecha) VALUES (?, ?, ?, ?, ?, ?)`, 
                        [bDom.id, 'ingreso', ganancia_domicilio, metodoLower, `Venta #${ventaId} - Domicilio`, fecha]);
                }
            }
        } catch(e) {
            console.error("Error al actualizar bolsillos", e);
        }

        return { ventaId, total: totalVenta, ganancia: gananciaVenta };
    },

    obtenerVentas: async () => {
        const ventas = await dbAll(`SELECT * FROM ventas ORDER BY fecha DESC`);

        for (const venta of ventas) {
            venta.productos = await dbAll(
                `SELECT dv.*, v.sabor, p.nombre as producto_nombre, p.referencia
                 FROM detalle_venta dv
                 JOIN variantes v ON dv.variante_id = v.id
                 JOIN productos p ON v.producto_id = p.id
                 WHERE dv.venta_id = ?`,
                [venta.id]
            );
        }

        return ventas;
    },

    eliminarVenta: async (id) => {
        const detalles = await dbAll(`SELECT variante_id, cantidad, precio_unitario FROM detalle_venta WHERE venta_id = ?`, [id]);
        
        try {
            const fecha = new Date().toISOString();
            const venta = await dbGet(`SELECT metodo_pago, ganancia_domicilio FROM ventas WHERE id = ?`, [id]);
            
            if (venta) {
                const metodoLower = venta.metodo_pago ? venta.metodo_pago.toLowerCase() : 'efectivo';
                for (const item of detalles) {
                    const varRow = await dbGet(`
                        SELECT v.producto_id, p.nombre 
                        FROM variantes v 
                        JOIN productos p ON v.producto_id = p.id 
                        WHERE v.id = ?
                    `, [item.variante_id]);

                    if (varRow) {
                        const subtotal = item.cantidad * item.precio_unitario;
                        const bolsillo = await dbGet(`SELECT id, saldo_nequi, saldo_efectivo FROM bolsillos WHERE tipo = 'referencia' AND producto_id = ?`, [varRow.producto_id]);
                        
                        if (bolsillo) {
                            let newNequi = bolsillo.saldo_nequi || 0;
                            let newEfectivo = bolsillo.saldo_efectivo || 0;
                            if (metodoLower === 'nequi') newNequi -= subtotal;
                            else if (metodoLower === 'efectivo') newEfectivo -= subtotal;

                            await dbRun(`UPDATE bolsillos SET saldo_nequi = ?, saldo_efectivo = ? WHERE id = ?`, [newNequi, newEfectivo, bolsillo.id]);
                            await dbRun(`INSERT INTO movimientos_bolsillo (bolsillo_id, tipo, monto, metodo_pago, descripcion, fecha) VALUES (?, ?, ?, ?, ?, ?)`, 
                                [bolsillo.id, 'egreso', subtotal, metodoLower, `Venta #${id} eliminada - ${varRow.nombre}`, fecha]);
                        }
                    }
                }

                if (venta.ganancia_domicilio > 0) {
                    const bDom = await dbGet(`SELECT id, saldo_nequi, saldo_efectivo FROM bolsillos WHERE tipo = 'domicilio'`);
                    if (bDom) {
                        let newNequi = bDom.saldo_nequi || 0;
                        let newEfectivo = bDom.saldo_efectivo || 0;
                        if (metodoLower === 'nequi') newNequi -= venta.ganancia_domicilio;
                        else if (metodoLower === 'efectivo') newEfectivo -= venta.ganancia_domicilio;

                        await dbRun(`UPDATE bolsillos SET saldo_nequi = ?, saldo_efectivo = ? WHERE id = ?`, [newNequi, newEfectivo, bDom.id]);
                        await dbRun(`INSERT INTO movimientos_bolsillo (bolsillo_id, tipo, monto, metodo_pago, descripcion, fecha) VALUES (?, ?, ?, ?, ?, ?)`, 
                            [bDom.id, 'egreso', venta.ganancia_domicilio, metodoLower, `Venta #${id} eliminada - Domicilio`, fecha]);
                    }
                }
            }
        } catch(e) {
            console.error("Error al actualizar bolsillos en eliminar", e);
        }

        for (const item of detalles) {
            await dbRun(`UPDATE variantes SET stock = stock + ? WHERE id = ?`, [item.cantidad, item.variante_id]);
        }

        await dbRun(`DELETE FROM detalle_venta WHERE venta_id = ?`, [id]);
        await dbRun(`DELETE FROM ventas WHERE id = ?`, [id]);

        return { message: "Venta eliminada y stock restaurado" };
    },

    actualizarVenta: async (id, { metodo_pago, ganancia_domicilio, productos }) => {
        const antiguos = await dbAll(`SELECT variante_id, cantidad, precio_unitario FROM detalle_venta WHERE venta_id = ?`, [id]);
        const fecha = new Date().toISOString();

        // 1. Revertir impacto de la venta anterior en los bolsillos
        try {
            const antiguaVenta = await dbGet(`SELECT metodo_pago, ganancia_domicilio FROM ventas WHERE id = ?`, [id]);
            if (antiguaVenta) {
                const metodoAntiguoLower = antiguaVenta.metodo_pago ? antiguaVenta.metodo_pago.toLowerCase() : 'efectivo';
                for (const item of antiguos) {
                    const varRow = await dbGet(`
                        SELECT v.producto_id, p.nombre 
                        FROM variantes v 
                        JOIN productos p ON v.producto_id = p.id 
                        WHERE v.id = ?
                    `, [item.variante_id]);

                    if (varRow) {
                        const subtotal = item.cantidad * item.precio_unitario;
                        const bolsillo = await dbGet(`SELECT id, saldo_nequi, saldo_efectivo FROM bolsillos WHERE tipo = 'referencia' AND producto_id = ?`, [varRow.producto_id]);
                        
                        if (bolsillo) {
                            let newNequi = bolsillo.saldo_nequi || 0;
                            let newEfectivo = bolsillo.saldo_efectivo || 0;
                            if (metodoAntiguoLower === 'nequi') newNequi -= subtotal;
                            else if (metodoAntiguoLower === 'efectivo') newEfectivo -= subtotal;

                            await dbRun(`UPDATE bolsillos SET saldo_nequi = ?, saldo_efectivo = ? WHERE id = ?`, [newNequi, newEfectivo, bolsillo.id]);
                            await dbRun(`INSERT INTO movimientos_bolsillo (bolsillo_id, tipo, monto, metodo_pago, descripcion, fecha) VALUES (?, ?, ?, ?, ?, ?)`, 
                                [bolsillo.id, 'egreso', subtotal, metodoAntiguoLower, `Venta #${id} modificada (revertir anterior) - ${varRow.nombre}`, fecha]);
                        }
                    }
                }

                if (antiguaVenta.ganancia_domicilio > 0) {
                    const bDom = await dbGet(`SELECT id, saldo_nequi, saldo_efectivo FROM bolsillos WHERE tipo = 'domicilio'`);
                    if (bDom) {
                        let newNequi = bDom.saldo_nequi || 0;
                        let newEfectivo = bDom.saldo_efectivo || 0;
                        if (metodoAntiguoLower === 'nequi') newNequi -= antiguaVenta.ganancia_domicilio;
                        else if (metodoAntiguoLower === 'efectivo') newEfectivo -= antiguaVenta.ganancia_domicilio;

                        await dbRun(`UPDATE bolsillos SET saldo_nequi = ?, saldo_efectivo = ? WHERE id = ?`, [newNequi, newEfectivo, bDom.id]);
                        await dbRun(`INSERT INTO movimientos_bolsillo (bolsillo_id, tipo, monto, metodo_pago, descripcion, fecha) VALUES (?, ?, ?, ?, ?, ?)`, 
                            [bDom.id, 'egreso', antiguaVenta.ganancia_domicilio, metodoAntiguoLower, `Venta #${id} modificada (revertir anterior) - Domicilio`, fecha]);
                    }
                }
            }
        } catch (e) {
            console.error("Error al revertir bolsillos para actualizar venta", e);
        }

        // Restaurar stock temporalmente
        for (const item of antiguos) {
            await dbRun(`UPDATE variantes SET stock = stock + ? WHERE id = ?`, [item.cantidad, item.variante_id]);
        }

        // Validar nuevo stock
        for (const item of productos) {
            const row = await dbGet(`SELECT stock FROM variantes WHERE id = ?`, [item.variante_id]);
            if (!row || row.stock < item.cantidad) {
                // Revertir restauración si falla la validación
                for (const a of antiguos) {
                    await dbRun(`UPDATE variantes SET stock = stock - ? WHERE id = ?`, [a.cantidad, a.variante_id]);
                }
                throw new Error(`Stock insuficiente para variante ${item.variante_id}`);
            }
        }

        // Borrar antiguos detalles
        await dbRun(`DELETE FROM detalle_venta WHERE venta_id = ?`, [id]);

        let total = 0;
        let gananciaTotal = 0;

        for (const item of productos) {
            const subtotal = item.cantidad * item.precio_unitario;
            total += subtotal;

            const costoRow = await dbGet(
                `SELECT costo_unitario FROM detalle_recepcion WHERE variante_id = ? ORDER BY id ASC LIMIT 1`,
                [item.variante_id]
            );

            const costo = costoRow?.costo_unitario || 0;
            const gananciaProducto = (item.precio_unitario - costo) * item.cantidad;
            gananciaTotal += gananciaProducto;

            await dbRun(
                `INSERT INTO detalle_venta (venta_id, variante_id, cantidad, precio_unitario) VALUES (?, ?, ?, ?)`,
                [id, item.variante_id, item.cantidad, item.precio_unitario]
            );

            await dbRun(
                `UPDATE variantes SET stock = stock - ? WHERE id = ?`,
                [item.cantidad, item.variante_id]
            );
        }

        const totalVenta = total + (ganancia_domicilio || 0);
        const gananciaVenta = gananciaTotal + (ganancia_domicilio || 0);

        await dbRun(
            `UPDATE ventas SET total = ?, ganancia = ?, metodo_pago = ?, ganancia_domicilio = ? WHERE id = ?`,
            [totalVenta, gananciaVenta, metodo_pago, ganancia_domicilio || 0, id]
        );

        // 2. Aplicar el impacto de la nueva venta modificada en los bolsillos
        try {
            const metodoNuevoLower = metodo_pago ? metodo_pago.toLowerCase() : 'efectivo';
            for (const item of productos) {
                const varRow = await dbGet(`
                    SELECT v.producto_id, p.nombre 
                    FROM variantes v 
                    JOIN productos p ON v.producto_id = p.id 
                    WHERE v.id = ?
                `, [item.variante_id]);

                if (varRow) {
                    const subtotal = item.cantidad * item.precio_unitario;
                    const bolsillo = await dbGet(`SELECT id, saldo_nequi, saldo_efectivo FROM bolsillos WHERE tipo = 'referencia' AND producto_id = ?`, [varRow.producto_id]);
                    
                    if (bolsillo) {
                        let newNequi = bolsillo.saldo_nequi || 0;
                        let newEfectivo = bolsillo.saldo_efectivo || 0;
                        if (metodoNuevoLower === 'nequi') newNequi += subtotal;
                        else if (metodoNuevoLower === 'efectivo') newEfectivo += subtotal;

                        await dbRun(`UPDATE bolsillos SET saldo_nequi = ?, saldo_efectivo = ? WHERE id = ?`, [newNequi, newEfectivo, bolsillo.id]);
                        await dbRun(`INSERT INTO movimientos_bolsillo (bolsillo_id, tipo, monto, metodo_pago, descripcion, fecha) VALUES (?, ?, ?, ?, ?, ?)`, 
                            [bolsillo.id, 'ingreso', subtotal, metodoNuevoLower, `Venta #${id} modificada (aplicar nuevo) - ${varRow.nombre}`, fecha]);
                    }
                }
            }

            if (ganancia_domicilio > 0) {
                const bDom = await dbGet(`SELECT id, saldo_nequi, saldo_efectivo FROM bolsillos WHERE tipo = 'domicilio'`);
                if (bDom) {
                    let newNequi = bDom.saldo_nequi || 0;
                    let newEfectivo = bDom.saldo_efectivo || 0;
                    if (metodoNuevoLower === 'nequi') newNequi += ganancia_domicilio;
                    else if (metodoNuevoLower === 'efectivo') newEfectivo += ganancia_domicilio;

                    await dbRun(`UPDATE bolsillos SET saldo_nequi = ?, saldo_efectivo = ? WHERE id = ?`, [newNequi, newEfectivo, bDom.id]);
                    await dbRun(`INSERT INTO movimientos_bolsillo (bolsillo_id, tipo, monto, metodo_pago, descripcion, fecha) VALUES (?, ?, ?, ?, ?, ?)`, 
                        [bDom.id, 'ingreso', ganancia_domicilio, metodoNuevoLower, `Venta #${id} modificada (aplicar nuevo) - Domicilio`, fecha]);
                }
            }
        } catch (e) {
            console.error("Error al aplicar bolsillos para actualizar venta", e);
        }

        return { message: "Venta actualizada" };
    }
};

module.exports = VentasService;
