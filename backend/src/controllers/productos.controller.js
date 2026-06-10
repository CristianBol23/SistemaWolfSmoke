const ProductosService = require("../services/productos.service");

const crearProducto = async (req, res) => {
    try {
        const result = await ProductosService.crearProducto(req.body);
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al crear producto" });
    }
};

const listarProductos = async (req, res) => {
    try {
        const result = await ProductosService.listarProductos();
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al listar productos" });
    }
};

const actualizarProducto = async (req, res) => {
    try {
        const result = await ProductosService.actualizarProducto(req.params.id, req.body);
        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al actualizar producto" });
    }
};

const eliminarProducto = async (req, res) => {
    try {
        const result = await ProductosService.eliminarProducto(req.params.id);
        res.json(result);
    } catch (error) {
        console.error(error);
        if (error.statusCode) {
            return res.status(error.statusCode).json({ error: error.message });
        }
        res.status(500).json({ error: "Error al eliminar producto" });
    }
};

module.exports = {
    crearProducto,
    listarProductos,
    actualizarProducto,
    eliminarProducto
};
