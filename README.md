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
│   ├── config.js                                    # Lee JWT_SECRET y la duración del token
│   ├── .gitignore                                   # Ignora node_modules/ y .env
│   ├── API_Turismo_Imbabura.postman_collection.json # Colección Postman v2.1 (26 pruebas)
│   ├── database.sql                                 # Script SQL con tablas y 8 tours de Imbabura
│   ├── database_auth.sql                            # Script SQL de la tabla usuarios (login)
│   ├── database_registro_login.sql                  # Script SQL del historial de inicios de sesión
│   ├── database_dias_ocupados.sql                   # Script SQL: un tour solo admite un grupo por día
│   ├── index.js                                     # Servidor Express y rutas REST
│   ├── middleware/auth.js                           # requiereAuth (token) y requiereRol (admin)
│   ├── package.json                                 # Dependencias del backend
│   ├── routes/auth.js                               # /auth/registro, /auth/login y /auth/me
│   ├── scripts/crear-admin.js                       # Crea el usuario administrador
│   ├── supabase.js                                  # Cliente Supabase (clave pública)
│   └── supabaseAdmin.js                             # Cliente Supabase con clave de servicio (usuarios)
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
        ├── auth/
        │   └── AuthContext.jsx                      # Sesión: token temporal, usuario y cierre al expirar
        ├── components/                              # Componentes reutilizables
        │   ├── AlertaMensaje.jsx                    # Alertas accesibles con role="alert"
        │   ├── CampoFormulario.jsx                  # Inputs conectados con label htmlFor e id
        │   ├── Encabezado.jsx                       # <header> y <nav> con NavLink activo
        │   ├── PiePagina.jsx                        # <footer> con información de la agencia
        │   ├── RutaProtegida.jsx                    # Exige sesión (y rol) para abrir una página
        │   └── TarjetaTour.jsx                      # <article> para mostrar cada tour
        └── pages/                                   # Vistas principales
            ├── Inicio.jsx                           #Ruta: /
            ├── Tours.jsx                            # Ruta: /tours
            ├── DetalleTour.jsx                      # Ruta: /tour/:id
            ├── Login.jsx                            # Ruta: /login
            ├── Registro.jsx                         # Ruta: /registro
            ├── HistorialLogin.jsx                   # Ruta: /historial-login (solo admin)
            ├── ReservasStock.jsx                    # Ruta: /reservas-stock (solo admin)
            ├── Reserva.jsx                          # Ruta: /reserva/:id (requiere sesión)
            ├── NuevoTour.jsx                        # Ruta: /nuevo (solo admin)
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
4. En el mismo **SQL Editor**, abre `api-turismo/database_auth.sql`, pégalo y haz clic en **Run**. Crea la tabla `usuarios` (con RLS activado y sin políticas, para que nadie pueda leer las contraseñas con la clave pública) y agrega la columna `usuario_id` a `reservas`.
5. En el **SQL Editor**, ejecuta también `api-turismo/database_registro_login.sql`. Crea la tabla `registro_login`, donde se guarda cada intento de inicio de sesión (también con RLS activado y sin políticas).
6. Ejecuta también `api-turismo/database_dias_ocupados.sql`. Crea un índice único `(tour_id, fecha)`: un tour solo admite **una reserva por día**. Si falla porque ya tienes reservas repetidas (mismo tour y misma fecha) de tus pruebas, el propio script explica cómo encontrarlas.
7. Ve a **Project Settings → API** y copia tu **Project URL**, tu clave pública **anon public key** y tu clave **service_role** (o *secret*). La `service_role` es solo para el backend: nunca la pongas en el frontend ni la subas a Git.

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
SUPABASE_SERVICE_KEY=tu_service_role_key
JWT_SECRET=un_texto_aleatorio_de_minimo_32_caracteres
JWT_EXPIRES_IN=1h
```

Para generar un `JWT_SECRET` seguro:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Crea el usuario administrador del personal (te pedirá nombre, correo y contraseña):

```powershell
node scripts/crear-admin.js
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
| `POST` | `/tours` 🔒 **admin** | Registra un nuevo tour validando campos obligatorios, `precio > 0` y `cupos >= 0`. | `201 Created` · `400 Bad Request` · `401` · `403` |
| `GET` | `/tours/:id/fechas-ocupadas` | Lista de fechas (`AAAA-MM-DD`, desde hoy) en que el tour ya está reservado. Público; solo devuelve fechas. | `200 OK` · `404` |
| `POST` | `/reservas` 🔒 **sesión** | Crea una reserva validando datos, fecha no pasada, **día libre** y cupos disponibles; calcula el `total`, descuenta los cupos en `tours` y la liga al usuario del token. | `201 Created` · `400 Bad Request` · `401` · `404 Not Found` · `409 Día ocupado` |
| `GET` | `/reservas` 🔒 **admin** | Registro de tours reservados (las 500 más recientes), con el nombre y el cantón del tour. | `200 OK` · `401` · `403` |
| `GET` | `/stock` 🔒 **admin** | Stock por tour: cupos disponibles, personas reservadas y número de reservas. | `200 OK` · `401` · `403` |
| `PATCH` | `/tours/:id/cupos` 🔒 **admin** | Suma cupos a un tour. Body: `{ "cantidad": 5 }` (entero de 1 a 1000; un tour no pasa de 10000 cupos en total). | `200 OK` · `400` · `401` · `403` · `404` · `409` |
| `POST` | `/auth/registro` | Crea una cuenta de turista (`nombre`, `correo`, `password`) y devuelve un token. | `201 Created` · `400` · `409 Conflict` · `429` |
| `POST` | `/auth/login` | Inicia sesión (`correo`, `password`) y devuelve `{ token, usuario }`. | `200 OK` · `400` · `401` · `429` |
| `GET` | `/auth/me` 🔒 **sesión** | Devuelve el usuario dueño del token. | `200 OK` · `401` |
| `GET` | `/auth/registros` 🔒 **admin** | Historial de inicios de sesión, del más reciente al más antiguo. Parámetros opcionales: `?exito=true\|false` y `?limite=1..500` (por defecto 100). | `200 OK` · `401` · `403` |

