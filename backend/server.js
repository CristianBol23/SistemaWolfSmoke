const express = require("express");
const cors = require("cors");

require("./initDB"); // Crea tablas
const db = require("./db");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req,res) => {
  res.send("API WOLF SMOKE FUNCIONANDO");
});

app.use("/productos", require("./routes/productos"));
app.use("/variantes", require("./routes/variantes"));
app.use("/compras", require("./routes/compras"));
app.use("/recepciones", require("./routes/recepciones"));
app.use("/proveedores", require("./routes/proveedores"));
app.use("/ventas", require("./routes/ventas"));
app.use("/gastos", require("./routes/gastos"));
app.use("/reportes", require("./routes/reportes"));
app.use("/dashboard", require("./routes/dashboard"));
app.use("/garantias", require("./routes/garantias"));

app.listen(3000, () => {
  console.log("Servidor en localhost:3000");
});