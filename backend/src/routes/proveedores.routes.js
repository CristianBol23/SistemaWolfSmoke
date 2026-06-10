const express = require("express");
const router = express.Router();
const proveedoresController = require("../controllers/proveedores.controller");

router.post("/", proveedoresController.crearProveedor);
router.get("/", proveedoresController.listarProveedores);
router.put("/:id", proveedoresController.actualizarProveedor);
router.delete("/:id", proveedoresController.eliminarProveedor);

module.exports = router;
