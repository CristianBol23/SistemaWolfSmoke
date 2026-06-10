# 💨 Wolf Smoke App (v2.0.0)

Wolf Smoke App es una aplicación de gestión empresarial de última generación diseñada para optimizar las operaciones de venta, inventario, compras, recepción de mercancía, gastos operacionales, y control de garantías y devoluciones de una distribuidora de vapes.

El sistema cuenta con un panel administrativo moderno e interactivo y está desarrollado bajo una arquitectura robusta y limpia con una estricta separación de responsabilidades.

---

## 🏗️ Arquitectura del Proyecto

El proyecto está diseñado bajo principios de Separation of Concerns (SoC) dividiéndose en dos grandes componentes independientes:

### 1. Backend (Capa de Servicios y Controladores - MVC)
Ubicado en `/backend`, el servidor de Node.js + Express expone una API REST organizada en capas:
- **Rutas (`src/routes/`):** Definen los endpoints HTTP y asocian middlewares.
- **Controladores (`src/controllers/`):** Orquestan el flujo de las peticiones. Extraen parámetros HTTP, gestionan respuestas y delegan la lógica de negocio al servicio correspondiente.
- **Servicios (`src/services/`):** Contienen el 100% de la lógica de negocio y realizan las consultas SQL a la base de datos SQLite.
- **Configuración (`src/config/`):** Inicialización de la base de datos relacional SQLite y wrapper de promesas (`database.js`) para evitar el *callback hell*.

### 2. Frontend (React Modular + TypeScript)
Ubicado en `/frontend`, la aplicación SPA cuenta con un diseño dinámico de tipo Dashboard:
- **Servicios de API (`src/services/`):** Módulos TypeScript dedicados por recurso (`ventas.service.ts`, `garantias.service.ts`, etc.) que encapsulan llamadas Axios, abstrayendo las llamadas directas de los componentes de vista.
- **Páginas (`src/pages/`):** Componentes limpios enfocados únicamente en el flujo visual, manejo del estado local y renderizado de la UI.
- **Componentes Comunes (`src/components/`):** Elementos visuales altamente reutilizables como `Modal` y `MetricCard` con soporte para micro-animaciones.
- **Utilidades (`src/utils/`):** Helpers genéricos (`formatters.ts`) para formatear fechas, monedas de forma consistente y controladores de inputs numéricos.

---

## 🛠️ Tecnologías Utilizadas

### Backend
- **Node.js** con **Express.js** para el servidor HTTP.
- **SQLite3** como motor de base de datos relacional ligera y persistente.
- **CORS** para la habilitación de peticiones cruzadas.
- **Nodemon** para recarga en caliente durante desarrollo.

### Frontend
- **React 19** con **Vite** para compilación ultrarrápida.
- **TypeScript** para la tipificación estricta de datos.
- **Tailwind CSS** para un diseño moderno y fluido en modo oscuro y efectos de cristal (glassmorphic styling).
- **Axios** para consumo de la API REST.

---

## 🚀 Guía de Instalación y Ejecución

### Requisitos Previos
- Tener instalado **Node.js** (versión v18 o superior recomendada).
- Gestor de paquetes **npm** (incluido por defecto con Node.js).

### Paso 1: Configurar y Ejecutar el Backend

1. Dirígete a la carpeta del backend:
   ```bash
   cd backend
   ```
2. Instala las dependencias del servidor:
   ```bash
   npm install
   ```
3. Inicia la base de datos e inicia el servidor en modo desarrollo:
   ```bash
   npm run dev
   ```
   *El servidor backend se ejecutará en: `http://localhost:5000`*

### Paso 2: Configurar y Ejecutar el Frontend

1. Abre una nueva terminal y dirígete a la carpeta del frontend:
   ```bash
   cd frontend
   ```
2. Instala las dependencias del cliente:
   ```bash
   npm install
   ```
3. Ejecuta la aplicación en modo desarrollo:
   ```bash
   npm run dev
   ```
   *El cliente frontend se ejecutará en: `http://localhost:5173` o el puerto asignado por Vite.*

---

## 📊 Características y Flujos Claves

1. **Dashboard Financiero:** Monitorea Ventas Totales, Ganancias Netas, Gastos Operacionales y Utilidades en tiempo real.
2. **Registro de Ventas Inteligente:** Permite registrar y editar ventas restando stock automáticamente de las variantes. La ganancia del domicilio se integra de forma transparente.
3. **Flujo de Compras y Recepciones:** Registra compras a proveedores y realiza recepciones parciales o completas de productos para actualizar el inventario.
4. **Garantías y Devoluciones:** Permite reportar vapes defectuosos. Soporta reembolsos o cambios de producto con cálculo automático de excedentes de dinero a pagar por el cliente.
5. **Alertas de Inventario Bajo:** El sistema notifica cuando el stock total de un producto baja de 10 unidades para una reposición proactiva.
