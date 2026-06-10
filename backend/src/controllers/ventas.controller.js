const VentasService = require("../services/ventas.service");

const crearVenta = async (req, res) => {
    try {
        const result = await VentasService.crearVenta(req.body);
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(400).json({ error: error.message || "Error en la venta" });
    }
};

const obtenerVentas = async (req, res) => {
    try {
        const result = await VentasService.obtenerVentas();
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al obtener ventas" });
    }
};

const eliminarVenta = async (req, res) => {
    try {
        const result = await VentasService.eliminarVenta(req.params.id);
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al eliminar venta" });
    }
};

const actualizarVenta = async (req, res) => {
    try {
        const result = await VentasService.actualizarVenta(req.params.id, req.body);
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(400).json({ error: error.message || "Error al actualizar venta" });
    }
};

module.exports = {
    crearVenta,
    obtenerVentas,
    eliminarVenta,
    actualizarVenta
};
