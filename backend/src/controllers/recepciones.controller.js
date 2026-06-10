const RecepcionesService = require("../services/recepciones.service");

const registrarRecepcion = async (req, res) => {
    try {
        const result = await RecepcionesService.registrarRecepcion(req.body);
        res.json(result);
    } catch (error) {
        console.error(error);
        if (error.statusCode) {
            return res.status(error.statusCode).json({
                error: error.message,
                ...error.details
            });
        }
        res.status(500).json({ error: "Error al registrar recepción" });
    }
};

const listarRecepciones = async (req, res) => {
    try {
        const result = await RecepcionesService.listarRecepciones();
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al listar recepciones" });
    }
};

module.exports = {
    registrarRecepcion,
    listarRecepciones
};
