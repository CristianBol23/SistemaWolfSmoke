const { dbGet, dbAll, dbRun } = require("../config/database");

const ProveedoresService = {
    crearProveedor: async ({ nombre, ciudad }) => {
        const { lastID } = await dbRun(
            `INSERT INTO proveedores (nombre, ciudad) VALUES (?,?)`,
            [nombre, ciudad]
        );
        return { id: lastID };
    },

    listarProveedores: async () => {
        return await dbAll(`SELECT * FROM proveedores`);
    },

    actualizarProveedor: async (id, { nombre, ciudad }) => {
        await dbRun(
            `UPDATE proveedores SET nombre = ?, ciudad = ? WHERE id = ?`,
            [nombre, ciudad, id]
        );
        return { message: "Proveedor actualizado" };
    },

    eliminarProveedor: async (id) => {
        const row = await dbGet(`SELECT COUNT(*) as count FROM compras WHERE proveedor_id = ?`, [id]);
        if (row.count > 0) {
            const error = new Error("No se puede eliminar porque tiene compras asociadas.");
            error.statusCode = 400;
            throw error;
        }

        await dbRun(`DELETE FROM proveedores WHERE id = ?`, [id]);
        return { message: "Proveedor eliminado" };
    }
};

module.exports = ProveedoresService;
