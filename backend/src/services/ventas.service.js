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
        const detalles = await dbAll(`SELECT variante_id, cantidad FROM detalle_venta WHERE venta_id = ?`, [id]);
        
        for (const item of detalles) {
            await dbRun(`UPDATE variantes SET stock = stock + ? WHERE id = ?`, [item.cantidad, item.variante_id]);
        }

        await dbRun(`DELETE FROM detalle_venta WHERE venta_id = ?`, [id]);
        await dbRun(`DELETE FROM ventas WHERE id = ?`, [id]);

        return { message: "Venta eliminada y stock restaurado" };
    },

    actualizarVenta: async (id, { metodo_pago, ganancia_domicilio, productos }) => {
        const antiguos = await dbAll(`SELECT variante_id, cantidad FROM detalle_venta WHERE venta_id = ?`, [id]);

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

        return { message: "Venta actualizada" };
    }
};

module.exports = VentasService;
