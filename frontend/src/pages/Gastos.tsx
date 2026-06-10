import { useEffect, useMemo, useState } from "react";
import { GastosService } from "../services/gastos.service";
import type { Gasto, GastoPayload } from "../types/gasto";
import { formatCurrency, formatDate } from "../utils/formatters";
import { toast } from "../utils/toast";

export default function Gastos() {
  const [gastos, setGastos] = useState<Gasto[]>([]);
  const [tipo, setTipo] = useState<string>("domicilio");
  const [descripcion, setDescripcion] = useState<string>("");
  const [valor, setValor] = useState<number | "">("");

  // Cargar datos
  const fetchGastos = async () => {
    try {
      const data = await GastosService.getAll();
      setGastos(data);
    } catch (error) {
      console.error(error);
      toast.error("Error al obtener gastos");
    }
  };

  useEffect(() => {
    fetchGastos();
  }, []);

  // Total gastos
  const totalGastos = useMemo(() => {
    return gastos.reduce((acc, item) => acc + item.valor, 0);
  }, [gastos]);

  // Guardar gastos
  const guardarGasto = async () => {
    if (!descripcion.trim() || !valor || Number(valor) <= 0) {
      toast.warning("Complete todos los campos con valores válidos");
      return;
    }

    try {
      const payload: GastoPayload = {
        tipo,
        descripcion: descripcion.trim(),
        valor: Number(valor),
      };

      await GastosService.create(payload);
      toast.success("Gasto registrado exitosamente");

      // Reset
      setDescripcion("");
      setValor("");
      fetchGastos();
    } catch (error) {
      console.error(error);
      toast.error("Error registrando gasto");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">Gastos</h1>
        <p className="text-zinc-400 mt-1">Control y registro de egresos operacionales.</p>
      </div>

      {/* Form */}
      <div className="bg-zinc-900/40 backdrop-blur-md border border-zinc-850 rounded-2xl p-6 shadow-xl">
        <h2 className="text-lg font-bold text-white mb-4">Registrar Nuevo Gasto</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          {/* Tipo */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
              Tipo de gasto
            </label>
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value)}
              className="bg-zinc-800 border border-zinc-700 text-white p-3 rounded-xl focus:ring-2 focus:ring-green-500/20 focus:border-green-500 focus:outline-none transition-all"
            >
              <option value="domicilio">Domicilio</option>
              <option value="transporte">Transporte</option>
              <option value="comida">Comida</option>
              <option value="Otros">Otros</option>
            </select>
          </div>

          {/* Descripción */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
              Descripción
            </label>
            <input
              type="text"
              placeholder="Ej. Gasolina, almuerzo, etc."
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              className="bg-zinc-800 border border-zinc-700 text-white p-3 rounded-xl placeholder:text-zinc-500 focus:ring-2 focus:ring-green-500/20 focus:border-green-500 focus:outline-none transition-all"
            />
          </div>

          {/* Valor */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
              Valor
            </label>
            <input
              type="number"
              placeholder="Monto $"
              value={valor}
              onChange={(e) => setValor(e.target.value === "" ? "" : Number(e.target.value))}
              className="bg-zinc-800 border border-zinc-700 text-white p-3 rounded-xl placeholder:text-zinc-500 focus:ring-2 focus:ring-green-500/20 focus:border-green-500 focus:outline-none transition-all"
            />
          </div>

          {/* Botón */}
          <button
            onClick={guardarGasto}
            className="w-full bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 text-white p-3 rounded-xl font-bold transition-all shadow-lg hover:shadow-emerald-550/20 active:scale-98 cursor-pointer"
          >
            Guardar Gasto
          </button>
        </div>
      </div>

      {/* Resumen */}
      <div className="bg-gradient-to-r from-zinc-900 to-zinc-950 border border-zinc-850 rounded-2xl p-6 shadow-md">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-lg font-bold text-white">Egresos Totales</h2>
            <p className="text-xs text-zinc-400 mt-0.5">Suma total de gastos operacionales.</p>
          </div>
          <h2 className="text-3xl font-extrabold text-rose-500 tracking-tight">
            ${formatCurrency(totalGastos)}
          </h2>
        </div>
      </div>

      {/* Tabla */}
      <div className="bg-zinc-900/30 backdrop-blur-md border border-zinc-850 rounded-2xl overflow-hidden shadow-lg">
        <div className="p-5 border-b border-zinc-850 bg-zinc-900/50">
          <h3 className="font-bold text-white">Historial de Egresos</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-800/40 text-xs font-bold text-zinc-400 uppercase tracking-wider">
                <th className="p-4">Fecha</th>
                <th className="p-4">Tipo</th>
                <th className="p-4">Descripción</th>
                <th className="p-4 text-right">Valor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-850/60 text-sm text-zinc-300">
              {gastos.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-zinc-500">
                    No se han registrado gastos aún.
                  </td>
                </tr>
              ) : (
                gastos.map((item) => (
                  <tr key={item.id} className="hover:bg-zinc-800/20 transition-colors">
                    <td className="p-4 font-mono text-xs text-zinc-400">{formatDate(item.fecha)}</td>
                    <td className="p-4">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-zinc-800 text-zinc-300 border border-zinc-700 capitalize">
                        {item.tipo}
                      </span>
                    </td>
                    <td className="p-4 font-medium text-white">{item.descripcion}</td>
                    <td className="p-4 text-right font-semibold text-rose-400">
                      ${formatCurrency(item.valor)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}