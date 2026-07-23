const BolsillosService = require("../services/bolsillos.service");

const obtenerBolsillos = async (req, res) => {
    try {
        const result = await BolsillosService.obtenerBolsillos();
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(400).json({ error: error.message || "Error al obtener bolsillos" });
    }
};

const obtenerMovimientos = async (req, res) => {
    try {
        const result = await BolsillosService.obtenerMovimientos(req.params.id);
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(400).json({ error: error.message || "Error al obtener movimientos" });
    }
};

const ajustarSaldo = async (req, res) => {
    try {
        const result = await BolsillosService.ajustarSaldo(req.params.id, req.body);
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(400).json({ error: error.message || "Error al ajustar saldo" });
    }
};

const inicializarBolsillos = async (req, res) => {
    try {
        const result = await BolsillosService.inicializarBolsillos();
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(400).json({ error: error.message || "Error al inicializar bolsillos" });
    }
};

const crearBolsilloPersonalizado = async (req, res) => {
    try {
        const result = await BolsillosService.crearBolsilloPersonalizado(req.body);
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(400).json({ error: error.message || "Error al crear bolsillo personalizado" });
    }
};

const eliminarBolsillo = async (req, res) => {
    try {
        const result = await BolsillosService.eliminarBolsillo(req.params.id);
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(400).json({ error: error.message || "Error al eliminar bolsillo" });
    }
};

module.exports = {
    obtenerBolsillos,
    obtenerMovimientos,
    ajustarSaldo,
    inicializarBolsillos,
    crearBolsilloPersonalizado,
    eliminarBolsillo
};
