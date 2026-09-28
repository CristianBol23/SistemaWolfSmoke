import { useEffect, useState } from "react";
import { RecepcionesService } from "../services/recepciones.service";
import { ComprasService } from "../services/compras.service";
import { VariantesService } from "../services/variantes.service";
import type { Variante } from "../types/variante";
import type { CompraCompleta } from "../types/compraCompleta";
import type { ProductoRecepcion, RecepcionPayload } from "../types/recepcion";
import Modal from "../components/Modal";
import { formatCurrency, formatDate, handleNumChange } from "../utils/formatters";
import { toast } from "../utils/toast";

interface ProductoRecepcionDisplay extends ProductoRecepcion {
    productoNombre: string;
    sabor: string;
}

export default function Recepciones() {
    const [compras, setCompras] = useState<CompraCompleta[]>([]);
    const [compraId, setCompraId] = useState<number>(0);
    const [costoUnitario, setCostoUnitario] = useState<number | "">("");
    const [productos, setProductos] = useState<ProductoRecepcionDisplay[]>([]);
    const [varianteId, setVarianteId] = useState<number>(0);
    const [cantidad, setCantidad] = useState<number | "">("");

    // Estado del producto seleccionado de la compra
    const [selectedProductId, setSelectedProductId] = useState<number | null>(null);

    // Estado de variantes/sabores para el producto seleccionado
    const [flavorList, setFlavorList] = useState<Variante[]>([]);

    // Estado del modal de gestión de sabores
    const [isFlavorModalOpen, setIsFlavorModalOpen] = useState(false);
    const [flavorForm, setFlavorForm] = useState({ sabor: "" });
    const [editingFlavorId, setEditingFlavorId] = useState<number | null>(null);

    const fetchFlavors = async (productoId: number) => {
        try {
            const data = await VariantesService.getByProducto(productoId);
            setFlavorList(data);
            if (data.length > 0) {
                setVarianteId(data[0].id);
            } else {
                setVarianteId(0);
            }
        } catch (e) {
            console.error(e);
            toast.error("Error cargando sabores");
        }
    };

    const fetchComprasPendientes = async () => {
        try {
            const data = await ComprasService.getPendientes();
            setCompras(data);
            if (data.length > 0 && compraId === 0) {
                const primeraCompra = data[0];
                setCompraId(primeraCompra.id);
                if (primeraCompra.productos && primeraCompra.productos.length > 0) {
                    setSelectedProductId(primeraCompra.productos[0].producto_id);
                    await fetchFlavors(primeraCompra.productos[0].producto_id);
                }
            }
        } catch (error) {
            console.error(error);
            toast.error("Error al obtener compras pendientes");
        }
    };

    useEffect(() => {
        fetchComprasPendientes();
    }, []);

    const compraSeleccionada = compras.find((c) => c.id === compraId);

    const nombreProductoSeleccionado =
        compraSeleccionada?.productos.find((p) => p.producto_id === selectedProductId)?.nombre ?? "";

    const seleccionarCompra = async (id: number) => {
        setCompraId(id);
        setProductos([]); // limpiar lista de recepción
        const compra = compras.find((c) => c.id === id);
        if (compra && compra.productos && compra.productos.length > 0) {
            const primerProductoId = compra.productos[0].producto_id;
            setSelectedProductId(primerProductoId);
            await fetchFlavors(primerProductoId);
        } else {
            setSelectedProductId(null);
            setFlavorList([]);
            setVarianteId(0);
        }
    };

    const seleccionarProducto = async (productoId: number) => {
        setSelectedProductId(productoId);
        await fetchFlavors(productoId);
    };

    const agregarProducto = () => {
        if (!compraId) {
            toast.warning("Selecciona una compra");
            return;
        }
        if (!selectedProductId) {
            toast.warning("Selecciona un producto de la compra");
            return;
        }
        if (!varianteId) {
            toast.warning("Selecciona un sabor");
            return;
        }
        const qty = Number(cantidad);
        if (!cantidad || qty < 1) {
            toast.warning("Ingresa una cantidad válida");
            return;
        }

        const varianteActual = flavorList.find((v) => v.id === varianteId);
        if (!varianteActual) {
            toast.error("No se encontró la variante seleccionada");
            return;
        }

        if (varianteActual.producto_id !== selectedProductId) {
            toast.error("El sabor seleccionado no corresponde al producto");
            return;
        }

        const existe = productos.find((p) => p.variante_id === varianteId);
        if (existe) {
            setProductos(
                productos.map((p) => {
                    if (p.variante_id === varianteId) {
                        return { ...p, cantidad: p.cantidad + qty };
                    }
                    return p;
                })
            );
        } else {
            setProductos([
                ...productos,
                {
                    variante_id: varianteId,
                    cantidad: qty,
                    productoNombre: varianteActual.nombre,
                    sabor: varianteActual.sabor,
                },
            ]);
        }

        setCantidad("");
        toast.success("Producto agregado a la lista de recepción");
    };

    const eliminarProducto = (variante_id: number) => {
        setProductos(productos.filter((p) => p.variante_id !== variante_id));
    };

    const guardarRecepcion = async () => {
        if (productos.length === 0) {
            toast.warning("Agrega al menos un producto a la recepción");
            return;
        }

        const costo = Number(costoUnitario);
        if (!costoUnitario || costo < 0) {
            toast.warning("Ingresa un costo unitario de adquisición válido");
            return;
        }

        try {
            const payload: RecepcionPayload = {
                compra_id: compraId,
                costo_unitario: costo,
                productos: productos.map((p) => ({
                    variante_id: p.variante_id,
                    cantidad: p.cantidad,
                })),
            };

            await RecepcionesService.create(payload);
            toast.success("Recepción registrada exitosamente en inventario");

            setProductos([]);
            setCantidad("");
            setCostoUnitario("");
            setSelectedProductId(null);
            setFlavorList([]);
            setVarianteId(0);
            setCompraId(0);

            await fetchComprasPendientes();
        } catch (error: any) {
            console.error(error);
            toast.error(error.response?.data?.error || "Error registrando la recepción");
        }
    };

    const guardarSabor = async () => {
        if (!selectedProductId) return;
        if (!flavorForm.sabor.trim()) {
            toast.warning("Ingresa un nombre de sabor");
            return;
        }

        try {
            if (editingFlavorId) {
                await VariantesService.update(editingFlavorId, { sabor: flavorForm.sabor.trim() });
                toast.success("Sabor actualizado");
            } else {
                await VariantesService.create({
                    producto_id: selectedProductId,
                    sabor: flavorForm.sabor.trim(),
                });
                toast.success("Sabor creado");
            }
            setFlavorForm({ sabor: "" });
            setEditingFlavorId(null);
            await fetchFlavors(selectedProductId);
        } catch (e) {
            console.error(e);
            toast.error("Error guardando sabor");
        }
    };

    const eliminarSabor = async (id: number) => {
        if (!selectedProductId) return;
        try {
            await VariantesService.delete(id);
            toast.success("Sabor eliminado");
            await fetchFlavors(selectedProductId);
        } catch (e) {
            console.error(e);
            toast.error("Error eliminando sabor");
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-extrabold text-white tracking-tight">Recepciones</h1>
                <p className="text-zinc-400 mt-1">Registrar llegada de mercancía y actualización de stock.</p>
            </div>

            {/* Modal Gestión de Sabores */}
            <Modal
                isOpen={isFlavorModalOpen}
                onClose={() => {
                    setIsFlavorModalOpen(false);
                    setFlavorForm({ sabor: "" });
                    setEditingFlavorId(null);
                }}
                title={`Sabores — ${nombreProductoSeleccionado}`}
            >
                <div className="space-y-5">
                    {/* Formulario de añadir / editar */}
                    <div className="bg-zinc-950/80 p-4 rounded-xl border border-zinc-850 space-y-3">
                        <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                            {editingFlavorId ? "Editar sabor" : "Añadir nuevo sabor"}
                        </h3>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                placeholder="Nombre del sabor"
                                value={flavorForm.sabor}
                                onChange={(e) => setFlavorForm({ sabor: e.target.value })}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") guardarSabor();
                                }}
                                className="flex-1 bg-zinc-850 p-2.5 rounded-lg text-white text-sm outline-none border border-zinc-700 focus:border-zinc-550 transition-all"
                            />
                            <button
                                onClick={guardarSabor}
                                className="bg-white text-black px-4 py-2 rounded-lg font-bold text-sm hover:bg-zinc-200 transition-all cursor-pointer"
                            >
                                {editingFlavorId ? "Guardar" : "Añadir"}
                            </button>
                            {editingFlavorId && (
                                <button
                                    onClick={() => {
                                        setEditingFlavorId(null);
                                        setFlavorForm({ sabor: "" });
                                    }}
                                    className="bg-zinc-800 text-white px-4 py-2 rounded-lg font-semibold text-sm hover:bg-zinc-750 transition-all cursor-pointer"
                                >
                                    Cancelar
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Lista de sabores existentes */}
                    <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                        {flavorList.length === 0 ? (
                            <p className="text-zinc-500 text-sm text-center py-4">
                                No hay sabores registrados para este producto.
                            </p>
                        ) : (
                            flavorList.map((v) => (
                                <div
                                    key={v.id}
                                    className="flex justify-between items-center p-3 rounded-xl bg-zinc-900 border border-zinc-850 group hover:border-zinc-750 transition-all"
                                >
                                    <div>
                                        <p className="font-semibold text-sm text-white">{v.sabor}</p>
                                        <p className="text-zinc-500 text-xs mt-0.5">Stock disponible: {v.stock}</p>
                                    </div>
                                    <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button
                                            onClick={() => {
                                                setEditingFlavorId(v.id);
                                                setFlavorForm({ sabor: v.sabor });
                                            }}
                                            className="text-indigo-400 hover:text-indigo-300 hover:bg-indigo-400/10 p-1.5 rounded-lg transition-colors cursor-pointer"
                                            title="Editar"
                                        >
                                            ✎
                                        </button>
                                        <button
                                            onClick={() => eliminarSabor(v.id)}
                                            className="text-rose-455 hover:text-rose-400 hover:bg-rose-400/10 p-1.5 rounded-lg transition-colors cursor-pointer"
                                            title="Eliminar"
                                        >
                                            🗑
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </Modal>

            {/* Selector de Compra */}
            <div className="bg-zinc-900/40 backdrop-blur-md border border-zinc-850 rounded-2xl p-6 shadow-xl space-y-4">
                <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                        Compra Pendiente de Recepción
                    </label>
                    <select
                        value={compraId}
                        onChange={(e) => seleccionarCompra(Number(e.target.value))}
                        className="bg-zinc-800 border border-zinc-700 text-white p-3 rounded-xl focus:ring-2 focus:ring-zinc-650 focus:outline-none transition-all cursor-pointer text-sm"
                    >
                        {compras.length === 0 && <option value={0}>No hay compras pendientes</option>}
                        {compras.map((item) => (
                            <option key={item.id} value={item.id}>
                                Compra #{item.id} — {item.proveedor} — {formatDate(item.fecha).split(',')[0]} — ${formatCurrency(item.total)}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Detalle de la compra seleccionada */}
                {compraSeleccionada && (
                    <div className="bg-zinc-950/45 p-4 rounded-xl border border-zinc-850 space-y-3">
                        <div className="flex justify-between items-center border-b border-zinc-850 pb-3">
                            <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                                Detalle de la Compra #{compraSeleccionada.id}
                            </h3>
                            <div className="flex items-center gap-3 text-xs">
                                <span className="text-zinc-400 font-medium">
                                    Progreso: {compraSeleccionada.unidades_recibidas} / {compraSeleccionada.unidades_compradas} uds.
                                </span>
                                <div className="w-24 h-2 bg-zinc-850 rounded-full overflow-hidden border border-zinc-800">
                                    <div
                                        className="h-full bg-gradient-to-r from-emerald-500 to-green-600 rounded-full transition-all"
                                        style={{
                                            width: `${Math.min(
                                                100,
                                                (compraSeleccionada.unidades_recibidas /
                                                    compraSeleccionada.unidades_compradas) *
                                                    100
                                            )}%`,
                                        }}
                                    ></div>
                                </div>
                            </div>
                        </div>

                        <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
                            Selecciona un producto para habilitar sabores:
                        </p>
                        <div className="space-y-2">
                            {compraSeleccionada.productos.map((prod, idx) => {
                                const prodRecibidas = prod.unidades_recibidas ?? 0;
                                const prodCompradas = prod.unidades_compradas ?? (prod.cajas * prod.unidades_por_caja);
                                const pct = prodCompradas > 0 ? Math.min(100, Math.round((prodRecibidas / prodCompradas) * 100)) : 0;
                                return (
                                    <div
                                        key={idx}
                                        className={`flex flex-col md:flex-row justify-between md:items-center text-sm p-3 rounded-xl cursor-pointer transition-all border gap-2 ${
                                            selectedProductId === prod.producto_id
                                                ? "bg-zinc-850 border-zinc-650 text-white shadow-md"
                                                : "bg-zinc-900/50 border-zinc-850 hover:border-zinc-750"
                                        }`}
                                        onClick={() => seleccionarProducto(prod.producto_id)}
                                    >
                                        <div className="flex items-center gap-2">
                                            {selectedProductId === prod.producto_id && (
                                                <span className="text-emerald-450 text-xs">▶</span>
                                            )}
                                            <div>
                                                <span className="text-white font-semibold">{prod.nombre}</span>
                                                <span className="text-zinc-500 font-mono text-xs ml-1.5">({prod.referencia})</span>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3 text-xs">
                                            <div className="text-right">
                                                <span className="text-zinc-400">Ingresadas: </span>
                                                <span className="text-emerald-400 font-bold">{prodRecibidas}</span>
                                                <span className="text-zinc-500"> / {prodCompradas} uds</span>
                                            </div>
                                            <div className="w-16 h-1.5 bg-zinc-800 rounded-full overflow-hidden border border-zinc-750">
                                                <div
                                                    className="h-full bg-emerald-500 rounded-full transition-all"
                                                    style={{ width: `${pct}%` }}
                                                ></div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        <div className="pt-3 border-t border-zinc-850 flex justify-between text-xs text-zinc-400">
                            <span>
                                Proveedor: <span className="text-white font-semibold">{compraSeleccionada.proveedor}</span>
                            </span>
                            <span>
                                Valor de Compra: <span className="text-emerald-400 font-bold">${formatCurrency(compraSeleccionada.total)}</span>
                            </span>
                        </div>
                    </div>
                )}
            </div>

            {/* Formulario de Adición de Sabor/Cantidad */}
            <div className="bg-zinc-900/40 backdrop-blur-md border border-zinc-850 rounded-2xl p-6 shadow-xl space-y-4">
                {nombreProductoSeleccionado && (
                    <div className="flex items-center gap-2 text-sm">
                        <span className="text-zinc-455 font-medium">Producto seleccionado:</span>
                        <span className="bg-zinc-800 text-white px-3 py-1 rounded-lg font-bold text-xs uppercase tracking-wide border border-zinc-700">
                            {nombreProductoSeleccionado}
                        </span>
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                    {/* Sabor recibido */}
                    <div className="flex flex-col gap-2">
                        <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Sabor Recibido</label>
                        <div className="flex items-center gap-2">
                            <select
                                value={varianteId}
                                onChange={(e) => setVarianteId(Number(e.target.value))}
                                className="bg-zinc-800 border border-zinc-700 text-white p-3 rounded-xl focus:ring-2 focus:ring-zinc-650 focus:outline-none transition-all flex-1 text-sm cursor-pointer"
                            >
                                {flavorList.length === 0 && (
                                    <option value={0}>Sin sabores</option>
                                )}
                                {flavorList.map((v) => (
                                    <option key={v.id} value={v.id}>
                                        {v.sabor}
                                    </option>
                                ))}
                            </select>
                            <button
                                onClick={() => {
                                    if (!selectedProductId) {
                                        toast.warning("Selecciona primero un producto de la compra");
                                        return;
                                    }
                                    setIsFlavorModalOpen(true);
                                }}
                                className="bg-zinc-800 border border-zinc-700 hover:bg-zinc-750 text-white w-12 h-[46px] rounded-xl flex items-center justify-center font-bold transition-all cursor-pointer text-xl"
                                title="Gestionar sabores"
                            >
                                +
                            </button>
                        </div>
                    </div>

                    {/* Cantidad */}
                    <div className="flex flex-col gap-2">
                        <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Cantidad Recibida</label>
                        <input
                            type="number"
                            placeholder="Ej. 20"
                            value={cantidad}
                            onChange={(e) => handleNumChange(e.target.value, setCantidad)}
                            min={1}
                            className="bg-zinc-800 border border-zinc-700 text-white p-3 rounded-xl placeholder:text-zinc-550 focus:ring-2 focus:ring-zinc-650 focus:outline-none transition-all"
                        />
                    </div>

                    {/* Botón Agregar */}
                    <button
                        onClick={agregarProducto}
                        className="w-full bg-gradient-to-r from-zinc-200 to-white hover:from-white hover:to-zinc-100 text-black p-3.5 rounded-xl font-bold transition-all shadow-md active:scale-98 cursor-pointer h-[46px]"
                    >
                        Agregar a Recepción
                    </button>
                </div>
            </div>

            {/* Listado de Recepción en Curso */}
            <div className="bg-zinc-900/40 backdrop-blur-md border border-zinc-850 rounded-2xl p-6 shadow-xl space-y-4">
                <h2 className="text-lg font-bold text-white border-b border-zinc-850 pb-4">Productos en esta Recepción</h2>

                <div className="space-y-3">
                    {productos.length === 0 ? (
                        <div className="text-zinc-550 text-center py-8">
                            Aún no has agregado sabores a esta recepción.
                        </div>
                    ) : (
                        productos.map((item) => (
                            <div
                                key={item.variante_id}
                                className="flex justify-between items-center bg-zinc-950/45 border border-zinc-850 p-4 rounded-xl hover:border-zinc-750 transition-all"
                            >
                                <div>
                                    <p className="font-semibold text-white">
                                        {item.productoNombre}
                                    </p>
                                    <p className="text-zinc-400 text-xs mt-0.5">
                                        Sabor: <span className="text-white font-medium">{item.sabor}</span>
                                    </p>
                                    <p className="text-zinc-500 text-xs">
                                        Cantidad a sumar stock: <span className="text-white font-bold">{item.cantidad}</span> unidades
                                    </p>
                                </div>
                                <button
                                    onClick={() => eliminarProducto(item.variante_id)}
                                    className="bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 w-8 h-8 rounded-lg flex items-center justify-center font-bold transition-colors cursor-pointer"
                                    title="Eliminar de la lista"
                                >
                                    ✕
                                </button>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Footer de Confirmación */}
            <div className="bg-zinc-900/40 backdrop-blur-md border border-zinc-850 rounded-2xl p-6 shadow-xl">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
                    <div className="flex flex-col gap-2">
                        <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                            Costo Unitario de Adquisición
                        </label>
                        <input
                            type="number"
                            placeholder="Ej. 15000"
                            value={costoUnitario}
                            onChange={(e) => handleNumChange(e.target.value, setCostoUnitario)}
                            min={0}
                            className="bg-zinc-800 border border-zinc-700 text-white p-3 rounded-xl placeholder:text-zinc-550 focus:ring-2 focus:ring-zinc-650 focus:outline-none transition-all"
                        />
                        <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                            💡 <span className="text-zinc-300 font-medium">¿Para qué sirve?</span> Este es el costo base de adquisición por unidad. Se utiliza para calcular la <strong className="text-emerald-400">ganancia neta</strong> de cada venta.
                        </p>
                    </div>

                    <button
                        onClick={guardarRecepcion}
                        className="w-full bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 text-white p-3.5 rounded-xl font-bold transition-all shadow-lg hover:shadow-emerald-550/15 active:scale-98 cursor-pointer h-[46px]"
                    >
                        Confirmar y Cargar Inventario
                    </button>
                </div>
            </div>
        </div>
    );
}