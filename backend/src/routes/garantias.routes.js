const express = require("express");
const router = express.Router();
const garantiasController = require("../controllers/garantias.controller");

router.get("/", garantiasController.listarGarantias);
router.post("/", garantiasController.crearGarantia);
router.put("/:id", garantiasController.actualizarEstadoGarantia);
router.delete("/:id", garantiasController.eliminarGarantia);

module.exports = router;
