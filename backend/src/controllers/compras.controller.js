const ComprasService = require("../services/compras.service");

const crearCompra = async (req, res) => {
    try {
        const result = await ComprasService.crearCompra(req.body);
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al crear compra" });
    }
};

const listarCompras = async (req, res) => {
    try {
        const result = await ComprasService.listarCompras();
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al listar compras" });
    }
};

const listarComprasPendientes = async (req, res) => {
    try {
        const result = await ComprasService.listarComprasPendientes();
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al listar pendientes" });
    }
};

module.exports = {
    crearCompra,
    listarCompras,
    listarComprasPendientes
};
