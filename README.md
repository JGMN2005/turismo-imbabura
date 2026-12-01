# Turismo en Imbabura | Sistema Web de Gestión y Reserva de Tours

Proyecto académico de Ingeniería de Software para una agencia de turismo comunitario en la provincia de **Imbabura, Ecuador** (Ibarra, Otavalo, Cotacachi y Antonio Ante). Permite a los turistas explorar tours, buscarlos por nombre o cantón, consultar disponibilidad de cupos en tiempo real y realizar reservas en línea, además de permitir al personal de la agencia registrar nuevos tours.

Cumple con los estándares **W3C HTML5 Semántico** y las pautas de accesibilidad web **WCAG 2.1 AA**.

---

## Estructura del Proyecto

```text
turismo-imbabura-final/
├── .gitignore                                       # Ignora node_modules/ y archivos .env
├── README.md                                        # Documentación general del proyecto
├── api-turismo/                                     # Backend (Node.js + Express + Supabase)
│   ├── .env.example                                 # Plantilla de variables de entorno
│   ├── .gitignore                                   # Ignora node_modules/ y .env
│   ├── API_Turismo_Imbabura.postman_collection.json # Colección Postman v2.1 (8 pruebas)
│   ├── database.sql                                 # Script SQL con tablas y 8 tours de Imbabura
│   ├── index.js                                     # Servidor Express y rutas REST
│   ├── package.json                                 # Dependencias del backend
│   └── supabase.js                                  # Configuración del cliente Supabase
└── web-turismo/                                     # Frontend (React + Vite + Bootstrap)
    ├── .gitignore                                   # Ignora node_modules/, dist/ y .env
    ├── index.html                                   # Documento HTML5 base (lang="es")
    ├── package.json                                 # Dependencias del frontend
    ├── vite.config.js                               # Configuración de Vite
    └── src/
        ├── App.jsx                                  # Enrutador principal (React Router DOM)
        ├── estilos.css                              # Ajustes de contraste WCAG AA y foco visible
        ├── main.jsx                                 # Punto de entrada de React
        ├── utilidades.js                            # URL de API, validaciones y formateo
        ├── components/                              # Componentes reutilizables
        │   ├── AlertaMensaje.jsx                    # Alertas accesibles con role="alert"
        │   ├── CampoFormulario.jsx                  # Inputs conectados con label htmlFor e id
        │   ├── Encabezado.jsx                       # <header> y <nav> con NavLink activo
        │   ├── PiePagina.jsx                        # <footer> con información de la agencia
        │   └── TarjetaTour.jsx                      # <article> para mostrar cada tour
        └── pages/                                   # Vistas principales
            ├── Inicio.jsx                           #Ruta: /
            ├── Tours.jsx                            # Ruta: /tours
            ├── DetalleTour.jsx                      # Ruta: /tour/:id
            ├── Reserva.jsx                          # Ruta: /reserva/:id
            ├── NuevoTour.jsx                        # Ruta: /nuevo
            └── NoEncontrada.jsx                     # Ruta: * (Error 404)
```

---

## Requisitos Previos

- **Node.js** (v18 o superior)
- Una cuenta y proyecto activo en **Supabase**
- **Windows PowerShell** (o cualquier terminal compatible)

---

## Instrucciones de Instalación y Ejecución

### 1. Configurar la Base de Datos en Supabase

1. Ingresa a [Supabase](https://supabase.com/) y crea un nuevo proyecto.
2. Ve a la sección **SQL Editor** en el panel lateral izquierdo.
3. Abre el archivo `api-turismo/database.sql`, copia todo su contenido, pégalo en el editor SQL de Supabase y haz clic en **Run**.
   - Esto creará las tablas `tours` y `reservas` (relación 1 a muchos), insertará **8 tours reales de Imbabura** distribuidos en 4 cantones (`Cotacachi`, `Otavalo`, `Ibarra`, `Antonio Ante`) y desactivará RLS para pruebas académicas.
4. Ve a **Project Settings → API** y copia tu **Project URL** y tu clave pública **anon public key**.

---

### 2. Levantar el Backend (`api-turismo`)

Abre una ventana de **Windows PowerShell** y ejecuta:

```powershell
cd C:\Users\Dell\app_turismo\turismo-imbabura-final\api-turismo
npm install
Copy-Item .env.example .env
```

Abre el archivo `.env` recién creado y coloca tus credenciales de Supabase:

```env
PORT=3000
SUPABASE_URL=https://tu-proyecto.supabase.co
SUPABASE_KEY=tu_anon_public_key
```

Inicia el servidor de Express:

```powershell
npm start
```

El servidor quedará corriendo en `http://localhost:3000`.

---

### 3. Levantar el Frontend (`web-turismo`)

Abre **otra ventana** de **Windows PowerShell** y ejecuta:

```powershell
cd C:\Users\Dell\app_turismo\turismo-imbabura-final\web-turismo
npm install
npm run dev
```

Abre en tu navegador la dirección indicada en consola (por defecto `http://localhost:5173`).

---

## Resumen de Endpoints de la API REST

| Método | Ruta | Descripción | Códigos HTTP |
| :--- | :--- | :--- | :--- |
| `GET` | `/tours` | Lista todos los tours ordenados por `id`. | `200 OK` |
| `GET` | `/tours?buscar=texto` | Filtra tours cuyo `nombre` o `canton` contenga el texto (insensible a mayúsculas). | `200 OK` |
| `GET` | `/tours/:id` | Obtiene el detalle de un tour específico por su `id`. | `200 OK` · `404 Not Found` |
| `POST` | `/tours` | Registra un nuevo tour validando campos obligatorios, `precio > 0` y `cupos >= 0`. | `201 Created` · `400 Bad Request` |
| `POST` | `/reservas` | Crea una reserva validando datos, fecha no pasada y cupos disponibles; calcula el `total` y descuenta los cupos en `tours`. | `201 Created` · `400 Bad Request` · `404 Not Found` |

---

## Pruebas con Postman

En `api-turismo/API_Turismo_Imbabura.postman_collection.json` se encuentra exportada la colección **Collection v2.1** con los 8 casos de prueba exigidos por la guía (listado, búsqueda por cantón, detalle existente, detalle inexistente 404, creación de tour 201, creación inválida 400, reserva válida 201 con descuento de cupos y reserva sin cupos suficientes 400).
