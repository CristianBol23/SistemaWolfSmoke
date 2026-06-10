import api from "../services/api";
import { useState, useEffect, useMemo } from "react";
import { VentasService } from "../services/ventas.service";
import { handleNumChange, formatDate } from "../utils/formatters";
import type { Variante } from "../types/variante";
import type { ProductoVenta, VentaPayload, VentaCompleta } from "../types/venta";
import { toast } from "../utils/toast";

export default function Ventas() {
  const [variantes, setVariantes] = useState<Variante[]>([]);
  const [ventas, setVentas] = useState<VentaCompleta[]>([]);
  
  // Form State
  const [varianteId, setVarianteId] = useState<number>(0);
  const [cantidad, setCantidad] = useState<number | "">("");
  const [precio, setPrecio] = useState<number | "">("");
  const [metodoPago, setMetodoPago] = useState<string>("efectivo");
  const [domicilio, setDomicilio] = useState<number | "">("");
  const [productos, setProductos] = useState<ProductoVenta[]>([]);
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedProductName, setSelectedProductName] = useState<string | null>(null);
  const [modalSearch, setModalSearch] = useState("");

  // Edit State
  const [editingVentaId, setEditingVentaId] = useState<number | null>(null);

  // Helper para cargar variantes
  const fetchVariantes = async () => {
    try {
      const response = await api.get("/variantes");
      setVariantes(response.data);
      if (response.data.length > 0 && !varianteId) {
        setVarianteId(response.data[0].id);
      }
    } catch (error) {
      console.error(error);
      toast.error("Error al cargar variantes");
    }
  };

  // Helper para cargar ventas
  const fetchVentas = async () => {
    try {
      const data = await VentasService.getAll();
      setVentas(data);
    } catch (error) {
      console.error(error);
      toast.error("Error al cargar historial de ventas");
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      await fetchVariantes();
      await fetchVentas();
    }

    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);



  // Variante actualmente seleccionada para el formulario
  const varianteActual = variantes.find((v) => v.id === varianteId);

  // Total de la venta en curso
  const total = useMemo(() => {
    const subtotal = productos.reduce((acc, item) => {
      return acc + item.cantidad * item.precio_unitario;
    }, 0);
    const dom = domicilio === "" ? 0 : Number(domicilio);
    return subtotal + dom;
  }, [productos, domicilio]);

  // Agregar producto temporalmente
  const agregarProducto = () => {
    if (!varianteActual) {
      toast.warning("Selecciona un producto");
      return;
    }

    const qty = cantidad === "" ? 1 : Number(cantidad);
    const prc = precio === "" ? 35000 : Number(precio);

    if (qty < 1) {
      toast.warning("Ingresa una cantidad válida (mínimo 1)");
      return;
    }

    if (prc < 0) {
      toast.warning("Ingresa un precio de venta válido");
      return;
    }

    if (qty > varianteActual.stock) {
      toast.error(`Stock insuficiente. Disponible: ${varianteActual.stock}`);
      return;
    }

    const existe = productos.find((p) => p.variante_id === varianteId);

    if (existe) {
      const nuevaCantidad = existe.cantidad + qty;
      if (nuevaCantidad > varianteActual.stock) {
        toast.error(`Stock insuficiente acumulado. Disponible: ${varianteActual.stock}`);
        return;
      }

      setProductos(
        productos.map((p) =>
          p.variante_id === varianteId
            ? { ...p, cantidad: nuevaCantidad }
            : p
        )
      );
    } else {
      setProductos([
        ...productos,
        {
          variante_id: varianteId,
          cantidad: qty,
          precio_unitario: prc,
        },
      ]);
    }

    setCantidad(""); // Reset a placeholder
    toast.success("Producto agregado a la venta");
  };

  // Eliminar producto temporal
  const eliminarProducto = (id: number) => {
    setProductos(productos.filter((p) => p.variante_id !== id));
  };

  // Guardar o Actualizar venta
  const guardarVenta = async () => {
    if (productos.length === 0) {
      toast.warning("Agrega al menos un producto a la venta");
      return;
    }

    try {
      const dom = domicilio === "" ? 0 : Number(domicilio);
      const payload: VentaPayload = {
        metodo_pago: metodoPago,
        ganancia_domicilio: dom,
        productos,
      };

      if (editingVentaId) {
        await VentasService.update(editingVentaId, payload);
        toast.success("Venta actualizada con éxito");
      } else {
        await VentasService.create(payload);
        toast.success("Venta registrada con éxito");
      }

      // Reset Form State
      setProductos([]);
      setDomicilio("");
      setCantidad("");
      setPrecio("");
      setMetodoPago("efectivo");
      setEditingVentaId(null);

      // Recargar datos
      await fetchVariantes();
      await fetchVentas();
    } catch (error: any) {
      console.error(error);
      const errMsg = error.response?.data?.error || "Error al procesar la venta";
      toast.error(errMsg);
    }
  };

  // Activar modo edición
  const activarEdicion = (sale: VentaCompleta) => {
    setEditingVentaId(sale.id);
    setMetodoPago(sale.metodo_pago);
    setDomicilio(sale.ganancia_domicilio);
    setProductos(
      sale.productos.map((p) => ({
        variante_id: p.variante_id,
        cantidad: p.cantidad,
        precio_unitario: p.precio_unitario,
      }))
    );
    if (sale.productos.length > 0) {
      setVarianteId(sale.productos[0].variante_id);
      setPrecio(sale.productos[0].precio_unitario);
    }
    toast.info(`Editando Venta #${sale.id}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Eliminar venta
  const eliminarVenta = async (id: number) => {
    if (!window.confirm("¿Estás seguro de eliminar esta venta? El stock asociado será devuelto al inventario.")) {
      return;
    }

    try {
      await VentasService.delete(id);
      toast.success("Venta eliminada e inventario restaurado");
      if (editingVentaId === id) {
        setEditingVentaId(null);
        setProductos([]);
        setDomicilio("");
      }
      await fetchVariantes();
      await fetchVentas();
    } catch (error) {
      console.error(error);
      toast.error("Error al eliminar la venta");
    }
  };

  // Cancelar edición
  const cancelarEdicion = () => {
    setEditingVentaId(null);
    setProductos([]);
    setDomicilio("");
    setCantidad("");
    setPrecio("");
    toast.info("Edición cancelada");
  };



  // Lógica del Modal
  const uniqueProducts = useMemo(() => {
    const prods = new Set<string>();
    variantes.forEach((v) => prods.add(v.nombre));
    return Array.from(prods).filter(p => p.toLowerCase().includes(modalSearch.toLowerCase()));
  }, [variantes, modalSearch]);

  const variantsOfSelectedProduct = useMemo(() => {
    if (!selectedProductName) return [];
    return variantes.filter((v) => v.nombre === selectedProductName);
  }, [variantes, selectedProductName]);

  const openModal = () => {
    setIsModalOpen(true);
    setSelectedProductName(null);
    setModalSearch("");
  };

  const handleSelectProduct = (name: string) => {
    setSelectedProductName(name);
  };

  const handleSelectVariant = (id: number) => {
    setVarianteId(id);
    setIsModalOpen(false);
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">
            {editingVentaId ? `Editar Venta #${editingVentaId}` : "Ventas"}
          </h1>
          <p className="text-zinc-400 mt-1">
            {editingVentaId ? "Modifica los datos de la venta registrada" : "Registrar salida de productos"}
          </p>
        </div>
        {editingVentaId && (
          <span className="bg-blue-500/10 text-blue-400 text-xs px-3 py-1.5 rounded-xl font-bold uppercase border border-blue-500/20">
            Modo Edición Activo
          </span>
        )}
      </div>

      {/* Form */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 mb-6">
        <div className="mb-6">
          <label className="block mb-3 text-sm font-semibold text-zinc-400 uppercase tracking-wider">
            Producto Seleccionado
          </label>
          <div 
            onClick={openModal}
            className="flex items-center justify-between bg-zinc-800/40 border border-zinc-700/50 hover:border-zinc-500 hover:bg-zinc-800/80 p-4 rounded-xl cursor-pointer transition-all"
          >
            {varianteActual ? (
              <div>
                <h4 className="font-semibold text-white">{varianteActual.nombre}</h4>
                <p className="text-sm text-zinc-400 mt-0.5">Sabor: <span className="text-zinc-300 font-medium">{varianteActual.sabor}</span> | Stock: {varianteActual.stock}</p>
              </div>
            ) : (
              <span className="text-zinc-500">Haz clic para seleccionar un producto...</span>
            )}
            <span className="text-zinc-500 bg-zinc-800 px-3 py-1.5 rounded-lg text-sm font-medium">Cambiar</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          {/* Cantidad */}
          <div className="flex flex-col">
            <label className="block mb-2 text-sm text-zinc-400 font-medium">
              Cantidad vendida
            </label>
            <input
              type="number"
              placeholder="1"
              value={cantidad}
              onChange={(e) => handleNumChange(e.target.value, setCantidad)}
              min={1}
              className="bg-zinc-800 p-3 rounded-xl text-white placeholder-zinc-600 border-none outline-none focus:ring-2 focus:ring-zinc-600 w-full"
            />
          </div>

          {/* Precio */}
          <div className="flex flex-col">
            <label className="block mb-2 text-sm text-zinc-400 font-medium">
              Precio unitario
            </label>
            <input
              type="number"
              placeholder="35000"
              value={precio}
              onChange={(e) => handleNumChange(e.target.value, setPrecio)}
              min={0}
              className="bg-zinc-800 p-3 rounded-xl text-white placeholder-zinc-600 border-none outline-none focus:ring-2 focus:ring-zinc-600 w-full"
            />
          </div>

          {/* Botón agregar */}
          <button
            onClick={agregarProducto}
            className="bg-white text-black p-3 rounded-xl font-bold hover:bg-zinc-200 transition-colors h-[48px] w-full"
          >
            Agregar Producto
          </button>
        </div>
      </div>

      {/* Productos agregados */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 mb-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-white">Detalle de la Venta</h2>
          <div className="text-right">
            <span className="text-xs text-zinc-400 block uppercase tracking-wider">Total Acumulado</span>
            <span className="text-2xl font-black text-green-400">${total.toLocaleString()}</span>
          </div>
        </div>

        {productos.length === 0 ? (
          <p className="text-zinc-500 text-sm text-center py-6">No has agregado productos a esta venta.</p>
        ) : (
          <div className="space-y-3">
            {productos.map((item) => {
              const varInfo = variantes.find((v) => v.id === item.variante_id);
              return (
                <div
                  key={item.variante_id}
                  className="flex justify-between items-center bg-zinc-800/40 border border-zinc-800 p-4 rounded-xl hover:border-zinc-700 transition-all"
                >
                  <div>
                    <h4 className="font-semibold text-white">{varInfo?.nombre}</h4>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Sabor: {varInfo?.sabor} | Cantidad: {item.cantidad} x ${item.precio_unitario.toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-bold text-white">${(item.cantidad * item.precio_unitario).toLocaleString()}</span>
                    <button
                      onClick={() => eliminarProducto(item.variante_id)}
                      className="bg-red-500/10 text-red-500 hover:bg-red-500/25 p-2 rounded-lg transition-colors font-bold text-sm"
                      title="Quitar"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Pago */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 mb-8">
        <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider mb-4">Pago y Envío</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          {/* Método */}
          <div className="flex flex-col">
            <label className="block mb-2 text-sm text-zinc-400 font-medium">Método de pago</label>
            <select
              value={metodoPago}
              onChange={(e) => setMetodoPago(e.target.value)}
              className="bg-zinc-800 p-3 rounded-xl text-white border-none outline-none focus:ring-2 focus:ring-zinc-600"
            >
              <option value="efectivo">Efectivo</option>
              <option value="nequi">Nequi</option>
              <option value="bancolombia">Bancolombia</option>
            </select>
          </div>

          {/* Domicilio */}
          <div className="flex flex-col">
            <label className="block mb-2 text-sm text-zinc-400 font-medium">Ganancia por domicilio</label>
            <input
              type="number"
              placeholder="0"
              value={domicilio}
              onChange={(e) => handleNumChange(e.target.value, setDomicilio)}
              className="bg-zinc-800 p-3 rounded-xl text-white placeholder-zinc-600 border-none outline-none focus:ring-2 focus:ring-zinc-600"
            />
          </div>

          {/* Guardar / Editar botones */}
          <div className="flex gap-2 w-full">
            <button
              onClick={guardarVenta}
              className={`flex-1 p-3 rounded-xl font-bold text-white transition-colors h-[48px] ${
                editingVentaId ? "bg-blue-500 hover:bg-blue-600" : "bg-green-500 hover:bg-green-600"
              }`}
            >
              {editingVentaId ? "Guardar Cambios" : "Guardar Venta"}
            </button>
            {editingVentaId && (
              <button
                onClick={cancelarEdicion}
                className="bg-zinc-800 hover:bg-zinc-700 text-white px-4 rounded-xl font-bold h-[48px]"
              >
                Cancelar
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Historial de Ventas */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
        <h2 className="text-xl font-semibold text-white mb-4">Historial de Ventas</h2>
        
        {ventas.length === 0 ? (
          <p className="text-zinc-500 text-sm text-center py-8">No hay ventas registradas.</p>
        ) : (
          <div className="space-y-4">
            {ventas.map((sale) => (
              <div
                key={sale.id}
                className="bg-zinc-800/30 border border-zinc-800 p-5 rounded-2xl flex flex-col md:flex-row justify-between gap-4"
              >
                {/* Info Venta */}
                <div className="flex-1">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="bg-zinc-800 text-zinc-300 text-xs px-2.5 py-1 rounded-md font-mono">
                      Venta #{sale.id}
                    </span>
                    <span className="text-zinc-400 text-sm">{formatDate(sale.fecha)}</span>
                    <span className="bg-green-500/10 text-green-400 text-xs px-2.5 py-0.5 rounded-full font-medium capitalize">
                      {sale.metodo_pago}
                    </span>
                  </div>

                  {/* Productos Vendidos */}
                  <div className="mt-3 space-y-1 pl-1 border-l-2 border-zinc-700">
                    {sale.productos?.map((prod) => (
                      <p key={prod.id} className="text-sm text-zinc-300">
                        • {prod.producto_nombre} - <span className="text-zinc-400">{prod.sabor}</span> (x{prod.cantidad})
                      </p>
                    ))}
                  </div>

                  {/* Domicilio & Ganancia */}
                  <div className="mt-3 flex gap-4 text-xs text-zinc-400">
                    {sale.ganancia_domicilio > 0 && (
                      <span>Ganancia de domicilio: <strong className="text-zinc-300">${sale.ganancia_domicilio.toLocaleString()}</strong></span>
                    )}
                    <span>Ganancia: <strong className="text-zinc-300">${sale.ganancia.toLocaleString()}</strong></span>
                  </div>
                </div>

                {/* Total & Acciones */}
                <div className="flex flex-row md:flex-col justify-between items-end md:items-end gap-3 border-t md:border-t-0 pt-3 md:pt-0 border-zinc-800">
                  <div className="text-left md:text-right">
                    <span className="text-[10px] text-zinc-500 block uppercase tracking-wider">Monto Total</span>
                    <span className="text-xl font-black text-white">${sale.total.toLocaleString()}</span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => activarEdicion(sale)}
                      className="bg-zinc-800 hover:bg-zinc-700 text-blue-400 hover:text-blue-300 p-2 rounded-lg transition-colors text-sm"
                      title="Editar"
                    >
                      Editar ✎
                    </button>
                    <button
                      onClick={() => eliminarVenta(sale.id)}
                      className="bg-zinc-800 hover:bg-red-500/20 text-red-400 hover:text-red-300 p-2 rounded-lg transition-colors text-sm"
                      title="Eliminar"
                    >
                      Eliminar 🗑
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Producto / Sabor */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl w-full max-w-2xl max-h-[80vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/50">
              <h3 className="text-xl font-bold text-white">
                {selectedProductName ? `Selecciona Sabor: ${selectedProductName}` : "Selecciona un Producto"}
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 rounded-full p-2 transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="p-6 flex-1 overflow-y-auto scrollbar-thin">
              {!selectedProductName ? (
                <>
                  <input
                    type="text"
                    placeholder="Buscar producto..."
                    value={modalSearch}
                    onChange={(e) => setModalSearch(e.target.value)}
                    className="w-full bg-zinc-800 p-3 rounded-xl text-white placeholder-zinc-500 border-none outline-none focus:ring-2 focus:ring-zinc-600 mb-4"
                  />
                  {uniqueProducts.length === 0 ? (
                    <p className="text-center text-zinc-500 py-8">No se encontraron productos.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {uniqueProducts.map((prodName) => (
                        <div
                          key={prodName}
                          onClick={() => handleSelectProduct(prodName)}
                          className="bg-zinc-800/50 border border-zinc-700 hover:border-zinc-500 hover:bg-zinc-800 p-4 rounded-xl cursor-pointer transition-all flex items-center justify-between"
                        >
                          <span className="font-semibold text-white">{prodName}</span>
                          <span className="text-zinc-500 text-sm">➜</span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="mb-4">
                    <button 
                      onClick={() => setSelectedProductName(null)}
                      className="text-sm text-zinc-400 hover:text-white flex items-center gap-2"
                    >
                      ← Volver a productos
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {variantsOfSelectedProduct.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => handleSelectVariant(item.id)}
                        className="bg-zinc-800/40 border border-zinc-700/50 hover:border-zinc-400 hover:bg-zinc-700 p-3 rounded-xl cursor-pointer transition-all flex flex-col justify-between group"
                      >
                        <h4 className="font-semibold text-white group-hover:text-white">{item.sabor}</h4>
                        <div className="mt-2 flex justify-between items-center">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                            item.stock > 10
                              ? "bg-green-500/10 text-green-500"
                              : item.stock > 0
                              ? "bg-amber-500/10 text-amber-500"
                              : "bg-red-500/10 text-red-500"
                          }`}>
                            Stock: {item.stock}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}