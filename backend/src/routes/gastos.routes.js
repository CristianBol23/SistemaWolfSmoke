const express = require("express");
const router = express.Router();
const gastosController = require("../controllers/gastos.controller");

router.post("/", gastosController.crearGasto);
router.get("/", gastosController.listarGastos);

module.exports = router;
