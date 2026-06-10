const VariantesService = require("../services/variantes.service");

const crearVariante = async (req, res) => {
    try {
        const result = await VariantesService.crearVariante(req.body);
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al crear variante" });
    }
};

const listarVariantes = async (req, res) => {
    try {
        const result = await VariantesService.listarVariantes(req.query.producto_id);
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al listar variantes" });
    }
};

const actualizarVariante = async (req, res) => {
    try {
        const result = await VariantesService.actualizarVariante(req.params.id, req.body);
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al actualizar variante" });
    }
};

const eliminarVariante = async (req, res) => {
    try {
        const result = await VariantesService.eliminarVariante(req.params.id);
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al eliminar variante" });
    }
};

module.exports = {
    crearVariante,
    listarVariantes,
    actualizarVariante,
    eliminarVariante
};
