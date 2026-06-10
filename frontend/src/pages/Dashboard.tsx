import { useEffect, useState } from "react";
import { DashboardService } from "../services/dashboard.service";
import type { DashboardData } from "../types/dashboard";
import MetricCard from "../components/MetricCard";
import { formatCurrency, formatDate } from "../utils/formatters";
import { toast } from "../utils/toast";

export default function Dashboard() {
    const [data, setData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchDashboard = async () => {
        try {
            const result = await DashboardService.getMetrics();
            setData(result);
        } catch (error) {
            console.error(error);
            toast.error("Error al cargar las métricas del dashboard");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboard();
    }, []);

    if (loading) {
        return (
            <div className="flex h-[60vh] items-center justify-center text-zinc-400">
                <div className="flex flex-col items-center gap-3">
                    <div className="w-8 h-8 border-4 border-zinc-700 border-t-emerald-500 rounded-full animate-spin"></div>
                    <p className="animate-pulse font-medium">Cargando métricas del negocio...</p>
                </div>
            </div>
        );
    }

    if (!data) {
        return (
            <div className="flex h-[60vh] items-center justify-center text-zinc-400">
                <p>No se pudieron cargar los datos del dashboard.</p>
            </div>
        );
    }

    return (
        <div className="pb-8 space-y-8">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-extrabold text-white tracking-tight">Dashboard</h1>
                <p className="text-zinc-450 mt-1">Resumen general del negocio y métricas clave en tiempo real.</p>
            </div>

            {/* Main Financial Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <MetricCard 
                    title="Ventas Totales" 
                    value={`$${formatCurrency(data.ventas)}`} 
                    color="indigo"
                    icon={<span className="text-2xl">💰</span>}
                    trend={{ value: `${data.cantidad_ventas_mes}`, label: "ventas este mes", positive: true }}
                />
                <MetricCard 
                    title="Ganancias" 
                    value={`$${formatCurrency(data.ganancias)}`} 
                    color="emerald"
                    icon={<span className="text-2xl">📈</span>}
                    trend={{ value: "Histórico", label: "ganancia acumulada", positive: true }}
                />
                <MetricCard 
                    title="Gastos" 
                    value={`$${formatCurrency(data.gastos)}`} 
                    color="rose"
                    icon={<span className="text-2xl">📉</span>}
                    trend={{ value: "Operación", label: "egresos registrados", positive: false }}
                />
                <MetricCard 
                    title="Utilidad Neta" 
                    value={`$${formatCurrency(data.utilidad)}`} 
                    color="amber"
                    icon={<span className="text-2xl">💎</span>}
                    trend={{ value: "Ganancia - Gasto", label: "balance neto", positive: data.utilidad >= 0 }}
                />
            </div>

            {/* Secondary Metrics (Inventory & Warranties) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-zinc-900/50 backdrop-blur-md border border-zinc-800 rounded-2xl p-6 flex items-center justify-between shadow-lg hover:border-zinc-750 transition-all">
                    <div>
                        <p className="text-xs font-bold text-zinc-450 uppercase tracking-wider mb-1">Total en Stock</p>
                        <p className="text-3xl font-black text-white">{data.total_stock}</p>
                        <p className="text-xs text-zinc-500 mt-1">Unidades físicas disponibles</p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-zinc-800/80 text-2xl shadow-inner">📦</div>
                </div>
                
                <div className="bg-zinc-900/50 backdrop-blur-md border border-zinc-800 rounded-2xl p-6 flex items-center justify-between shadow-lg hover:border-zinc-750 transition-all">
                    <div>
                        <p className="text-xs font-bold text-amber-500/80 uppercase tracking-wider mb-1">Prod. Stock Bajo</p>
                        <p className="text-3xl font-black text-amber-400">{data.productos_stock_bajo}</p>
                        <p className="text-xs text-amber-500/60 mt-1">
                            {data.productos_stock_bajo > 0 ? "Requieren abastecimiento" : "Todo bajo control"}
                        </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-amber-500/10 text-amber-400 text-2xl shadow-inner border border-amber-500/10">⚠️</div>
                </div>

                <div className="bg-zinc-900/50 backdrop-blur-md border border-zinc-800 rounded-2xl p-6 flex items-center justify-between shadow-lg hover:border-zinc-750 transition-all">
                    <div>
                        <p className="text-xs font-bold text-purple-400 uppercase tracking-wider mb-1">Garantías</p>
                        <p className="text-3xl font-black text-white">{data.total_garantias}</p>
                        <p className="text-xs text-zinc-500 mt-1">${formatCurrency(data.total_reembolsos)} reembolsados</p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-purple-550/10 text-purple-400 text-2xl shadow-inner border border-purple-550/10">🔄</div>
                </div>
            </div>

            {/* Detailed Info Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Ventas Recientes */}
                <div className="lg:col-span-2 bg-zinc-900/40 backdrop-blur-md border border-zinc-850 rounded-2xl overflow-hidden shadow-xl">
                    <div className="p-6 border-b border-zinc-850 bg-zinc-900/55 flex justify-between items-center">
                        <h3 className="text-lg font-bold text-white flex items-center gap-2">
                            <span className="text-green-400">⚡</span> Ventas Recientes
                        </h3>
                    </div>
                    <div className="divide-y divide-zinc-850/60">
                        {data.ventas_recientes.length === 0 ? (
                            <p className="p-8 text-center text-zinc-550 text-sm">No hay ventas registradas aún.</p>
                        ) : (
                            data.ventas_recientes.map(venta => (
                                <div key={venta.id} className="p-6 hover:bg-zinc-800/15 transition-colors flex flex-col sm:flex-row justify-between gap-4">
                                    <div className="space-y-2">
                                        <div className="flex flex-wrap items-center gap-3">
                                            <span className="bg-zinc-800 border border-zinc-700 text-zinc-350 text-xs px-2.5 py-1 rounded-lg font-mono font-bold">
                                                ID #{venta.id}
                                            </span>
                                            <span className="text-xs text-zinc-500 font-medium">
                                                {formatDate(venta.fecha)}
                                            </span>
                                            <span className="bg-zinc-800/50 text-zinc-400 text-xs px-2.5 py-1 rounded-full border border-zinc-750 capitalize">
                                                {venta.metodo_pago}
                                            </span>
                                        </div>
                                        <div className="space-y-1.5 pl-1">
                                            {venta.productos.map((prod, idx) => (
                                                <p key={idx} className="text-sm text-zinc-350 flex items-center gap-2">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-zinc-600"></span>
                                                    <span>{prod.producto_nombre}</span>
                                                    <span className="text-zinc-500 font-mono text-xs">({prod.sabor})</span>
                                                    <span className="text-zinc-450 text-xs font-bold">x{prod.cantidad}</span>
                                                </p>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="text-left sm:text-right flex flex-col justify-center min-w-[120px]">
                                        <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Monto Total</p>
                                        <p className="text-2xl font-black text-white">${formatCurrency(venta.total)}</p>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Sidebar: Top Products & Activity */}
                <div className="space-y-8">
                    {/* Top Productos */}
                    <div className="bg-zinc-900/40 backdrop-blur-md border border-zinc-850 rounded-2xl p-6 shadow-xl">
                        <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-6">
                            <span className="text-amber-400">🔥</span> Más Vendidos
                        </h3>
                        {data.productos_mas_vendidos.length === 0 ? (
                            <p className="text-center text-zinc-550 text-sm py-4">No hay datos suficientes de ventas.</p>
                        ) : (
                            <div className="space-y-5">
                                {data.productos_mas_vendidos.map((prod, idx) => {
                                    const max = data.productos_mas_vendidos[0].total_vendido;
                                    const width = Math.max(10, Math.round((prod.total_vendido / max) * 100));
                                    
                                    return (
                                        <div key={idx} className="group">
                                            <div className="flex justify-between items-end mb-2">
                                                <div>
                                                    <p className="font-semibold text-white text-sm group-hover:text-amber-400 transition-colors">
                                                        {prod.producto_nombre}
                                                    </p>
                                                    <p className="text-xs text-zinc-450">{prod.sabor}</p>
                                                </div>
                                                <span className="font-bold text-white text-sm">
                                                    {prod.total_vendido}{" "}
                                                    <span className="text-zinc-550 font-normal text-xs">uds</span>
                                                </span>
                                            </div>
                                            <div className="w-full bg-zinc-850 rounded-full h-1.5 overflow-hidden border border-zinc-800">
                                                <div 
                                                    className="bg-gradient-to-r from-amber-500 to-orange-400 h-full rounded-full transition-all duration-500" 
                                                    style={{ width: `${width}%` }}
                                                ></div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Actividad Reciente */}
                    <div className="bg-zinc-900/40 backdrop-blur-md border border-zinc-850 rounded-2xl p-6 shadow-xl">
                        <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-6">
                            <span className="text-blue-400">⏱️</span> Actividad Reciente
                        </h3>
                        {data.actividad_reciente.length === 0 ? (
                            <p className="text-center text-zinc-550 text-sm py-4">Sin actividad reciente registrada.</p>
                        ) : (
                            <div className="relative border-l border-zinc-800 ml-3 space-y-6">
                                {data.actividad_reciente.map((act, idx) => {
                                    const isVenta = act.tipo === 'venta';
                                    const isCompra = act.tipo === 'compra';
                                    
                                    return (
                                        <div key={idx} className="relative pl-6 group">
                                            <div className={`absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full transition-all group-hover:scale-125 ${
                                                isVenta ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]' : 
                                                isCompra ? 'bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.4)]' : 
                                                'bg-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.4)]'
                                            }`}></div>
                                            <p className="text-[10px] font-mono text-zinc-500 mb-0.5">{formatDate(act.fecha)}</p>
                                            <p className="text-xs font-bold text-white capitalize tracking-wide">
                                                Nueva {act.tipo}
                                            </p>
                                            <p className="text-xs text-zinc-400 mt-0.5 font-medium">{act.descripcion}</p>
                                        </div>
                                    )
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}