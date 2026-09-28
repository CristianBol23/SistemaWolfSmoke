import { useEffect, useMemo, useState } from "react";
import { ComprasService } from "../services/compras.service";
import { ProveedoresService } from "../services/proveedores.service";
import { ProductosService } from "../services/productos.service";
import type { Producto } from "../types/producto";
import type { Proveedor } from "../types/proveedor";
import type { ProductoCompra, CompraPayload } from "../types/compra";
import Modal from "../components/Modal";
import { formatCurrency, handleNumChange } from "../utils/formatters";
import { toast } from "../utils/toast";

export default function Compras() {
  const [productosDB, setProductosDB] = useState<Producto[]>([]);
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [proveedorId, setProveedorId] = useState<number>(0);
  const [productoId, setProductoId] = useState<number>(0);
  const [cajas, setCajas] = useState<number | "">("");
  const [unidadesCaja] = useState<number>(10);
  const [costoCaja, setCostoCaja] = useState<number | "">("");
  const [productos, setProductos] = useState<ProductoCompra[]>([]);

  // Estados para Modal de Proveedores
  const [isProveedorModalOpen, setIsProveedorModalOpen] = useState(false);
  const [isFormProveedorVisible, setIsFormProveedorVisible] = useState(false);
  const [editingProveedorId, setEditingProveedorId] = useState<number | null>(null);
  const [formProveedor, setFormProveedor] = useState({ nombre: "", ciudad: "" });

  // Estados para Modal de Productos (Referencias de Vape)
  const [isProductoModalOpen, setIsProductoModalOpen] = useState(false);
  const [isFormProductoVisible, setIsFormProductoVisible] = useState(false);
  const [editingProductoId, setEditingProductoId] = useState<number | null>(null);
  const [formProducto, setFormProducto] = useState({ nombre: "", referencia: "" });

  // Estado para Modal de cambiar cantidad por caja
  const [isFlavorModalOpen, setIsFlavorModalOpen] = useState(false);


  const fetchProveedores = async () => {
    try {
      const data = await ProveedoresService.getAll();
      setProveedores(data);
      if (data.length > 0 && proveedorId === 0) {
        setProveedorId(data[0].id);
      }
    } catch (error) {
      console.error(error);
      toast.error("Error al cargar proveedores");
    }
  };

  const fetchProductos = async () => {
    try {
      const data = await ProductosService.getAll();
      setProductosDB(data);
      if (data.length > 0 && productoId === 0) {
        setProductoId(data[0].id);
      }
    } catch (error) {
      console.error(error);
      toast.error("Error al cargar referencias de vape");
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      await fetchProductos();
      await fetchProveedores();
    };
    fetchData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Total compra
  const total = useMemo(() => {
    return productos.reduce((acc, item) => {
      return acc + item.cajas * item.costo_caja;
    }, 0);
  }, [productos]);

  // Agregar producto a lista de compras
  const agregarProducto = () => {
    if (!proveedorId) {
      toast.warning("Selecciona un proveedor primero");
      return;
    }

    if (!productoId) {
      toast.warning("Selecciona una referencia de vape primero");
      return;
    }

    const qtyCajas = Number(cajas);
    if (!cajas || qtyCajas < 1) {
      toast.warning("Debes especificar al menos 1 caja");
      return;
    }

    const costoFinal = Number(costoCaja);
    if (!costoCaja || costoFinal < 100) {
      toast.warning("El costo por caja debe ser de mínimo $100");
      return;
    }

    const existe = productos.find((p) => p.producto_id === productoId);

    if (existe) {
      setProductos(
        productos.map((p) => {
          if (p.producto_id === productoId) {
            return { ...p, cajas: p.cajas + qtyCajas };
          }
          return p;
        })
      );
    } else {
      const nuevo: ProductoCompra = {
        producto_id: productoId,
        cajas: qtyCajas,
        unidades_por_caja: unidadesCaja,
        costo_caja: costoFinal
      };
      setProductos([...productos, nuevo]);
    }

    setCajas("");
    toast.success("Producto agregado al carrito");
  };

  const eliminarProductoDeCompra = (producto_id: number) => {
    setProductos(productos.filter((p) => p.producto_id !== producto_id));
  };

  // Guardar compra
  const guardarCompra = async () => {
    if (productos.length === 0) {
      toast.warning("Agrega al menos un producto al carrito");
      return;
    }

    if (!proveedorId) {
      toast.warning("Selecciona un proveedor");
      return;
    }

    try {
      const payload: CompraPayload = {
        proveedor_id: proveedorId,
        costo_envio: 0,
        productos
      };

      await ComprasService.create(payload);
      toast.success("Compra registrada exitosamente");

      setProductos([]);
      setProveedorId(0);
      setProductoId(0);
      setCajas("");
      setCostoCaja("");
    } catch (error) {
      console.error(error);
      toast.error("Error al registrar la compra");
    }
  };

  // Funciones CRUD Proveedor
  const guardarProveedor = async () => {
    if (!formProveedor.nombre.trim() || !formProveedor.ciudad.trim()) {
      toast.warning("Llena todos los campos del proveedor");
      return;
    }
    try {
      const payload = {
        nombre: formProveedor.nombre.trim(),
        ciudad: formProveedor.ciudad.trim(),
      };
      if (editingProveedorId) {
        await ProveedoresService.update(editingProveedorId, payload);
        toast.success("Proveedor actualizado");
      } else {
        await ProveedoresService.create(payload);
        toast.success("Proveedor creado");
      }
      setFormProveedor({ nombre: "", ciudad: "" });
      setEditingProveedorId(null);
      setIsFormProveedorVisible(false);
      await fetchProveedores();
    } catch (error) {
      console.error(error);
      toast.error("Error al guardar proveedor");
    }
  };

  const eliminarProveedor = async (id: number) => {
    if (!window.confirm("¿Seguro que deseas eliminar este proveedor?")) return;
    try {
      await ProveedoresService.delete(id);
      toast.success("Proveedor eliminado");
      await fetchProveedores();
      if (proveedorId === id) setProveedorId(0);
    } catch (error: any) {
      console.error(error);
      toast.error(error.response?.data?.error || "Error al eliminar proveedor");
    }
  };

  const iniciarEdicionProveedor = (p: Proveedor) => {
    setEditingProveedorId(p.id);
    setFormProveedor({ nombre: p.nombre, ciudad: p.ciudad });
    setIsFormProveedorVisible(true);
  };

  const cancelarEdicionProveedor = () => {
    setEditingProveedorId(null);
    setFormProveedor({ nombre: "", ciudad: "" });
    setIsFormProveedorVisible(false);
  };

  const seleccionarProveedor = (id: number) => {
    setProveedorId(id);
    setIsProveedorModalOpen(false);
  };

  // Funciones CRUD Productos (Referencias de Vape)
  const guardarProducto = async () => {
    if (!formProducto.nombre.trim() || !formProducto.referencia.trim()) {
      toast.warning("Llena todos los campos de la referencia");
      return;
    }
    try {
      const payload = {
        nombre: formProducto.nombre.trim(),
        referencia: formProducto.referencia.trim(),
      };
      if (editingProductoId) {
        await ProductosService.update(editingProductoId, payload);
        toast.success("Referencia actualizada");
      } else {
        await ProductosService.create(payload);
        toast.success("Referencia creada");
      }
      setFormProducto({ nombre: "", referencia: "" });
      setEditingProductoId(null);
      setIsFormProductoVisible(false);
      await fetchProductos();
    } catch (error) {
      console.error(error);
      toast.error("Error al guardar referencia");
    }
  };

  const eliminarProductoDB = async (id: number) => {
    if (!window.confirm("¿Seguro que deseas eliminar esta referencia?")) return;
    try {
      await ProductosService.delete(id);
      toast.success("Referencia eliminada");
      await fetchProductos();
      if (productoId === id) setProductoId(0);
      setProductos(productos.filter(p => p.producto_id !== id));
    } catch (error: any) {
      console.error(error);
      toast.error(error.response?.data?.error || "Error al eliminar referencia");
    }
  };

  const iniciarEdicionProducto = (p: Producto) => {
    setEditingProductoId(p.id);
    setFormProducto({ nombre: p.nombre, referencia: p.referencia });
    setIsFormProductoVisible(true);
  };

  const cancelarEdicionProducto = () => {
    setEditingProductoId(null);
    setFormProducto({ nombre: "", referencia: "" });
    setIsFormProductoVisible(false);
  };

  const seleccionarProducto = (id: number) => {
    setProductoId(id);
    setIsProductoModalOpen(false);
  };

  const productoSeleccionado = productosDB.find(p => p.id === productoId);
  const proveedorSeleccionado = proveedores.find(p => p.id === proveedorId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">Compras</h1>
        <p className="text-zinc-400 mt-1">Registra compras de inventario a tus proveedores asociados.</p>
      </div>

      {/* Modal Gestión de Sabores */}
      <Modal
          isOpen={isFlavorModalOpen}
          onClose={() => {
              setIsFlavorModalOpen(false);
          }}
          title={`Modificar la cantidad de productos por caja`}
      >
          <div className="space-y-5">
              {/* Formulario de modificar */}
              <div className="bg-zinc-950/80 p-4 rounded-xl border border-zinc-850 space-y-3">
                  <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                      INGRESAR EL NÚMERO DE PRODUCTOS POR CAJA
                  </h3> 
                  
              </div>
          </div>
      </Modal>

      {/* Form */}
      <div className="bg-zinc-900/40 backdrop-blur-md border border-zinc-850 rounded-2xl p-6 shadow-xl">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
          {/* Proveedor */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
              Proveedor
            </label>
            <button
              onClick={() => setIsProveedorModalOpen(true)}
              className="bg-zinc-800 border border-zinc-700 text-white p-3 rounded-xl focus:ring-2 focus:ring-zinc-650 focus:outline-none text-left truncate flex justify-between items-center hover:bg-zinc-750 transition-all cursor-pointer"
            >
              <span className="truncate">
                {proveedorSeleccionado 
                  ? proveedorSeleccionado.nombre
                  : (proveedores.length === 0 ? "Sin proveedores" : "Seleccionar...")}
              </span>
              <span className="text-zinc-500 text-xs ml-2">▼</span>
            </button>
          </div>

          {/* Producto */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
              Referencia de Vape
            </label>
            <button
              onClick={() => setIsProductoModalOpen(true)}
              className="bg-zinc-800 border border-zinc-700 text-white p-3 rounded-xl focus:ring-2 focus:ring-zinc-650 focus:outline-none text-left truncate flex justify-between items-center hover:bg-zinc-750 transition-all cursor-pointer"
            >
              <span className="truncate">
                {productoSeleccionado 
                  ? `${productoSeleccionado.nombre} - ${productoSeleccionado.referencia}`
                  : (productosDB.length === 0 ? "Sin referencias" : "Seleccionar...")}
              </span>
              <span className="text-zinc-500 text-xs ml-2">▼</span>
            </button>
          </div>

          {/* Cajas */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
              Cajas
              <button
                onClick={() => {
                }}
                className="bg-zinc-800 border border-zinc-700 hover:bg-zinc-750 text-white w-8 h-[30px] rounded-xl flex items-center justify-center font-bold transition-all cursor-pointer text-xl"
                title="Gestionar sabores"
              >
                  +
              </button>
            </label>
            <input 
              type="number"
              placeholder="Ej. 5"
              value={cajas}
              min={1}
              onChange={(e) => handleNumChange(e.target.value, setCajas)} 
              className="bg-zinc-800 border border-zinc-700 text-white p-3 rounded-xl placeholder:text-zinc-550 focus:ring-2 focus:ring-zinc-650 focus:outline-none transition-all"
            />
          </div>

          {/* Costo */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
              Costo / Caja
            </label>
            <input 
              type="number"
              placeholder="Monto $"
              value={costoCaja} 
              onChange={(e) => handleNumChange(e.target.value, setCostoCaja)}
              className="bg-zinc-800 border border-zinc-700 text-white p-3 rounded-xl placeholder:text-zinc-550 focus:ring-2 focus:ring-zinc-650 focus:outline-none transition-all"
            />
          </div>

          {/* Botón */}
          <button
            onClick={agregarProducto}
            className="w-full bg-gradient-to-r from-zinc-200 to-white hover:from-white hover:to-zinc-100 text-black p-3.5 rounded-xl font-bold transition-all shadow-md active:scale-98 cursor-pointer h-[46px]"
          >
            Agregar al Carrito
          </button>
        </div>
      </div>

      {/* Productos agregados al carrito */}
      <div className="bg-zinc-900/40 backdrop-blur-md border border-zinc-850 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex justify-between items-center border-b border-zinc-850 pb-4">
          <h2 className="text-lg font-bold text-white">Detalle de Productos a Comprar</h2>
          <div className="text-right">
            <span className="text-xs text-zinc-400 block font-medium">Subtotal Compra</span>
            <span className="text-2xl font-black text-emerald-450">${formatCurrency(total)}</span>
          </div>
        </div>

        <div className="space-y-3">
          {productos.length === 0 ? (
            <div className="text-zinc-500 text-center py-8">
              Aún no hay productos agregados a la compra.
            </div>
          ) : (
            productos.map((item) => {
              const producto = productosDB.find((p) => p.id === item.producto_id);
              return (
                <div key={item.producto_id} className="flex justify-between items-center bg-zinc-950/45 border border-zinc-850 p-4 rounded-xl hover:border-zinc-750 transition-all">
                  <div className="space-y-1">
                    <p className="font-semibold text-white">
                      {producto?.nombre} <span className="text-zinc-500 font-mono text-xs">({producto?.referencia})</span>
                    </p>
                    <p className="text-zinc-400 text-xs">
                      Proveedor: <span className="text-zinc-350 font-medium">{proveedorSeleccionado?.nombre || 'Desconocido'}</span>
                    </p>
                    <p className="text-zinc-500 text-xs">
                      Cajas: <span className="text-white font-bold">{item.cajas}</span> | Unidades: <span className="text-white font-bold">{item.cajas * item.unidades_por_caja}</span> <span className="text-zinc-650">({item.unidades_por_caja} uds/caja)</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <p className="font-extrabold text-white text-lg">
                      ${formatCurrency(item.cajas * item.costo_caja)}
                    </p>
                    <button
                      onClick={() => eliminarProductoDeCompra(item.producto_id)}
                      className="bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 w-8 h-8 rounded-lg flex items-center justify-center transition-colors font-bold cursor-pointer"
                      title="Eliminar de la lista"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="pt-4 border-t border-zinc-850 flex justify-end">
          <button
            onClick={guardarCompra}
            disabled={productos.length === 0}
            className="bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg hover:shadow-emerald-500/10 active:scale-98 cursor-pointer"
          >
            Confirmar y Registrar Compra
          </button>
        </div>
      </div>

      {/* MODAL GESTIÓN PROVEEDORES */}
      <Modal 
        isOpen={isProveedorModalOpen} 
        onClose={() => {
          setIsProveedorModalOpen(false);
          setIsFormProveedorVisible(false);
          setEditingProveedorId(null);
        }}
        title="Gestión de Proveedores"
        headerAction={
          !isFormProveedorVisible && (
            <button
              onClick={() => setIsFormProveedorVisible(true)}
              className="bg-zinc-850 hover:bg-zinc-750 text-white w-8 h-8 rounded-lg flex items-center justify-center font-bold transition-all cursor-pointer"
              title="Añadir nuevo proveedor"
            >
              +
            </button>
          )
        }
      >
        <div className="space-y-6">
          {/* Formulario de Proveedor */}
          {isFormProveedorVisible && (
            <div className="bg-zinc-950/80 p-4 rounded-xl border border-zinc-850 space-y-3">
              <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                {editingProveedorId ? "Editar Proveedor" : "Nuevo Proveedor"}
              </h3>
              <div className="flex flex-col gap-3">
                <input
                  type="text"
                  placeholder="Nombre de la empresa o proveedor"
                  value={formProveedor.nombre}
                  onChange={e => setFormProveedor({...formProveedor, nombre: e.target.value})}
                  className="bg-zinc-850 p-3 rounded-xl text-white text-sm outline-none border border-zinc-700 focus:border-zinc-500 transition-all"
                />
                <input
                  type="text"
                  placeholder="Ciudad de origen"
                  value={formProveedor.ciudad}
                  onChange={e => setFormProveedor({...formProveedor, ciudad: e.target.value})}
                  className="bg-zinc-850 p-3 rounded-xl text-white text-sm outline-none border border-zinc-700 focus:border-zinc-500 transition-all"
                />
                <div className="flex gap-2">
                  <button
                    onClick={guardarProveedor}
                    className="bg-white text-black px-4 py-2.5 rounded-lg font-bold text-xs hover:bg-zinc-200 flex-1 transition-all cursor-pointer"
                  >
                    {editingProveedorId ? "Guardar Cambios" : "Agregar Proveedor"}
                  </button>
                  <button
                    onClick={cancelarEdicionProveedor}
                    className="bg-zinc-800 text-white px-4 py-2.5 rounded-lg font-bold text-xs hover:bg-zinc-750 transition-all cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Lista de Proveedores */}
          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
            {proveedores.length === 0 ? (
              <p className="text-zinc-550 text-sm text-center py-6">No hay proveedores registrados.</p>
            ) : (
              proveedores.map(p => (
                <div 
                  key={p.id} 
                  className={`flex justify-between items-center p-3 rounded-xl border transition-all cursor-pointer group ${
                    proveedorId === p.id 
                      ? 'bg-zinc-850 border-zinc-650 text-white shadow-md' 
                      : 'bg-zinc-900/50 border-zinc-850 hover:border-zinc-750'
                  }`}
                  onClick={() => seleccionarProveedor(p.id)}
                >
                  <div>
                    <p className="font-semibold text-sm text-white">{p.nombre}</p>
                    <p className="text-zinc-500 text-xs mt-0.5">{p.ciudad}</p>
                  </div>
                  
                  <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={(e) => { e.stopPropagation(); iniciarEdicionProveedor(p); }}
                      className="text-indigo-400 hover:text-indigo-300 hover:bg-indigo-400/10 p-1.5 rounded-lg transition-colors cursor-pointer"
                      title="Editar"
                    >
                      ✎
                    </button>
                    <button 
                      onClick={(e) => { e.stopPropagation(); eliminarProveedor(p.id); }}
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

      {/* MODAL REFERENCIAS (PRODUCTOS) */}
      <Modal 
        isOpen={isProductoModalOpen} 
        onClose={() => {
          setIsProductoModalOpen(false);
          setIsFormProductoVisible(false);
          setEditingProductoId(null);
        }}
        title="Referencias de Vape"
        headerAction={
          !isFormProductoVisible && (
            <button
              onClick={() => setIsFormProductoVisible(true)}
              className="bg-zinc-850 hover:bg-zinc-750 text-white w-8 h-8 rounded-lg flex items-center justify-center font-bold transition-all cursor-pointer"
              title="Añadir nueva referencia"
            >
              +
            </button>
          )
        }
      >
        <div className="space-y-6">
          {/* Formulario de Producto */}
          {isFormProductoVisible && (
            <div className="bg-zinc-950/80 p-4 rounded-xl border border-zinc-850 space-y-3">
              <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                {editingProductoId ? "Editar Referencia" : "Nueva Referencia"}
              </h3>
              <div className="flex flex-col gap-3">
                <input
                  type="text"
                  placeholder="Marca o Nombre del vape (ej. WolfSmoke)"
                  value={formProducto.nombre}
                  onChange={e => setFormProducto({...formProducto, nombre: e.target.value})}
                  className="bg-zinc-850 p-3 rounded-xl text-white text-sm outline-none border border-zinc-700 focus:border-zinc-500 transition-all"
                />
                <input
                  type="text"
                  placeholder="Capacidad o Referencia (ej. 10000 Puffs)"
                  value={formProducto.referencia}
                  onChange={e => setFormProducto({...formProducto, referencia: e.target.value})}
                  className="bg-zinc-850 p-3 rounded-xl text-white text-sm outline-none border border-zinc-700 focus:border-zinc-500 transition-all"
                />
                <div className="flex gap-2">
                  <button
                    onClick={guardarProducto}
                    className="bg-white text-black px-4 py-2.5 rounded-lg font-bold text-xs hover:bg-zinc-200 flex-1 transition-all cursor-pointer"
                  >
                    {editingProductoId ? "Guardar Cambios" : "Agregar Referencia"}
                  </button>
                  <button
                    onClick={cancelarEdicionProducto}
                    className="bg-zinc-800 text-white px-4 py-2.5 rounded-lg font-bold text-xs hover:bg-zinc-750 transition-all cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Lista de Referencias */}
          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
            {productosDB.length === 0 ? (
              <p className="text-zinc-550 text-sm text-center py-6">No hay referencias registradas.</p>
            ) : (
              productosDB.map(p => (
                <div 
                  key={p.id} 
                  className={`flex justify-between items-center p-3 rounded-xl border transition-all cursor-pointer group ${
                    productoId === p.id 
                      ? 'bg-zinc-850 border-zinc-650 text-white shadow-md' 
                      : 'bg-zinc-900/50 border-zinc-850 hover:border-zinc-750'
                  }`}
                  onClick={() => seleccionarProducto(p.id)}
                >
                  <div>
                    <p className="font-semibold text-sm text-white">{p.nombre}</p>
                    <p className="text-zinc-500 text-xs mt-0.5">{p.referencia}</p>
                  </div>
                  
                  <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={(e) => { e.stopPropagation(); iniciarEdicionProducto(p); }}
                      className="text-indigo-400 hover:text-indigo-300 hover:bg-indigo-400/10 p-1.5 rounded-lg transition-colors cursor-pointer"
                      title="Editar"
                    >
                      ✎
                    </button>
                    <button 
                      onClick={(e) => { e.stopPropagation(); eliminarProductoDB(p.id); }}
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
    </div>
  );
}