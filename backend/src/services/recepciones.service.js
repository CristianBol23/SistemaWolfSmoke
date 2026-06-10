const { dbGet, dbAll, dbRun } = require("../config/database");

const RecepcionesService = {
    registrarRecepcion: async ({ compra_id, productos, costo_unitario }) => {
        const fecha = new Date().toISOString();

        const compraData = await dbGet(
            `SELECT COALESCE(SUM(cajas * unidades_por_caja), 0) as total_permitido FROM detalle_compra WHERE compra_id = ?`,
            [compra_id]
        );
        const totalPermitido = compraData.total_permitido;

        const recepcionData = await dbGet(
            `SELECT COALESCE(SUM(dr.cantidad), 0) as total_recibido
             FROM detalle_recepcion dr
             JOIN recepciones r ON dr.recepcion_id = r.id
             WHERE r.compra_id = ?`,
            [compra_id]
        );
        const totalRecibido = recepcionData.total_recibido;

        const totalNuevo = productos.reduce((sum, item) => sum + item.cantidad, 0);

        if (totalRecibido + totalNuevo > totalPermitido) {
            const error = new Error("Excedes lo comprado");
            error.statusCode = 400;
            error.details = {
                permitido: totalPermitido,
                recibido: totalRecibido,
                intentando: totalNuevo
            };
            throw error;
        }

        const { lastID: recepcionId } = await dbRun(
            `INSERT INTO recepciones (compra_id, fecha) VALUES (?,?)`,
            [compra_id, fecha]
        );

        for (const item of productos) {
            await dbRun(
                `INSERT INTO detalle_recepcion (recepcion_id, variante_id, cantidad, costo_unitario) VALUES (?, ?, ?, ?)`,
                [recepcionId, item.variante_id, item.cantidad, costo_unitario]
            );

            await dbRun(
                `UPDATE variantes SET stock = stock + ? WHERE id = ?`,
                [item.cantidad, item.variante_id]
            );
        }

        return { recepcionId };
    },

    listarRecepciones: async () => {
        return await dbAll(`SELECT * FROM recepciones`);
    }
};

module.exports = RecepcionesService;
