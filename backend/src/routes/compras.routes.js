const express = require("express");
const router = express.Router();
const comprasController = require("../controllers/compras.controller");

router.post("/", comprasController.crearCompra);
router.get("/", comprasController.listarCompras);
router.get("/pendientes", comprasController.listarComprasPendientes);

module.exports = router;
