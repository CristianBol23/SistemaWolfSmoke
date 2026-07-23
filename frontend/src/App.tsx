import { BrowserRouter, Routes, Route } from "react-router-dom";

import MainLayout from "./layouts/MainLayout.js";
import ToastContainer from "./components/ToastContainer";

import Dashboard from "./pages/Dashboard.js";
import Inventario from "./pages/Inventario.js";
import Ventas from "./pages/Ventas.js";
import Compras from "./pages/Compras.js";
import Gastos from "./pages/Gastos.js";
import Recepciones from "./pages/Recepciones.js";
import Garantias from "./pages/Garantias.js";
import Bolsillos from "./pages/Bolsillos.js";

export default function App() {
  return (
    <BrowserRouter>
      <MainLayout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/inventario" element={<Inventario />} />
          <Route path="/ventas" element={<Ventas />} />
          <Route path="/compras" element={<Compras />} />
          <Route path="/gastos" element={<Gastos />} />
          <Route path="/recepciones" element={<Recepciones />} />
          <Route path="/garantias" element={<Garantias />} />
          <Route path="/bolsillos" element={<Bolsillos />} />
        </Routes>
      </MainLayout>
      <ToastContainer />
    </BrowserRouter>
  )
}