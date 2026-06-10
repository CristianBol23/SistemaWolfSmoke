const express = require("express");
const router = express.Router();
const variantesController = require("../controllers/variantes.controller");

router.post("/", variantesController.crearVariante);
router.get("/", variantesController.listarVariantes);
router.put("/:id", variantesController.actualizarVariante);
router.delete("/:id", variantesController.eliminarVariante);

module.exports = router;
