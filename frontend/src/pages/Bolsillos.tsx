import { useEffect, useState } from "react";
import { BolsillosService } from "../services/bolsillos.service";
import type { Bolsillo, MovimientoBolsillo } from "../types/bolsillo";
import Modal from "../components/Modal";
import { formatCurrency, formatDate, handleNumChange } from "../utils/formatters";
import { toast } from "../utils/toast";

export default function Bolsillos() {
    const [bolsillos, setBolsillos] = useState<Bolsillo[]>([]);
    const [loading, setLoading] = useState(true);
    const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());

    // Modal de ajuste
    const [ajusteModal, setAjusteModal] = useState<{ open: boolean; bolsillo: Bolsillo | null; tipo: 'ingreso' | 'egreso' }>({
        open: false, bolsillo: null, tipo: 'ingreso'
    });
    const [ajusteMonto, setAjusteMonto] = useState<number | "">("");
    const [ajusteMetodo, setAjusteMetodo] = useState<'nequi' | 'efectivo'>('efectivo');
    const [ajusteDescripcion, setAjusteDescripcion] = useState("");
    const [ajusteLoading, setAjusteLoading] = useState(false);

    // Modal de historial
    const [historialModal, setHistorialModal] = useState<{ open: boolean; bolsillo: Bolsillo | null }>({
        open: false, bolsillo: null
    });
    const [movimientos, setMovimientos] = useState<MovimientoBolsillo[]>([]);
    const [movimientosLoading, setMovimientosLoading] = useState(false);

    // Modal crear bolsillo personalizado
    const [crearModal, setCrearModal] = useState(false);
    const [nuevoNombre, setNuevoNombre] = useState("");
    const [crearLoading, setCrearLoading] = useState(false);

    const [syncLoading, setSyncLoading] = useState(false);

    const fetchBolsillos = async () => {
        try {
            const data = await BolsillosService.getAll();
            setBolsillos(data);
        } catch (error) {
            console.error(error);
            toast.error("Error al cargar los bolsillos");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchBolsillos();
    }, []);

    const toggleExpand = (id: number) => {
        setExpandedIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    // Sincronizar bolsillos
    const handleSincronizar = async () => {
        setSyncLoading(true);
        try {
            const result = await BolsillosService.inicializar();
            toast.success(result.message || "Bolsillos sincronizados");
            await fetchBolsillos();
        } catch (error) {
            console.error(error);
            toast.error("Error al sincronizar bolsillos");
        } finally {
            setSyncLoading(false);
        }
    };

    // Abrir modal de ajuste
    const openAjuste = (bolsillo: Bolsillo, tipo: 'ingreso' | 'egreso') => {
        setAjusteModal({ open: true, bolsillo, tipo });
        setAjusteMonto("");
        setAjusteMetodo("efectivo");
        setAjusteDescripcion("");
    };

    // Confirmar ajuste
    const handleAjuste = async () => {
        if (!ajusteModal.bolsillo || !ajusteMonto || ajusteMonto <= 0) {
            toast.error("Ingresa un monto válido");
            return;
        }
        if (!ajusteDescripcion.trim()) {
            toast.error("Debes ingresar una descripción del motivo");
            return;
        }
        setAjusteLoading(true);
        try {
            await BolsillosService.ajustar(ajusteModal.bolsillo.id, {
                monto: ajusteMonto,
                metodo_pago: ajusteMetodo,
                tipo: ajusteModal.tipo,
                descripcion: ajusteDescripcion.trim()
            });
            toast.success(`${ajusteModal.tipo === 'ingreso' ? 'Ingreso' : 'Egreso'} registrado correctamente`);
            setAjusteModal({ open: false, bolsillo: null, tipo: 'ingreso' });
            await fetchBolsillos();
        } catch (error: any) {
            console.error(error);
            toast.error(error.response?.data?.error || "Error al registrar el ajuste");
        } finally {
            setAjusteLoading(false);
        }
    };

    // Abrir historial
    const openHistorial = async (bolsillo: Bolsillo) => {
        setHistorialModal({ open: true, bolsillo });
        setMovimientosLoading(true);
        try {
            const data = await BolsillosService.getMovimientos(bolsillo.id);
            setMovimientos(data);
        } catch (error) {
            console.error(error);
            toast.error("Error al cargar el historial");
        } finally {
            setMovimientosLoading(false);
        }
    };

    // Crear bolsillo personalizado
    const handleCrear = async () => {
        if (!nuevoNombre.trim()) {
            toast.error("Ingresa un nombre para el bolsillo");
            return;
        }
        setCrearLoading(true);
        try {
            await BolsillosService.crearPersonalizado({ nombre: nuevoNombre.trim() });
            toast.success("Bolsillo creado exitosamente");
            setCrearModal(false);
            setNuevoNombre("");
            await fetchBolsillos();
        } catch (error) {
            console.error(error);
            toast.error("Error al crear el bolsillo");
        } finally {
            setCrearLoading(false);
        }
    };

    // Eliminar bolsillo personalizado
    const handleEliminar = async (bolsillo: Bolsillo) => {
        if (!confirm(`¿Eliminar el bolsillo "${bolsillo.nombre}"? Se perderán todos los movimientos asociados.`)) return;
        try {
            await BolsillosService.eliminar(bolsillo.id);
            toast.success("Bolsillo eliminado");
            await fetchBolsillos();
        } catch (error: any) {
            console.error(error);
            toast.error(error.response?.data?.error || "Error al eliminar");
        }
    };

    // Categorizar bolsillos
    const bolsillosReferencia = bolsillos.filter(b => b.tipo === 'referencia');
    const bolsillosEspeciales = bolsillos.filter(b => b.tipo === 'domicilio' || b.tipo === 'ganancia');
    const bolsillosPersonalizados = bolsillos.filter(b => b.tipo === 'personalizado');

    const totalGeneral = bolsillos.reduce((s, b) => s + b.saldo_total, 0);
    const totalNequi = bolsillos.reduce((s, b) => s + b.saldo_nequi, 0);
    const totalEfectivo = bolsillos.reduce((s, b) => s + b.saldo_efectivo, 0);

    // Helper: nombre display para un bolsillo
    const getBolsilloLabel = (b: Bolsillo) => {
        if (b.tipo === 'referencia') return b.producto_nombre || 'Producto';
        if (b.tipo === 'domicilio') return '🛵 Domicilios';
        if (b.tipo === 'ganancia') return '💎 Ganancia';
        return b.nombre || 'Bolsillo';
    };

    const getBolsilloSublabel = (b: Bolsillo) => {
        if (b.tipo === 'referencia') return b.producto_referencia || '';
        if (b.tipo === 'domicilio') return 'Ganancia por domicilios';
        if (b.tipo === 'ganancia') return 'Utilidad neta del negocio';
        return 'Bolsillo personalizado';
    };

    // Render de un bolsillo card (accordion)
    const renderBolsilloCard = (b: Bolsillo) => {
        const isExpanded = expandedIds.has(b.id);
        return (
            <div key={b.id} className="rounded-2xl border border-zinc-800 overflow-hidden transition-all hover:border-zinc-700">
                {/* Header */}
                <button
                    onClick={() => toggleExpand(b.id)}
                    className="w-full flex justify-between items-center p-4 bg-zinc-900/60 hover:bg-zinc-800/40 transition-all cursor-pointer text-left"
                >
                    <div className="flex items-center gap-3">
                        <span className={`text-xs text-zinc-500 transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`}>▶</span>
                        <div>
                            <p className="text-sm font-bold text-white">{getBolsilloLabel(b)}</p>
                            <p className="text-[11px] text-zinc-500 font-mono mt-0.5">{getBolsilloSublabel(b)}</p>
                        </div>
                    </div>
                    <span className="text-base font-black text-white">
                        ${formatCurrency(b.saldo_total)}
                    </span>
                </button>

                {/* Body */}
                <div className={`overflow-hidden transition-all duration-300 ease-in-out ${isExpanded ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'}`}>
                    <div className="p-4 bg-zinc-950/50 space-y-3 border-t border-zinc-800">
                        {/* Desglose Nequi / Efectivo */}
                        <div className="grid grid-cols-2 gap-3">
                            <div className="bg-zinc-900/70 border border-zinc-800 rounded-xl p-3 text-center">
                                <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-1">📱 Nequi</p>
                                <p className="text-lg font-black text-white">${formatCurrency(b.saldo_nequi)}</p>
                            </div>
                            <div className="bg-zinc-900/70 border border-zinc-800 rounded-xl p-3 text-center">
                                <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-1">💵 Efectivo</p>
                                <p className="text-lg font-black text-white">${formatCurrency(b.saldo_efectivo)}</p>
                            </div>
                        </div>

                        {/* Acciones */}
                        <div className="flex gap-2 pt-1">
                            <button
                                onClick={(e) => { e.stopPropagation(); openAjuste(b, 'ingreso'); }}
                                className="flex-1 py-2 px-3 rounded-xl bg-emerald-600/15 border border-emerald-500/20 text-emerald-400 text-xs font-bold hover:bg-emerald-600/25 transition-all"
                            >
                                + Ingresar
                            </button>
                            <button
                                onClick={(e) => { e.stopPropagation(); openAjuste(b, 'egreso'); }}
                                className="flex-1 py-2 px-3 rounded-xl bg-rose-600/15 border border-rose-500/20 text-rose-400 text-xs font-bold hover:bg-rose-600/25 transition-all"
                            >
                                − Retirar
                            </button>
                            <button
                                onClick={(e) => { e.stopPropagation(); openHistorial(b); }}
                                className="py-2 px-3 rounded-xl bg-zinc-800/60 border border-zinc-700 text-zinc-300 text-xs font-bold hover:bg-zinc-700/60 transition-all"
                            >
                                📋 Historial
                            </button>
                            {b.tipo === 'personalizado' && (
                                <button
                                    onClick={(e) => { e.stopPropagation(); handleEliminar(b); }}
                                    className="py-2 px-3 rounded-xl bg-red-900/30 border border-red-800/40 text-red-400 text-xs font-bold hover:bg-red-900/50 transition-all"
                                >
                                    🗑️
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    if (loading) {
        return (
            <div className="flex h-[60vh] items-center justify-center text-zinc-400">
                <div className="flex flex-col items-center gap-3">
                    <div className="w-8 h-8 border-4 border-zinc-700 border-t-emerald-500 rounded-full animate-spin"></div>
                    <p className="animate-pulse font-medium">Cargando bolsillos...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="pb-8 space-y-8">
            {/* Header */}
            <div className="flex justify-between items-start">
                <div>
                    <h1 className="text-3xl font-extrabold text-white tracking-tight">Bolsillos</h1>
                    <p className="text-zinc-450 mt-1">Gestiona el dinero organizado por fuente de ingreso.</p>
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={() => setCrearModal(true)}
                        className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold transition-all shadow-lg shadow-indigo-500/20"
                    >
                        + Nuevo Bolsillo
                    </button>
                    <button
                        onClick={handleSincronizar}
                        disabled={syncLoading}
                        className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-bold transition-all border border-zinc-700 disabled:opacity-50"
                    >
                        {syncLoading ? "Sincronizando..." : "🔄 Sincronizar"}
                    </button>
                </div>
            </div>

            {/* Resumen Total */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="bg-zinc-900/50 backdrop-blur-md border border-zinc-800 rounded-2xl p-6 shadow-lg">
                    <p className="text-xs font-bold text-zinc-450 uppercase tracking-wider mb-1">Total General</p>
                    <p className="text-3xl font-black text-white">${formatCurrency(totalGeneral)}</p>
                    <p className="text-xs text-zinc-500 mt-1">Suma de todos los bolsillos</p>
                </div>
                <div className="bg-zinc-900/50 backdrop-blur-md border border-zinc-800 rounded-2xl p-6 shadow-lg">
                    <p className="text-xs font-bold text-zinc-450 uppercase tracking-wider mb-1">📱 Total Nequi</p>
                    <p className="text-3xl font-black text-indigo-400">${formatCurrency(totalNequi)}</p>
                    <p className="text-xs text-zinc-500 mt-1">Dinero en Nequi</p>
                </div>
                <div className="bg-zinc-900/50 backdrop-blur-md border border-zinc-800 rounded-2xl p-6 shadow-lg">
                    <p className="text-xs font-bold text-zinc-450 uppercase tracking-wider mb-1">💵 Total Efectivo</p>
                    <p className="text-3xl font-black text-emerald-400">${formatCurrency(totalEfectivo)}</p>
                    <p className="text-xs text-zinc-500 mt-1">Dinero en efectivo</p>
                </div>
            </div>

            {/* Bolsillos por Referencia */}
            {bolsillosReferencia.length > 0 && (
                <div className="space-y-4">
                    <div className="flex items-center gap-2">
                        <h2 className="text-lg font-bold text-white">📦 Bolsillos por Referencia</h2>
                        <span className="text-xs text-zinc-500 bg-zinc-800 px-2 py-0.5 rounded-full">{bolsillosReferencia.length}</span>
                    </div>
                    <div className="space-y-3">
                        {bolsillosReferencia.map(renderBolsilloCard)}
                    </div>
                </div>
            )}

            {/* Bolsillos Especiales */}
            {bolsillosEspeciales.length > 0 && (
                <div className="space-y-4">
                    <h2 className="text-lg font-bold text-white">⭐ Bolsillos Especiales</h2>
                    <div className="space-y-3">
                        {bolsillosEspeciales.map(renderBolsilloCard)}
                    </div>
                </div>
            )}

            {/* Bolsillos Personalizados */}
            <div className="space-y-4">
                <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-white">🎨 Bolsillos Personalizados</h2>
                    <span className="text-xs text-zinc-500 bg-zinc-800 px-2 py-0.5 rounded-full">{bolsillosPersonalizados.length}</span>
                </div>
                {bolsillosPersonalizados.length === 0 ? (
                    <div className="bg-zinc-900/30 border border-dashed border-zinc-800 rounded-2xl p-8 text-center">
                        <p className="text-zinc-550 text-sm">No tienes bolsillos personalizados.</p>
                        <p className="text-zinc-600 text-xs mt-1">Crea uno para organizar dinero de forma independiente.</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {bolsillosPersonalizados.map(renderBolsilloCard)}
                    </div>
                )}
            </div>

            {/* ===== MODALS ===== */}

            {/* Modal de Ajuste */}
            <Modal
                isOpen={ajusteModal.open}
                onClose={() => setAjusteModal({ open: false, bolsillo: null, tipo: 'ingreso' })}
                title={`${ajusteModal.tipo === 'ingreso' ? '➕ Ingresar dinero' : '➖ Retirar dinero'} — ${ajusteModal.bolsillo ? getBolsilloLabel(ajusteModal.bolsillo) : ''}`}
            >
                <div className="space-y-4">
                    {ajusteModal.bolsillo && (
                        <div className="bg-zinc-800/40 border border-zinc-750 rounded-xl p-3 text-xs text-zinc-400">
                            Saldo actual: <span className="text-white font-bold">${formatCurrency(ajusteModal.bolsillo.saldo_total)}</span>
                            {" "}(Nequi: ${formatCurrency(ajusteModal.bolsillo.saldo_nequi)} · Efectivo: ${formatCurrency(ajusteModal.bolsillo.saldo_efectivo)})
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-bold text-zinc-300 mb-1.5">Monto *</label>
                        <input
                            type="number"
                            value={ajusteMonto}
                            onChange={(e) => handleNumChange(e.target.value, setAjusteMonto)}
                            placeholder="0"
                            min="1"
                            className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-500 transition-colors"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-zinc-300 mb-1.5">Método de pago *</label>
                        <div className="grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                onClick={() => setAjusteMetodo('efectivo')}
                                className={`py-2.5 rounded-xl text-sm font-bold border transition-all ${
                                    ajusteMetodo === 'efectivo'
                                        ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-400'
                                        : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:bg-zinc-750'
                                }`}
                            >
                                💵 Efectivo
                            </button>
                            <button
                                type="button"
                                onClick={() => setAjusteMetodo('nequi')}
                                className={`py-2.5 rounded-xl text-sm font-bold border transition-all ${
                                    ajusteMetodo === 'nequi'
                                        ? 'bg-indigo-600/20 border-indigo-500/40 text-indigo-400'
                                        : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:bg-zinc-750'
                                }`}
                            >
                                📱 Nequi
                            </button>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-zinc-300 mb-1.5">Motivo / Descripción *</label>
                        <textarea
                            value={ajusteDescripcion}
                            onChange={(e) => setAjusteDescripcion(e.target.value)}
                            placeholder="Ej: Compra de más stock, Retiro para gastos personales..."
                            rows={2}
                            className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-500 transition-colors resize-none"
                        />
                    </div>

                    <button
                        onClick={handleAjuste}
                        disabled={ajusteLoading}
                        className={`w-full py-3 rounded-xl text-sm font-bold transition-all disabled:opacity-50 ${
                            ajusteModal.tipo === 'ingreso'
                                ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
                                : 'bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-500/20'
                        }`}
                    >
                        {ajusteLoading ? "Procesando..." : ajusteModal.tipo === 'ingreso' ? "Confirmar Ingreso" : "Confirmar Retiro"}
                    </button>
                </div>
            </Modal>

            {/* Modal de Historial */}
            <Modal
                isOpen={historialModal.open}
                onClose={() => setHistorialModal({ open: false, bolsillo: null })}
                title={`📋 Historial — ${historialModal.bolsillo ? getBolsilloLabel(historialModal.bolsillo) : ''}`}
            >
                {movimientosLoading ? (
                    <div className="flex justify-center py-8">
                        <div className="w-6 h-6 border-4 border-zinc-700 border-t-emerald-500 rounded-full animate-spin"></div>
                    </div>
                ) : movimientos.length === 0 ? (
                    <div className="text-center py-8">
                        <p className="text-zinc-500 text-sm">No hay movimientos registrados.</p>
                    </div>
                ) : (
                    <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
                        {movimientos.map((mov) => {
                            const isIngreso = mov.tipo === 'ingreso';
                            return (
                                <div key={mov.id} className="bg-zinc-800/40 border border-zinc-750 rounded-xl p-3 space-y-1.5">
                                    <div className="flex justify-between items-start">
                                        <div className="flex items-center gap-2">
                                            <span className={`w-2 h-2 rounded-full ${isIngreso ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
                                            <span className={`text-xs font-bold uppercase ${isIngreso ? 'text-emerald-400' : 'text-rose-400'}`}>
                                                {mov.tipo}
                                            </span>
                                            <span className="text-[10px] text-zinc-600 bg-zinc-800 px-1.5 py-0.5 rounded capitalize">
                                                {mov.metodo_pago}
                                            </span>
                                        </div>
                                        <span className={`text-sm font-black ${isIngreso ? 'text-emerald-400' : 'text-rose-400'}`}>
                                            {isIngreso ? '+' : '-'}${formatCurrency(mov.monto)}
                                        </span>
                                    </div>
                                    {mov.descripcion && (
                                        <p className="text-xs text-zinc-400 pl-4 italic">"{mov.descripcion}"</p>
                                    )}
                                    <p className="text-[10px] text-zinc-600 font-mono pl-4">{formatDate(mov.fecha)}</p>
                                </div>
                            );
                        })}
                    </div>
                )}
            </Modal>

            {/* Modal Crear Bolsillo Personalizado */}
            <Modal
                isOpen={crearModal}
                onClose={() => { setCrearModal(false); setNuevoNombre(""); }}
                title="🎨 Crear Bolsillo Personalizado"
            >
                <div className="space-y-4">
                    <p className="text-xs text-zinc-400">
                        Crea un bolsillo independiente para organizar dinero que no está ligado a referencias ni ganancias.
                    </p>
                    <div>
                        <label className="block text-sm font-bold text-zinc-300 mb-1.5">Nombre del bolsillo *</label>
                        <input
                            type="text"
                            value={nuevoNombre}
                            onChange={(e) => setNuevoNombre(e.target.value)}
                            placeholder="Ej: Ahorro, Inversión, Fondo de emergencia..."
                            className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-500 transition-colors"
                        />
                    </div>
                    <button
                        onClick={handleCrear}
                        disabled={crearLoading}
                        className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-50"
                    >
                        {crearLoading ? "Creando..." : "Crear Bolsillo"}
                    </button>
                </div>
            </Modal>
        </div>
    );
}
