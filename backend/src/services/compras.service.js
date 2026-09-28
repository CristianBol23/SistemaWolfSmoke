const { dbGet, dbAll, dbRun } = require("../config/database");

const ComprasService = {
    crearCompra: async ({ proveedor_id, costo_envio, productos }) => {
        const fecha = new Date().toISOString();

        const { lastID: compraId } = await dbRun(
            `INSERT INTO compras (proveedor_id, fecha, costoEnvio) VALUES (?, ?, ?)`,
            [proveedor_id, fecha, costo_envio]
        );

        let total = 0;

        for (const item of productos) {
            const subtotal = item.cajas * item.costo_caja;
            total += subtotal;

            await dbRun(
                `INSERT INTO detalle_compra (compra_id, producto_id, cajas, unidades_por_caja, costo_caja) VALUES (?, ?, ?, ?, ?)`,
                [compraId, item.producto_id, item.cajas, item.unidades_por_caja, item.costo_caja]
            );
        }

        await dbRun(`UPDATE compras SET total = ? WHERE id = ?`, [total, compraId]);

        return { compraId, total };
    },

    listarCompras: async () => {
        const compras = await dbAll(`
            SELECT c.id, c.fecha, c.costoEnvio, c.total, p.nombre as proveedor
            FROM compras c
            JOIN proveedores p ON c.proveedor_id = p.id
            ORDER BY c.fecha DESC
        `);

        for (const compra of compras) {
            compra.productos = await dbAll(`
                SELECT dc.*, pr.nombre, pr.referencia
                FROM detalle_compra dc
                JOIN productos pr ON dc.producto_id = pr.id
                WHERE dc.compra_id = ?
            `, [compra.id]);
        }

        return compras;
    },

    listarComprasPendientes: async () => {
        const compras = await dbAll(`
            SELECT c.id, c.fecha, c.costoEnvio, c.total, p.nombre as proveedor,
                   COALESCE(SUM(dc.cajas * dc.unidades_por_caja), 0) as unidades_compradas
            FROM compras c
            JOIN proveedores p ON c.proveedor_id = p.id
            JOIN detalle_compra dc ON dc.compra_id = c.id
            GROUP BY c.id, c.fecha, c.costoEnvio, c.total, p.nombre
            ORDER BY c.fecha DESC
        `);

        const pendientes = [];

        for (const compra of compras) {
            const recData = await dbGet(`
                SELECT COALESCE(SUM(dr.cantidad), 0) as total_recibido
                FROM detalle_recepcion dr
                JOIN recepciones r ON dr.recepcion_id = r.id
                WHERE r.compra_id = ?
            `, [compra.id]);

            const totalRecibido = recData.total_recibido || 0;

            if (totalRecibido < compra.unidades_compradas) {
                compra.productos = await dbAll(`
                    SELECT dc.*, pr.nombre, pr.referencia
                    FROM detalle_compra dc
                    JOIN productos pr ON dc.producto_id = pr.id
                    WHERE dc.compra_id = ?
                `, [compra.id]);

                for (const prod of compra.productos) {
                    const prodRecData = await dbGet(`
                        SELECT COALESCE(SUM(dr.cantidad), 0) as recibido
                        FROM detalle_recepcion dr
                        JOIN recepciones r ON dr.recepcion_id = r.id
                        JOIN variantes v ON dr.variante_id = v.id
                        WHERE r.compra_id = ? AND v.producto_id = ?
                    `, [compra.id, prod.producto_id]);
                    prod.unidades_recibidas = prodRecData.recibido || 0;
                    prod.unidades_compradas = prod.cajas * prod.unidades_por_caja;
                }

                compra.unidades_recibidas = totalRecibido;
                pendientes.push(compra);
            }
        }

        return pendientes;
    }
};

module.exports = ComprasService;