---

## Autenticación (login con token temporal)

- **Cómo funciona:** al iniciar sesión, el backend entrega un **JWT** firmado con `JWT_SECRET` que **expira** a la hora (`JWT_EXPIRES_IN`). El frontend lo envía en cada petición protegida con la cabecera `Authorization: Bearer <token>`. Al vencer, la sesión se cierra sola y se pide iniciar sesión de nuevo.
- **Roles:** `turista` (cuentas creadas desde `/registro`; pueden reservar) y `admin` (personal de la agencia; además pueden registrar tours). El rol **nunca** se acepta desde el formulario: los administradores solo se crean con `node scripts/crear-admin.js`.
- **Contraseñas:** se guardan con **bcrypt** (nunca en texto plano) y la tabla `usuarios` solo es accesible con la clave de servicio del backend.
- **Historial de accesos:** cada intento de login (correcto o fallido) se guarda en `registro_login` con fecha, correo escrito, resultado, IP y navegador; **nunca la contraseña**. Solo el admin lo ve, en `/historial-login`.
- **Protección contra fuerza bruta:** máximo 20 intentos de login o registro cada 15 minutos por IP.
- **Tokens en el navegador:** el token se guarda en `localStorage`. Es práctico para un proyecto académico; en producción conviene una cookie `httpOnly`.

---

## Días ocupados, registro de reservas y stock

- **Día ocupado:** un tour admite **un grupo por día**. Si ya existe una reserva de ese tour en la fecha elegida, el backend responde `409` ("Ese día ya está reservado para este tour. Elige otra fecha.") y no guarda nada. El formulario de reserva muestra los días ocupados y avisa antes de enviar. La base de datos lo respalda con un índice único `(tour_id, fecha)` (`database_dias_ocupados.sql`), por si dos personas reservan el mismo día al mismo tiempo.
- **Registro y stock (solo admin):** la página `/reservas-stock` muestra el stock de cupos por tour (con "Agotado" en texto cuando llega a 0) y el registro de los tours reservados: fecha del tour, tour, quién reservó, personas, total y cuándo se registró.
- **Aumentar stock (solo admin):** en la misma página, cada tour tiene un campo "Cupos a agregar" y el botón **Agregar**. La cantidad se suma a los cupos actuales (`PATCH /tours/:id/cupos`) y la fila se actualiza sin recargar. Si alguien reserva justo en ese momento, el servidor vuelve a leer los cupos y reintenta, así no se pierde ninguna reserva.

---

## Pruebas con Postman

En `api-turismo/API_Turismo_Imbabura.postman_collection.json` se encuentra exportada la colección **Collection v2.1** con 8 pruebas de autenticación (A1 a A8) y los 8 casos de prueba exigidos por la guía (listado, búsqueda por cantón, detalle existente, detalle inexistente 404, creación de tour 201, creación inválida 400, reserva válida 201 con descuento de cupos y reserva sin cupos suficientes 400) y 6 pruebas de días ocupados, registro de reservas y stock (9 a 14) y 4 pruebas de aumento de cupos (15 a 18).

Las pruebas A1 y A4 guardan los tokens (`token_turista`, `token_admin`), que usan las pruebas 5 a 14. Antes de correr la colección, crea el admin con `node scripts/crear-admin.js` y escribe su correo y contraseña en las variables `admin_correo` y `admin_password` de la colección.
