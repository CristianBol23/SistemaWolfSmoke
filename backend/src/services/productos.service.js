const { dbGet, dbAll, dbRun } = require("../config/database");

const ProductosService = {
    crearProducto: async ({ nombre, referencia }) => {
        const { lastID } = await dbRun(
            `INSERT INTO productos (nombre, referencia) VALUES (?,?)`,
            [nombre, referencia]
        );
        return { id: lastID };
    },

    listarProductos: async () => {
        return await dbAll(`SELECT * FROM productos`);
    },

    actualizarProducto: async (id, { nombre, referencia }) => {
        await dbRun(
            `UPDATE productos SET nombre = ?, referencia = ? WHERE id = ?`,
            [nombre, referencia, id]
        );
        return { message: "Producto actualizado" };
    },

    eliminarProducto: async (id) => {
        const varRow = await dbGet(`SELECT COUNT(*) as count FROM variantes WHERE producto_id = ?`, [id]);
        if (varRow.count > 0) {
            const error = new Error("No se puede eliminar porque tiene variantes asociadas.");
            error.statusCode = 400;
            throw error;
        }

        const compRow = await dbGet(`SELECT COUNT(*) as count FROM detalle_compra WHERE producto_id = ?`, [id]);
        if (compRow.count > 0) {
            const error = new Error("No se puede eliminar porque tiene compras asociadas.");
            error.statusCode = 400;
            throw error;
        }

        await dbRun(`DELETE FROM productos WHERE id = ?`, [id]);
        return { message: "Producto eliminado" };
    }
};

module.exports = ProductosService;
