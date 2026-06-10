import { useEffect, useState, useMemo } from "react";
import { VariantesService } from "../services/variantes.service";
import type { Variante } from "../types/variante";
import MetricCard from "../components/MetricCard";
import { formatCurrency } from "../utils/formatters";
import { toast } from "../utils/toast";

type FilterType = "all" | "available" | "low" | "out";

export default function Inventario() {
  const [variantes, setVariantes] = useState<Variante[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");

  const fetchVariantes = async () => {
    try {
      const data = await VariantesService.getAll();
      setVariantes(data);
    } catch (error) {
      console.error("Error obteniendo variantes", error);
      toast.error("Error al cargar variantes de inventario");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVariantes();
  }, []);

  // Stats calculation
  const stats = useMemo(() => {
    let totalItems = 0;
    let outOfStockCount = 0;
    
    // Group stock by product to calculate low stock (less than 10 per product)
    const stockPorProducto: Record<string, number> = {};

    variantes.forEach((v) => {
      totalItems += v.stock;
      if (v.stock === 0) outOfStockCount++;
      
      if (!stockPorProducto[v.nombre]) {
        stockPorProducto[v.nombre] = 0;
      }
      stockPorProducto[v.nombre] += v.stock;
    });

    let lowStockCount = 0;
    Object.values(stockPorProducto).forEach(stock => {
        if (stock > 0 && stock <= 10) {
            lowStockCount++;
        }
    });

    return { totalItems, lowStockCount, outOfStockCount, stockPorProducto };
  }, [variantes]);

  // Filtered Data
  const filteredVariantes = useMemo(() => {
    return variantes.filter((v) => {
      // Text Search
      const textMatch =
        v.nombre.toLowerCase().includes(search.toLowerCase()) ||
        v.sabor.toLowerCase().includes(search.toLowerCase()) ||
        v.referencia?.toLowerCase().includes(search.toLowerCase());

      if (!textMatch) return false;

      // Status Filter
      const productTotalStock = stats.stockPorProducto[v.nombre] || 0;
      
      if (filter === "available") return productTotalStock > 10;
      if (filter === "low") return productTotalStock > 0 && productTotalStock <= 10;
      if (filter === "out") return v.stock === 0;
      
      return true; // "all"
    });
  }, [variantes, search, filter, stats.stockPorProducto]);

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center text-zinc-400">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-zinc-700 border-t-indigo-500 rounded-full animate-spin"></div>
          <p className="animate-pulse font-medium">Cargando inventario...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">Inventario</h1>
        <p className="text-zinc-400 mt-1">Control de stock de productos y variantes en tiempo real.</p>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MetricCard 
          title="Total en Stock" 
          value={stats.totalItems} 
          color="indigo" 
          icon={<span className="text-2xl">📦</span>}
          trend={{ value: "Total", label: "unidades físicas disponibles", positive: true }}
        />
        <MetricCard 
          title="Productos Stock Bajo" 
          value={stats.lowStockCount} 
          color="amber" 
          icon={<span className="text-2xl">⚠️</span>}
          trend={{ value: "<= 10 Uds", label: "por total de producto", positive: false }}
        />
        <MetricCard 
          title="Variantes Agotadas" 
          value={stats.outOfStockCount} 
          color="rose" 
          icon={<span className="text-2xl">❌</span>}
          trend={{ value: "0 Uds", label: "sabores sin stock", positive: false }}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
        {/* Main Content: Table & Filters */}
        <div className="xl:col-span-3 space-y-6">
          {/* Controls */}
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="w-full sm:w-96 relative">
              <input
                type="text"
                placeholder="Buscar por producto, referencia o sabor..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-zinc-900/80 border border-zinc-800 focus:border-zinc-650 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none rounded-xl px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none transition-all"
              />
            </div>

            <div className="flex bg-zinc-900/80 border border-zinc-805 rounded-xl p-1 w-full sm:w-auto">
              {[
                { id: "all", label: "Todos" },
                { id: "available", label: "Disponible" },
                { id: "low", label: "Stock Bajo" },
                { id: "out", label: "Agotado" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFilter(tab.id as FilterType)}
                  className={`flex-1 sm:flex-none px-4 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    filter === tab.id
                      ? "bg-zinc-700 text-white shadow-sm"
                      : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Table */}
          <div className="bg-zinc-900/40 backdrop-blur-md border border-zinc-850 rounded-2xl overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="bg-zinc-800/40 text-xs font-bold text-zinc-400 uppercase tracking-wider">
                    <th className="px-6 py-4">Producto</th>
                    <th className="px-6 py-4">Sabor</th>
                    <th className="px-6 py-4">Referencia</th>
                    <th className="px-6 py-4">Stock</th>
                    <th className="px-6 py-4 text-right">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-850/60 text-zinc-300">
                  {filteredVariantes.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-zinc-550">
                        No se encontraron resultados para los filtros actuales.
                      </td>
                    </tr>
                  ) : (
                    filteredVariantes.map((item) => {
                      const productTotalStock = stats.stockPorProducto[item.nombre] || 0;
                      
                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-zinc-800/15 transition-colors group"
                        >
                          <td className="px-6 py-4">
                            <span className="font-semibold text-white group-hover:text-indigo-400 transition-colors">
                              {item.nombre}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-zinc-300 font-medium">
                            {item.sabor}
                          </td>
                          <td className="px-6 py-4">
                            <span className="font-mono text-xs text-zinc-400 bg-zinc-800/60 border border-zinc-700/60 px-2 py-1 rounded-lg">
                              {item.referencia || "N/A"}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`font-bold ${
                              item.stock === 0 ? "text-rose-450" :
                              productTotalStock <= 10 ? "text-amber-450" :
                              "text-emerald-450"
                            }`}>
                              {item.stock}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              item.stock === 0
                                ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                                : productTotalStock <= 10
                                ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                                : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                            }`}>
                              {item.stock === 0 ? "Agotado" : productTotalStock <= 10 ? "Bajo" : "Óptimo"}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Sidebar: Recommendations */}
        <div className="xl:col-span-1">
          <div className="bg-zinc-900/40 backdrop-blur-md border border-zinc-850 rounded-2xl p-6 shadow-xl space-y-6">
            <h3 className="text-white font-bold text-lg flex items-center gap-2">
              <span className="text-indigo-400">⚡</span> Recomendaciones
            </h3>
            
            <div className="space-y-5">
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center flex-shrink-0 border border-indigo-500/20">
                  <span className="text-sm">📊</span>
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-white">Valoración Total</h4>
                  <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                    Sugerimos añadir el cálculo del costo total en bodega multiplicando el stock por el costo de importación para medir el capital invertido.
                  </p>
                </div>
              </div>
              
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center flex-shrink-0 border border-amber-500/20">
                  <span className="text-sm">🔔</span>
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-white">Alertas de Reposición</h4>
                  <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                    Configura un límite de stock mínimo personalizado por producto para recibir notificaciones antes de que se agote.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center flex-shrink-0 border border-emerald-500/20">
                  <span className="text-sm">📥</span>
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-white">Exportar a Excel</h4>
                  <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                    Añade un botón para exportar este reporte a formato CSV/Excel, ideal para realizar cruce de inventario físico mensual.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}