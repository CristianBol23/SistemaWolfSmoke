import { useEffect, useState, useMemo } from "react";
import { GarantiasService } from "../services/garantias.service";
import { VentasService } from "../services/ventas.service";
import { VariantesService } from "../services/variantes.service";
import { formatCurrency, formatDate, handleNumChange } from "../utils/formatters";
import { toast } from "../utils/toast";
import Modal from "../components/Modal";
import type { Garantia } from "../types/garantia";
import type { VentaCompleta } from "../types/venta";
import type { Variante } from "../types/variante";

export default function Garantias() {
    const [garantias, setGarantias] = useState<Garantia[]>([]);
    const [ventas, setVentas] = useState<VentaCompleta[]>([]);
    const [variantes, setVariantes] = useState<Variante[]>([]);
    const [loading, setLoading] = useState(true);

    // Form State
    const [ventaId, setVentaId] = useState<number | "">("");
    const [detalleVentaId, setDetalleVentaId] = useState<number | "">("");
    const [cantidad, setCantidad] = useState<number | "">(1);
    const [tipo, setTipo] = useState<'devolucion' | 'cambio'>('devolucion');
    const [motivo, setMotivo] = useState("");
    const [nuevaVarianteId, setNuevaVarianteId] = useState<number | "">("");
    const [precioNuevo, setPrecioNuevo] = useState<number | "">("");
    const [metodoPagoReembolso, setMetodoPagoReembolso] = useState<'nequi' | 'efectivo'>('efectivo');
    const [metodoPagoExcedente, setMetodoPagoExcedente] = useState<'nequi' | 'efectivo'>('efectivo');

    // Modales State
    const [isVentaModalOpen, setIsVentaModalOpen] = useState(false);
    const [searchVenta, setSearchVenta] = useState("");

    const [isNuevoProductoModalOpen, setIsNuevoProductoModalOpen] = useState(false);
    const [searchNuevoProducto, setSearchNuevoProducto] = useState("");

    const fetchData = async () => {
        try {
            const [garData, venData, varData] = await Promise.all([
                GarantiasService.getAll(),
                VentasService.getAll(),
                VariantesService.getAll()
            ]);
            setGarantias(garData);
            setVentas(venData);
            setVariantes(varData);
        } catch (error) {
            console.error(error);
            toast.error("Error al cargar los datos de garantías");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    // Derived Data for the Form
    const ventaSeleccionada = useMemo(() => {
        if (!ventaId) return null;
        return ventas.find(v => v.id === Number(ventaId)) || null;
    }, [ventaId, ventas]);

    const detalleSeleccionado = useMemo(() => {
        if (!ventaSeleccionada || !detalleVentaId) return null;
        return ventaSeleccionada.productos.find(p => p.id === Number(detalleVentaId)) || null;
    }, [ventaSeleccionada, detalleVentaId]);

    const varianteReemplazo = useMemo(() => {
        if (!nuevaVarianteId) return null;
        return variantes.find(v => v.id === Number(nuevaVarianteId)) || null;
    }, [nuevaVarianteId, variantes]);

    // Filtrar ventas para el modal
    const ventasFiltradas = useMemo(() => {
        if (!searchVenta.trim()) return ventas;
        const query = searchVenta.toLowerCase();
        return ventas.filter(v => 
            v.id.toString().includes(query) ||
            v.metodo_pago.toLowerCase().includes(query) ||
            v.productos.some(p => p.producto_nombre.toLowerCase().includes(query) || p.sabor.toLowerCase().includes(query))
        );
    }, [ventas, searchVenta]);

    // Filtrar variantes con stock para el modal de reemplazo
    const variantesConStock = useMemo(() => {
        const conStock = variantes.filter(v => v.stock > 0);
        if (!searchNuevoProducto.trim()) return conStock;
        const query = searchNuevoProducto.toLowerCase();
        return conStock.filter(v => 
            v.nombre.toLowerCase().includes(query) ||
            v.sabor.toLowerCase().includes(query)
        );
    }, [variantes, searchNuevoProducto]);

    // Calcular montos de pre-visualización para devolución
    const preCalculo = useMemo(() => {
        if (!detalleSeleccionado || !cantidad) return null;
        const qty = Number(cantidad);
        if (qty > detalleSeleccionado.cantidad) return null;

        const precioOriginal = detalleSeleccionado.precio_unitario;

        if (tipo === "devolucion") {
            return {
                mensaje: "Se debe reembolsar al cliente:",
                valor: precioOriginal * qty,
                color: "text-blue-400"
            };
        }
        return null;
    }, [detalleSeleccionado, cantidad, tipo]);

    // Calcular excedentes o devoluciones en caso de cambios
    const calculoCambio = useMemo(() => {
        if (tipo !== "cambio" || !detalleSeleccionado || !cantidad || !precioNuevo) return null;
        const precioOri = detalleSeleccionado.precio_unitario;
        const pNuevo = Number(precioNuevo);
        const qty = Number(cantidad);
        
        if (pNuevo > precioOri) {
            return {
                mensaje: "El cliente debe pagar un excedente de:",
                valor: (pNuevo - precioOri) * qty,
                color: "text-amber-400",
                badge: "EXCEDENTE"
            };
        } else if (pNuevo < precioOri) {
            return {
                mensaje: "Se debe reembolsar la diferencia:",
                valor: (precioOri - pNuevo) * qty,
                color: "text-blue-400",
                badge: "REEMBOLSO"
            };
        } else {
            return {
                mensaje: "Cambio equivalente, no hay diferencias.",
                valor: 0,
                color: "text-emerald-400",
                badge: "EQUIVALENTE"
            };
        }
    }, [tipo, detalleSeleccionado, cantidad, precioNuevo]);

    const seleccionarVenta = (v: VentaCompleta) => {
        setVentaId(v.id);
        if (v.productos && v.productos.length > 0) {
            setDetalleVentaId(v.productos[0].id);
        } else {
            setDetalleVentaId("");
        }
        setIsVentaModalOpen(false);
    };

    const seleccionarVarianteReemplazo = (v: Variante) => {
        setNuevaVarianteId(v.id);
        setIsNuevoProductoModalOpen(false);
    };

    const guardarGarantia = async () => {
        if (!ventaId || !detalleVentaId || !cantidad || !motivo.trim()) {
            toast.warning("Completa todos los campos obligatorios");
            return;
        }

        const qty = Number(cantidad);

        if (detalleSeleccionado && qty > detalleSeleccionado.cantidad) {
            toast.error("La cantidad supera lo vendido");
            return;
        }

        if (tipo === "cambio" && (!nuevaVarianteId || precioNuevo === "")) {
            toast.warning("Selecciona el producto de reemplazo y su precio de venta");
            return;
        }

        if (tipo === "cambio" && varianteReemplazo && qty > varianteReemplazo.stock) {
            toast.error(`Stock insuficiente para reemplazo. Disponible: ${varianteReemplazo.stock}`);
            return;
        }

        try {
            await GarantiasService.create({
                venta_id: Number(ventaId),
                detalle_venta_id: Number(detalleVentaId),
                variante_id: detalleSeleccionado!.variante_id,
                cantidad: qty,
                tipo,
                motivo: motivo.trim(),
                nueva_variante_id: tipo === "cambio" ? Number(nuevaVarianteId) : null,
                precio_nuevo: tipo === "cambio" ? Number(precioNuevo) : null,
                metodo_pago_reembolso: tipo === "devolucion" || (tipo === "cambio" && calculoCambio?.badge === "REEMBOLSO") ? metodoPagoReembolso : undefined,
                metodo_pago_excedente: tipo === "cambio" && calculoCambio?.badge === "EXCEDENTE" ? metodoPagoExcedente : undefined
            });

            toast.success("Garantía registrada exitosamente y bolsillos actualizados");
            
            // Reset Form
            setVentaId("");
            setDetalleVentaId("");
            setCantidad(1);
            setMotivo("");
            setNuevaVarianteId("");
            setPrecioNuevo("");
            setTipo("devolucion");
            setMetodoPagoReembolso("efectivo");
            setMetodoPagoExcedente("efectivo");
            
            fetchData();
        } catch (error: any) {
            console.error(error);
            toast.error(error.response?.data?.error || "Error registrando garantía");
        }
    };

    const cambiarEstado = async (id: number, nuevoEstado: "pendiente" | "completada") => {
        try {
            await GarantiasService.updateStatus(id, nuevoEstado);
            toast.success("Estado de garantía actualizado");
            fetchData();
        } catch (error) {
            console.error(error);
            toast.error("Error al actualizar estado");
        }
    };

    const eliminarGarantia = async (id: number) => {
        if (!window.confirm("¿Seguro que deseas eliminar esta garantía? Los saldos en bolsillos y el inventario serán revertidos.")) return;
        try {
            await GarantiasService.delete(id);
            toast.success("Garantía eliminada y bolsillos/inventario revertidos");
            fetchData();
        } catch (error) {
            console.error(error);
            toast.error("Error al eliminar la garantía");
        }
    };

    if (loading) {
        return (
            <div className="flex h-[60vh] items-center justify-center text-zinc-400">
                <div className="flex flex-col items-center gap-3">
                    <div className="w-8 h-8 border-4 border-zinc-700 border-t-amber-500 rounded-full animate-spin"></div>
                    <p className="animate-pulse font-medium">Cargando garantías...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="pb-8 space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-extrabold text-white tracking-tight">Garantías y Devoluciones</h1>
                <p className="text-zinc-400 mt-1">Gestiona cambios de productos defectuosos, reembolsos e integración automática con bolsillos.</p>
            </div>

            {/* MODAL SELECCIONAR VENTA ORIGINAL */}
            <Modal
                isOpen={isVentaModalOpen}
                onClose={() => {
                    setIsVentaModalOpen(false);
                    setSearchVenta("");
                }}
                title="Seleccionar Venta Original"
            >
                <div className="space-y-4">
                    <input
                        type="text"
                        placeholder="Buscar por ID de venta, método de pago o producto..."
                        value={searchVenta}
                        onChange={e => setSearchVenta(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 p-3 rounded-xl text-white text-sm outline-none focus:border-amber-500 transition-all placeholder:text-zinc-600"
                    />

                    <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                        {ventasFiltradas.length === 0 ? (
                            <p className="text-zinc-550 text-sm text-center py-6">No se encontraron ventas.</p>
                        ) : (
                            ventasFiltradas.map(v => (
                                <div
                                    key={v.id}
                                    onClick={() => seleccionarVenta(v)}
                                    className={`p-4 rounded-xl border transition-all cursor-pointer space-y-2 ${
                                        ventaId === v.id
                                            ? "bg-amber-500/10 border-amber-500 text-white shadow-md"
                                            : "bg-zinc-950/60 border-zinc-850 hover:border-zinc-700"
                                    }`}
                                >
                                    <div className="flex justify-between items-center">
                                        <div className="flex items-center gap-2">
                                            <span className="font-extrabold text-white text-sm">Venta #{v.id}</span>
                                            <span className="text-zinc-500 text-xs font-mono">• {formatDate(v.fecha).split(',')[0]}</span>
                                        </div>
                                        <span className="bg-zinc-850 text-emerald-450 font-bold px-2.5 py-1 rounded-lg text-xs border border-zinc-750">
                                            ${formatCurrency(v.total)} ({v.metodo_pago})
                                        </span>
                                    </div>

                                    {/* Items de la venta */}
                                    <div className="bg-zinc-900/50 p-2.5 rounded-lg space-y-1 text-xs text-zinc-300">
                                        {v.productos.map(p => (
                                            <div key={p.id} className="flex justify-between items-center">
                                                <span>• {p.producto_nombre} <strong className="text-zinc-400">({p.sabor})</strong></span>
                                                <span className="text-zinc-400">x{p.cantidad} @ ${formatCurrency(p.precio_unitario)}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </Modal>

            {/* MODAL SELECCIONAR NUEVO PRODUCTO (REEMPLAZO) */}
            <Modal
                isOpen={isNuevoProductoModalOpen}
                onClose={() => {
                    setIsNuevoProductoModalOpen(false);
                    setSearchNuevoProducto("");
                }}
                title="Seleccionar Producto de Reemplazo"
            >
                <div className="space-y-4">
                    <input
                        type="text"
                        placeholder="Buscar por referencia o sabor..."
                        value={searchNuevoProducto}
                        onChange={e => setSearchNuevoProducto(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 p-3 rounded-xl text-white text-sm outline-none focus:border-amber-500 transition-all placeholder:text-zinc-600"
                    />

                    <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                        {variantesConStock.length === 0 ? (
                            <p className="text-zinc-550 text-sm text-center py-6">No hay productos disponibles en inventario.</p>
                        ) : (
                            variantesConStock.map(v => (
                                <div
                                    key={v.id}
                                    onClick={() => seleccionarVarianteReemplazo(v)}
                                    className={`flex justify-between items-center p-3.5 rounded-xl border transition-all cursor-pointer ${
                                        nuevaVarianteId === v.id
                                            ? "bg-amber-500/10 border-amber-500 text-white shadow-md"
                                            : "bg-zinc-950/60 border-zinc-850 hover:border-zinc-700"
                                    }`}
                                >
                                    <div>
                                        <p className="font-bold text-sm text-white">{v.nombre}</p>
                                        <p className="text-zinc-400 text-xs mt-0.5">Sabor: <span className="text-amber-400 font-semibold">{v.sabor}</span></p>
                                    </div>
                                    <div className="text-right">
                                        <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs px-2.5 py-1 rounded-lg font-bold">
                                            Disp: {v.stock} uds
                                        </span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </Modal>

            {/* Formulario */}
            <div className="bg-zinc-900/40 backdrop-blur-md border border-zinc-850 rounded-2xl p-6 shadow-xl space-y-6">
                <h2 className="text-lg font-bold text-white border-b border-zinc-850 pb-4">Registrar Garantía</h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {/* Venta Original */}
                    <div className="flex flex-col gap-2">
                        <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Venta Original (# ID)</label>
                        <button
                            type="button"
                            onClick={() => setIsVentaModalOpen(true)}
                            className="bg-zinc-800 border border-zinc-700 text-white p-3 rounded-xl focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 focus:outline-none text-left truncate flex justify-between items-center hover:bg-zinc-750 transition-all cursor-pointer text-sm"
                        >
                            <span className="truncate">
                                {ventaSeleccionada 
                                    ? `Venta #${ventaSeleccionada.id} - ${formatDate(ventaSeleccionada.fecha).split(',')[0]} ($${formatCurrency(ventaSeleccionada.total)})`
                                    : "Seleccionar Venta..."}
                            </span>
                            <span className="text-zinc-500 text-xs ml-2">▼</span>
                        </button>
                    </div>

                    {/* Producto Dañado */}
                    <div className="flex flex-col gap-2">
                        <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Producto Dañado</label>
                        <select 
                            value={detalleVentaId} 
                            onChange={e => setDetalleVentaId(e.target.value === "" ? "" : Number(e.target.value))}
                            disabled={!ventaId}
                            className="bg-zinc-800 border border-zinc-700 text-white p-3 rounded-xl focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 focus:outline-none transition-all disabled:opacity-50 text-sm cursor-pointer"
                        >
                            <option value="">Selecciona el producto...</option>
                            {ventaSeleccionada?.productos.map(p => (
                                <option key={p.id} value={p.id}>{p.producto_nombre} ({p.sabor}) - ${formatCurrency(p.precio_unitario)}</option>
                            ))}
                        </select>
                    </div>

                    {/* Cantidad */}
                    <div className="flex flex-col gap-2">
                        <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Cantidad</label>
                        <input 
                            type="number" 
                            min="1"
                            value={cantidad}
                            onChange={e => handleNumChange(e.target.value, setCantidad)}
                            disabled={!detalleVentaId}
                            className="bg-zinc-800 border border-zinc-700 text-white p-3 rounded-xl placeholder:text-zinc-500 focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 focus:outline-none transition-all disabled:opacity-50 text-sm"
                        />
                        {detalleSeleccionado && (
                            <p className="text-[10px] text-zinc-500 font-bold uppercase">Máx: {detalleSeleccionado.cantidad} unidades</p>
                        )}
                    </div>

                    {/* Motivo */}
                    <div className="flex flex-col gap-2">
                        <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Motivo (Falla)</label>
                        <input 
                            type="text" 
                            placeholder="Ej. Batería defectuosa, sabor quemado"
                            value={motivo}
                            onChange={e => setMotivo(e.target.value)}
                            className="bg-zinc-800 border border-zinc-700 text-white p-3 rounded-xl placeholder:text-zinc-500 focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 focus:outline-none transition-all text-sm"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 border-t border-zinc-850 pt-6">
                    {/* Acción */}
                    <div className="space-y-4">
                        <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">Acción a tomar</label>
                        <div className="flex gap-4">
                            <label className={`flex-1 flex items-center justify-center gap-2 p-4 rounded-xl border cursor-pointer transition-all ${tipo === 'devolucion' ? 'bg-blue-500/10 border-blue-500 text-blue-400 font-bold' : 'bg-zinc-800/40 border-zinc-700 text-zinc-450 hover:bg-zinc-800'}`}>
                                <input type="radio" name="tipo" value="devolucion" checked={tipo === 'devolucion'} onChange={() => setTipo('devolucion')} className="hidden" />
                                <span>💵</span> Reembolso de Dinero
                            </label>
                            <label className={`flex-1 flex items-center justify-center gap-2 p-4 rounded-xl border cursor-pointer transition-all ${tipo === 'cambio' ? 'bg-amber-500/10 border-amber-500 text-amber-400 font-bold' : 'bg-zinc-800/40 border-zinc-700 text-zinc-455 hover:bg-zinc-800'}`}>
                                <input type="radio" name="tipo" value="cambio" checked={tipo === 'cambio'} onChange={() => setTipo('cambio')} className="hidden" />
                                <span>🔄</span> Cambio de Producto
                            </label>
                        </div>

                        {/* Opciones para Reembolso */}
                        {tipo === 'devolucion' && (
                            <div className="p-4 bg-zinc-950/60 rounded-xl border border-zinc-850 space-y-3">
                                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">
                                    Método de Pago para la Devolución del Dinero
                                </label>
                                <div className="flex gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setMetodoPagoReembolso('efectivo')}
                                        className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-bold transition-all border cursor-pointer ${
                                            metodoPagoReembolso === 'efectivo'
                                                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                                                : 'bg-zinc-850 text-zinc-400 border-zinc-750 hover:bg-zinc-800'
                                        }`}
                                    >
                                        💵 Efectivo
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setMetodoPagoReembolso('nequi')}
                                        className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-bold transition-all border cursor-pointer ${
                                            metodoPagoReembolso === 'nequi'
                                                ? 'bg-purple-500/20 text-purple-400 border-purple-500/40'
                                                : 'bg-zinc-850 text-zinc-400 border-zinc-750 hover:bg-zinc-800'
                                        }`}
                                    >
                                        📱 Nequi
                                    </button>
                                </div>
                                <p className="text-[11px] text-zinc-500">
                                    El valor será descontado automáticamente del bolsillo del producto original en {metodoPagoReembolso.toUpperCase()}.
                                </p>
                            </div>
                        )}

                        {/* Opciones Adicionales para Cambio */}
                        {tipo === 'cambio' && (
                            <div className="p-4 bg-zinc-950/60 rounded-xl border border-zinc-850 space-y-4">
                                <div className="flex flex-col gap-2">
                                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Nuevo Producto (Reemplazo)</label>
                                    <button
                                        type="button"
                                        onClick={() => setIsNuevoProductoModalOpen(true)}
                                        className="bg-zinc-850 border border-zinc-700 text-white p-3 rounded-xl focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 focus:outline-none text-left truncate flex justify-between items-center hover:bg-zinc-750 transition-all cursor-pointer text-sm"
                                    >
                                        <span className="truncate">
                                            {varianteReemplazo
                                                ? `${varianteReemplazo.nombre} (${varianteReemplazo.sabor}) - Disp: ${varianteReemplazo.stock}`
                                                : "Seleccionar del inventario..."}
                                        </span>
                                        <span className="text-zinc-500 text-xs ml-2">▼</span>
                                    </button>
                                </div>
                                <div className="flex flex-col gap-2">
                                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Precio de Venta del Producto Nuevo</label>
                                    <input 
                                        type="number"
                                        placeholder="Ej. 35000"
                                        value={precioNuevo}
                                        onChange={e => handleNumChange(e.target.value, setPrecioNuevo)}
                                        className="bg-zinc-850 border border-zinc-700 text-white p-3 rounded-xl placeholder:text-zinc-500 focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 focus:outline-none transition-all text-sm"
                                    />
                                </div>

                                {/* Selección de método de pago si hay excedente o devolución */}
                                {calculoCambio?.badge === 'EXCEDENTE' && (
                                    <div className="space-y-2 pt-2 border-t border-zinc-850">
                                        <label className="text-[10px] font-bold text-amber-400 uppercase tracking-widest block">
                                            Método de Pago para el Excedente
                                        </label>
                                        <div className="flex gap-3">
                                            <button
                                                type="button"
                                                onClick={() => setMetodoPagoExcedente('efectivo')}
                                                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all border cursor-pointer ${
                                                    metodoPagoExcedente === 'efectivo'
                                                        ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                                                        : 'bg-zinc-850 text-zinc-400 border-zinc-750'
                                                }`}
                                            >
                                                💵 Efectivo
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setMetodoPagoExcedente('nequi')}
                                                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all border cursor-pointer ${
                                                    metodoPagoExcedente === 'nequi'
                                                        ? 'bg-purple-500/20 text-purple-400 border-purple-500/40'
                                                        : 'bg-zinc-850 text-zinc-400 border-zinc-750'
                                                }`}
                                            >
                                                📱 Nequi
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {calculoCambio?.badge === 'REEMBOLSO' && (
                                    <div className="space-y-2 pt-2 border-t border-zinc-850">
                                        <label className="text-[10px] font-bold text-blue-400 uppercase tracking-widest block">
                                            Método de Pago para la Devolución de la Diferencia
                                        </label>
                                        <div className="flex gap-3">
                                            <button
                                                type="button"
                                                onClick={() => setMetodoPagoReembolso('efectivo')}
                                                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all border cursor-pointer ${
                                                    metodoPagoReembolso === 'efectivo'
                                                        ? 'bg-blue-500/20 text-blue-400 border-blue-500/40'
                                                        : 'bg-zinc-850 text-zinc-400 border-zinc-750'
                                                }`}
                                            >
                                                💵 Efectivo
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setMetodoPagoReembolso('nequi')}
                                                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all border cursor-pointer ${
                                                    metodoPagoReembolso === 'nequi'
                                                        ? 'bg-purple-500/20 text-purple-400 border-purple-500/40'
                                                        : 'bg-zinc-850 text-zinc-400 border-zinc-750'
                                                }`}
                                            >
                                                📱 Nequi
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Resumen / Cálculo */}
                    <div className="flex flex-col justify-between">
                        <div className="bg-zinc-950 border border-zinc-850 p-6 rounded-2xl h-full flex flex-col justify-center items-center text-center">
                            {!detalleSeleccionado ? (
                                <p className="text-zinc-500 font-medium">Selecciona una venta y un producto para ver el cálculo.</p>
                            ) : tipo === "devolucion" ? (
                                <>
                                    <span className="bg-blue-500/20 text-blue-400 text-xs px-3 py-1 rounded-full font-bold uppercase mb-3 border border-blue-500/10">Reembolso</span>
                                    <p className="text-zinc-400 mb-2">{preCalculo?.mensaje}</p>
                                    <p className="text-4xl font-black text-white">${formatCurrency(preCalculo?.valor || 0)}</p>
                                </>
                            ) : tipo === "cambio" ? (
                                <>
                                    {!precioNuevo || !nuevaVarianteId ? (
                                        <p className="text-zinc-500 font-medium">Selecciona el producto de reemplazo y su precio para calcular la diferencia.</p>
                                    ) : (
                                        <>
                                            <span className={`text-[10px] px-3 py-1 rounded-full font-bold uppercase mb-3 border ${
                                                calculoCambio?.badge === 'EXCEDENTE' ? 'bg-amber-500/20 text-amber-400 border-amber-500/20' :
                                                calculoCambio?.badge === 'REEMBOLSO' ? 'bg-blue-500/20 text-blue-400 border-blue-500/20' : 'bg-emerald-500/20 text-emerald-450 border-emerald-500/20'
                                            }`}>{calculoCambio?.badge}</span>
                                            <p className="text-zinc-400 mb-2">{calculoCambio?.mensaje}</p>
                                            <p className={`text-4xl font-black ${calculoCambio?.color}`}>
                                                ${formatCurrency(calculoCambio?.valor || 0)}
                                            </p>
                                        </>
                                    )}
                                </>
                            ) : null}

                            <button 
                                onClick={guardarGarantia}
                                className="mt-6 w-full py-3.5 rounded-xl font-bold bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white transition-all shadow-lg hover:shadow-orange-500/10 active:scale-98 cursor-pointer"
                            >
                                Registrar Garantía
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Historial */}
            <div className="bg-zinc-900/40 backdrop-blur-md border border-zinc-850 rounded-2xl p-6 shadow-xl">
                <h3 className="text-lg font-bold text-white mb-6">Historial de Garantías</h3>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left border-collapse">
                        <thead className="bg-zinc-800/40 text-xs font-bold text-zinc-400 uppercase tracking-wider">
                            <tr>
                                <th className="px-4 py-4">ID</th>
                                <th className="px-4 py-4">Fecha</th>
                                <th className="px-4 py-4">Producto Original</th>
                                <th className="px-4 py-4">Motivo / Falla</th>
                                <th className="px-4 py-4">Resolución</th>
                                <th className="px-4 py-4">Estado</th>
                                <th className="px-4 py-4 text-right">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-850/60 text-zinc-300">
                            {garantias.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-12 text-center text-zinc-550">
                                        No hay garantías registradas en el sistema.
                                    </td>
                                </tr>
                            ) : (
                                garantias.map(g => (
                                    <tr key={g.id} className="hover:bg-zinc-800/15 transition-colors">
                                        <td className="px-4 py-4 font-mono text-xs text-zinc-500">#{g.id}</td>
                                        <td className="px-4 py-4 text-zinc-450 font-mono text-xs">{formatDate(g.fecha).split(',')[0]}</td>
                                        <td className="px-4 py-4">
                                            <p className="font-semibold text-white">{g.producto_nombre}</p>
                                            <p className="text-xs text-zinc-400">{g.sabor} (x{g.cantidad})</p>
                                            <p className="text-[10px] text-zinc-500 font-bold uppercase mt-1">Venta #{g.venta_id}</p>
                                        </td>
                                        <td className="px-4 py-4 text-zinc-300 italic max-w-[200px] truncate" title={g.motivo}>
                                            {g.motivo}
                                        </td>
                                        <td className="px-4 py-4">
                                            {g.tipo === 'devolucion' ? (
                                                <div className="space-y-1">
                                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20 uppercase tracking-wide">
                                                        Reembolso
                                                    </span>
                                                    <p className="font-bold text-white">${formatCurrency(g.monto_reembolso)}</p>
                                                </div>
                                            ) : (
                                                <div className="space-y-1.5">
                                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 uppercase tracking-wide">
                                                        Cambio
                                                    </span>
                                                    <p className="text-zinc-300 text-xs">Por: {g.nuevo_producto_nombre}</p>
                                                    <p className="text-zinc-455 text-[10px] font-mono">({g.nuevo_sabor})</p>
                                                    {g.excedente > 0 && <p className="text-xs text-amber-400 font-semibold">+${formatCurrency(g.excedente)} excedente</p>}
                                                    {g.diferencia_reembolso > 0 && <p className="text-xs text-blue-400 font-semibold">-${formatCurrency(g.diferencia_reembolso)} devuelto</p>}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-4">
                                            <select 
                                                value={g.estado}
                                                onChange={e => cambiarEstado(g.id, e.target.value as "pendiente" | "completada")}
                                                className={`text-xs font-bold uppercase rounded-lg px-2.5 py-1.5 outline-none border cursor-pointer ${
                                                    g.estado === 'completada' 
                                                        ? 'bg-emerald-500/10 text-emerald-450 border-emerald-500/25' 
                                                        : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                                                }`}
                                            >
                                                <option value="pendiente">Pendiente</option>
                                                <option value="completada">Completada</option>
                                            </select>
                                        </td>
                                        <td className="px-4 py-4 text-right">
                                            <button 
                                                onClick={() => eliminarGarantia(g.id)} 
                                                className="text-zinc-500 hover:text-red-400 transition-colors p-2 cursor-pointer text-lg" 
                                                title="Eliminar registro"
                                            >
                                                🗑
                                            </button>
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
