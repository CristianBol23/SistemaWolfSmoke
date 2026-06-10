const { dbAll, dbRun } = require("../config/database");

const VariantesService = {
    crearVariante: async ({ producto_id, sabor }) => {
        const { lastID } = await dbRun(
            `INSERT INTO variantes (producto_id, sabor, stock) VALUES (?, ?, 0)`,
            [producto_id, sabor]
        );
        return { id: lastID };
    },

    listarVariantes: async (producto_id) => {
        let query = `
            SELECT v.id, v.producto_id, p.nombre, p.referencia, v.sabor, v.stock
            FROM variantes v
            JOIN productos p ON v.producto_id = p.id
        `;
        const params = [];
        if (producto_id) {
            query += " WHERE v.producto_id = ?";
            params.push(producto_id);
        }
        return await dbAll(query, params);
    },

    actualizarVariante: async (id, { sabor }) => {
        const result = await dbRun(`UPDATE variantes SET sabor = ? WHERE id = ?`, [sabor, id]);
        return { changes: result.changes };
    },

    eliminarVariante: async (id) => {
        const result = await dbRun(`DELETE FROM variantes WHERE id = ?`, [id]);
        return { changes: result.changes };
    }
};

module.exports = VariantesService;
