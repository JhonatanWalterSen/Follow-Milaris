# Follow-Milaris

Web app de gestión de Inventario, ventas, devoluciones, costos y línea de tiempo, con Google Sheets como base de datos.

---

## 🚀 Configuración inicial (10 minutos)

### 1. Crear el Google Sheet

1. Ve a [sheets.google.com](https://sheets.google.com) y crea una hoja nueva  
2. Ponle el nombre: **Milean & Arisen DB**

### 2. Configurar el Apps Script

1. En el Sheet, ve a **Extensiones → Apps Script**
2. Borra el código que aparece y pega TODO el contenido de `apps-script.gs`
3. Guarda el proyecto (Ctrl+S) y ponle nombre: *MileanArisen Backend*

### 3. Publicar como Web App

1. Clic en **Implementar → Nueva implementación**
2. Tipo: **App web**
3. Configuración:
   - Descripción: `v1`
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquiera**
4. Clic en **Implementar**
5. Autoriza los permisos que pida Google
6. **Copia la URL** que aparece (empieza con `https://script.google.com/macros/s/...`)

### 4. Conectar la web

1. Abre `index.html` en tu navegador (o súbela a GitHub Pages)
2. Clic en **⚙ Configuración API** (esquina inferior izquierda)
3. Pega la URL del Apps Script
4. Clic en **Guardar y conectar**
5. Las hojas se crean automáticamente ✓

---

## 📁 Estructura del proyecto

```
milean-arisen/
├── index.html          ← App principal
├── css/
│   └── style.css       ← Estilos
├── js/
│   ├── app.js          ← Lógica principal
│   ├── api.js          ← Comunicación con Google Sheets
│   └── provincias.js   ← Lista de provincias del Perú
└── apps-script.gs      ← Backend (pegar en Google Apps Script)
```

---

## 📊 Hojas de Google Sheets creadas automáticamente

| Hoja | Contenido |
|------|-----------|
| `Inventario` | Productos, stock, costo unitario |
| `Compras` | Registro de compras a proveedores |
| `Ventas` | Ventas registradas con destino |
| `Devoluciones` | Ventas revertidas |
| `Gastos` | Gastos varios (transporte, material, etc.) |
| `Timeline` | Registro unificado para la línea de tiempo |

---

## 🌐 Subir a GitHub Pages

1. Crea un repositorio en GitHub
2. Sube todos los archivos (excepto `apps-script.gs`, ese va en Apps Script)
3. Ve a **Settings → Pages → Branch: main → / (root)**
4. GitHub te dará una URL pública

---

## ⚠️ Notas importantes

- **La URL del Apps Script se guarda en el navegador** (localStorage). Si usas otro dispositivo, deberás volver a pegarla una sola vez en cada navegador nuevo.
- Si actualizas el Apps Script, necesitas hacer una **nueva implementación** y actualizar la URL.
- Los datos viven en Google Sheets: puedes verlos y editarlos directamente desde ahí también.

---

## 💜 Secciones disponibles

- **Inventario** — stock actual, búsqueda por nombre
- **Ventas** — registro con autocompletado de productos, destino (InDrive / Tienda / Shalom + provincia)
- **Devolución** — buscar venta, revertir stock y monto
- **Ganancias** — KPIs + gráficos por semana / mes / año
- **Gastos** — registro por categoría, gráficos por proveedor y período
- **Línea del tiempo** — resumen mensual/anual con gráfico de doble barra
- **Diseño de Cajas** — próximamente
