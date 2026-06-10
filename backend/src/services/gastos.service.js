const { dbAll, dbRun } = require("../config/database");

const GastosService = {
    crearGasto: async ({ tipo, descripcion, valor }) => {
        const fecha = new Date().toISOString();
        const { lastID: gastoId } = await dbRun(
            `INSERT INTO gastos(fecha, tipo, descripcion, valor) VALUES (?, ?, ?, ?)`,
            [fecha, tipo, descripcion, valor]
        );
        return { gastoId };
    },

    listarGastos: async () => {
        return await dbAll(`SELECT * FROM gastos ORDER BY fecha DESC`);
    }
};

module.exports = GastosService;
