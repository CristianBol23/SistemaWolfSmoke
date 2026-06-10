const express = require("express");
const router = express.Router();
const ventasController = require("../controllers/ventas.controller");

router.post("/", ventasController.crearVenta);
router.get("/", ventasController.obtenerVentas);
router.delete("/:id", ventasController.eliminarVenta);
router.put("/:id", ventasController.actualizarVenta);

module.exports = router;
