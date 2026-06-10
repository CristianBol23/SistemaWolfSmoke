const GarantiasService = require("../services/garantias.service");

const listarGarantias = async (req, res) => {
    try {
        const result = await GarantiasService.listarGarantias();
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al obtener garantías" });
    }
};

const crearGarantia = async (req, res) => {
    try {
        const result = await GarantiasService.crearGarantia(req.body);
        res.json(result);
    } catch (error) {
        console.error(error);
        if (error.statusCode) {
            return res.status(error.statusCode).json({ error: error.message });
        }
        res.status(500).json({ error: "Error al registrar garantía" });
    }
};

const actualizarEstadoGarantia = async (req, res) => {
    try {
        const result = await GarantiasService.actualizarEstadoGarantia(req.params.id, req.body.estado);
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al actualizar garantía" });
    }
};

const eliminarGarantia = async (req, res) => {
    try {
        const result = await GarantiasService.eliminarGarantia(req.params.id);
        res.json(result);
    } catch (error) {
        console.error(error);
        if (error.statusCode) {
            return res.status(error.statusCode).json({ error: error.message });
        }
        res.status(500).json({ error: "Error al eliminar garantía" });
    }
};

module.exports = {
    listarGarantias,
    crearGarantia,
    actualizarEstadoGarantia,
    eliminarGarantia
};
