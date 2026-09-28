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
  const [selectedProductId, setSelectedProductId] = useState<number | "all">("all");
  const [filter, setFilter] = useState<FilterType>("all");
  const [ocultarAgotados, setOcultarAgotados] = useState(false);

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

  // Unique list of product references for filter dropdown
  const productOptions = useMemo(() => {
    return groupedProducts.map(p => ({
      id: p.producto_id,
      label: `${p.nombre} (${p.referencia})`
    }));
  }, [groupedProducts]);

  // Stats calculation based on <= 3 stock rule
  const stats = useMemo(() => {
    let totalItems = 0;
    let outOfStockCount = 0;
    let lowStockCount = 0;

    groupedProducts.forEach((prod) => {
      totalItems += prod.totalStock;
      if (prod.totalStock === 0) {
        outOfStockCount++;
      } else if (prod.totalStock <= 3) {
        lowStockCount++;
      }
    });

    return { totalItems, lowStockCount, outOfStockCount };
  }, [groupedProducts]);

  // Filtered Products List
  const filteredProducts = useMemo(() => {
    return groupedProducts.filter((product) => {
      // Filter by specific product reference dropdown
      if (selectedProductId !== "all" && product.producto_id !== selectedProductId) {
        return false;
      }

      // Text Search: matches product name, reference, or any of its variant flavors
      const textMatch =
        product.nombre.toLowerCase().includes(search.toLowerCase()) ||
        product.referencia.toLowerCase().includes(search.toLowerCase()) ||
        product.variantes.some((v) => v.sabor.toLowerCase().includes(search.toLowerCase()));

      if (!textMatch) return false;

      // Status Filter based on <= 3 stock rule
      if (filter === "available") return product.totalStock > 3;
      if (filter === "low") return product.totalStock > 0 && product.totalStock <= 3;
      if (filter === "out") return product.totalStock === 0;
      
      return true; // "all"
    });
  }, [groupedProducts, search, filter, selectedProductId]);

  // List of low stock products (<= 3 unidades) for alert banner
  const lowStockProductsList = useMemo(() => {
    return groupedProducts.filter(p => p.totalStock > 0 && p.totalStock <= 3);
  }, [groupedProducts]);

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center text-zinc-400">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-zinc-700 border-t-amber-500 rounded-full animate-spin"></div>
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
        <p className="text-zinc-400 mt-1">Control de stock por producto y consulta detallada por sabores.</p>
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
          title="Prod. Stock Bajo (<= 3 Uds)" 
          value={stats.lowStockCount} 
          color="amber" 
          icon={<span className="text-2xl">⚠️</span>}
          trend={{ value: "<= 3 Uds", label: "referencias con bajo stock", positive: false }}
        />
        <MetricCard 
          title="Referencias Agotadas" 
          value={stats.outOfStockCount} 
          color="rose" 
          icon={<span className="text-2xl">❌</span>}
          trend={{ value: "0 Uds", label: "referencias sin stock total", positive: false }}
        />
      </div>

      <div className="space-y-6">
        {/* Low Stock Alert Banner */}
        {lowStockProductsList.length > 0 && (
          <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-start gap-3 shadow-md">
            <span className="text-xl">⚠️</span>
            <div>
              <h4 className="text-sm font-bold text-amber-400">Alerta de Stock Bajo (&le; 3 Unidades)</h4>
              <p className="text-xs text-zinc-400 mt-1">
                Las siguientes referencias tienen 3 o menos unidades en inventario total:{" "}
                <span className="text-white font-semibold">
                  {lowStockProductsList.map(p => `${p.nombre} (${p.referencia}) - ${p.totalStock} uds`).join(", ")}
                </span>
              </p>
            </div>
          </div>
        )}

        {/* Controls and Filters */}
        <div className="bg-zinc-900/40 backdrop-blur-md border border-zinc-850 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-center">
            {/* Search Input */}
            <div>
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1.5">Buscar</label>
              <input
                type="text"
                placeholder="Producto, ref. o sabor..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-500 focus:ring-1 focus:ring-amber-500 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 outline-none transition-all"
              />
            </div>

            {/* Filter by Product Reference */}
            <div>
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1.5">Filtrar por Referencia</label>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value === "all" ? "all" : Number(e.target.value))}
                className="w-full bg-zinc-950 border border-zinc-800 text-white p-2.5 rounded-xl text-sm focus:border-amber-500 outline-none transition-all cursor-pointer"
              >
                <option value="all">Todas las referencias</option>
                {productOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Status Filter Tabs */}
            <div>
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1.5">Estado del Producto</label>
              <div className="flex bg-zinc-950 border border-zinc-800 rounded-xl p-1">
                {[
                  { id: "all", label: "Todos" },
                  { id: "available", label: "> 3 Uds" },
                  { id: "low", label: "<= 3 Uds" },
                  { id: "out", label: "Agotado" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setFilter(tab.id as FilterType)}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                      filter === tab.id
                        ? "bg-zinc-800 text-white shadow-sm"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Toggle: Hide Out of Stock Flavors */}
            <div className="flex items-center pt-4 sm:pt-0">
              <label className="flex items-center gap-3 bg-zinc-950 border border-zinc-800 p-2.5 rounded-xl w-full cursor-pointer hover:border-zinc-750 transition-all">
                <input
                  type="checkbox"
                  checked={ocultarAgotados}
                  onChange={(e) => setOcultarAgotados(e.target.checked)}
                  className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                />
                <span className="text-xs font-bold text-zinc-300">
                  🚫 Ocultar sabores agotados (0 uds)
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Grouped Products Table */}
        <div className="bg-zinc-900/40 backdrop-blur-md border border-zinc-850 rounded-2xl overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="bg-zinc-800/40 text-xs font-bold text-zinc-400 uppercase tracking-wider">
                  <th className="px-6 py-4">Producto</th>
                  <th className="px-6 py-4">Referencia</th>
                  <th className="px-6 py-4">Stock Total</th>
                  <th className="px-6 py-4">Estado</th>
                  <th className="px-6 py-4 text-right">Sabores Registrados</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-850/60 text-zinc-300">
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-zinc-550">
                      No se encontraron productos para los filtros seleccionados.
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((product) => {
                    const isExpanded = !!expandedProducts[product.producto_id];

                    // Apply automatic 0-stock flavor filter if checkbox is checked
                    const saboresVisibles = product.variantes.filter((v) => {
                      if (ocultarAgotados && v.stock === 0) return false;
                      return true;
                    });
                    
                    return (
                      <optgroup key={product.producto_id} label={product.nombre} className="contents">
                        <tr
                          className="hover:bg-zinc-800/20 transition-colors group cursor-pointer"
                          onClick={() => toggleProduct(product.producto_id)}
                        >
                          <td className="px-6 py-4">
                            <span className="font-semibold text-white group-hover:text-amber-400 transition-colors">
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
                              product.totalStock <= 3 ? "text-amber-450" :
                              "text-emerald-450"
                            }`}>
                              {product.totalStock} uds
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              product.totalStock === 0
                                ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                                : product.totalStock <= 3
                                ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                                : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                            }`}>
                              {product.totalStock === 0 ? "Agotado" : product.totalStock <= 3 ? "Stock Bajo" : "Óptimo"}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button className="flex items-center gap-1.5 ml-auto text-amber-400 hover:text-amber-300 font-bold tracking-wide transition-all uppercase text-[10px] bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 px-3 py-1.5 rounded-lg cursor-pointer">
                              {isExpanded ? "Ocultar" : "Ver sabores"} ({saboresVisibles.length})
                              <span>{isExpanded ? "▲" : "▼"}</span>
                            </button>
                          </td>
                        </tr>

                        {/* Expanded Flavors Detail Row */}
                        {isExpanded && (
                          <tr className="bg-zinc-950/50 border-l-2 border-amber-500">
                            <td colSpan={5} className="px-8 py-4">
                              <div className="overflow-x-auto">
                                <table className="w-full text-xs text-left border-collapse">
                                  <thead>
                                    <tr className="text-zinc-500 border-b border-zinc-800 pb-2 uppercase tracking-wider font-bold text-[9px]">
                                      <th className="py-2 pl-4">Sabor / Variante</th>
                                      <th className="py-2 text-right pr-4">Stock Disponible</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-zinc-900/60">
                                    {saboresVisibles.length === 0 ? (
                                      <tr>
                                        <td colSpan={2} className="py-4 text-center text-zinc-500 text-xs">
                                          No hay sabores disponibles para los filtros activos.
                                        </td>
                                      </tr>
                                    ) : (
                                      saboresVisibles.map((v) => {
                                        const matchesFlavor = search.trim() !== "" && v.sabor.toLowerCase().includes(search.toLowerCase());
                                        return (
                                          <tr 
                                            key={v.id} 
                                            className={`hover:bg-zinc-900/30 transition-colors ${matchesFlavor ? "bg-amber-500/5" : ""}`}
                                          >
                                            <td className="py-3 pl-4 text-white font-medium flex items-center gap-2">
                                              {matchesFlavor && <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>}
                                              <span>{v.sabor}</span>
                                            </td>
                                            <td className="py-3 text-right pr-4 font-bold text-white">
                                              <span className={v.stock === 0 ? "text-zinc-500 font-normal" : "text-emerald-400"}>
                                                {v.stock} unidades
                                              </span>
                                            </td>
                                          </tr>
                                        );
                                      })
                                    )}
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
    </div>
  );
}