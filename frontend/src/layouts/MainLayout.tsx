import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";

type Props = {
  children: ReactNode;
};

export default function MainLayout({ children }: Props) {

  const location = useLocation();

  const menu = [
    { name: "Dashboard", path:"/" },
    { name: "Inventario", path:"/inventario" },
    { name: "Ventas", path:"/ventas" },
    { name: "Compras", path:"/compras" },
    { name: "Gastos", path:"/gastos" },
    { name: "Recepciones", path:"/recepciones"},
    { name: "Garantías", path:"/garantias"},
    { name: "Bolsillos", path:"/bolsillos"},
  ];

  return (
    <div className="flex min-h-screen bg-zinc-950 text-white">

      {/* Sidebar */}
      <aside className="w-64 bg-zinc-900 border-r border-zinc-800 p-6">
        <h1 className="text-2xl font-bold mb-10">
          WOLF SMOKE
        </h1>

        <nav className="flex flex-col gap-3">
          {menu.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`
                px-4 py-3 rounded-xl transition
                ${
                  location.pathname === item.path
                    ? "bg-white text-black"
                    : "hover:bg-zinc-800 text-zinc-300"
                }
              `}
            >
              {item.name}
            </Link>
          ))}
        </nav>
      </aside>
      
      {/* Content */}
      <main className="flex-1 p-8 bg-zinc-950">
          {children}
      </main>
    </div>
  );
}