import { useEffect, useState, useMemo } from "react";
import { VariantesService } from "../services/variantes.service";
import type { Variante } from "../types/variante";
import MetricCard from "../components/MetricCard";
import { toast } from "../utils/toast";

type FilterType = "all" | "available" | "low" | "out";

export default function Inventario() {
  const [variantes, setVariantes] = useState<Variante[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");

  // Accordion Expand State
  const [expandedProducts, setExpandedProducts] = useState<Record<number, boolean>>({});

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

  const toggleProduct = (productId: number) => {
    setExpandedProducts((prev) => ({
      ...prev,
      [productId]: !prev[productId]
    }));
  };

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

  // Group variantes by product
  const groupedProducts = useMemo(() => {
    const groups: Record<number, {
      producto_id: number;
      nombre: string;
      referencia: string;
      totalStock: number;
      variantes: Variante[];
    }> = {};

    variantes.forEach((v) => {
      if (!groups[v.producto_id]) {
        groups[v.producto_id] = {
          producto_id: v.producto_id,
          nombre: v.nombre,
          referencia: v.referencia || "N/A",
          totalStock: 0,
          variantes: []
        };
      }
      groups[v.producto_id].variantes.push(v);
      groups[v.producto_id].totalStock += v.stock;
    });

    return Object.values(groups);
  }, [variantes]);

  // Filtered Products
  const filteredProducts = useMemo(() => {
    return groupedProducts.filter((product) => {
      // Text Search: matches product name, reference, or any of its variant flavors
      const textMatch =
        product.nombre.toLowerCase().includes(search.toLowerCase()) ||
        product.referencia.toLowerCase().includes(search.toLowerCase()) ||
        product.variantes.some((v) => v.sabor.toLowerCase().includes(search.toLowerCase()));

      if (!textMatch) return false;

      // Status Filter
      if (filter === "available") return product.totalStock > 10;
      if (filter === "low") return product.totalStock > 0 && product.totalStock <= 10;
      if (filter === "out") return product.totalStock === 0;
      
      return true; // "all"
    });
  }, [groupedProducts, search, filter]);

  // List of low stock products for the alert banner
  const lowStockProductsList = useMemo(() => {
    return groupedProducts.filter(p => p.totalStock > 0 && p.totalStock <= 10);
  }, [groupedProducts]);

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
          {/* Low Stock Alert Banner */}
          {lowStockProductsList.length > 0 && (
            <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-start gap-3 shadow-md">
              <span className="text-xl">⚠️</span>
              <div>
                <h4 className="text-sm font-bold text-amber-400">Alerta de Stock Crítico por Producto</h4>
                <p className="text-xs text-zinc-400 mt-1">
                  Los siguientes productos tienen un stock total de 10 unidades o menos:{" "}
                  <span className="text-white font-semibold">
                    {lowStockProductsList.map(p => `${p.nombre} (${p.referencia})`).join(", ")}
                  </span>
                </p>
              </div>
            </div>
          )}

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

          {/* Grouped Table */}
          <div className="bg-zinc-900/40 backdrop-blur-md border border-zinc-850 rounded-2xl overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="bg-zinc-800/40 text-xs font-bold text-zinc-400 uppercase tracking-wider">
                    <th className="px-6 py-4">Producto</th>
                    <th className="px-6 py-4">Referencia</th>
                    <th className="px-6 py-4">Stock Total</th>
                    <th className="px-6 py-4">Estado</th>
                    <th className="px-6 py-4 text-right">Sabores</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-850/60 text-zinc-300">
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-zinc-550">
                        No se encontraron resultados para los filtros actuales.
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((product) => {
                      const isExpanded = !!expandedProducts[product.producto_id];
                      
                      return (
                        <optgroup key={product.producto_id} label={product.nombre} className="contents">
                          <tr
                            className="hover:bg-zinc-800/15 transition-colors group cursor-pointer"
                            onClick={() => toggleProduct(product.producto_id)}
                          >
                            <td className="px-6 py-4">
                              <span className="font-semibold text-white group-hover:text-indigo-400 transition-colors">
                                {product.nombre}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <span className="font-mono text-xs text-zinc-400 bg-zinc-800/60 border border-zinc-700/60 px-2 py-1 rounded-lg">
                                {product.referencia}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <span className={`font-bold ${
                                product.totalStock === 0 ? "text-rose-450" :
                                product.totalStock <= 10 ? "text-amber-450" :
                                "text-emerald-450"
                              }`}>
                                {product.totalStock}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                product.totalStock === 0
                                  ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                                  : product.totalStock <= 10
                                  ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                                  : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                              }`}>
                                {product.totalStock === 0 ? "Agotado" : product.totalStock <= 10 ? "Bajo" : "Óptimo"}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <button className="flex items-center gap-1.5 ml-auto text-indigo-400 hover:text-indigo-305 font-bold tracking-wide transition-all uppercase text-[10px] bg-indigo-500/5 hover:bg-indigo-500/10 border border-indigo-500/10 px-3 py-1.5 rounded-lg cursor-pointer">
                                {isExpanded ? "Ocultar" : "Ver sabores"} ({product.variantes.length})
                                <span>{isExpanded ? "▲" : "▼"}</span>
                              </button>
                            </td>
                          </tr>

                          {/* Expanded flavors detail row */}
                          {isExpanded && (
                            <tr className="bg-zinc-950/45 border-l-2 border-indigo-500">
                              <td colSpan={5} className="px-8 py-4">
                                <div className="overflow-x-auto">
                                  <table className="w-full text-xs text-left border-collapse">
                                    <thead>
                                      <tr className="text-zinc-550 border-b border-zinc-800 pb-2 uppercase tracking-wider font-extrabold text-[9px]">
                                        <th className="py-2 pl-4">Sabor / Variante</th>
                                        <th className="py-2">Stock del Sabor</th>
                                        <th className="py-2 text-right pr-4">Estado</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-zinc-900/60">
                                      {product.variantes.map((v) => {
                                        const matchesFlavor = search.trim() !== "" && v.sabor.toLowerCase().includes(search.toLowerCase());
                                        return (
                                          <tr 
                                            key={v.id} 
                                            className={`hover:bg-zinc-900/25 transition-colors ${matchesFlavor ? "bg-indigo-500/5" : ""}`}
                                          >
                                            <td className="py-3 pl-4 text-white font-medium flex items-center gap-2">
                                              {matchesFlavor && <span className="w-1.5 h-1.5 rounded-full bg-indigo-400"></span>}
                                              <span>{v.sabor}</span>
                                            </td>
                                            <td className="py-3 font-semibold text-zinc-300">
                                              {v.stock} uds
                                            </td>
                                            <td className="py-3 text-right pr-4">
                                              <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider ${
                                                v.stock === 0
                                                  ? "bg-rose-500/10 text-rose-400 border border-rose-500/10"
                                                  : v.stock <= 5
                                                  ? "bg-amber-500/10 text-amber-400 border border-amber-500/10"
                                                  : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/10"
                                              }`}>
                                                {v.stock === 0 ? "Agotado" : v.stock <= 5 ? "Bajo" : "Disponible"}
                                              </span>
                                            </td>
                                          </tr>
                                        );
                                      })}
                                    </tbody>
                                  </table>
                                </div>
                              </td>
                            </tr>
                          )}
                        </optgroup>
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