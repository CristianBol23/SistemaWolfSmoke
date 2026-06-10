const { dbGet, dbAll, dbRun } = require("../config/database");

const GarantiasService = {
    listarGarantias: async () => {
        return await dbAll(`
            SELECT g.*,
                   p.nombre as producto_nombre,
                   v.sabor,
                   p2.nombre as nuevo_producto_nombre,
                   v2.sabor as nuevo_sabor
            FROM garantias g
            JOIN variantes v ON g.variante_id = v.id
            JOIN productos p ON v.producto_id = p.id
            LEFT JOIN variantes v2 ON g.nueva_variante_id = v2.id
            LEFT JOIN productos p2 ON v2.producto_id = p2.id
            ORDER BY g.fecha DESC
        `);
    },

    crearGarantia: async ({ venta_id, detalle_venta_id, variante_id, cantidad, tipo, motivo, nueva_variante_id, precio_nuevo }) => {
        const fecha = new Date().toISOString();

        const detalleOriginal = await dbGet(
            `SELECT dv.*, v.sabor, p.nombre as producto_nombre
             FROM detalle_venta dv
             JOIN variantes v ON dv.variante_id = v.id
             JOIN productos p ON v.producto_id = p.id
             WHERE dv.id = ?`,
            [detalle_venta_id]
        );

        if (!detalleOriginal) {
            const error = new Error("Detalle de venta no encontrado");
            error.statusCode = 404;
            throw error;
        }

        if (cantidad > detalleOriginal.cantidad) {
            const error = new Error(`La cantidad máxima para garantía es ${detalleOriginal.cantidad}`);
            error.statusCode = 400;
            throw error;
        }

        let monto_reembolso = 0;
        let excedente = 0;
        let diferencia_reembolso = 0;

        if (tipo === "devolucion") {
            monto_reembolso = detalleOriginal.precio_unitario * cantidad;
        } else if (tipo === "cambio") {
            if (!nueva_variante_id) {
                const error = new Error("Debe seleccionar el producto de reemplazo");
                error.statusCode = 400;
                throw error;
            }

            const stockNuevo = await dbGet(`SELECT stock FROM variantes WHERE id = ?`, [nueva_variante_id]);
            if (!stockNuevo || stockNuevo.stock < cantidad) {
                const error = new Error(`Stock insuficiente del producto de reemplazo. Disponible: ${stockNuevo?.stock || 0}`);
                error.statusCode = 400;
                throw error;
            }

            const precioOriginal = detalleOriginal.precio_unitario;
            const precioNuevoUnit = precio_nuevo || precioOriginal;

            if (precioNuevoUnit > precioOriginal) excedente = (precioNuevoUnit - precioOriginal) * cantidad;
            else if (precioNuevoUnit < precioOriginal) diferencia_reembolso = (precioOriginal - precioNuevoUnit) * cantidad;

            await dbRun(`UPDATE variantes SET stock = stock - ? WHERE id = ?`, [cantidad, nueva_variante_id]);
        }

        const { lastID: garantiaId } = await dbRun(
            `INSERT INTO garantias
             (venta_id, detalle_venta_id, variante_id, cantidad, tipo, estado, motivo,
              monto_reembolso, nueva_variante_id, excedente, diferencia_reembolso, fecha)
             VALUES (?, ?, ?, ?, ?, 'pendiente', ?, ?, ?, ?, ?, ?)`,
            [venta_id, detalle_venta_id, variante_id, cantidad, tipo, motivo, monto_reembolso, nueva_variante_id || null, excedente, diferencia_reembolso, fecha]
        );

        return { id: garantiaId, tipo, monto_reembolso, excedente, diferencia_reembolso };
    },

    actualizarEstadoGarantia: async (id, estado) => {
        await dbRun(`UPDATE garantias SET estado = ? WHERE id = ?`, [estado, id]);
        return { message: "Estado de garantía actualizado" };
    },

    eliminarGarantia: async (id) => {
        const garantia = await dbGet(`SELECT * FROM garantias WHERE id = ?`, [id]);
        if (!garantia) {
            const error = new Error("Garantía no encontrada");
            error.statusCode = 404;
            throw error;
        }

        if (garantia.tipo === "cambio" && garantia.nueva_variante_id) {
            await dbRun(`UPDATE variantes SET stock = stock + ? WHERE id = ?`, [garantia.cantidad, garantia.nueva_variante_id]);
        }

        await dbRun(`DELETE FROM garantias WHERE id = ?`, [id]);
        return { message: "Garantía eliminada" };
    }
};

module.exports = GarantiasService;
