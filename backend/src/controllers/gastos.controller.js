const GastosService = require("../services/gastos.service");

const crearGasto = async (req, res) => {
    try {
        const result = await GastosService.crearGasto(req.body);
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al crear gasto" });
    }
};

const listarGastos = async (req, res) => {
    try {
        const result = await GastosService.listarGastos();
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al listar gastos" });
    }
};

module.exports = {
    crearGasto,
    listarGastos
};
