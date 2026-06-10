const ProveedoresService = require("../services/proveedores.service");

const crearProveedor = async (req, res) => {
    try {
        const result = await ProveedoresService.crearProveedor(req.body);
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al crear proveedor" });
    }
};

const listarProveedores = async (req, res) => {
    try {
        const result = await ProveedoresService.listarProveedores();
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al listar proveedores" });
    }
};

const actualizarProveedor = async (req, res) => {
    try {
        const result = await ProveedoresService.actualizarProveedor(req.params.id, req.body);
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al actualizar proveedor" });
    }
};

const eliminarProveedor = async (req, res) => {
    try {
        const result = await ProveedoresService.eliminarProveedor(req.params.id);
        res.json(result);
    } catch (error) {
        console.error(error);
        if (error.statusCode) {
            return res.status(error.statusCode).json({ error: error.message });
        }
        res.status(500).json({ error: "Error al eliminar proveedor" });
    }
};

module.exports = {
    crearProveedor,
    listarProveedores,
    actualizarProveedor,
    eliminarProveedor
};
