# Guía Completa de Estudio y Sustentación: Turismo en Imbabura

Este documento explica **todo el proyecto bloque por bloque** (Base de Datos, Backend y Frontend), con lenguaje claro y práctico, para que puedas defender tu proyecto con seguridad en una sustentación académica, responder preguntas teóricas y hacer cambios en vivo sin ayuda de IA.

> **Versión actualizada: incluye el login con token temporal (JWT), los roles `turista` / `admin`, el historial de inicios de sesión, la validación de días ocupados, el registro de reservas con stock y el diagrama de casos de uso (sección 1.5).** Todo el código que aparece aquí está copiado de los archivos reales del proyecto, con sus números de línea. Si editas un archivo, los números pueden moverse unas líneas.

---

## 0. Qué cambió respecto a la versión anterior

| Tipo | Archivo | Qué hace / qué cambió |
| :--- | :--- | :--- |
| **Nuevo** | `api-turismo/config.js` | Lee `JWT_SECRET` y `JWT_EXPIRES_IN` del `.env` y valida que el secreto sea largo |
| **Nuevo** | `api-turismo/supabaseAdmin.js` | Segundo cliente de Supabase con la clave de servicio (solo para `usuarios` y `registro_login`) |
| **Nuevo** | `api-turismo/middleware/auth.js` | Guardias `requiereAuth` (token válido) y `requiereRol` (rol permitido) |
| **Nuevo** | `api-turismo/routes/auth.js` | Rutas `/auth/registro`, `/auth/login`, `/auth/me` y `/auth/registros` |
| **Nuevo** | `api-turismo/scripts/crear-admin.js` | Script de terminal para crear (o actualizar) un administrador |
| **Nuevo** | `api-turismo/database_auth.sql` | Tabla `usuarios` y columna `reservas.usuario_id` |
| **Nuevo** | `api-turismo/database_registro_login.sql` | Tabla `registro_login` (historial) |
| **Nuevo** | `api-turismo/database_dias_ocupados.sql` | Índice único `(tour_id, fecha)`: un tour solo admite un grupo por día |
| **Nuevo** | `web-turismo/src/pages/ReservasStock.jsx` | Página solo admin: stock de cupos por tour y registro de los tours reservados |
| **Nuevo** | `web-turismo/src/auth/AuthContext.jsx` | Guarda la sesión (token + usuario), cierra sola al vencer y ofrece `fetchAuth` |
| **Nuevo** | `web-turismo/src/components/RutaProtegida.jsx` | Protege páginas que exigen sesión o rol |
| **Nuevo** | `web-turismo/src/pages/Login.jsx`, `Registro.jsx`, `HistorialLogin.jsx` | Páginas nuevas |
| **Modificado** | `api-turismo/index.js` | `POST /tours` exige admin; `POST /reservas` exige sesión, **valida que el día esté libre (409)** y guarda `usuario_id`. Rutas nuevas: `GET /tours/:id/fechas-ocupadas`, `GET /reservas` (admin) y `GET /stock` (admin) |
| **Modificado** | `web-turismo/src/main.jsx`, `App.jsx` | Se agrega `<AuthProvider>` y 4 rutas nuevas (`/login`, `/registro`, y `/historial-login` y `/reservas-stock` solo admin) |
| **Modificado** | `web-turismo/src/components/Encabezado.jsx` | Enlaces según sesión: saludo, "Cerrar sesión"; "Registrar tour", "Reservas y stock" e "Historial" solo admin |
| **Modificado** | `web-turismo/src/pages/Inicio.jsx` | El botón "Registrar tour" solo lo ve el admin |
| **Modificado** | `web-turismo/src/pages/Reserva.jsx`, `NuevoTour.jsx` | Usan `fetchAuth` (envía el token). `Reserva` rellena nombre y correo con la sesión y **muestra y valida los días ocupados** |
| **Modificado** | `web-turismo/src/utilidades.js` | Función nueva `fechaLegible` (`2026-12-10` → `10/12/2026`) |
| **Modificado** | `.env` / `.env.example` | Variables nuevas: `SUPABASE_SERVICE_KEY`, `JWT_SECRET`, `JWT_EXPIRES_IN` |
| **Sin cambios** | `supabase.js`, `GET /tours`, `GET /tours/:id`, `Tours.jsx`, `DetalleTour.jsx`, `TarjetaTour.jsx`, `CampoFormulario.jsx`, `AlertaMensaje.jsx`, `PiePagina.jsx`, `NoEncontrada.jsx`, `database.sql` | Siguen igual |

---

## 1. Arquitectura General y Mapa de Relaciones del Proyecto

Tu sistema sigue una arquitectura **Cliente – Servidor – Base de Datos**:

```text
[ Navegador del Usuario ]
         │  (HTML + React + Bootstrap en http://localhost:5173)
         │  guarda la sesión en localStorage ("turismo_sesion")
         ▼
[ Frontend: web-turismo ] ── fetch() JSON ──▶ [ Backend: api-turismo ]
   (envía Authorization: Bearer <token>        (Express en http://localhost:3000)
    en las rutas protegidas)                     │              │
                                                 │              │
                          clave pública (anon)   │              │  clave de servicio (service_role)
                          supabase.js            ▼              ▼  supabaseAdmin.js
                                        [ tours, reservas ]  [ usuarios, registro_login ]
                                                 └── Base de Datos: Supabase (PostgreSQL) ──┘
```

**Idea clave:** hay **dos puertas** a la misma base de datos.

- `supabase.js` usa la clave pública (`SUPABASE_KEY`) y toca `tours` y `reservas` (datos no secretos).
- `supabaseAdmin.js` usa la clave de servicio (`SUPABASE_SERVICE_KEY`) y toca `usuarios` y `registro_login` (contienen hashes de contraseñas y datos de acceso). Esas dos tablas tienen **RLS activado y sin políticas**: con la clave pública nadie puede leerlas.

### 1.1. Relación en la Base de Datos (Modelo Entidad-Relación)

```text
┌───────────────────────────┐
│         USUARIOS          │
├───────────────────────────┤
│ PK  id (SERIAL)           │
│     nombre (TEXT)         │
│     correo (TEXT) UNIQUE  │
│     password_hash (TEXT)  │
│     rol ('turista'|'admin')│
│     created_at            │
└─────┬───────────────┬─────┘
      │ 1             │ 1
      │               │
      │ ∞             │ ∞ (puede quedar vacío)
┌─────▼───────────┐  ┌▼────────────────────────────┐
│    RESERVAS     │  │       REGISTRO_LOGIN        │
├─────────────────┤  ├─────────────────────────────┤
│ PK id           │  │ PK id                       │
│ FK tour_id      │  │ FK usuario_id (NULL si el   │
│ FK usuario_id   │  │    correo no existe)        │
│    nombre       │  │    correo, exito, motivo    │
│    correo       │  │    ip, user_agent           │
│    fecha        │  │    creado_en (TIMESTAMPTZ)  │
│    personas     │  └─────────────────────────────┘
│    total        │
│    created_at   │
└─────▲───────────┘
      │ ∞
      │
      │ 1
┌─────┴─────────────────────┐
│          TOURS            │
├───────────────────────────┤
│ PK  id (SERIAL)           │
│     nombre, canton, tipo  │
│     precio (NUMERIC)      │
│     cupos (INTEGER)       │
│     descripcion           │
│     imagen_url, imagen_alt│
└───────────────────────────┘
```

- **`TOURS 1 ──── ∞ RESERVAS`:** un tour tiene muchas reservas; cada reserva pertenece a un solo tour (`tour_id`).
- **`USUARIOS 1 ──── ∞ RESERVAS`:** un usuario puede hacer muchas reservas (`usuario_id`). Es la relación **nueva**. La columna admite `NULL` para que las reservas antiguas (hechas antes del login) no se rompan.
- **`USUARIOS 1 ──── ∞ REGISTRO_LOGIN`:** un usuario tiene muchos intentos de acceso. `usuario_id` puede ser `NULL` cuando alguien escribe un correo que no existe (se guarda igual el intento). Con `ON DELETE SET NULL`, si se borra un usuario su historial se conserva.
- **Regla de días ocupados:** `RESERVAS` tiene un **índice único `(tour_id, fecha)`**: un mismo tour no puede tener dos reservas en la misma fecha (un grupo por día). Cada tour tiene sus propios días; el mismo día en otro tour sí se puede reservar.
- **Efecto colateral controlado:** al insertar una reserva, el backend también actualiza `tours.cupos`.

---

### 1.2. Mapa de Relaciones entre Frontend, Backend y Base de Datos

Qué página de React llama a qué ruta de Express y qué tabla toca:

| Página (`web-turismo`) | Ruta React | Quién puede entrar | Petición HTTP | Ruta Backend | Operación en Supabase |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `Inicio.jsx` | `/` | Todos | Ninguna | — | — |
| `Tours.jsx` | `/tours` | Todos | `GET /tours` o `?buscar=...` | `app.get('/tours')` | `SELECT` en `tours` (con `ilike` si se busca) |
| `DetalleTour.jsx` | `/tour/:id` | Todos | `GET /tours/:id` | `app.get('/tours/:id')` | `SELECT … WHERE id` en `tours` |
| `Login.jsx` | `/login` | Todos | `POST /auth/login` | `router.post('/login')` | `SELECT` en `usuarios` + `INSERT` en `registro_login` |
| `Registro.jsx` | `/registro` | Todos | `POST /auth/registro` | `router.post('/registro')` | `INSERT` en `usuarios` |
| `Reserva.jsx` | `/reserva/:id` | **Con sesión** (turista o admin) | 1) `GET /tours/:id`<br>2) `GET /tours/:id/fechas-ocupadas`<br>3) `POST /reservas` **+ token** | 1) `app.get('/tours/:id')`<br>2) `app.get('/tours/:id/fechas-ocupadas')`<br>3) `app.post('/reservas')` | 1) `SELECT` en `tours`<br>2) `SELECT fecha` en `reservas`<br>3) `SELECT` del día + `INSERT` en `reservas` (con `usuario_id`) + `UPDATE cupos` |
| `NuevoTour.jsx` | `/nuevo` | **Solo admin** | `POST /tours` **+ token** | `app.post('/tours')` | `INSERT` en `tours` |
| `ReservasStock.jsx` | `/reservas-stock` | **Solo admin** | 1) `GET /stock`<br>2) `GET /reservas` **+ token** | 1) `app.get('/stock')`<br>2) `app.get('/reservas')` | 1) `SELECT` en `tours` y `reservas` (se suma por tour)<br>2) `SELECT` en `reservas` con el nombre y cantón del tour |
| `HistorialLogin.jsx` | `/historial-login` | **Solo admin** | `GET /auth/registros` **+ token** | `router.get('/registros')` | `SELECT` en `registro_login` |
| `NoEncontrada.jsx` | `*` | Todos | Ninguna | — | — |

> La ruta `GET /auth/me` también existe (devuelve el usuario dueño del token), pero el frontend actual no la usa; sirve para probar en Postman que un token sigue activo.

---

### 1.3. Relación entre Componentes de React (Árbol de Dependencias)

```text
index.html (<div id="root">)
 └── main.jsx
      └── <BrowserRouter>                      (activa las URLs)
           └── <AuthProvider>                  (NUEVO: guarda quién inició sesión)
                └── App.jsx (Estructura fija y <Routes>)
                     ├── Encabezado.jsx        (usa useAuth: saludo, cerrar sesión, enlaces admin)
                     ├── <main> (Renderiza UNA página según la URL):
                     │    ├── Inicio.jsx       (usa useAuth: botón admin)
                     │    ├── Tours.jsx ──────▶ TarjetaTour, AlertaMensaje, utilidades
                     │    ├── DetalleTour.jsx ▶ AlertaMensaje, utilidades
                     │    ├── Login.jsx ──────▶ CampoFormulario, AlertaMensaje, useAuth, utilidades
                     │    ├── Registro.jsx ───▶ CampoFormulario, AlertaMensaje, useAuth, utilidades
                     │    ├── <RutaProtegida>
                     │    │     └── Reserva.jsx ───▶ CampoFormulario, AlertaMensaje, useAuth (fetchAuth), utilidades
                     │    ├── <RutaProtegida rol="admin">
                     │    │     ├── NuevoTour.jsx ──▶ CampoFormulario, AlertaMensaje, useAuth (fetchAuth)
                     │    │     ├── ReservasStock.jsx ▶ AlertaMensaje, useAuth (fetchAuth), utilidades (fechaLegible)
                     │    │     └── HistorialLogin.jsx ▶ AlertaMensaje, useAuth (fetchAuth)
                     │    └── NoEncontrada.jsx
                     └── PiePagina.jsx
```

**Backend (`api-turismo`):**

```text
.env (PORT, SUPABASE_URL, SUPABASE_KEY, SUPABASE_SERVICE_KEY, JWT_SECRET, JWT_EXPIRES_IN)
 ├── supabase.js ───────── cliente con clave pública ─────┐
 ├── supabaseAdmin.js ──── cliente con clave de servicio ─┼──┐
 ├── config.js ─────────── JWT_SECRET y JWT_EXPIRES_IN ───┼──┼──┐
 │                                                        │  │  │
 ├── middleware/auth.js ── requiereAuth, requiereRol ◀────┼──┼──┤ (usa config)
 ├── routes/auth.js ────── /auth/* ◀──────────────────────┼──┘  │ (usa supabaseAdmin, config, middleware)
 ├── scripts/crear-admin.js (se ejecuta a mano) ◀─────────┼─────┘ (usa supabaseAdmin)
 └── index.js ─────────── arranca Express, monta /auth y expone /tours y /reservas ◀─┘ (usa supabase, routes/auth, middleware)
```

- **Frontend (`web-turismo`):** es lo que ve el usuario. Nunca se conecta directo a la base de datos; le pide los datos al Backend con `fetch()`.
- **Backend (`api-turismo`):** es el intermediario (API REST). Valida reglas de negocio **y ahora también quién eres y qué puedes hacer**.
- **Base de Datos (`Supabase`):** PostgreSQL en la nube.

### 1.4. Glosario rápido (para no trabarte en la sustentación)

| Término | Explicación corta |
| :--- | :--- |
| **Autenticación** | Comprobar **quién eres** (correo + contraseña). |
| **Autorización** | Comprobar **qué puedes hacer** (por tu rol: turista o admin). |
| **JWT** (*JSON Web Token*) | Una "pulsera" digital firmada que el servidor entrega al iniciar sesión. Lleva dentro tu id, nombre, rol y cuándo vence. Tiene 3 partes: `cabecera.contenido.firma`. |
| **Token temporal** | El JWT trae una fecha de vencimiento (`exp`). Aquí dura **1 hora**; después el backend lo rechaza. |
| **Firma (HS256)** | El servidor firma el token con `JWT_SECRET`. Si alguien cambia el contenido, la firma deja de coincidir y el token se rechaza. |
| **Hash / bcrypt** | La contraseña nunca se guarda: se guarda un resumen irreversible (`password_hash`). bcrypt es lento a propósito (costo 12) para frenar ataques de fuerza bruta. |
| **Middleware** | Función que se ejecuta **antes** del código de la ruta y puede dejar pasar (`next()`) o frenar (`res.status(401)`). |
| **Bearer** | Forma de enviar el token: cabecera `Authorization: Bearer <token>`. |
| **401 vs 403** | `401` = "no sabemos quién eres / token vencido o inválido". `403` = "sabemos quién eres, pero no tienes permiso". |
| **Context (React)** | Mecanismo para compartir datos (la sesión) con todos los componentes sin pasarlos de padre a hijo. |
| **RLS** | *Row Level Security* de PostgreSQL: reglas de acceso por fila. Activado y sin políticas = nadie accede con la clave pública. |

### 1.5. Diagrama de casos de uso

Un **caso de uso** describe algo que un **actor** (quien usa el sistema) quiere lograr. En este proyecto hay tres actores de personas y dos "actores técnicos":

| Actor | Quién es | Cómo se identifica |
| :--- | :--- | :--- |
| **Visitante** | Cualquier persona que abre el sitio sin iniciar sesión | No tiene token |
| **Turista** | Visitante que creó una cuenta e inició sesión | Token con `rol: turista` |
| **Administrador** | Personal de la agencia | Token con `rol: admin` (creado con `crear-admin.js`) |
| **Reloj / token** | El tiempo: el token vence a la hora | `exp` dentro del JWT |
| **Personal técnico** | Quien tiene acceso a la terminal del servidor | Ejecuta `node scripts/crear-admin.js` |

**Herencia entre actores:** el Turista puede hacer todo lo del Visitante, y el Administrador puede hacer todo lo del Turista (también puede reservar) más sus funciones propias.

#### Diagrama (texto, se ve en cualquier editor)

```text
 ╔════════════════════════════════════════════════════════════════════════════════════════╗
 ║                         SISTEMA  "Turismo en Imbabura"                                 ║
 ╚════════════════════════════════════════════════════════════════════════════════════════╝

  ┌─────────────┐
  │  VISITANTE  │──── (CU01) Ver la lista de tours
  │ (sin sesión)│──── (CU02) Buscar tours por nombre o cantón
  │             │──── (CU03) Ver el detalle de un tour ·········«include»········▶ (CU04) Ver días ocupados del tour
  │             │──── (CU05) Crear cuenta de turista (la cuenta nueva queda con la sesión iniciada)
  │             │──── (CU06) Iniciar sesión ············«include»····▶ (CU07) Registrar el intento en el historial
  └──────▲──────┘
         │  hereda (el Turista puede hacer todo lo del Visitante)
  ┌──────┴──────┐
  │   TURISTA   │──── (CU08) Reservar un tour ·········«include»········▶ (CU09) Validar fecha, día libre y cupos
  │ (con sesión)│                                 ·····«include»········▶ (CU10) Calcular el total en el servidor
  │             │──── (CU11) Cerrar sesión
  └──────▲──────┘
         │  hereda (el Administrador puede hacer todo lo del Turista)
  ┌──────┴──────┐
  │    ADMIN    │──── (CU12) Registrar un tour nuevo
  │ (personal)  │──── (CU13) Consultar reservas y stock (stock por tour y tours reservados)
  │             │──── (CU14) Consultar el historial de accesos
  └─────────────┘

  ┌─────────────┐
  │ RELOJ/TOKEN │──── (CU15) Cerrar la sesión automáticamente cuando vence el token (1 hora)
  └─────────────┘

  ┌─────────────┐
  │  PERSONAL   │──── (CU16) Crear o actualizar un administrador (script de terminal)
  │  TÉCNICO    │
  └─────────────┘
```

Cómo leerlo: una línea `────` une al actor con lo que puede hacer. `«include»` significa "este caso de uso **siempre** usa a este otro" (por ejemplo, reservar siempre valida el día y calcula el total). La flecha `▲` indica herencia (el de arriba es el "padre").

#### Diagrama (Mermaid, para GitHub, Notion o VS Code con extensión de Mermaid)

```mermaid
flowchart LR
  V(["Visitante"]):::actor
  T(["Turista"]):::actor
  A(["Administrador"]):::actor
  R(["Reloj / token"]):::actor
  P(["Personal técnico"]):::actor

  T -. hereda .-> V
  A -. hereda .-> T

  subgraph S["Sistema: Turismo en Imbabura"]
    CU01(["Ver lista de tours"])
    CU02(["Buscar tours"])
    CU03(["Ver detalle de un tour"])
    CU04(["Ver días ocupados"])
    CU05(["Crear cuenta"])
    CU06(["Iniciar sesión"])
    CU07(["Registrar intento en el historial"])
    CU08(["Reservar un tour"])
    CU09(["Validar fecha, día libre y cupos"])
    CU10(["Calcular total"])
    CU11(["Cerrar sesión"])
    CU12(["Registrar tour nuevo"])
    CU13(["Consultar reservas y stock"])
    CU14(["Consultar historial de accesos"])
    CU15(["Cerrar sesión al vencer el token"])
    CU16(["Crear administrador (script)"])
  end

  V --- CU01
  V --- CU02
  V --- CU03
  V --- CU05
  V --- CU06
  T --- CU08
  T --- CU11
  A --- CU12
  A --- CU13
  A --- CU14
  R --- CU15
  P --- CU16

  CU03 -. include .-> CU04
  CU06 -. include .-> CU07
  CU08 -. include .-> CU09
  CU08 -. include .-> CU10

  classDef actor fill:#e7f1ff,stroke:#0a58ca,color:#000
```

#### Especificación breve de los casos de uso

| ID | Caso de uso | Actor | Condición previa | Resultado o error posible | Dónde está en el código |
| :--- | :--- | :--- | :--- | :--- | :--- |
| CU01 | Ver la lista de tours | Visitante | Ninguna | Lista de tours con cupos | `GET /tours`, `Tours.jsx` |
| CU02 | Buscar tours | Visitante | Ninguna | Tours cuyo nombre o cantón contiene el texto | `GET /tours?buscar=`, `Tours.jsx` |
| CU03 | Ver el detalle de un tour | Visitante | Ninguna | Ficha del tour; `404` si no existe | `GET /tours/:id`, `DetalleTour.jsx` |
| CU04 | Ver días ocupados | Visitante | El tour existe | Fechas en que el tour ya está reservado | `GET /tours/:id/fechas-ocupadas`, `Reserva.jsx` |
| CU05 | Crear cuenta | Visitante | Correo no registrado | Cuenta `turista` y sesión iniciada; `409` si el correo ya existe | `POST /auth/registro`, `Registro.jsx` |
| CU06 | Iniciar sesión | Visitante | Tener cuenta | Token de 1 hora; `401` si los datos son incorrectos; `429` si hay demasiados intentos | `POST /auth/login`, `Login.jsx` |
| CU07 | Registrar el intento en el historial | Sistema (incluido en CU06) | Se intentó iniciar sesión | Fila en `registro_login` (éxito o fallo) | `registrarAcceso` en `routes/auth.js` |
| CU08 | Reservar un tour | Turista o Admin | Tener sesión; el tour tiene cupos | Reserva guardada y cupos descontados; `401` sin sesión; `400` datos inválidos o sin cupos; `409` día ocupado | `POST /reservas`, `Reserva.jsx` |
| CU09 | Validar fecha, día libre y cupos | Sistema (incluido en CU08) | Se envía una reserva | Rechaza fechas pasadas, días ocupados y más personas que cupos | `POST /reservas` (`index.js`) |
| CU10 | Calcular el total | Sistema (incluido en CU08) | Datos válidos | `total = precio × personas`, calculado en el servidor | `POST /reservas` (`index.js`) |
| CU11 | Cerrar sesión | Turista o Admin | Tener sesión | Se borra el token del navegador | `cerrarSesion`, `Encabezado.jsx` |
| CU12 | Registrar un tour nuevo | Admin | Sesión con rol `admin` | Tour creado; `403` si no es admin | `POST /tours`, `NuevoTour.jsx` |
| CU13 | Consultar reservas y stock | Admin | Sesión con rol `admin` | Tabla de stock y tabla de tours reservados; `403` si no es admin | `GET /stock`, `GET /reservas`, `ReservasStock.jsx` |
| CU14 | Consultar el historial de accesos | Admin | Sesión con rol `admin` | Intentos de login, filtrables por resultado | `GET /auth/registros`, `HistorialLogin.jsx` |
| CU15 | Cerrar la sesión al vencer el token | Reloj / token | Haber iniciado sesión | Vuelve al login con el aviso "Tu sesión expiró" | `AuthContext.jsx` |
| CU16 | Crear o actualizar un administrador | Personal técnico | Acceso a la terminal y a `SUPABASE_SERVICE_KEY` | Usuario con rol `admin` | `scripts/crear-admin.js` |

---


## 2. Base de Datos (4 scripts SQL)

Se ejecutan en **Supabase → SQL Editor**, **en este orden**: `database.sql` → `database_auth.sql` → `database_registro_login.sql` → `database_dias_ocupados.sql`.

### 2.1. `api-turismo/database.sql` (tours y reservas, sin cambios)

```sql
5: -- 1. Crear tabla de tours
6: CREATE TABLE IF NOT EXISTS tours (
7:     id SERIAL PRIMARY KEY,
8:     nombre TEXT NOT NULL,
9:     canton TEXT NOT NULL,
10:     tipo TEXT NOT NULL,
11:     precio NUMERIC NOT NULL,
12:     cupos INTEGER NOT NULL,
13:     descripcion TEXT NOT NULL,
14:     imagen_url TEXT,
15:     imagen_alt TEXT
16: );
```
- **Línea 6 (`CREATE TABLE IF NOT EXISTS tours`):** crea la tabla solo si no existe (puedes correr el script dos veces sin error).
- **Línea 7 (`id SERIAL PRIMARY KEY`):** identificador numérico autoincremental (1, 2, 3…), Clave Primaria.
- **Líneas 8–13:** columnas obligatorias (`NOT NULL`). `NUMERIC` para dinero (`precio`), `INTEGER` para enteros (`cupos`).
- **Líneas 14–15 (`imagen_url`, `imagen_alt`):** la URL de la foto y su texto alternativo (accesibilidad). Pueden ser nulos.

```sql
18: -- 2. Crear tabla de reservas (Relación 1 a muchos con tours)
19: CREATE TABLE IF NOT EXISTS reservas (
20:     id SERIAL PRIMARY KEY,
21:     tour_id INTEGER REFERENCES tours(id) NOT NULL,
22:     nombre TEXT NOT NULL,
23:     correo TEXT NOT NULL,
24:     fecha DATE NOT NULL,
25:     personas INTEGER NOT NULL,
26:     total NUMERIC NOT NULL,
27:     created_at TIMESTAMP DEFAULT NOW()
28: );
```
- **Línea 21 (`tour_id INTEGER REFERENCES tours(id) NOT NULL`):** **Clave Foránea**. Crea la relación 1 a muchos y evita reservar un tour que no existe.
- **Línea 24 (`fecha DATE`):** fecha en formato `AAAA-MM-DD`.
- **Línea 27 (`created_at TIMESTAMP DEFAULT NOW()`):** se llena sola con la fecha y hora de la reserva.

Las líneas 30–34 y siguientes insertan los 8 tours reales de Imbabura (cantones Cotacachi, Otavalo, Ibarra y Antonio Ante; tipos `lago`, `cascada`, `mercado`, `montana`).

```sql
36:     25.00,
37:     15,
38:     'Recorrido guiado por el sendero del cráter volcánico de Cuicocha con paseo en lancha alrededor de los islotes Yerovi y Teodoro Wolf.',
39:     'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80',
```
- **`DISABLE ROW LEVEL SECURITY`:** para `tours` y `reservas` se desactiva RLS, así Express puede leer y escribir con la clave pública durante el proyecto académico. **No se hace igual con `usuarios` y `registro_login`** (ver abajo).

### 2.2. `api-turismo/database_auth.sql` (NUEVO: usuarios)

```sql
6: -- 1. Tabla de usuarios (turistas y personal de la agencia)
7: CREATE TABLE IF NOT EXISTS usuarios (
8:     id SERIAL PRIMARY KEY,
9:     nombre TEXT NOT NULL,
10:     correo TEXT NOT NULL UNIQUE CHECK (correo = lower(correo)),
11:     password_hash TEXT NOT NULL,
12:     rol TEXT NOT NULL DEFAULT 'turista' CHECK (rol IN ('turista', 'admin')),
13:     created_at TIMESTAMP DEFAULT NOW()
14: );
15:
16: -- 2. Seguridad: RLS activado y SIN políticas.
17: -- Así la clave pública (anon) no puede leer ni modificar esta tabla.
18: -- Solo el backend puede usarla, con la clave de servicio (SUPABASE_SERVICE_KEY).
19: ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
20:
21: -- 3. Cada reserva queda ligada al usuario que la hizo
22: ALTER TABLE reservas ADD COLUMN IF NOT EXISTS usuario_id INTEGER REFERENCES usuarios(id);
```
- **Línea 7:** tabla `usuarios`. Guarda a **todos**: turistas y personal de la agencia.
- **Línea 10 (`correo TEXT NOT NULL UNIQUE CHECK (correo = lower(correo))`):**
  - `UNIQUE`: no pueden existir dos cuentas con el mismo correo (la base de datos lo garantiza aunque falle el código).
  - `CHECK (correo = lower(correo))`: obliga a guardar el correo en minúsculas, para que `Ana@x.com` y `ana@x.com` no sean cuentas distintas.
- **Línea 11 (`password_hash`):** aquí va el hash de bcrypt, **nunca la contraseña**.
- **Línea 12 (`rol ... DEFAULT 'turista' CHECK (rol IN ('turista','admin'))`):** solo acepta esos dos valores; si no se indica, es `turista`.
- **Línea 19 (`ENABLE ROW LEVEL SECURITY` sin políticas):** con RLS activo y ninguna política, la clave pública (`anon`) **no puede leer ni escribir** esta tabla. Solo el backend, con la clave de servicio, tiene acceso. Así, aunque alguien robe la clave pública (que viaja en el frontend de muchos proyectos), no verá los hashes.
- **Línea 22 (`ALTER TABLE reservas ADD COLUMN IF NOT EXISTS usuario_id ... REFERENCES usuarios(id)`):** liga cada reserva con el usuario que la hizo. Admite `NULL` para no romper reservas antiguas.

### 2.3. `api-turismo/database_registro_login.sql` (NUEVO: historial de accesos)

```sql
6: CREATE TABLE IF NOT EXISTS registro_login (
7:     id SERIAL PRIMARY KEY,
8:     usuario_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL, -- vacío si el correo no existe
9:     correo TEXT NOT NULL,           -- correo que se escribió en el login
10:     exito BOOLEAN NOT NULL,         -- true = entró, false = intento fallido
11:     motivo TEXT,                    -- 'Inicio de sesión correcto', 'Contraseña incorrecta', 'Correo no registrado'
12:     ip TEXT,
13:     user_agent TEXT,                -- navegador y sistema desde donde se intentó
14:     creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
15: );
16:
17: CREATE INDEX IF NOT EXISTS registro_login_creado_en_idx ON registro_login (creado_en DESC);
18:
19: -- Igual que "usuarios": RLS activado y SIN políticas.
20: -- Solo el backend (clave de servicio) puede leer o escribir aquí.
21: ALTER TABLE registro_login ENABLE ROW LEVEL SECURITY;
```
- **Línea 8 (`usuario_id ... ON DELETE SET NULL`):** si el correo no existe queda vacío; si luego se borra el usuario, el historial se conserva con `usuario_id` en `NULL` en lugar de borrarse o dar error.
- **Línea 9 (`correo`):** el correo escrito en el login, aunque no exista en `usuarios`.
- **Línea 10 (`exito BOOLEAN`):** `true` = entró, `false` = intento fallido.
- **Línea 11 (`motivo`):** texto como "Contraseña incorrecta" o "Correo no registrado". Es el **único lugar** donde se distingue el motivo; al usuario siempre se le da un mensaje genérico (ver 3.5).
- **Líneas 12–13 (`ip`, `user_agent`):** la IP y el navegador desde donde se intentó. La página de historial **ya no los muestra**, pero el backend todavía los guarda.
- **Línea 14 (`creado_en TIMESTAMPTZ`):** fecha y hora **con zona horaria** (por eso el frontend la convierte a hora local).
- **Línea 17 (`CREATE INDEX ... (creado_en DESC)`):** acelera la consulta "los más recientes primero".
- **Línea 21:** igual que `usuarios`, RLS activado y sin políticas.

### 2.4. `api-turismo/database_dias_ocupados.sql` (NUEVO: un grupo por día)

```sql
6: -- Un tour solo admite UNA reserva (un grupo) por día.
7: -- El backend ya lo revisa antes de guardar; este índice lo garantiza también en la base de datos,
8: -- por si dos personas intentan reservar el mismo día exactamente al mismo tiempo.
9: CREATE UNIQUE INDEX IF NOT EXISTS reservas_tour_fecha_unico ON reservas (tour_id, fecha);
10:
11: -- Si el comando falla porque ya existen reservas repetidas (mismo tour y misma fecha),
12: -- por ejemplo de tus pruebas, búscalas con:
13: --   SELECT tour_id, fecha, COUNT(*) FROM reservas GROUP BY tour_id, fecha HAVING COUNT(*) > 1;
14: -- Borra o cambia de fecha las repetidas y vuelve a ejecutar este script.
15:
```
- **Línea 9 (`CREATE UNIQUE INDEX ... ON reservas (tour_id, fecha)`):** un índice único sobre **dos columnas a la vez**. Puede haber muchas reservas con el mismo `tour_id` y muchas con la misma `fecha`, pero **nunca dos con la misma pareja** `(tour_id, fecha)`. Es decir: cada tour tiene a lo sumo una reserva por día.
- **Por qué si el backend ya revisa:** el backend consulta "¿ya hay reserva ese día?" antes de guardar, pero si **dos personas** envían la misma fecha **exactamente al mismo tiempo**, las dos consultas podrían ver el día libre. El índice único es el árbitro final: la segunda inserción falla con el código `23505` y el backend la convierte en un 409 (ver 3.7).
- **Líneas 11–14:** si el comando falla porque ya existen reservas repetidas (por ejemplo, de tus pruebas con Postman), el propio script indica cómo encontrarlas con un `GROUP BY ... HAVING COUNT(*) > 1`. Hay que borrar o cambiar de fecha las repetidas y volver a ejecutarlo.
- **Si olvidas ejecutarlo:** la validación del backend igual funciona; solo se pierde la protección contra la reserva simultánea.

---

## 3. Backend (`api-turismo/`)

### 3.1. Conexión pública a Supabase (`api-turismo/supabase.js`, sin cambios)

```javascript
1: // Cargar variables de entorno desde el archivo .env
2: require('dotenv').config();
3: const { createClient } = require('@supabase/supabase-js');
4:
5: // Leer la URL y la clave de Supabase desde las variables de entorno
6: const supabaseUrl = process.env.SUPABASE_URL;
7: const supabaseKey = process.env.SUPABASE_KEY;
8:
9: // Inicializar el cliente de Supabase
10: const supabase = createClient(supabaseUrl, supabaseKey);
11:
12: // Exportar la conexión para usarla en index.js
13: module.exports = supabase;
```
- **Línea 2:** carga las variables del archivo `.env` en `process.env`.
- **Línea 3:** importa `createClient` de la librería oficial de Supabase.
- **Líneas 6–7:** lee la URL del proyecto y la clave pública (`SUPABASE_KEY`). Nunca se escriben en el código para no filtrarlas a GitHub.
- **Línea 10:** crea el cliente `supabase`, con el que se hacen `.select()`, `.insert()` y `.update()`.
- **Línea 13:** lo exporta para usarlo en `index.js`.

---

### 3.2. Configuración del token (`api-turismo/config.js`, NUEVO)

```javascript
1: // Configuración de la autenticación (se lee del archivo .env)
2: require('dotenv').config();
3:
4: const JWT_SECRET = process.env.JWT_SECRET;
5:
6: // Si no hay un secreto largo, el servidor no arranca: un secreto débil permitiría falsificar tokens.
7: if (!JWT_SECRET || JWT_SECRET.length < 32) {
8:   console.error(
9:     'Falta JWT_SECRET en el archivo .env (mínimo 32 caracteres).\n' +
10:       'Genera uno con: node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"'
11:   );
12:   process.exit(1);
13: }
14:
15: module.exports = {
16:   JWT_SECRET,
17:   // Duración del token temporal. Ejemplos: 15m, 1h, 8h
18:   JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '1h'
19: };
```
- **Línea 4:** lee `JWT_SECRET` del `.env`. Es la "llave maestra" con la que el servidor **firma** los tokens.
- **Línea 7:** si falta o tiene menos de 32 caracteres, el servidor **no arranca** (`process.exit(1)` en la línea 12). Es el patrón *fail fast*: un secreto débil permitiría que alguien fabrique tokens falsos, así que es mejor detenerse que correr inseguro.
- **Líneas 9–11:** el mensaje de error incluye el comando para generar un secreto seguro de 48 bytes aleatorios.
- **Líneas 15–19:** exporta el secreto y la duración del token. `JWT_EXPIRES_IN` vale lo que diga el `.env` o `'1h'` por defecto (`15m`, `8h`, etc.).

---

### 3.3. Conexión con clave de servicio (`api-turismo/supabaseAdmin.js`, NUEVO)

```javascript
5: require('dotenv').config();
6: const { createClient } = require('@supabase/supabase-js');
7:
8: const supabaseUrl = process.env.SUPABASE_URL;
9: const serviceKey = process.env.SUPABASE_SERVICE_KEY;
10:
11: if (!serviceKey) {
12:   console.error(
13:     'Falta SUPABASE_SERVICE_KEY en el archivo .env.\n' +
14:       'La encuentras en Supabase → Project Settings → API (clave "service_role" o "secret").'
15:   );
16:   process.exit(1);
17: }
18:
19: module.exports = createClient(supabaseUrl, serviceKey, {
20:   auth: { persistSession: false, autoRefreshToken: false }
21: });
```
- **Línea 9:** lee `SUPABASE_SERVICE_KEY` (clave `service_role` / `secret`). Tiene **poder total** sobre la base de datos: solo vive en el `.env` del backend, jamás en el frontend ni en Git.
- **Líneas 11–17:** si falta, el servidor no arranca y explica dónde encontrarla.
- **Líneas 19–21:** crea el cliente con `persistSession: false` y `autoRefreshToken: false`. Esas opciones son para apps con usuarios de Supabase Auth en el navegador; en un servidor no tiene sentido guardar sesiones.
- **Para qué sirve:** es el único cliente que puede leer `usuarios` y `registro_login` (RLS activado sin políticas).

---

### 3.4. Guardias de seguridad (`api-turismo/middleware/auth.js`, NUEVO)

```javascript
1: const jwt = require('jsonwebtoken');
2: const { JWT_SECRET } = require('../config');
3:
4: // Exige un token válido en la cabecera:  Authorization: Bearer <token>
5: // Si todo está bien, deja los datos del usuario en req.usuario.
6: function requiereAuth(req, res, next) {
7:   const coincidencia = /^Bearer\s+(\S+)$/i.exec(req.headers.authorization || '');
8:
9:   if (!coincidencia) {
10:     return res.status(401).json({ error: 'Debes iniciar sesión.', codigo: 'NO_AUTENTICADO' });
11:   }
12:
13:   try {
14:     // Solo aceptamos HS256: evita tokens firmados con otro algoritmo (por ejemplo "none").
15:     const payload = jwt.verify(coincidencia[1], JWT_SECRET, { algorithms: ['HS256'] });
16:     req.usuario = { id: Number(payload.sub), nombre: payload.nombre, rol: payload.rol };
17:     return next();
18:   } catch (err) {
19:     if (err.name === 'TokenExpiredError') {
20:       return res
21:         .status(401)
22:         .json({ error: 'Tu sesión expiró. Inicia sesión de nuevo.', codigo: 'TOKEN_EXPIRADO' });
23:     }
24:     return res
25:       .status(401)
26:       .json({ error: 'Sesión no válida. Inicia sesión de nuevo.', codigo: 'TOKEN_INVALIDO' });
27:   }
28: }
29:
30: // Exige que el usuario (ya autenticado) tenga uno de los roles indicados. Va después de requiereAuth.
31: function requiereRol(...rolesPermitidos) {
32:   return (req, res, next) => {
33:     if (!req.usuario || !rolesPermitidos.includes(req.usuario.rol)) {
34:       return res
35:         .status(403)
36:         .json({ error: 'No tienes permiso para realizar esta acción.', codigo: 'SIN_PERMISO' });
37:     }
38:     return next();
39:   };
40: }
41:
42: module.exports = { requiereAuth, requiereRol };
```
**`requiereAuth(req, res, next)`** (líneas 6–28) responde a "¿quién eres?":

- **Línea 7:** busca en la cabecera `Authorization` el formato `Bearer <token>` con una expresión regular. `(\S+)` captura el token; la bandera `i` ignora mayúsculas en "Bearer". Si la cabecera no existe usa `''` y no coincide.
- **Líneas 9–11:** sin token → **401** con `codigo: 'NO_AUTENTICADO'`.
- **Línea 15 (`jwt.verify`):** hace **dos comprobaciones a la vez**: que la **firma** sea correcta (nadie alteró el contenido) y que el token **no haya vencido**. Si algo falla, lanza una excepción. `{ algorithms: ['HS256'] }` fija el algoritmo permitido para evitar el truco de tokens sin firma (`alg: none`).
- **Línea 16:** si todo está bien, guarda en `req.usuario` los datos del token (`sub` es el id, viene como texto, por eso `Number(...)`). **Las rutas siguientes leen `req.usuario`, nunca un id enviado por el cliente.**
- **Línea 17 (`next()`):** deja pasar a la siguiente función.
- **Líneas 19–23:** si el error es `TokenExpiredError` → 401 `TOKEN_EXPIRADO` ("Tu sesión expiró"). Esto es lo que hace que el token sea **temporal**.
- **Líneas 24–26:** cualquier otro fallo (firma falsa, token roto) → 401 `TOKEN_INVALIDO`.

**`requiereRol(...rolesPermitidos)`** (líneas 31–40) responde a "¿puedes hacer esto?":

- Es una **función que devuelve una función** (*closure*): `requiereRol('admin')` crea el middleware ya configurado con la lista `['admin']`.
- **Línea 33:** si no hay `req.usuario` o su rol no está en la lista → **403** `SIN_PERMISO`.
- Debe ir **después** de `requiereAuth`, porque necesita que `req.usuario` ya exista.

---

### 3.5. Rutas de autenticación (`api-turismo/routes/auth.js`, NUEVO)

#### Importaciones, constantes y limitador (líneas 1–25)

```javascript
1: const express = require('express');
2: const bcrypt = require('bcryptjs');
3: const jwt = require('jsonwebtoken');
4: const { rateLimit } = require('express-rate-limit');
5: const supabaseAdmin = require('../supabaseAdmin');
6: const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config');
7: const { requiereAuth, requiereRol } = require('../middleware/auth');
8:
9: const router = express.Router();
10:
11: const COSTO_BCRYPT = 12;
12: const correoRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
13:
14: // Hash de mentira para comparar cuando el correo no existe: así la respuesta tarda lo mismo
15: // y nadie puede averiguar qué correos están registrados.
16: const HASH_FALSO = bcrypt.hashSync('contrasena-falsa-para-igualar-tiempos', COSTO_BCRYPT);
17:
18: // Máximo 20 intentos cada 15 minutos por IP (frena ataques de fuerza bruta)
19: const limitador = rateLimit({
20:   windowMs: 15 * 60 * 1000,
21:   limit: 20,
22:   standardHeaders: 'draft-7',
23:   legacyHeaders: false,
24:   message: { error: 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.' }
25: });
```
- **Líneas 2–4:** `bcryptjs` (hash de contraseñas), `jsonwebtoken` (crear/verificar tokens) y `express-rate-limit` (límite de intentos).
- **Línea 9 (`express.Router()`):** un "mini servidor" con sus propias rutas. En `index.js` se monta bajo el prefijo `/auth`, así `router.post('/login')` queda como `POST /auth/login`.
- **Línea 11 (`COSTO_BCRYPT = 12`):** cuántas veces se repite el hash (2¹² rondas). Más alto = más seguro y más lento.
- **Línea 16 (`HASH_FALSO`):** se calcula una vez al arrancar. Se usa en el login cuando el correo **no existe**, para que bcrypt trabaje igual y la respuesta tarde lo mismo. Así nadie puede descubrir qué correos están registrados midiendo tiempos (ataque de *timing*).
- **Líneas 19–25 (`limitador`):** máximo **20 intentos por IP cada 15 minutos** en registro y login. Frena ataques de fuerza bruta. Al pasarse, responde 429 con el mensaje de la línea 24.

#### Funciones auxiliares (líneas 27–60)

```javascript
27: // Crea el token temporal. Dentro viaja el id (sub), el nombre y el rol; expira según JWT_EXPIRES_IN.
28: function crearToken(usuario) {
29:   return jwt.sign({ nombre: usuario.nombre, rol: usuario.rol }, JWT_SECRET, {
30:     algorithm: 'HS256',
31:     subject: String(usuario.id),
32:     expiresIn: JWT_EXPIRES_IN
33:   });
34: }
35:
36: // Datos del usuario que sí se pueden enviar al frontend (nunca el password_hash)
37: function usuarioPublico(u) {
38:   return { id: u.id, nombre: u.nombre, correo: u.correo, rol: u.rol };
39: }
40:
41: // Guarda un intento de login (correcto o fallido) en la tabla registro_login.
42: // Nunca se guarda la contraseña. Si falla el guardado solo se anota en consola:
43: // el login del usuario no debe romperse por culpa del historial.
44: async function registrarAcceso(req, { usuario_id = null, correo, exito, motivo }) {
45:   try {
46:     const { error } = await supabaseAdmin.from('registro_login').insert([
47:       {
48:         usuario_id,
49:         correo: String(correo).slice(0, 254),
50:         exito,
51:         motivo,
52:         ip: req.ip || null,
53:         user_agent: String(req.headers['user-agent'] || '').slice(0, 255) || null
54:       }
55:     ]);
56:     if (error) console.error('No se pudo guardar el registro de login:', error.message);
57:   } catch (err) {
58:     console.error('No se pudo guardar el registro de login:', err.message);
59:   }
60: }
```
- **`crearToken(usuario)` (líneas 28–34):** firma un JWT con `nombre` y `rol` en el contenido; `subject` pone el `id` en el campo estándar `sub`; `expiresIn` agrega `exp` (vencimiento). El token final se ve así por dentro:
  ```json
  { "nombre": "Ana Pérez", "rol": "turista", "sub": "7", "iat": 1765000000, "exp": 1765003600 }
  ```
  (`iat` = emitido a las…, `exp` = vence a las… ; 3600 s = 1 hora.)
- **`usuarioPublico(u)` (líneas 37–39):** elige solo `id, nombre, correo, rol`. **Nunca se envía `password_hash`** al navegador.
- **`registrarAcceso(req, {...})` (líneas 44–60):** guarda un intento de login en `registro_login`.
  - `correo.slice(0, 254)` y `user-agent.slice(0, 255)`: recortan para que nadie llene la tabla con textos gigantes.
  - **Nunca se guarda la contraseña.**
  - Todo va dentro de `try/catch`: si el historial falla, solo se anota en consola y **el login del usuario sigue funcionando**.

#### `POST /auth/registro` (líneas 62–105)

```javascript
62: // ==========================================
63: // POST /auth/registro - Crear cuenta de turista
64: // ==========================================
65: router.post('/registro', limitador, async (req, res) => {
66:   try {
67:     const { nombre, correo, password } = req.body || {};
68:     const nombreLimpio = String(nombre ?? '').trim();
69:     const correoLimpio = String(correo ?? '').trim().toLowerCase();
70:     const clave = typeof password === 'string' ? password : '';
71:
72:     if (nombreLimpio.length < 2 || nombreLimpio.length > 100) {
73:       return res.status(400).json({ error: 'El nombre debe tener entre 2 y 100 caracteres.' });
74:     }
75:     if (!correoRegex.test(correoLimpio) || correoLimpio.length > 254) {
76:       return res.status(400).json({ error: 'El correo no es válido.' });
77:     }
78:     // bcrypt solo usa los primeros 72 bytes de la contraseña
79:     if (clave.length < 8 || Buffer.byteLength(clave, 'utf8') > 72) {
80:       return res.status(400).json({ error: 'La contraseña debe tener entre 8 y 72 caracteres.' });
81:     }
82:
83:     const password_hash = await bcrypt.hash(clave, COSTO_BCRYPT);
84:
85:     // El rol NUNCA se lee del body: toda cuenta creada desde la web es "turista".
86:     const { data, error } = await supabaseAdmin
87:       .from('usuarios')
88:       .insert([{ nombre: nombreLimpio, correo: correoLimpio, password_hash, rol: 'turista' }])
89:       .select('id, nombre, correo, rol')
90:       .single();
91:
92:     if (error) {
93:       if (error.code === '23505') {
94:         return res.status(409).json({ error: 'Ese correo ya está registrado.' });
95:       }
96:       console.error('Error al registrar usuario:', error.message);
97:       return res.status(500).json({ error: 'Error interno del servidor' });
98:     }
99:
100:     return res.status(201).json({ token: crearToken(data), usuario: usuarioPublico(data) });
101:   } catch (err) {
102:     console.error('Error en /auth/registro:', err);
103:     return res.status(500).json({ error: 'Error interno del servidor' });
104:   }
105: });
```
- **Línea 65:** `router.post('/registro', limitador, async (req, res) => ...)`: primero pasa por el limitador, luego corre el código.
- **Línea 67:** `req.body || {}` evita un error si no llega cuerpo.
- **Líneas 68–70:** limpia los datos: `String(x ?? '')` convierte `undefined`/`null` en texto vacío, `.trim()` quita espacios y `.toLowerCase()` pone el correo en minúsculas (coincide con el `CHECK` de la base). La contraseña **no** se recorta: los espacios pueden ser parte de ella; y si no es texto se trata como vacía.
- **Líneas 72–81:** validaciones → **400** con mensaje claro (nombre 2–100 caracteres, correo válido, contraseña de 8 a 72 **bytes**: bcrypt solo usa los primeros 72, y una tilde ocupa 2 bytes, por eso se mide con `Buffer.byteLength`).
- **Línea 83 (`bcrypt.hash`):** convierte la contraseña en `password_hash`. Cada hash incluye una **sal** aleatoria, así dos usuarios con la misma contraseña tienen hashes distintos.
- **Líneas 85–90:** inserta el usuario con **`rol: 'turista'` fijo**. El rol **nunca** se lee del `body`; si alguien envía `"rol":"admin"`, se ignora. `.select('id, nombre, correo, rol')` devuelve la fila sin el hash.
- **Líneas 92–95:** el código `23505` de PostgreSQL significa "violación de UNIQUE" → **409 Conflict** "Ese correo ya está registrado".
- **Línea 100:** **201 Created** con `{ token, usuario }`. La cuenta nueva entra directo, sin pedir login otra vez.

#### `POST /auth/login` (líneas 107–156)

```javascript
107: // ==========================================
108: // POST /auth/login - Iniciar sesión y recibir el token temporal
109: // ==========================================
110: router.post('/login', limitador, async (req, res) => {
111:   try {
112:     const { correo, password } = req.body || {};
113:     const correoLimpio = String(correo ?? '').trim().toLowerCase();
114:     const clave = typeof password === 'string' ? password : '';
115:
116:     if (!correoLimpio || !clave) {
117:       return res.status(400).json({ error: 'Escribe tu correo y tu contraseña.' });
118:     }
119:
120:     const { data: usuario, error } = await supabaseAdmin
121:       .from('usuarios')
122:       .select('id, nombre, correo, rol, password_hash')
123:       .eq('correo', correoLimpio)
124:       .maybeSingle();
125:
126:     if (error) {
127:       console.error('Error al buscar usuario:', error.message);
128:       return res.status(500).json({ error: 'Error interno del servidor' });
129:     }
130:
131:     const coincide = await bcrypt.compare(clave, usuario ? usuario.password_hash : HASH_FALSO);
132:
133:     // Mismo mensaje si el correo no existe o la contraseña está mal
134:     // (el motivo exacto solo queda en el historial, que ve únicamente el admin)
135:     if (!usuario || !coincide) {
136:       registrarAcceso(req, {
137:         usuario_id: usuario ? usuario.id : null,
138:         correo: correoLimpio,
139:         exito: false,
140:         motivo: usuario ? 'Contraseña incorrecta' : 'Correo no registrado'
141:       });
142:       return res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
143:     }
144:
145:     registrarAcceso(req, {
146:       usuario_id: usuario.id,
147:       correo: correoLimpio,
148:       exito: true,
149:       motivo: 'Inicio de sesión correcto'
150:     });
151:     return res.status(200).json({ token: crearToken(usuario), usuario: usuarioPublico(usuario) });
152:   } catch (err) {
153:     console.error('Error en /auth/login:', err);
154:     return res.status(500).json({ error: 'Error interno del servidor' });
155:   }
156: });
```
- **Líneas 112–118:** limpia los datos y, si falta correo o contraseña → 400.
- **Líneas 120–124:** busca el usuario por correo. `.maybeSingle()` devuelve `null` si no existe (con `.single()` daría error).
- **Línea 131:** **siempre** ejecuta `bcrypt.compare`: contra el hash real, o contra `HASH_FALSO` si el correo no existe (igualar tiempos).
- **Líneas 135–142:** si el correo no existe **o** la contraseña no coincide, la respuesta es la **misma**: 401 "Correo o contraseña incorrectos." (así no se revela si el correo existe). El motivo exacto ("Correo no registrado" / "Contraseña incorrecta") solo se guarda en el historial, que únicamente ve el admin.
- **`registrarAcceso(...)` sin `await`:** se lanza y no se espera ("dispara y olvida"), para no hacer más lento el login.
- **Líneas 145–151:** login correcto → registra el éxito y responde **200** con `{ token, usuario }`.

#### `GET /auth/me` (líneas 158–179)

```javascript
158: // ==========================================
159: // GET /auth/me - Devuelve el usuario dueño del token (sirve para comprobar que la sesión sigue activa)
160: // ==========================================
161: router.get('/me', requiereAuth, async (req, res) => {
162:   try {
163:     const { data: usuario, error } = await supabaseAdmin
164:       .from('usuarios')
165:       .select('id, nombre, correo, rol')
166:       .eq('id', req.usuario.id)
167:       .maybeSingle();
168:
169:     if (error) {
170:       return res.status(500).json({ error: 'Error interno del servidor' });
171:     }
172:     if (!usuario) {
173:       return res.status(401).json({ error: 'Sesión no válida. Inicia sesión de nuevo.', codigo: 'TOKEN_INVALIDO' });
174:     }
175:     return res.status(200).json({ usuario: usuarioPublico(usuario) });
176:   } catch (err) {
177:     return res.status(500).json({ error: 'Error interno del servidor' });
178:   }
179: });
```
- **Línea 161:** `requiereAuth` va como segundo argumento: solo entra quien traiga un token válido.
- **Líneas 163–167:** busca en la base al usuario **dueño del token** (`req.usuario.id`, que viene de la firma, no de lo que mande el cliente).
- **Líneas 172–174:** si el usuario fue borrado después de emitirse el token → 401.

#### `GET /auth/registros` (líneas 181–209, solo admin)

```javascript
181: // ==========================================
182: // GET /auth/registros - Historial de inicios de sesión (solo administradores)
183: //   ?exito=true | ?exito=false   filtra por resultado
184: //   ?limite=100                  cuántos devolver (1 a 500, los más recientes primero)
185: // ==========================================
186: router.get('/registros', requiereAuth, requiereRol('admin'), async (req, res) => {
187:   try {
188:     const limite = Math.min(Math.max(parseInt(req.query.limite, 10) || 100, 1), 500);
189:
190:     let consulta = supabaseAdmin
191:       .from('registro_login')
192:       .select('id, usuario_id, correo, exito, motivo, ip, user_agent, creado_en')
193:       .order('creado_en', { ascending: false })
194:       .limit(limite);
195:
196:     if (req.query.exito === 'true') consulta = consulta.eq('exito', true);
197:     if (req.query.exito === 'false') consulta = consulta.eq('exito', false);
198:
199:     const { data, error } = await consulta;
200:     if (error) {
201:       console.error('Error al leer registro_login:', error.message);
202:       return res.status(500).json({ error: 'No se pudo leer el historial. ¿Ejecutaste database_registro_login.sql en Supabase?' });
203:     }
204:     return res.status(200).json(data);
205:   } catch (err) {
206:     console.error('Error en /auth/registros:', err);
207:     return res.status(500).json({ error: 'Error interno del servidor' });
208:   }
209: });
```
- **Línea 186:** `requiereAuth, requiereRol('admin')` → primero el token, luego el rol. Un turista recibe **403**; sin token, **401**.
- **Línea 188:** lee `?limite=`; `parseInt(...) || 100` usa 100 si no es un número; `Math.max(…,1)` y `Math.min(…,500)` lo limitan al rango **1–500** (nadie puede pedir un millón de filas).
- **Líneas 190–194:** consulta `registro_login` ordenada por fecha descendente (lo más reciente primero).
- **Líneas 196–197:** filtros opcionales `?exito=true` o `?exito=false`.
- **Línea 202:** si falla la lectura, el mensaje recuerda ejecutar `database_registro_login.sql` (error típico si olvidaste crear la tabla).

---

### 3.6. Script para crear el administrador (`api-turismo/scripts/crear-admin.js`, NUEVO)

No hay registro de admins en la web (sería un hueco de seguridad). Se crean desde la terminal:

```bash
cd api-turismo
node scripts/crear-admin.js
```

```javascript
8: // Una sola interfaz de lectura para todas las preguntas
9: const rl = readline.createInterface({
10:   input: process.stdin,
11:   output: process.stdout,
12:   terminal: Boolean(process.stdin.isTTY)
13: });
14: const lineas = rl[Symbol.asyncIterator]();
15:
16: // Mientras rl.oculto sea true, lo que se escribe no se muestra en pantalla (para la contraseña)
17: rl._writeToOutput = (texto) => {
18:   if (!rl.oculto) rl.output.write(texto);
19: };
20:
21: async function preguntar(texto, { oculto = false } = {}) {
22:   rl.oculto = false;
23:   rl.setPrompt(texto);
24:   rl.prompt();
25:   rl.oculto = oculto;
26:   const { value } = await lineas.next();
27:   rl.oculto = false;
28:   if (oculto && process.stdin.isTTY) process.stdout.write('\n');
29:   return value ?? '';
30: }
31:
32: async function main() {
33:   const nombre = (await preguntar('Nombre completo: ')).trim();
34:   const correo = (await preguntar('Correo: ')).trim().toLowerCase();
35:   const password = await preguntar('Contraseña (mínimo 8 caracteres): ', { oculto: true });
36:
37:   if (nombre.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
38:     throw new Error('Nombre o correo no válidos.');
39:   }
40:   if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
41:     throw new Error('La contraseña debe tener entre 8 y 72 caracteres.');
42:   }
43:
44:   const password_hash = await bcrypt.hash(password, 12);
45:
46:   const { error } = await supabaseAdmin
47:     .from('usuarios')
48:     .upsert([{ nombre, correo, password_hash, rol: 'admin' }], { onConflict: 'correo' });
49:
50:   if (error) throw new Error(error.message);
51:   console.log(`Listo: ${correo} ahora es administrador.`);
52: }
53:
54: main()
55:   .catch((err) => {
56:     console.error('No se pudo crear el administrador:', err.message);
57:     process.exitCode = 1;
58:   })
59:   .finally(() => rl.close());
```
- **Líneas 9–14:** crea **una sola** interfaz `readline` para leer lo que escribes en la terminal. `terminal: Boolean(process.stdin.isTTY)` la hace funcionar tanto en terminal como con datos redirigidos.
- **Líneas 17–19:** truco para **ocultar la contraseña** mientras se escribe: si `rl.oculto` es `true`, no se imprime nada en pantalla.
- **Líneas 21–30 (`preguntar`):** muestra la pregunta, espera la línea siguiente y devuelve el texto. Para la contraseña activa el modo oculto.
- **Líneas 33–35:** pide nombre, correo (en minúsculas) y contraseña.
- **Líneas 37–42:** mismas validaciones que el registro web.
- **Línea 44:** genera el hash con bcrypt (costo 12, igual que la API).
- **Líneas 46–48 (`upsert` con `onConflict: 'correo'`):** *insertar o actualizar*. Si el correo ya existe, **le cambia la contraseña y lo deja como `admin`**; si no existe, lo crea. Es el único lugar del sistema donde se asigna `rol: 'admin'`.
- **Líneas 54–59:** `main()` es asíncrona; el `catch` imprime el error y marca código de salida 1; el `finally` cierra la interfaz.

> Nota: usa `supabaseAdmin`, por eso necesita `SUPABASE_SERVICE_KEY` en el `.env` y **debe guardarse el archivo antes de ejecutar** (si no, el script dice "Falta SUPABASE_SERVICE_KEY").

---


### 3.7. Servidor y Rutas REST (`api-turismo/index.js`)

Ahora el servidor tiene **7 rutas propias** (más las 4 de `/auth`): 3 públicas (`GET /tours`, `GET /tours/:id` y la nueva `GET /tours/:id/fechas-ocupadas`), 2 que ya existían y ahora piden sesión o rol (`POST /tours`, `POST /reservas`) y 2 nuevas solo para admin (`GET /reservas`, `GET /stock`).

#### Configuración inicial (líneas 1–27)

```javascript
1: const express = require('express');
2: const cors = require('cors');
3: require('dotenv').config();
4: const supabase = require('./supabase');
5: const rutasAuth = require('./routes/auth');
6: const { requiereAuth, requiereRol } = require('./middleware/auth');
7:
8: const app = express();
9: const PORT = process.env.PORT || 3000;
10:
11: // Middlewares básicos
12: app.use(cors());
13: app.use(express.json());
14:
15: // Rutas de autenticación: /auth/registro, /auth/login y /auth/me
16: app.use('/auth', rutasAuth);
17:
18: // Función auxiliar: obtiene la fecha local de hoy en formato AAAA-MM-DD
19: function obtenerFechaHoy() {
20:   const ahora = new Date();
21:   const anio = ahora.getFullYear();
22:   const mes = String(ahora.getMonth() + 1).padStart(2, '0');
23:   const dia = String(ahora.getDate()).padStart(2, '0');
24:   return `${anio}-${mes}-${dia}`;
25: }
26:
27: const MENSAJE_DIA_OCUPADO = 'Ese día ya está reservado para este tour. Elige otra fecha.';
```
- **Líneas 5–6 (NUEVO):** importa el router de autenticación y los dos guardias.
- **Línea 8 (`const app = express()`):** crea la instancia del servidor.
- **Línea 9:** usa el puerto del `.env` o `3000` por defecto.
- **Línea 12 (`app.use(cors())`):** habilita **CORS**. Sin esto, el navegador bloquearía a React (`localhost:5173`) al llamar a Express (`localhost:3000`) por ser orígenes distintos.
- **Línea 13 (`app.use(express.json())`):** convierte el JSON recibido en el objeto `req.body`.
- **Línea 16 (NUEVO, `app.use('/auth', rutasAuth)`):** "monta" las rutas de `routes/auth.js` bajo el prefijo `/auth`.
- **Líneas 19–25 (`obtenerFechaHoy`):** fecha **local** de hoy en `AAAA-MM-DD`. No se usa `.toISOString()` porque en Ecuador (UTC-5), después de las 19:00 la fecha UTC ya es la del día siguiente. `getMonth() + 1` porque en JS enero es `0`; `padStart(2, '0')` convierte `5` en `"05"`.
- **Línea 27 (NUEVO, `MENSAJE_DIA_OCUPADO`):** el texto del error de "día ocupado" en una constante, porque se usa en dos lugares (líneas 213 y 245).

> **Orden de las rutas protegidas en Express:** `app.post(ruta, guardia1, guardia2, manejador)`. Se ejecutan de izquierda a derecha; si un guardia responde (401/403), **el manejador nunca corre**.

#### Ruta 1: `GET /tours` y `GET /tours?buscar=texto` (líneas 29–54, sin cambios, pública)

```javascript
32: app.get('/tours', async (req, res) => {
33:   try {
34:     const { buscar } = req.query;
35:
36:     let consulta = supabase.from('tours').select('*');
37:
38:     // Si viene el parámetro "buscar", filtramos por nombre o cantón (insensible a mayúsculas)
39:     if (buscar) {
40:       consulta = consulta.or(`nombre.ilike.%${buscar}%,canton.ilike.%${buscar}%`);
41:     }
42:
43:     // Ordenar siempre por id ascendente
44:     const { data, error } = await consulta.order('id', { ascending: true });
45:
46:     if (error) {
47:       return res.status(500).json({ error: error.message });
48:     }
49:
50:     return res.status(200).json(data);
51:   } catch (err) {
52:     return res.status(500).json({ error: 'Error interno del servidor' });
53:   }
54: });
```
- **`async (req, res)`:** es asíncrona porque consultar Supabase toma tiempo; `await` espera la respuesta.
- **`const { buscar } = req.query`:** lee lo que va después del `?` (`/tours?buscar=Otavalo` → `"Otavalo"`).
- **`supabase.from('tours').select('*')`:** prepara `SELECT * FROM tours`.
- **Líneas 39–41:** si hay `buscar`, filtra por `nombre` **O** `canton` con `ilike` (no distingue mayúsculas); los `%` son comodines ("contiene").
- **Línea 44:** ordena siempre por `id` ascendente.
- **Líneas 46–50:** error de base → **500**; éxito → **200** con el arreglo de tours.

#### Ruta 2: `GET /tours/:id` (líneas 56–77, sin cambios, pública)

```javascript
59: app.get('/tours/:id', async (req, res) => {
60:   try {
61:     const { id } = req.params;
62:
63:     const { data, error } = await supabase
64:       .from('tours')
65:       .select('*')
66:       .eq('id', id)
67:       .single();
68:
69:     if (error || !data) {
70:       return res.status(404).json({ error: 'Tour no encontrado' });
71:     }
72:
73:     return res.status(200).json(data);
74:   } catch (err) {
75:     return res.status(500).json({ error: 'Error interno del servidor' });
76:   }
77: });
```
- **`req.params`:** lee el segmento dinámico `:id` (`/tours/3` → `"3"`).
- **`.eq('id', id)`:** equivale a `WHERE id = 3`.
- **`.single()`:** devuelve un objeto en vez de un arreglo; si no hay fila, da error → **404** `Tour no encontrado`.

#### Ruta 3 (NUEVA): `GET /tours/:id/fechas-ocupadas` (líneas 79–106, pública)

```javascript
79: // ==========================================
80: // GET /tours/:id/fechas-ocupadas - Días (desde hoy) en que el tour ya está reservado
81: // ==========================================
82: app.get('/tours/:id/fechas-ocupadas', async (req, res) => {
83:   try {
84:     const { id } = req.params;
85:
86:     if (!/^\d+$/.test(id)) {
87:       return res.status(404).json({ error: 'Tour no encontrado' });
88:     }
89:
90:     const { data, error } = await supabase
91:       .from('reservas')
92:       .select('fecha')
93:       .eq('tour_id', id)
94:       .gte('fecha', obtenerFechaHoy())
95:       .order('fecha', { ascending: true });
96:
97:     if (error) {
98:       return res.status(500).json({ error: error.message });
99:     }
100:
101:     // Solo se devuelven las fechas (AAAA-MM-DD), nunca datos de quién reservó
102:     return res.status(200).json(data.map((fila) => fila.fecha));
103:   } catch (err) {
104:     return res.status(500).json({ error: 'Error interno del servidor' });
105:   }
106: });
```
- **Para qué sirve:** el formulario de reserva la usa para mostrar y validar los días en que el tour ya está reservado.
- **Línea 82:** Express distingue `/tours/:id` de `/tours/:id/fechas-ocupadas` por la cantidad de segmentos de la URL.
- **Líneas 86–88:** `!/^\d+$/.test(id)`: si el `id` no son solo dígitos responde **404**. Así PostgreSQL no recibe basura y no falla con un 500.
- **Líneas 90–95:** equivale a `SELECT fecha FROM reservas WHERE tour_id = :id AND fecha >= hoy ORDER BY fecha`. `.gte` significa "mayor o igual"; solo importan las fechas desde hoy.
- **Línea 102:** `data.map((fila) => fila.fecha)` convierte `[{ fecha: "2026-12-10" }]` en `["2026-12-10"]`.
- **Por qué es pública:** devuelve **solo fechas**, nunca el nombre ni el correo de quien reservó.

#### Ruta 4: `POST /tours` (líneas 108–158, **solo admin**)

```javascript
111: app.post('/tours', requiereAuth, requiereRol('admin'), async (req, res) => {
112:   try {
113:     const { nombre, canton, tipo, precio, cupos, descripcion, imagen_url, imagen_alt } = req.body;
114:
115:     // Validar que los campos obligatorios existan y que precio > 0 y cupos >= 0
116:     if (
117:       !nombre ||
118:       !canton ||
119:       !tipo ||
120:       precio === undefined ||
121:       precio === '' ||
122:       cupos === undefined ||
123:       cupos === '' ||
124:       !descripcion ||
125:       isNaN(Number(precio)) ||
126:       Number(precio) <= 0 ||
127:       !Number.isInteger(Number(cupos)) ||
128:       Number(cupos) < 0
129:     ) {
130:       return res.status(400).json({ error: 'Faltan datos obligatorios o valores inválidos' });
131:     }
```
- **Línea 111 (CAMBIO):** antes era `app.post('/tours', async ...)`. Ahora es `app.post('/tours', requiereAuth, requiereRol('admin'), async ...)`. Un visitante sin token recibe **401**; un turista con token recibe **403**; solo el admin llega al `try`.
- **Línea 113:** `req.body` trae el JSON del formulario.
- **Líneas 116–131:** validación: campos obligatorios, `precio` número > 0 y `cupos` entero ≥ 0. Si algo falla → **400**.

```javascript
133:     const { data, error } = await supabase
134:       .from('tours')
135:       .insert([
136:         {
137:           nombre: String(nombre).trim(),
138:           canton: String(canton).trim(),
139:           tipo: String(tipo).trim(),
140:           precio: Number(precio),
141:           cupos: Number(cupos),
142:           descripcion: String(descripcion).trim(),
143:           imagen_url: imagen_url ? String(imagen_url).trim() : null,
144:           imagen_alt: imagen_alt ? String(imagen_alt).trim() : null
145:         }
146:       ])
147:       .select()
148:       .single();
149:
150:     if (error) {
151:       return res.status(500).json({ error: error.message });
152:     }
153:
154:     return res.status(201).json(data);
155:   } catch (err) {
156:     return res.status(500).json({ error: 'Error interno del servidor' });
157:   }
158: });
```
- **Líneas 133–148:** `.insert([...])` limpia espacios con `.trim()` y convierte `precio` y `cupos` a `Number`. `.select().single()` devuelve la fila creada con su nuevo `id`.
- **Línea 154:** **201 Created**.

#### Ruta 5: `POST /reservas` (líneas 160–270, **exige sesión y valida día libre**)

```javascript
163: app.post('/reservas', requiereAuth, async (req, res) => {
164:   try {
165:     const { tour_id, nombre, correo, fecha, personas } = req.body;
```
- **Línea 163 (CAMBIO):** `app.post('/reservas', requiereAuth, async ...)`: cualquier usuario con token válido (turista o admin) puede reservar; sin token → 401.

```javascript
169:     if (
170:       !tour_id ||
171:       !nombre ||
172:       !correo ||
173:       !correoRegex.test(String(correo).trim()) ||
174:       !fecha ||
175:       !/^\d{4}-\d{2}-\d{2}$/.test(String(fecha)) ||
176:       personas === undefined ||
177:       personas === '' ||
178:       !Number.isInteger(Number(personas)) ||
179:       Number(personas) < 1
180:     ) {
181:       return res.status(400).json({ error: 'Faltan datos obligatorios o valores inválidos' });
182:     }
183:
184:     // Validar que la fecha no sea anterior a la fecha actual (formato YYYY-MM-DD)
185:     const hoy = obtenerFechaHoy();
186:     if (fecha < hoy) {
187:       return res.status(400).json({ error: 'La fecha de la reserva no puede ser anterior a la fecha actual' });
188:     }
```
- **Líneas 169–182:** validación de campos. **Línea 175 (NUEVO):** `!/^\d{4}-\d{2}-\d{2}$/.test(String(fecha))` exige que la fecha tenga la forma `AAAA-MM-DD`; si llega otra cosa (`"hoy"`, `"01/02/2999"`) responde **400** en vez de dejar que la base falle.
- **Líneas 185–188:** la fecha no puede ser anterior a hoy (se comparan como texto `AAAA-MM-DD`, que ordena igual que las fechas).

```javascript
201:     // 2.1 Verificar que el día no esté ocupado: un tour solo admite un grupo por día
202:     const { data: reservasDelDia, error: diaError } = await supabase
203:       .from('reservas')
204:       .select('id')
205:       .eq('tour_id', tour.id)
206:       .eq('fecha', fecha)
207:       .limit(1);
208:
209:     if (diaError) {
210:       return res.status(500).json({ error: diaError.message });
211:     }
212:     if (reservasDelDia.length > 0) {
213:       return res.status(409).json({ error: MENSAJE_DIA_OCUPADO, codigo: 'DIA_OCUPADO' });
214:     }
215:
216:     // 3. Verificar disponibilidad de cupos
217:     const cantidadPersonas = Number(personas);
218:     if (cantidadPersonas > tour.cupos) {
219:       return res.status(400).json({ error: 'No hay suficientes cupos disponibles' });
220:     }
```
- **Líneas 201–214 (NUEVO) — validación de día ocupado:** consulta `SELECT id FROM reservas WHERE tour_id = ... AND fecha = ... LIMIT 1`.
  - Si **hay** una fila, el día ya está tomado por otro grupo → **409 Conflict** con `codigo: 'DIA_OCUPADO'` y el mensaje "Ese día ya está reservado para este tour. Elige otra fecha."
  - **¿Por qué 409 y no 400?** `400` es "tu petición está mal escrita"; `409` es "tu petición es válida, pero **choca con el estado actual**" (el día ya está ocupado). El frontend puede distinguirlos.
  - Se usa `tour.id` (el tour ya validado en la base), no el `tour_id` que mandó el cliente.
- **Línea 216 en adelante:** la comprobación de cupos sigue igual (400 si `personas > tour.cupos`). Primero se revisa el día y después los cupos.

```javascript
222:     // 4. Calcular el total a pagar
223:     const total = Number(tour.precio) * cantidadPersonas;
224:
225:     // 5. Insertar la reserva en la tabla "reservas"
226:     const { data: reserva, error: reservaError } = await supabase
227:       .from('reservas')
228:       .insert([
229:         {
230:           tour_id: Number(tour_id),
231:           nombre: String(nombre).trim(),
232:           correo: String(correo).trim(),
233:           fecha,
234:           personas: cantidadPersonas,
235:           total,
236:           usuario_id: req.usuario.id // la reserva queda ligada a la cuenta que la hizo
237:         }
238:       ])
239:       .select()
240:       .single();
241:
242:     if (reservaError) {
243:       // 23505 = el índice único (tour_id, fecha) detectó que otra persona acaba de reservar ese día
244:       if (reservaError.code === '23505') {
245:         return res.status(409).json({ error: MENSAJE_DIA_OCUPADO, codigo: 'DIA_OCUPADO' });
246:       }
247:       return res.status(500).json({ error: reservaError.message });
248:     }
```
- **Línea 223:** el `total` se calcula **en el servidor** (`precio del tour × personas`). Nunca se confía en un total enviado por el cliente.
- **Línea 236 (CAMBIO):** `usuario_id: req.usuario.id`. La reserva se liga a la cuenta que hizo la petición. El id sale **del token** (firmado), no del `body`: un usuario no puede reservar "a nombre" de otro.
- **Líneas 242–248 (NUEVO):** si el `INSERT` falla con el código `23505` (violación del índice único `(tour_id, fecha)`), significa que **otra persona reservó ese día justo antes** (la consulta de la línea 202 no alcanzó a verlo). Se responde el mismo 409. Sin este bloque, esa carrera daría un 500 confuso.

Resumen de los pasos de la ruta:
1. **Validación (400):** campos vacíos, correo con regex, formato de fecha, `personas` entero ≥ 1 y `fecha >= hoy`.
2. **Existencia del tour (404).**
3. **Día libre (409):** un tour admite un grupo por día.
4. **Cupos (400):** si `personas > tour.cupos`, se rechaza.
5. **Cálculo del total** en el servidor.
6. **Inserción** en `reservas` (con `usuario_id`); si el índice único la rechaza → 409.
7. **Actualización de cupos:** `tour.cupos - personas` en `tours` (líneas 250–259).
8. **Respuesta 201** con `{ mensaje, total, reserva }` (línea 262).

#### Ruta 6 (NUEVA): `GET /reservas` (líneas 272–292, **solo admin**)

```javascript
275: app.get('/reservas', requiereAuth, requiereRol('admin'), async (req, res) => {
276:   try {
277:     // Las 500 más recientes; cada reserva trae el nombre y el cantón de su tour
278:     const { data, error } = await supabase
279:       .from('reservas')
280:       .select('id, tour_id, usuario_id, nombre, correo, fecha, personas, total, created_at, tours(nombre, canton)')
281:       .order('created_at', { ascending: false })
282:       .limit(500);
283:
284:     if (error) {
285:       return res.status(500).json({ error: error.message });
286:     }
287:
288:     return res.status(200).json(data);
289:   } catch (err) {
290:     return res.status(500).json({ error: 'Error interno del servidor' });
291:   }
292: });
```
- **Línea 275:** `requiereAuth, requiereRol('admin')`: sin token 401, turista 403.
- **Línea 280:** `.select('id, ..., tours(nombre, canton)')`: la parte `tours(nombre, canton)` es una **relación incrustada** de Supabase. Como `reservas.tour_id` apunta a `tours.id`, Supabase trae junto con cada reserva el `nombre` y el `canton` de su tour, sin hacer una segunda consulta. En el resultado cada reserva trae un objeto `tours: { nombre, canton }`.
- **Líneas 281–282:** más recientes primero (`created_at` descendente) y máximo 500 filas.

#### Ruta 7 (NUEVA): `GET /stock` (líneas 294–333, **solo admin**)

```javascript
297: app.get('/stock', requiereAuth, requiereRol('admin'), async (req, res) => {
298:   try {
299:     const { data: tours, error: toursError } = await supabase
300:       .from('tours')
301:       .select('id, nombre, canton, cupos')
302:       .order('id', { ascending: true });
303:
304:     if (toursError) {
305:       return res.status(500).json({ error: toursError.message });
306:     }
307:
308:     const { data: reservas, error: reservasError } = await supabase
309:       .from('reservas')
310:       .select('tour_id, personas');
311:
312:     if (reservasError) {
313:       return res.status(500).json({ error: reservasError.message });
314:     }
315:
316:     // Por cada tour: cupos que quedan, personas ya reservadas y cuántas reservas tiene
317:     const stock = tours.map((tour) => {
318:       const deEsteTour = reservas.filter((r) => r.tour_id === tour.id);
319:       return {
320:         tour_id: tour.id,
321:         nombre: tour.nombre,
322:         canton: tour.canton,
323:         cupos_disponibles: tour.cupos,
324:         personas_reservadas: deEsteTour.reduce((suma, r) => suma + Number(r.personas), 0),
325:         total_reservas: deEsteTour.length
326:       };
327:     });
328:
329:     return res.status(200).json(stock);
330:   } catch (err) {
331:     return res.status(500).json({ error: 'Error interno del servidor' });
332:   }
333: });
```
- **Qué devuelve:** una fila por tour con `cupos_disponibles`, `personas_reservadas` y `total_reservas`.
- **Líneas 299–306:** lee los tours (`id, nombre, canton, cupos`). El campo `cupos` de `tours` ya es el **stock actual**: baja cada vez que se reserva.
- **Líneas 308–314:** lee de `reservas` solo `tour_id` y `personas`.
- **Líneas 316–327:** por cada tour, `reservas.filter(...)` deja las reservas de ese tour; `.reduce((suma, r) => suma + Number(r.personas), 0)` suma las personas (el `0` es el valor inicial); `.length` cuenta las reservas. Así el stock se calcula **en el servidor** y el frontend solo lo muestra.

#### Arranque (líneas 335–338)

```javascript
335: // Iniciar el servidor
336: app.listen(PORT, () => {
337:   console.log(`Servidor de API Turismo corriendo en http://localhost:${PORT}`);
338: });
```
---

### 3.8. Variables de entorno (`api-turismo/.env`) y dependencias

| Variable | Para qué sirve | ¿Secreta? |
| :--- | :--- | :--- |
| `PORT` | Puerto de Express (3000) | No |
| `SUPABASE_URL` | Dirección del proyecto en Supabase | No |
| `SUPABASE_KEY` | Clave pública (anon/publishable) → `tours` y `reservas` | Poco |
| `SUPABASE_SERVICE_KEY` | Clave de servicio → `usuarios` y `registro_login` | **Sí, muy** |
| `JWT_SECRET` | Llave para firmar los tokens (mínimo 32 caracteres) | **Sí, muy** |
| `JWT_EXPIRES_IN` | Duración del token (`15m`, `1h`, `8h`) | No |

El `.env` está en `.gitignore` y **no se sube ni se comprime**; solo se entrega `.env.example` (sin valores).

Dependencias nuevas en `api-turismo/package.json`:

| Paquete | Uso |
| :--- | :--- |
| `bcryptjs` | Hash de contraseñas |
| `jsonwebtoken` | Crear y verificar JWT |
| `express-rate-limit` | Límite de intentos en login y registro |

---

## 4. Frontend (`web-turismo/`)

### 4.1. HTML Base y Punto de Entrada

#### `index.html` (sin cambios)
- **`lang="es"`:** requisito de accesibilidad W3C/WCAG: los lectores de pantalla pronuncian en español.
- **`meta viewport`:** hace el sitio responsivo (se adapta a celulares).
- **`<div id="root">`:** contenedor vacío donde React inyecta la aplicación (SPA: *Single Page Application*).

#### `src/main.jsx` (CAMBIO: se agrega `AuthProvider`)

```jsx
1: import ReactDOM from "react-dom/client";
2: import { BrowserRouter } from "react-router-dom";
3: import "bootstrap/dist/css/bootstrap.min.css";
4: import "./estilos.css";
5: import App from "./App.jsx";
6: import { AuthProvider } from "./auth/AuthContext.jsx";
7:
8: // Punto de entrada: monta <App /> dentro del <div id="root"> de index.html.
9: // BrowserRouter activa las rutas (URLs) en toda la aplicación.
10: // AuthProvider guarda la sesión (token) para que toda la aplicación sepa quién inició sesión.
11: ReactDOM.createRoot(document.getElementById("root")).render(
12:   <BrowserRouter>
13:     <AuthProvider>
14:       <App />
15:     </AuthProvider>
16:   </BrowserRouter>
17: );
```
- **Líneas 3–4:** estilos de Bootstrap 5 y los ajustes de accesibilidad (`estilos.css`).
- **Línea 12 (`<BrowserRouter>`):** activa la navegación por URL sin recargar la página.
- **Línea 13 (`<AuthProvider>`, NUEVO):** envuelve toda la app para que **cualquier componente** pueda saber quién inició sesión. Debe ir **dentro** de `BrowserRouter` y **fuera** de `App`.

#### `src/App.jsx` (CAMBIO: rutas nuevas y protegidas)

```jsx
18: function App() {
19:   return (
20:     <div className="d-flex flex-column min-vh-100">
21:       <a href="#contenido" className="visually-hidden-focusable">
22:         Saltar al contenido principal
23:       </a>
24:       <Encabezado />
25:       <main id="contenido" tabIndex="-1" className="container py-4 flex-grow-1">
26:         <Routes>
27:           <Route path="/" element={<Inicio />} />
28:           <Route path="/tours" element={<Tours />} />
29:           <Route path="/tour/:id" element={<DetalleTour />} />
30:           <Route path="/login" element={<Login />} />
31:           <Route path="/registro" element={<Registro />} />
32:           {/* Reservar necesita sesión; registrar tours es solo para el personal (admin) */}
33:           <Route
34:             path="/reserva/:id"
35:             element={
36:               <RutaProtegida>
37:                 <Reserva />
38:               </RutaProtegida>
39:             }
40:           />
41:           <Route
42:             path="/nuevo"
43:             element={
44:               <RutaProtegida rol="admin">
45:                 <NuevoTour />
46:               </RutaProtegida>
47:             }
48:           />
49:           <Route
50:             path="/reservas-stock"
51:             element={
52:               <RutaProtegida rol="admin">
53:                 <ReservasStock />
54:               </RutaProtegida>
55:             }
56:           />
57:           <Route
58:             path="/historial-login"
59:             element={
60:               <RutaProtegida rol="admin">
61:                 <HistorialLogin />
62:               </RutaProtegida>
63:             }
64:           />
65:           <Route path="*" element={<NoEncontrada />} />
66:         </Routes>
67:       </main>
68:       <PiePagina />
69:     </div>
70:   );
71: }
```
- **Línea 20 (`d-flex flex-column min-vh-100`) + `flex-grow-1` en `<main>`:** el `<footer>` siempre queda al fondo.
- **Líneas 21–23:** enlace "Saltar al contenido principal", invisible hasta que se navega con `Tab` (accesibilidad).
- **Líneas 27–31:** rutas públicas: inicio, tours, detalle, **login** y **registro**.
- **Líneas 33–40:** `/reserva/:id` envuelta en `<RutaProtegida>` → requiere **cualquier sesión**.
- **Líneas 41–48:** `/nuevo` con `<RutaProtegida rol="admin">` → solo admin.
- **Líneas 49–56:** `/reservas-stock` (NUEVA), también solo admin.
- **Líneas 57–64:** `/historial-login`, solo admin.
- **Línea 65 (`path="*"`):** cualquier URL no definida → página 404.

---

### 4.2. Utilidades y Estilos (`src/utilidades.js` y `src/estilos.css`)

- **`API_URL = "http://localhost:3000"`:** la dirección del backend en un solo lugar. Los componentes nuevos la reutilizan (`API_URL + "/auth/login"`).
- **`MENSAJE_SERVIDOR_APAGADO`:** texto que se muestra cuando `fetch` falla por no poder conectar.
- **`TIPOS` y `nombreTipo(tipo)`:** traduce `"montana"` a `"Montaña"`.
- **`textoCupos(cupos)`:** "Sin cupos disponibles", "Queda 1 cupo" o "Quedan X cupos" (no depende solo del color).
- **`fechaLegible(iso)` (NUEVA):** `"2026-12-10"` → `"10/12/2026"` (parte el texto por los guiones y lo reordena). Se usa para mostrar los días ocupados y las fechas del registro de reservas.
- **`fechaHoy()`:** `toLocaleDateString("en-CA")` da `AAAA-MM-DD`, el formato de `<input type="date">`.
- **`correoValido(correo)`:** regex `texto@dominio.ext`. Ahora también la usan `Login` y `Registro`.
- **`leerErrorApi(respuesta, textoPorDefecto)`:** lee `{ error: "..." }` con `try/catch`. Muestra al usuario los mensajes del backend ("Correo o contraseña incorrectos.").
- **`estilos.css`:** azul de Bootstrap más oscuro para contraste WCAG AA (≥ 4.5:1), `:focus-visible` con borde azul de 3px y `object-fit: cover` en las imágenes.

---

### 4.3. Componentes Reutilizables (`src/components/`)

1. **`Encabezado.jsx`** (CAMBIO, abajo).
2. **`RutaProtegida.jsx`** (NUEVO, abajo).
3. **`PiePagina.jsx`:** `<footer>` con contacto y ubicación en Ibarra. Sin cambios.
4. **`AlertaMensaje.jsx`:** props `{ tipo, texto }`; tiene `role="alert"` para que el lector de pantalla anuncie el mensaje de inmediato. Lo usan también Login, Registro, Historial y RutaProtegida.
5. **`TarjetaTour.jsx`:** `<article className="card h-100">` con la imagen (solo si existe), `alt`, `loading="lazy"`, nombre en `<h2>` y un texto oculto (`visually-hidden`) para que "Ver detalle" diga "Ver detalle de Tour X" a lectores de pantalla.
6. **`CampoFormulario.jsx`:** campo reutilizable (label + control + error). Recibe `id`, `etiqueta`, `valor`, `onChange`, `tipo`, `opciones`, `error`, `obligatorio` y `...extra` (operador *rest* para `min`, `max`, `autoComplete`…). Conecta `<label htmlFor>` con `id`, y con error aplica `is-invalid`, `aria-invalid="true"` y `aria-describedby`. **Lo reutilizan Login y Registro**: por eso se escribió una sola vez.

#### `RutaProtegida.jsx` (NUEVO)

```jsx
1: import { Link, Navigate, useLocation } from "react-router-dom";
2: import { useAuth } from "../auth/AuthContext.jsx";
3: import AlertaMensaje from "./AlertaMensaje.jsx";
4:
5: // Envuelve una página que necesita sesión.
6: //   <RutaProtegida>                  -> cualquier usuario con sesión
7: //   <RutaProtegida rol="admin">      -> solo el personal de la agencia
8: // Si no hay sesión, manda a /login y, al entrar, regresa a la página que se quería abrir.
9: function RutaProtegida({ rol, children }) {
10:   const { usuario } = useAuth();
11:   const ubicacion = useLocation();
12:
13:   if (!usuario) {
14:     return (
15:       <Navigate
16:         to="/login"
17:         replace
18:         state={{ desde: ubicacion.pathname, aviso: "Inicia sesión para continuar." }}
19:       />
20:     );
21:   }
22:
23:   if (rol && usuario.rol !== rol) {
24:     return (
25:       <>
26:         <h1 className="h3 mb-3">Acceso restringido</h1>
27:         <AlertaMensaje tipo="danger" texto="Esta página es solo para el personal de la agencia." />
28:         <Link to="/" className="btn btn-primary">
29:           Volver al inicio
30:         </Link>
31:       </>
32:     );
33:   }
34:
35:   return children;
36: }
37:
38: export default RutaProtegida;
```
- **Línea 9:** recibe `rol` (opcional) y `children` (la página a proteger).
- **Línea 10:** `useAuth()` entrega el `usuario` de la sesión (o `null`).
- **Línea 11 (`useLocation`):** para saber a qué página quería entrar la persona.
- **Líneas 13–21:** **sin sesión** → `<Navigate to="/login" replace state={{ desde, aviso }} />`.
  - `replace`: reemplaza la entrada en el historial (el botón "atrás" no vuelve a la página prohibida).
  - `state.desde`: Login lo usa para **regresar** a la página original después de entrar.
  - `state.aviso`: muestra "Inicia sesión para continuar."
- **Líneas 23–33:** con sesión pero **rol incorrecto** (turista en página de admin) → "Acceso restringido" con botón para volver.
- **Línea 35:** todo en orden → devuelve `children`, es decir, la página.

> **Importante para la sustentación:** `RutaProtegida` solo mejora la **experiencia** (no mostrar pantallas inútiles). La **seguridad real** está en el backend (`requiereAuth` / `requiereRol`). Si alguien altera el frontend, el servidor igual responde 401/403.

#### `Encabezado.jsx` (CAMBIO)

```jsx
6: function Encabezado() {
7:   const { usuario, esAdmin, cerrarSesion } = useAuth();
8:   const navegar = useNavigate();
9:
10:   function salir() {
11:     cerrarSesion();
12:     navegar("/");
13:   }
14:
```
- **Línea 7:** del contexto toma `usuario`, `esAdmin` y `cerrarSesion`.
- **Líneas 10–13 (`salir`):** cierra la sesión y manda al inicio.

```jsx
33:             {esAdmin && (
34:               <>
35:                 <li className="nav-item">
36:                   <NavLink to="/nuevo" className="nav-link">
37:                     Registrar tour
38:                   </NavLink>
39:                 </li>
40:                 <li className="nav-item">
41:                   <NavLink to="/reservas-stock" className="nav-link">
42:                     Reservas y stock
43:                   </NavLink>
44:                 </li>
45:                 <li className="nav-item">
46:                   <NavLink to="/historial-login" className="nav-link">
47:                     Historial de accesos
48:                   </NavLink>
49:                 </li>
50:               </>
51:             )}
52:             {usuario ? (
53:               <>
54:                 <li className="nav-item px-2">Hola, {usuario.nombre.split(" ")[0]}</li>
55:                 <li className="nav-item">
56:                   <button type="button" className="btn btn-outline-secondary btn-sm" onClick={salir}>
57:                     Cerrar sesión
58:                   </button>
59:                 </li>
60:               </>
61:             ) : (
62:               <>
63:                 <li className="nav-item">
64:                   <NavLink to="/login" className="nav-link">
65:                     Iniciar sesión
66:                   </NavLink>
67:                 </li>
68:                 <li className="nav-item">
69:                   <NavLink to="/registro" className="nav-link">
70:                     Crear cuenta
71:                   </NavLink>
72:                 </li>
73:               </>
74:             )}
```
- **Líneas 33–51:** `{esAdmin && (...)}`: los enlaces "Registrar tour", "Reservas y stock" (NUEVO) e "Historial de accesos" **solo aparecen para el admin**.
- **Líneas 52–60:** con sesión → "Hola, {primer nombre}" (`split(" ")[0]`) y botón "Cerrar sesión".
- **Líneas 61–74:** sin sesión → "Iniciar sesión" y "Crear cuenta".
- Se sigue usando `<NavLink>` (agrega `active` y `aria-current="page"`) y `end` en Inicio para que no quede activo en `/tours`.

---

### 4.4. Sesión en toda la app: `src/auth/AuthContext.jsx` (NUEVO)

Es la pieza central del login en el frontend. Se explica por partes.

#### Constantes y funciones auxiliares (líneas 1–33)

```jsx
1: import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
2:
3: // Guarda la sesión (token + datos del usuario) para que siga abierta al recargar la página.
4: // El token es temporal: el backend lo hace expirar (por defecto, 1 hora).
5: const CLAVE_SESION = "turismo_sesion";
6: const MENSAJE_EXPIRADA = "Tu sesión expiró. Inicia sesión de nuevo.";
7:
8: const AuthContext = createContext(null);
9:
10: // Lee el momento en que vence el token (en milisegundos). El token es: cabecera.contenido.firma
11: // Aquí solo leemos el contenido para saber cuándo cerrar la sesión; quien valida de verdad es el backend.
12: function leerExpiracion(token) {
13:   try {
14:     const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
15:     return JSON.parse(atob(base64)).exp * 1000;
16:   } catch {
17:     return 0;
18:   }
19: }
20:
21: // Devuelve la sesión guardada si todavía no venció; si no, la borra y devuelve null
22: function leerSesionGuardada() {
23:   try {
24:     const guardada = JSON.parse(localStorage.getItem(CLAVE_SESION));
25:     if (guardada && guardada.token && guardada.usuario && leerExpiracion(guardada.token) > Date.now()) {
26:       return guardada;
27:     }
28:     localStorage.removeItem(CLAVE_SESION);
29:   } catch {
30:     // el navegador puede bloquear el almacenamiento: en ese caso no hay sesión guardada
31:   }
32:   return null;
33: }
```
- **Línea 5 (`CLAVE_SESION`):** nombre bajo el que se guarda la sesión en `localStorage`.
- **Línea 8 (`createContext`):** crea el "canal" por el que se comparte la sesión.
- **Líneas 12–19 (`leerExpiracion`):** el token es `cabecera.contenido.firma`. Toma la parte del medio (`split(".")[1]`), cambia caracteres de base64url a base64, la decodifica con `atob`, la convierte a objeto y multiplica `exp` por 1000 (JWT usa segundos, JS usa milisegundos). Si algo falla devuelve `0` (= ya vencido). **Solo lee**; quien valida de verdad es el backend.
- **Líneas 22–33 (`leerSesionGuardada`):** lee `localStorage`; la devuelve **solo si todavía no venció**; si venció o está dañada, la borra y devuelve `null`. El `try/catch` cubre navegadores que bloquean el almacenamiento.

#### Estado, iniciar y cerrar sesión (líneas 35–58)

```jsx
35: export function AuthProvider({ children }) {
36:   const [sesion, setSesion] = useState(leerSesionGuardada); // { token, usuario } o null
37:   const [aviso, setAviso] = useState(""); // mensaje para la pantalla de login (por ejemplo "tu sesión expiró")
38:
39:   const iniciarSesion = useCallback((token, usuario) => {
40:     const nueva = { token, usuario };
41:     try {
42:       localStorage.setItem(CLAVE_SESION, JSON.stringify(nueva));
43:     } catch {
44:       // si no se puede guardar, la sesión dura solo mientras la pestaña esté abierta
45:     }
46:     setAviso("");
47:     setSesion(nueva);
48:   }, []);
49:
50:   const cerrarSesion = useCallback((motivo = "") => {
51:     try {
52:       localStorage.removeItem(CLAVE_SESION);
53:     } catch {
54:       // nada que borrar
55:     }
56:     setAviso(typeof motivo === "string" ? motivo : "");
57:     setSesion(null);
58:   }, []);
```
- **Línea 36 (`useState(leerSesionGuardada)`):** pasar la **función** (sin paréntesis) hace que React la ejecute solo la primera vez. Por eso al recargar la página (F5) la sesión **sigue abierta**.
- **Línea 37 (`aviso`):** mensaje para la pantalla de login ("Tu sesión expiró…").
- **Líneas 39–48 (`iniciarSesion`):** guarda `{ token, usuario }` en `localStorage` y en el estado. `useCallback` mantiene la **misma función** entre renders (evita re-ejecutar efectos sin necesidad).
- **Líneas 50–58 (`cerrarSesion`):** borra `localStorage`, deja el motivo como aviso (solo si es texto) y pone la sesión en `null`.

#### Cierre automático al vencer el token (líneas 60–80)

```jsx
60:   // Cierra la sesión sola cuando el token vence
61:   useEffect(() => {
62:     if (!sesion) return undefined;
63:     const restante = leerExpiracion(sesion.token) - Date.now();
64:     if (restante <= 0) {
65:       cerrarSesion(MENSAJE_EXPIRADA);
66:       return undefined;
67:     }
68:     // Los temporizadores se pausan si el equipo se suspende, por eso también revisamos al volver a la pestaña.
69:     const temporizador = setTimeout(() => cerrarSesion(MENSAJE_EXPIRADA), Math.min(restante, 2147483647));
70:     function alVolver() {
71:       if (leerExpiracion(sesion.token) <= Date.now()) cerrarSesion(MENSAJE_EXPIRADA);
72:     }
73:     window.addEventListener("focus", alVolver);
74:     document.addEventListener("visibilitychange", alVolver);
75:     return () => {
76:       clearTimeout(temporizador);
77:       window.removeEventListener("focus", alVolver);
78:       document.removeEventListener("visibilitychange", alVolver);
79:     };
80:   }, [sesion, cerrarSesion]);
```
- **Línea 63:** calcula cuántos milisegundos faltan para `exp`.
- **Líneas 64–67:** si ya venció, cierra de inmediato.
- **Línea 69 (`setTimeout`):** programa el cierre justo al vencer. `Math.min(restante, 2147483647)` evita el límite máximo de `setTimeout`.
- **Líneas 70–74:** si el equipo se suspende, los temporizadores se pausan; por eso también se revisa al **volver a la pestaña** (`focus` y `visibilitychange`).
- **Líneas 75–79 (función de limpieza):** al cambiar la sesión o desmontar, se cancelan el temporizador y los listeners (evita fugas de memoria).
- **Línea 80 (`[sesion, cerrarSesion]`):** el efecto se vuelve a ejecutar cuando cambia la sesión.

#### Sincronizar pestañas (líneas 82–89)

```jsx
82:   // Si se inicia o cierra sesión en otra pestaña, esta se entera
83:   useEffect(() => {
84:     function alCambiarAlmacenamiento(evento) {
85:       if (evento.key === CLAVE_SESION) setSesion(leerSesionGuardada());
86:     }
87:     window.addEventListener("storage", alCambiarAlmacenamiento);
88:     return () => window.removeEventListener("storage", alCambiarAlmacenamiento);
89:   }, []);
```
- El evento `storage` se dispara en las **otras** pestañas cuando una cambia `localStorage`. Si inicias o cierras sesión en una pestaña, las demás se enteran. `[]` = se registra una sola vez.

#### `fetchAuth`: fetch con token (líneas 91–101)

```jsx
91:   // Igual que fetch, pero agrega el token. Si el backend responde 401, la sesión ya no sirve y se cierra.
92:   const fetchAuth = useCallback(
93:     async (url, opciones = {}) => {
94:       const headers = { ...(opciones.headers || {}) };
95:       if (sesion) headers.Authorization = "Bearer " + sesion.token;
96:       const respuesta = await fetch(url, { ...opciones, headers });
97:       if (respuesta.status === 401 && sesion) cerrarSesion(MENSAJE_EXPIRADA);
98:       return respuesta;
99:     },
100:     [sesion, cerrarSesion]
101:   );
```
- Funciona **igual que `fetch`**, pero agrega `Authorization: Bearer <token>`.
- **Línea 97:** si el backend responde **401**, la sesión ya no sirve (token vencido o inválido): se cierra y se muestra el aviso. Así, si el token vence mientras llenas un formulario, al enviar la persona vuelve al login con el mensaje.
- Las páginas protegidas (`Reserva`, `NuevoTour`, `HistorialLogin`) usan `fetchAuth` en lugar de `fetch`.

#### Valor del contexto y hook `useAuth` (líneas 103–124)

```jsx
103:   const valor = useMemo(
104:     () => ({
105:       usuario: sesion ? sesion.usuario : null,
106:       esAdmin: Boolean(sesion && sesion.usuario.rol === "admin"),
107:       aviso,
108:       iniciarSesion,
109:       cerrarSesion,
110:       fetchAuth,
111:     }),
112:     [sesion, aviso, iniciarSesion, cerrarSesion, fetchAuth]
113:   );
114:
115:   return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
116: }
117:
118: // Uso:  const { usuario, esAdmin, fetchAuth } = useAuth();
119: // eslint-disable-next-line react-refresh/only-export-components
120: export function useAuth() {
121:   const contexto = useContext(AuthContext);
122:   if (!contexto) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
123:   return contexto;
124: }
```
- **Líneas 103–113 (`useMemo`):** arma el objeto que se comparte: `usuario`, `esAdmin` (true si el rol es `admin`), `aviso` y las tres funciones. `useMemo` evita crear un objeto nuevo en cada render.
- **Línea 115:** `AuthContext.Provider` entrega ese valor a todos los hijos.
- **Líneas 120–124 (`useAuth`):** hook de acceso: `const { usuario, esAdmin, fetchAuth } = useAuth();`. Lanza un error claro si se usa fuera del `AuthProvider`.

---


### 4.5. Páginas (`src/pages/`)

#### `Inicio.jsx` (`/`) — CAMBIO pequeño

```jsx
5: function Inicio() {
6:   const { esAdmin } = useAuth(); // el botón "Registrar tour" es solo para el personal (admin)
7:
8:   return (
9:     <>
10:       <section className="p-4 p-md-5 mb-4 bg-light rounded-3">
11:         <h1 className="display-5 fw-bold">Descubre Imbabura con turismo comunitario</h1>
12:         <p className="fs-5">
13:           Somos una agencia comunitaria de Ibarra. Organizamos tours a lagunas, cascadas,
14:           mercados y montañas de la provincia, junto a las comunidades que cuidan estos
15:           lugares. Consulta los tours, revisa los cupos disponibles y reserva en línea.
16:         </p>
17:         <div className="d-flex flex-wrap gap-2">
18:           <Link to="/tours" className="btn btn-primary btn-lg">
19:             Ver tours
20:           </Link>
21:           {esAdmin && (
22:             <Link to="/nuevo" className="btn btn-outline-primary btn-lg">
23:               Registrar tour
24:             </Link>
25:           )}
26:         </div>
27:       </section>
```
- **Línea 6:** toma `esAdmin` del contexto.
- **Líneas 21–25:** `{esAdmin && (<Link ...>Registrar tour</Link>)}`: el botón solo se dibuja para el admin. (Antes lo veían todos y un turista terminaba en "Acceso restringido".)
- Sigue habiendo un único `<h1>` y jerarquía `h1 → h2 → h3`.

#### `Tours.jsx` (`/tours`) — sin cambios

- **Estados (`useState`):** `tours`, `cargando`, `error`, `texto` (lo que escribe el usuario) y `buscado` (último término enviado).
- **`cargarTours(busqueda)`:** `fetch` a `/tours` o con `?buscar=` usando `encodeURIComponent` (escapa espacios y tildes). Si falla la red, muestra `MENSAJE_SERVIDOR_APAGADO`.
- **`useEffect(() => { cargarTours(""); }, [])`:** `[]` = se ejecuta **una sola vez** al montar la página.
- **Buscador:** `<form onSubmit role="search">` con `evento.preventDefault()` para no recargar.
- **`.map()`:** `tours.map((tour) => <TarjetaTour key={tour.id} tour={tour} />)`. `key` ayuda a React a identificar cada elemento.

#### `DetalleTour.jsx` (`/tour/:id`) — sin cambios

- **`useParams()`** toma el `:id` de la URL. **`useEffect(..., [id])`** se repite si cambia el `id`.
- Maneja `cargando`, `404`, error de servidor y vista normal.
- Si `cupos > 0` muestra el enlace "Reservar tour" a `/reserva/:id` (que ahora **pide sesión**: un visitante irá a `/login` y, al entrar, volverá a esa reserva). Con `cupos === 0` muestra un botón `disabled`.

#### `Login.jsx` (`/login`) — NUEVO

```jsx
8: function Login() {
9:   const { usuario, iniciarSesion, aviso } = useAuth();
10:   const ubicacion = useLocation();
11:   const desde = (ubicacion.state && ubicacion.state.desde) || "/"; // página a la que volver después de entrar
12:   const avisoRuta = ubicacion.state && ubicacion.state.aviso;
13:
14:   const [datos, setDatos] = useState({ correo: "", password: "" });
15:   const [errores, setErrores] = useState({});
16:   const [mensaje, setMensaje] = useState(null);
17:   const [enviando, setEnviando] = useState(false);
18:
19:   // Si ya hay sesión (por ejemplo, justo después de iniciar), se sale de esta pantalla
20:   if (usuario) {
21:     return <Navigate to={desde} replace />;
22:   }
23:
24:   function manejarCambio(evento) {
25:     setDatos({ ...datos, [evento.target.name]: evento.target.value });
26:   }
27:
28:   function validar() {
29:     const nuevos = {};
30:     if (datos.correo.trim() === "") {
31:       nuevos.correo = "Escribe tu correo electrónico.";
32:     } else if (!correoValido(datos.correo.trim())) {
33:       nuevos.correo = "El correo no es válido. Ejemplo: nombre@correo.com";
34:     }
35:     if (datos.password === "") nuevos.password = "Escribe tu contraseña.";
36:     return nuevos;
37:   }
```
- **Línea 9:** del contexto: `usuario`, `iniciarSesion` y `aviso`.
- **Líneas 10–12:** `useLocation()` lee el `state` que dejó `RutaProtegida`: `desde` (a dónde volver, por defecto `/`) y `aviso`.
- **Líneas 14–17:** estados: `datos` (formulario controlado), `errores` por campo, `mensaje` general y `enviando` (para deshabilitar el botón).
- **Líneas 20–22:** si ya hay sesión (por ejemplo, justo después de iniciar), `<Navigate to={desde} replace />` saca de esta pantalla. **No hay que llamar a `navigate` a mano:** al guardar la sesión, el componente se vuelve a dibujar y redirige solo.
- **Líneas 24–26 (`manejarCambio`):** `{ ...datos, [evento.target.name]: evento.target.value }`: copia los demás campos (*spread*) y actualiza solo el que coincide con el `name` (en `CampoFormulario`, `name` = `id`).
- **Líneas 28–37 (`validar`):** correo obligatorio y con formato válido; contraseña obligatoria. Devuelve un objeto con errores (vacío = todo bien).

```jsx
39:   async function manejarEnvio(evento) {
40:     evento.preventDefault();
41:     setMensaje(null);
42:
43:     const nuevosErrores = validar();
44:     setErrores(nuevosErrores);
45:     if (Object.keys(nuevosErrores).length > 0) {
46:       setMensaje({ tipo: "danger", texto: "Revisa los campos marcados e inténtalo de nuevo." });
47:       return;
48:     }
49:
50:     setEnviando(true);
51:     try {
52:       const respuesta = await fetch(API_URL + "/auth/login", {
53:         method: "POST",
54:         headers: { "Content-Type": "application/json" },
55:         body: JSON.stringify({ correo: datos.correo.trim(), password: datos.password }),
56:       });
57:
58:       if (respuesta.ok) {
59:         const { token, usuario: datosUsuario } = await respuesta.json();
60:         iniciarSesion(token, datosUsuario); // al guardar la sesión, esta pantalla redirige sola
61:         return;
62:       }
63:       const texto = await leerErrorApi(respuesta, "No se pudo iniciar sesión.");
64:       setMensaje({ tipo: "danger", texto: texto });
65:     } catch {
66:       setMensaje({ tipo: "danger", texto: MENSAJE_SERVIDOR_APAGADO });
67:     }
68:     setEnviando(false);
69:   }
```
- **Línea 40 (`preventDefault`):** evita que el formulario recargue la página.
- **Líneas 43–48:** si hay errores, los muestra y **no envía nada** al servidor.
- **Líneas 52–56:** `POST /auth/login` con JSON. Aquí se usa `fetch` normal (todavía no hay token).
- **Líneas 58–62:** si la respuesta es OK, saca `token` y `usuario`, llama `iniciarSesion(token, usuario)` y termina (`return`).
- **Líneas 63–64:** si no, muestra el error del backend (por ejemplo, "Correo o contraseña incorrectos.").
- **Líneas 65–67 (`catch`):** si no hay conexión, muestra que el servidor está apagado.
- **Línea 68:** reactiva el botón.

```jsx
71:   return (
72:     <div className="mx-auto" style={{ maxWidth: "28rem" }}>
73:       <h1 className="mb-3">Iniciar sesión</h1>
74:
75:       {!mensaje && (aviso || avisoRuta) && <AlertaMensaje tipo="warning" texto={aviso || avisoRuta} />}
76:       {mensaje && <AlertaMensaje tipo={mensaje.tipo} texto={mensaje.texto} />}
77:
78:       <form onSubmit={manejarEnvio} noValidate>
79:         <CampoFormulario
80:           id="correo"
81:           etiqueta="Correo electrónico"
82:           tipo="email"
83:           valor={datos.correo}
84:           onChange={manejarCambio}
85:           error={errores.correo}
86:           obligatorio
87:           autoComplete="email"
88:         />
89:         <CampoFormulario
90:           id="password"
91:           etiqueta="Contraseña"
92:           tipo="password"
93:           valor={datos.password}
94:           onChange={manejarCambio}
95:           error={errores.password}
96:           obligatorio
97:           autoComplete="current-password"
98:         />
99:
100:         <button type="submit" className="btn btn-primary btn-lg w-100" disabled={enviando}>
101:           {enviando ? "Ingresando..." : "Iniciar sesión"}
102:         </button>
103:       </form>
104:
105:       <p className="mt-3">
106:         ¿No tienes cuenta?{" "}
107:         <Link to="/registro" state={ubicacion.state}>
108:           Crea una aquí
109:         </Link>
110:         .
111:       </p>
112:     </div>
113:   );
114: }
```
- **Línea 75:** muestra un aviso amarillo ("Tu sesión expiró…" o "Inicia sesión para continuar.") solo si no hay otro mensaje.
- **Línea 78:** `<form noValidate>` desactiva los globos genéricos del navegador para usar nuestros mensajes accesibles.
- **Líneas 79–98:** dos `CampoFormulario`. `autoComplete="email"` y `"current-password"` ayudan a los gestores de contraseñas.
- **Línea 107 (`state={ubicacion.state}`):** al ir a "Crear una aquí" se conserva `desde`, para volver a la página original tras registrarse.

#### `Registro.jsx` (`/registro`) — NUEVO

```jsx
26:   function validar() {
27:     const nuevos = {};
28:
29:     if (datos.nombre.trim().length < 2) nuevos.nombre = "Escribe tu nombre completo.";
30:
31:     if (datos.correo.trim() === "") {
32:       nuevos.correo = "Escribe tu correo electrónico.";
33:     } else if (!correoValido(datos.correo.trim())) {
34:       nuevos.correo = "El correo no es válido. Ejemplo: nombre@correo.com";
35:     }
36:
37:     if (datos.password.length < 8) {
38:       nuevos.password = "La contraseña debe tener al menos 8 caracteres.";
39:     } else if (datos.password.length > 72) {
40:       nuevos.password = "La contraseña puede tener máximo 72 caracteres.";
41:     }
42:
43:     if (datos.confirmar === "") {
44:       nuevos.confirmar = "Repite la contraseña.";
45:     } else if (datos.confirmar !== datos.password) {
46:       nuevos.confirmar = "Las contraseñas no coinciden.";
47:     }
48:
49:     return nuevos;
50:   }
```
- **Estructura igual a Login.** Campos: `nombre`, `correo`, `password`, `confirmar`.
- **Líneas 37–41:** contraseña de **8 a 72 caracteres** (el mismo límite que el backend).
- **Líneas 43–47:** "Repite la contraseña" y comprobación de que coincidan. Esa confirmación es **solo del frontend**: el backend solo recibe `password`.

```jsx
63:     setEnviando(true);
64:     try {
65:       const respuesta = await fetch(API_URL + "/auth/registro", {
66:         method: "POST",
67:         headers: { "Content-Type": "application/json" },
68:         body: JSON.stringify({
69:           nombre: datos.nombre.trim(),
70:           correo: datos.correo.trim(),
71:           password: datos.password,
72:         }),
73:       });
74:
75:       if (respuesta.ok) {
76:         const { token, usuario: datosUsuario } = await respuesta.json();
77:         iniciarSesion(token, datosUsuario); // la cuenta nueva entra directo, sin pedir login otra vez
78:         return;
79:       }
80:       const texto = await leerErrorApi(respuesta, "No se pudo crear la cuenta.");
81:       setMensaje({ tipo: "danger", texto: texto });
82:     } catch {
83:       setMensaje({ tipo: "danger", texto: MENSAJE_SERVIDOR_APAGADO });
84:     }
85:     setEnviando(false);
86:   }
```
- **Líneas 65–73:** `POST /auth/registro` con `nombre`, `correo` y `password`. **No se envía rol:** aunque se enviara, el backend lo ignora.
- **Líneas 75–79:** si se creó la cuenta, `iniciarSesion(token, usuario)`: la persona entra directo, sin volver a escribir sus datos.

#### `Reserva.jsx` (`/reserva/:id`) — CAMBIO (con sesión y días ocupados)

```jsx
16: // Formulario inicial: se usa al inicio y para limpiar después de reservar.
17: // Con la sesión iniciada, el nombre y el correo ya vienen llenos.
18: function formularioInicial(usuario) {
19:   return {
20:     nombre: usuario ? usuario.nombre : "",
21:     correo: usuario ? usuario.correo : "",
22:     fecha: "",
23:     personas: "",
24:   };
25: }
26:
27: function Reserva() {
28:   const { id } = useParams();
29:   const { usuario, fetchAuth } = useAuth(); // fetchAuth envía el token de la sesión
30:
31:   const [tour, setTour] = useState(null);
32:   const [cargando, setCargando] = useState(true);
33:   const [errorCarga, setErrorCarga] = useState("");
34:   const [fechasOcupadas, setFechasOcupadas] = useState([]); // días en que este tour ya está reservado (AAAA-MM-DD)
35:
36:   const [datos, setDatos] = useState(() => formularioInicial(usuario)); // valores del formulario
37:   const [errores, setErrores] = useState({}); // errores por campo
38:   const [mensaje, setMensaje] = useState(null); // { tipo, texto } o null
39:   const [enviando, setEnviando] = useState(false);
```
- **Líneas 18–25 (`formularioInicial(usuario)`, CAMBIO):** antes era un `formularioVacio` constante. Ahora es una función que, si hay sesión, **rellena nombre y correo** con los de la cuenta. Se usa al inicio y para limpiar tras reservar.
- **Línea 29:** toma `usuario` y `fetchAuth` del contexto.
- **Línea 34 (NUEVO):** `fechasOcupadas` es un arreglo de textos `AAAA-MM-DD` con los días en que este tour ya está reservado. Empieza vacío.
- **Línea 36 (`useState(() => formularioInicial(usuario))`):** pasar una función hace que se calcule una sola vez.

```jsx
41:   // Carga el tour para conocer su precio y sus cupos
42:   useEffect(() => {
43:     async function cargarTour() {
44:       setCargando(true);
45:       setErrorCarga("");
46:       try {
47:         const respuesta = await fetch(API_URL + "/tours/" + id);
48:         if (respuesta.status === 404) {
49:           setErrorCarga("No encontramos ese tour. Puede que ya no exista.");
50:         } else if (!respuesta.ok) {
51:           setErrorCarga("El servidor no pudo entregar el tour. Inténtalo más tarde.");
52:         } else {
53:           setTour(await respuesta.json());
54:           // Días en que el tour ya está reservado (si falla, igual el backend lo revisa al reservar)
55:           const respuestaFechas = await fetch(API_URL + "/tours/" + id + "/fechas-ocupadas");
56:           setFechasOcupadas(respuestaFechas.ok ? await respuestaFechas.json() : []);
57:         }
58:       } catch {
59:         setErrorCarga(MENSAJE_SERVIDOR_APAGADO);
60:       }
61:       setCargando(false);
62:     }
63:     cargarTour();
64:   }, [id]);
```
- **Líneas 42–64:** `useEffect` con `[id]` carga el tour (`GET /tours/:id`, público, con `fetch` normal) para conocer precio y cupos.
- **Líneas 54–56 (NUEVO):** si el tour llegó bien, pide también `GET /tours/:id/fechas-ocupadas` y guarda el resultado en `fechasOcupadas`. Si esa segunda petición falla, queda `[]` y no pasa nada grave: el backend vuelve a revisar el día al reservar.

```jsx
72:   function validar() {
73:     const nuevos = {};
74:     const personas = Number(datos.personas);
75:
76:     if (datos.nombre.trim() === "") {
77:       nuevos.nombre = "Escribe tu nombre completo.";
78:     }
79:
80:     if (datos.correo.trim() === "") {
81:       nuevos.correo = "Escribe tu correo electrónico.";
82:     } else if (!correoValido(datos.correo.trim())) {
83:       nuevos.correo = "El correo no es válido. Ejemplo: nombre@correo.com";
84:     }
85:
86:     if (datos.fecha === "") {
87:       nuevos.fecha = "Elige la fecha del tour.";
88:     } else if (datos.fecha < fechaHoy()) {
89:       nuevos.fecha = "La fecha no puede ser anterior a hoy.";
90:     } else if (fechasOcupadas.includes(datos.fecha)) {
91:       nuevos.fecha = "Ese día ya está reservado para este tour. Elige otra fecha.";
92:     }
93:
94:     if (datos.personas === "") {
95:       nuevos.personas = "Indica el número de personas.";
96:     } else if (!Number.isInteger(personas) || personas < 1) {
97:       nuevos.personas = "El número de personas debe ser un entero de 1 o más.";
98:     } else if (personas > Number(tour.cupos)) {
99:       nuevos.personas = "Este tour admite máximo " + tour.cupos + " personas. Reduce el número.";
100:     }
101:
102:     return nuevos;
103:   }
```
- **Líneas 72–103 (`validar`):** nombre y correo obligatorios, personas entero entre 1 y `tour.cupos`, y la fecha:
  - **Líneas 86–92 (fecha, CAMBIO):** obligatoria → no anterior a hoy → **y ahora** `else if (fechasOcupadas.includes(datos.fecha))` → error "Ese día ya está reservado para este tour. Elige otra fecha." Si hay error, **no se envía nada al servidor**.
  - `<input type="date">` no permite desactivar fechas sueltas en el calendario; por eso los días ocupados se **listan en pantalla** y se **validan** al enviar.

```jsx
105:   async function manejarEnvio(evento) {
106:     evento.preventDefault();
107:     setMensaje(null);
108:
109:     const nuevosErrores = validar();
110:     setErrores(nuevosErrores);
111:     if (Object.keys(nuevosErrores).length > 0) {
112:       setMensaje({ tipo: "danger", texto: "Revisa los campos marcados e inténtalo de nuevo." });
113:       return; // no se envía nada a la API
114:     }
115:
116:     setEnviando(true);
117:     try {
118:       const respuesta = await fetchAuth(API_URL + "/reservas", {
119:         method: "POST",
120:         headers: { "Content-Type": "application/json" },
121:         body: JSON.stringify({
122:           tour_id: tour.id,
123:           nombre: datos.nombre.trim(),
124:           correo: datos.correo.trim(),
125:           fecha: datos.fecha,
126:           personas: Number(datos.personas),
127:         }),
128:       });
129:
130:       if (respuesta.ok) {
131:         const datosRespuesta = await respuesta.json();
132:         const personas = Number(datos.personas);
133:         const total =
134:           datosRespuesta.total !== undefined
135:             ? Number(datosRespuesta.total).toFixed(2)
136:             : (Number(tour.precio) * personas).toFixed(2);
137:         setMensaje({
138:           tipo: "success",
139:           texto:
140:             "¡Reserva confirmada, " + datos.nombre.trim() + "! Total a pagar: $" + total + ".",
141:         });
142:         setTour({ ...tour, cupos: Number(tour.cupos) - personas }); // actualiza los cupos en pantalla
143:         setFechasOcupadas([...fechasOcupadas, datos.fecha].sort()); // el día reservado queda ocupado
144:         setDatos(formularioInicial(usuario)); // limpia el formulario
145:         setErrores({});
146:       } else {
147:         const texto = await leerErrorApi(respuesta, "No se pudo registrar la reserva.");
148:         setMensaje({ tipo: "danger", texto: texto });
149:         if (respuesta.status === 409 && !fechasOcupadas.includes(datos.fecha)) {
150:           setFechasOcupadas([...fechasOcupadas, datos.fecha].sort()); // alguien acaba de reservar ese día
151:         }
152:       }
153:     } catch {
154:       setMensaje({ tipo: "danger", texto: MENSAJE_SERVIDOR_APAGADO });
155:     }
156:     setEnviando(false);
157:     window.scrollTo(0, 0); // sube para que se vea el mensaje
158:   }
```
- **Línea 118 (CAMBIO):** `fetchAuth(API_URL + "/reservas", ...)` en vez de `fetch`: envía el token. Si el token venció, el backend responde 401 y `fetchAuth` cierra la sesión.
- **Líneas 130–145:** si todo salió bien, muestra el **total que calculó el backend**, descuenta los cupos en pantalla con `setTour({ ...tour, cupos: ... })`, **agrega la fecha a `fechasOcupadas`** (línea 143, así el día queda ocupado de inmediato) y limpia el formulario con `formularioInicial(usuario)`.
- **Líneas 146–152 (CAMBIO):** si el backend rechaza, muestra su mensaje. Si el estado es **409** (alguien reservó ese día un instante antes), además agrega la fecha a la lista de ocupados para que la persona vea que debe elegir otra.
- **Línea 157 (`window.scrollTo(0, 0)`):** sube para que se vea el mensaje.

```jsx
176:   const personasNumero = Number(datos.personas);
177:   const total = personasNumero > 0 ? Number(tour.precio) * personasNumero : 0;
178:   const sinCupos = Number(tour.cupos) === 0;
```
```jsx
187:       {fechasOcupadas.length > 0 && (
188:         <p>
189:           <strong>Días ocupados:</strong> {fechasOcupadas.map(fechaLegible).join(", ")}. Elige otra fecha.
190:         </p>
191:       )}
```
- **Línea 177 (cálculo en vivo):** `total = precio × personas` se recalcula en cada render; se muestra con `aria-live="polite"` (línea 248) para que el lector de pantalla lo anuncie.
- **Líneas 187–191 (NUEVO):** si hay días ocupados, muestra "Días ocupados: 10/12/2026, 15/12/2026. Elige otra fecha." usando `fechaLegible` para el formato día/mes/año.

#### `NuevoTour.jsx` (`/nuevo`) — CAMBIO (solo admin)

```jsx
19: function NuevoTour() {
20:   const { fetchAuth } = useAuth(); // fetch que envía el token de la sesión
21:   const [datos, setDatos] = useState(formularioVacio);
22:   const [errores, setErrores] = useState({});
23:   const [mensaje, setMensaje] = useState(null);
24:   const [enviando, setEnviando] = useState(false);
25:
26:   function manejarCambio(evento) {
27:     setDatos({ ...datos, [evento.target.name]: evento.target.value });
28:   }
```
```jsx
70:     setEnviando(true);
71:     try {
72:       const respuesta = await fetchAuth(API_URL + "/tours", {
73:         method: "POST",
74:         headers: { "Content-Type": "application/json" },
75:         body: JSON.stringify({
76:           nombre: datos.nombre.trim(),
77:           canton: datos.canton.trim(),
78:           tipo: datos.tipo,
79:           precio: Number(datos.precio),
80:           cupos: Number(datos.cupos),
81:           descripcion: datos.descripcion.trim(),
82:           imagen_url: datos.imagen_url.trim(),
83:           imagen_alt: datos.imagen_alt.trim(),
84:         }),
85:       });
86:
87:       if (respuesta.ok) {
88:         setMensaje({ tipo: "success", texto: "El tour «" + datos.nombre.trim() + "» se registró correctamente." });
89:         setDatos(formularioVacio); // limpia el formulario
90:         setErrores({});
91:       } else {
92:         const texto = await leerErrorApi(respuesta, "No se pudo registrar el tour.");
93:         setMensaje({ tipo: "danger", texto: texto });
94:       }
95:     } catch {
96:       setMensaje({ tipo: "danger", texto: MENSAJE_SERVIDOR_APAGADO });
97:     }
98:     setEnviando(false);
99:     window.scrollTo(0, 0);
100:   }
```
- **Línea 20 (CAMBIO):** `const { fetchAuth } = useAuth();`.
- **Línea 72 (CAMBIO):** `fetchAuth(API_URL + "/tours", ...)`: envía el token del admin. Aunque un turista lograra abrir la pantalla, el backend respondería **403**.
- El resto (formulario controlado con 8 campos, `validar()`, mensajes y limpieza) es igual que antes: obligatorios, `precio > 0`, `cupos` entero ≥ 0.

#### `HistorialLogin.jsx` (`/historial-login`) — NUEVO (solo admin)

```jsx
6: // Opciones del filtro (valor = lo que entiende la API en ?exito=...)
7: const FILTROS = [
8:   { valor: "", etiqueta: "Todos los intentos" },
9:   { valor: "true", etiqueta: "Solo exitosos" },
10:   { valor: "false", etiqueta: "Solo fallidos" },
11: ];
12:
13: function formatearFecha(iso) {
14:   return new Date(iso).toLocaleString("es-EC", { dateStyle: "medium", timeStyle: "medium" });
15: }
16:
17: // Página solo para el administrador: lista de intentos de inicio de sesión (el más reciente primero)
18: function HistorialLogin() {
19:   const { fetchAuth } = useAuth();
20:
21:   const [filtro, setFiltro] = useState(""); // "", "true" o "false"
22:   const [recarga, setRecarga] = useState(0); // al sumarle 1 se vuelve a pedir la lista
23:   const [registros, setRegistros] = useState([]);
24:   const [cargando, setCargando] = useState(true);
25:   const [error, setError] = useState("");
```
- **Líneas 7–11 (`FILTROS`):** el `valor` es lo que entiende la API en `?exito=`.
- **Líneas 13–15 (`formatearFecha`):** convierte la fecha ISO a hora local en formato Ecuador (`es-EC`).
- **Líneas 21–25:** estados: `filtro`, `recarga` (un contador que, al subir, fuerza una nueva consulta), `registros`, `cargando`, `error`.

```jsx
27:   useEffect(() => {
28:     let vigente = true; // evita mostrar la respuesta de una consulta vieja si cambiaste el filtro rápido
29:
30:     async function cargar() {
31:       setCargando(true);
32:       setError("");
33:       try {
34:         const url = API_URL + "/auth/registros?limite=200" + (filtro ? "&exito=" + filtro : "");
35:         const respuesta = await fetchAuth(url);
36:         if (!vigente) return;
37:         if (respuesta.ok) {
38:           setRegistros(await respuesta.json());
39:         } else {
40:           setError(await leerErrorApi(respuesta, "No se pudo cargar el historial."));
41:         }
42:       } catch {
43:         if (vigente) setError(MENSAJE_SERVIDOR_APAGADO);
44:       }
45:       if (vigente) setCargando(false);
46:     }
47:
48:     cargar();
49:     return () => {
50:       vigente = false;
51:     };
52:   }, [filtro, recarga, fetchAuth]);
```
- **Línea 28 (`vigente`):** bandera para **ignorar respuestas viejas**: si cambias el filtro rápido, la respuesta de la consulta anterior no pisa a la nueva.
- **Línea 34:** arma la URL: `/auth/registros?limite=200` y, si hay filtro, `&exito=true|false`.
- **Línea 35:** usa `fetchAuth` (envía el token del admin).
- **Líneas 49–51 (función de limpieza):** al salir de la página o cambiar el filtro, marca `vigente = false`.
- **Línea 52 (`[filtro, recarga, fetchAuth]`):** el efecto se repite al cambiar el filtro o al pulsar "Actualizar".

```jsx
87:       {error && <AlertaMensaje tipo="danger" texto={error} />}
88:
89:       {cargando && <p role="status">Cargando...</p>}
90:
91:       {!cargando && !error && registros.length === 0 && <p role="status">Todavía no hay registros.</p>}
92:
93:       {!cargando && !error && registros.length > 0 && (
94:         <>
95:           <p role="status">
96:             {registros.length === 1 ? "1 registro" : registros.length + " registros"}
97:           </p>
98:           <div className="table-responsive">
99:             <table className="table table-striped table-hover align-middle">
100:               <caption>Intentos de inicio de sesión, del más reciente al más antiguo</caption>
101:               <thead>
102:                 <tr>
103:                   <th scope="col">Fecha y hora</th>
104:                   <th scope="col">Correo</th>
105:                   <th scope="col">Resultado</th>
106:                   <th scope="col">Detalle</th>
107:                 </tr>
108:               </thead>
109:               <tbody>
110:                 {registros.map((registro) => (
111:                   <tr key={registro.id}>
112:                     <td>{formatearFecha(registro.creado_en)}</td>
113:                     <td>{registro.correo}</td>
114:                     <td>
115:                       {/* El texto dice el resultado; el color solo lo refuerza */}
116:                       <span className={"badge " + (registro.exito ? "text-bg-success" : "text-bg-danger")}>
117:                         {registro.exito ? "Exitoso" : "Fallido"}
118:                       </span>
119:                     </td>
120:                     <td>{registro.motivo}</td>
121:                   </tr>
122:                 ))}
123:               </tbody>
124:             </table>
125:           </div>
126:         </>
127:       )}
128:     </>
129:   );
130: }
```
- **Líneas 87–91:** estados de pantalla con `role="status"`: error, cargando, "Todavía no hay registros".
- **Líneas 99–108:** tabla accesible: `<caption>` y `<th scope="col">`. Columnas: **Fecha y hora, Correo, Resultado, Detalle**.
- **Líneas 110–122 (`.map` con `key={registro.id}`):** cada fila muestra la fecha formateada, el correo, una **insignia** "Exitoso"/"Fallido" (verde/roja; el **texto** dice el resultado y el color solo lo refuerza, por accesibilidad) y el motivo.

#### `ReservasStock.jsx` (`/reservas-stock`) — NUEVO (solo admin)

```jsx
6: // Fecha y hora en que se hizo la reserva, en hora local de Ecuador
7: function formatearMarca(iso) {
8:   return new Date(iso).toLocaleString("es-EC", { dateStyle: "medium", timeStyle: "short" });
9: }
10:
11: // Página solo para el administrador: stock de cupos por tour y registro de los tours reservados
12: function ReservasStock() {
13:   const { fetchAuth } = useAuth();
14:
15:   const [recarga, setRecarga] = useState(0); // al sumarle 1 se vuelven a pedir los datos
16:   const [stock, setStock] = useState([]);
17:   const [reservas, setReservas] = useState([]);
18:   const [cargando, setCargando] = useState(true);
19:   const [error, setError] = useState("");
```
- **Líneas 7–9 (`formatearMarca`):** convierte la fecha y hora en que se registró la reserva a hora local de Ecuador (`es-EC`).
- **Líneas 15–19:** estados: `recarga` (contador para forzar una nueva consulta), `stock`, `reservas`, `cargando` y `error`.

```jsx
21:   useEffect(() => {
22:     let vigente = true; // evita mostrar una respuesta vieja si se pulsa "Actualizar" varias veces
23:
24:     async function cargar() {
25:       setCargando(true);
26:       setError("");
27:       try {
28:         const [respuestaStock, respuestaReservas] = await Promise.all([
29:           fetchAuth(API_URL + "/stock"),
30:           fetchAuth(API_URL + "/reservas"),
31:         ]);
32:         if (!vigente) return;
33:         if (!respuestaStock.ok) {
34:           setError(await leerErrorApi(respuestaStock, "No se pudo cargar el stock."));
35:         } else if (!respuestaReservas.ok) {
36:           setError(await leerErrorApi(respuestaReservas, "No se pudo cargar el registro de reservas."));
37:         } else {
38:           setStock(await respuestaStock.json());
39:           setReservas(await respuestaReservas.json());
40:         }
41:       } catch {
42:         if (vigente) setError(MENSAJE_SERVIDOR_APAGADO);
43:       }
44:       if (vigente) setCargando(false);
45:     }
46:
47:     cargar();
48:     return () => {
49:       vigente = false;
50:     };
51:   }, [recarga, fetchAuth]);
52:
```
- **Líneas 28–31 (`Promise.all`):** pide `/stock` y `/reservas` **al mismo tiempo** (en paralelo) con `fetchAuth`, así la página tarda lo de la más lenta y no la suma de las dos. `Promise.all` devuelve un arreglo con las dos respuestas, que se desarman con `const [respuestaStock, respuestaReservas] = ...`.
- **Líneas 33–40:** si alguna respuesta falla, se muestra el error del backend; si las dos van bien, se guardan los datos.
- **Línea 22 (`vigente`) y líneas 48–50:** igual que en el historial: evita que una respuesta vieja pise a una nueva si se pulsa "Actualizar" varias veces.
- **Línea 51 (`[recarga, fetchAuth]`):** el efecto se repite cuando se pulsa "Actualizar".

```jsx
73:           <section aria-labelledby="titulo-stock" className="mb-5">
74:             <h2 id="titulo-stock" className="h4">
75:               Stock de cupos por tour
76:             </h2>
77:             {stock.length === 0 ? (
78:               <p role="status">Todavía no hay tours registrados.</p>
79:             ) : (
80:               <div className="table-responsive">
81:                 <table className="table table-striped table-hover align-middle">
82:                   <caption>Cupos disponibles y personas ya reservadas en cada tour</caption>
83:                   <thead>
84:                     <tr>
85:                       <th scope="col">Tour</th>
86:                       <th scope="col">Cantón</th>
87:                       <th scope="col">Cupos disponibles</th>
88:                       <th scope="col">Personas reservadas</th>
89:                       <th scope="col">Reservas</th>
90:                     </tr>
91:                   </thead>
92:                   <tbody>
93:                     {stock.map((fila) => (
94:                       <tr key={fila.tour_id}>
95:                         <td>{fila.nombre}</td>
96:                         <td>{fila.canton}</td>
97:                         <td>
98:                           {fila.cupos_disponibles}{" "}
99:                           {/* El texto dice el estado; el color solo lo refuerza */}
100:                           {Number(fila.cupos_disponibles) === 0 && <span className="badge text-bg-danger">Agotado</span>}
101:                         </td>
102:                         <td>{fila.personas_reservadas}</td>
103:                         <td>{fila.total_reservas}</td>
104:                       </tr>
105:                     ))}
106:                   </tbody>
107:                 </table>
108:               </div>
109:             )}
110:           </section>
```
- **Líneas 73–110 (tabla de stock):** `<section aria-labelledby>` con su `<h2>`; tabla con `<caption>` y `<th scope="col">`. Cada fila (`.map` con `key={fila.tour_id}`) muestra el tour, el cantón, los cupos disponibles, las personas reservadas y el número de reservas.
- **Línea 100:** cuando los cupos llegan a 0 aparece la insignia **"Agotado"**. El estado se dice con **texto**; el color rojo solo lo refuerza (accesibilidad).

```jsx
112:           <section aria-labelledby="titulo-reservas">
113:             <h2 id="titulo-reservas" className="h4">
114:               Tours reservados
115:             </h2>
116:             {reservas.length === 0 ? (
117:               <p role="status">Todavía no hay reservas.</p>
118:             ) : (
119:               <>
120:                 <p role="status">{reservas.length === 1 ? "1 reserva" : reservas.length + " reservas"}</p>
121:                 <div className="table-responsive">
122:                   <table className="table table-striped table-hover align-middle">
123:                     <caption>Reservas registradas, de la más reciente a la más antigua</caption>
124:                     <thead>
125:                       <tr>
126:                         <th scope="col">Fecha del tour</th>
127:                         <th scope="col">Tour</th>
128:                         <th scope="col">Reservado por</th>
129:                         <th scope="col">Personas</th>
130:                         <th scope="col">Total</th>
131:                         <th scope="col">Registrada el</th>
132:                       </tr>
133:                     </thead>
134:                     <tbody>
135:                       {reservas.map((reserva) => (
136:                         <tr key={reserva.id}>
137:                           <td>{fechaLegible(reserva.fecha)}</td>
138:                           <td>{reserva.tours ? reserva.tours.nombre : "—"}</td>
139:                           <td>
140:                             {reserva.nombre}
141:                             <br />
142:                             <small>{reserva.correo}</small>
143:                           </td>
144:                           <td>{reserva.personas}</td>
145:                           <td>${Number(reserva.total).toFixed(2)}</td>
146:                           <td>{formatearMarca(reserva.created_at)}</td>
147:                         </tr>
148:                       ))}
149:                     </tbody>
150:                   </table>
151:                 </div>
152:               </>
153:             )}
154:           </section>
```
- **Líneas 112–154 (tabla de reservas):** columnas Fecha del tour (con `fechaLegible`), Tour (`reserva.tours.nombre`, que viene de la relación incrustada del backend), Reservado por (nombre y correo), Personas, Total (`Number(...).toFixed(2)` para mostrar siempre dos decimales) y Registrada el.

#### `NoEncontrada.jsx` (`*`) — sin cambios

- `<h1>Página no encontrada</h1>` y un `<Link to="/">Volver al inicio</Link>`.

---

## 5. Flujos paso a paso

### 5.1. Registro e inicio de sesión

```text
 Navegador (Login.jsx)                      Backend (routes/auth.js)                Supabase
 ─────────────────────                      ────────────────────────                ────────
 1. validar() campos
 2. POST /auth/login {correo, password} ──▶ 3. limitador (¿más de 20 en 15 min?)
                                            4. SELECT usuarios WHERE correo ───────▶ (clave de servicio)
                                            5. bcrypt.compare(clave, hash o HASH_FALSO)
                                            6a. Mal  → registrarAcceso(exito:false) ─▶ INSERT registro_login
                                                       401 "Correo o contraseña incorrectos."
                                            6b. Bien → registrarAcceso(exito:true)  ─▶ INSERT registro_login
                                                       crearToken() = JWT (id, nombre, rol, exp = +1 h)
 ◀── 200 { token, usuario } ───────────────
 7. iniciarSesion(): guarda en localStorage
    y en el estado; <Login> redirige a "desde"
```

### 5.2. Petición a una ruta protegida (ejemplo: reservar)

```text
 Reserva.jsx → fetchAuth("/reservas")
   agrega:  Authorization: Bearer eyJhbGciOi...
        │
        ▼
 Express: app.post('/reservas', requiereAuth, manejador)
        │
        ├─ requiereAuth: ¿hay "Bearer <token>"?        no → 401 NO_AUTENTICADO
        │                ¿firma correcta?              no → 401 TOKEN_INVALIDO
        │                ¿vigente (exp)?               no → 401 TOKEN_EXPIRADO
        │                sí → req.usuario = { id, nombre, rol } → next()
        ▼
 manejador: valida → busca tour → verifica cupos → calcula total
            → INSERT reservas (usuario_id = req.usuario.id) → UPDATE tours.cupos → 201
```

Con una ruta de admin (`POST /tours`) se agrega un paso más: `requiereRol('admin')` → si el rol no es `admin`, responde **403 SIN_PERMISO**.

### 5.3. Expiración del token (1 hora)

```text
 t = 0        Login correcto: token con exp = ahora + 1 h; el front programa un setTimeout
 t = 59 min   La sesión sigue activa
 t = 60 min   Dos caminos (el que ocurra primero):
              a) setTimeout del frontend → cerrarSesion("Tu sesión expiró...") → pantalla de login
              b) fetchAuth recibe 401 TOKEN_EXPIRADO del backend → cerrarSesion(...)
 Además:      si la laptop se suspendió, al volver a la pestaña (focus / visibilitychange) se revisa y se cierra
```

### 5.4. Doble capa de protección

```text
 Capa 1 (comodidad)  Frontend: RutaProtegida + botones ocultos (esAdmin)
                     → evita mostrar pantallas que no sirven. Se puede "saltar" editando el navegador.
 Capa 2 (seguridad)  Backend: requiereAuth + requiereRol
                     → decide de verdad. No se puede saltar desde el navegador.
```

### 5.5. Reservar un día: cómo se valida que esté libre

```text
 Reserva.jsx                                   Backend                                  Supabase
 ───────────                                   ───────                                  ────────
 1. Carga el tour y pide
    GET /tours/1/fechas-ocupadas ─────────────▶ SELECT fecha FROM reservas
                                                 WHERE tour_id = 1 AND fecha >= hoy ───▶
    ◀── ["2999-12-10", "2999-12-15"] ───────────
 2. Muestra "Días ocupados: 10/12/2999, ..."
 3. La persona elige 10/12/2999
    validar(): ¿está en fechasOcupadas?  sí → error en pantalla, NO se envía nada
                                          no → continúa
 4. POST /reservas (con token) ────────────▶ requiereAuth → validaciones (400)
                                             ¿existe el tour? (404)
                                             ¿ya hay reserva ese día? ────────────────▶ SELECT id ... LIMIT 1
                                               sí → 409 DIA_OCUPADO
                                             ¿hay cupos? (400)
                                             INSERT reservas ─────────────────────────▶ índice único (tour_id, fecha)
                                               si choca (reserva simultánea) → 23505 → 409
                                             UPDATE tours.cupos
 ◀── 201 { total, reserva } ───────────────
 5. El día se agrega a fechasOcupadas y se actualizan los cupos en pantalla
```

**Tres capas de defensa para el mismo día:** (1) el frontend avisa antes de enviar, (2) el backend consulta antes de guardar y (3) la base de datos tiene el índice único como árbitro final.

---

## 6. Resumen de seguridad (qué amenaza cubre cada defensa)

| Amenaza | Defensa | Dónde está |
| :--- | :--- | :--- |
| Robo de contraseñas si se filtra la base | Contraseñas con **bcrypt** (hash + sal, costo 12); nunca se guardan en claro | `routes/auth.js` (líneas 83 y 131) |
| Leer `usuarios` con la clave pública | **RLS activado sin políticas** + clave de servicio solo en el backend | `database_auth.sql`, `supabaseAdmin.js` |
| Fabricar tokens falsos | Firma **HS256** con `JWT_SECRET` ≥ 32 caracteres; algoritmo fijado | `config.js`, `middleware/auth.js` línea 15 |
| Token robado usable para siempre | Token **temporal** (1 h) | `JWT_EXPIRES_IN`, `crearToken` |
| Ataque de fuerza bruta al login | **Límite de 20 intentos / 15 min por IP** | `routes/auth.js` líneas 19–25 |
| Descubrir qué correos existen | **Mismo mensaje** de error y **mismo tiempo** (`HASH_FALSO`) | `routes/auth.js` líneas 16 y 131–142 |
| Turista que se hace admin | El rol **nunca se lee del body**; solo `crear-admin.js` crea admins | `routes/auth.js` línea 88, `scripts/crear-admin.js` |
| Reservar a nombre de otro | `usuario_id` sale **del token**, no del cliente | `index.js` línea 236 |
| Cambiar el total a pagar | El total se calcula **en el servidor** | `index.js` línea 223 |
| Turista que llama `POST /tours` con Postman | `requiereRol('admin')` → **403** | `index.js` línea 111 |
| Dos reservas el mismo día del mismo tour | Validación en el backend + **índice único `(tour_id, fecha)`** en la base | `index.js` líneas 201–214 y 242–248, `database_dias_ocupados.sql` |
| Un turista ve quién reservó y cuánto pagó | `GET /reservas` y `GET /stock` solo para admin; `fechas-ocupadas` devuelve únicamente fechas | `index.js` líneas 275, 297 y 102 |
| Pedir miles de filas del historial | `limite` entre 1 y 500 | `routes/auth.js` línea 188 |
| Secretos en GitHub | `.env` en `.gitignore`; solo se sube `.env.example` | `.gitignore` |
| Servidor corriendo con secreto débil | **Fail fast**: no arranca sin `JWT_SECRET` válido ni `SUPABASE_SERVICE_KEY` | `config.js`, `supabaseAdmin.js` |

---


## 7. Guía Rápida para la Sustentación

### A. Preguntas frecuentes de docentes (respuesta corta)

**Sobre Express y React (ya existentes)**

1. **¿Diferencia entre `req.params`, `req.query` y `req.body`?**
   - `req.params`: dentro de la ruta (`/tours/:id` → `req.params.id`).
   - `req.query`: después del `?` (`/tours?buscar=Otavalo` → `req.query.buscar`).
   - `req.body`: en el cuerpo JSON de un `POST` (requiere `app.use(express.json())`).
2. **¿Por qué `useEffect` con `[]` en `Tours.jsx` y `[id]` en `DetalleTour.jsx`?**
   - Con `[]` la petición corre una sola vez al entrar. Con `[id]` se repite si el usuario pasa de `/tour/1` a `/tour/2`.
3. **¿Para qué sirve `key={tour.id}` en el `.map()`?**
   - Es un identificador estable por elemento para que React actualice el DOM sin errores.
4. **¿Qué códigos HTTP devuelve la API?**
   - `200` OK, `201` creado, `400` datos inválidos / fecha pasada / sin cupos, **`401` no autenticado o token vencido**, **`403` sin permiso (rol)**, `404` no existe, **`409` correo ya registrado o día ya ocupado**, **`429` demasiados intentos**, `500` error interno.
5. **¿Cómo protegen las credenciales?**
   - Con `process.env` desde `.env` (en `.gitignore`, fuera del `.zip` y de GitHub). Solo se entrega `.env.example` vacío.
6. **¿Qué criterios de accesibilidad cumple el frontend?**
   - Etiquetas semánticas, un `<h1>` por página, `lang="es"`, `<label htmlFor>`, `alt`, `role="alert"`, `:focus-visible`, buen contraste y textos explícitos (no solo color). En el login: mensajes de error asociados con `aria-describedby`, tabla con `<caption>` y `scope`, y estado en texto además del color en el historial.

**Sobre el login y el token (nuevas)**

7. **¿Qué es un JWT y qué lleva dentro?**
   - Un token firmado con tres partes `cabecera.contenido.firma`. El contenido lleva `sub` (id), `nombre`, `rol`, `iat` (emitido) y `exp` (vence). **No está cifrado**, solo firmado: cualquiera puede leerlo, pero nadie puede modificarlo sin que la firma falle. Por eso nunca se pone ahí la contraseña.
8. **¿Por qué "token temporal"?**
   - Si lo roban, solo sirve hasta `exp` (1 hora). Se configura con `JWT_EXPIRES_IN`.
9. **¿Cómo sabe el servidor que el token es auténtico?**
   - `jwt.verify` recalcula la firma con `JWT_SECRET` (solo el servidor la conoce) y revisa `exp`. Si el contenido fue alterado o venció, lanza error y se responde 401.
10. **¿Dónde se guarda el token en el navegador y qué riesgo tiene?**
    - En `localStorage` (clave `turismo_sesion`). Riesgo: si hubiera un ataque XSS, un script podría leerlo. React escapa el contenido por defecto, lo que reduce el riesgo. La alternativa más segura es una cookie `httpOnly`, que requiere más configuración (CORS con credenciales, protección CSRF).
11. **¿Por qué bcrypt y no guardar la contraseña o usar SHA-256?**
    - Guardarla en claro expone a todos si se filtra la base. SHA-256 es rapidísimo, lo que ayuda a quien prueba millones de combinaciones. bcrypt es **lento a propósito** y agrega una **sal** aleatoria por usuario.
12. **¿Qué es la sal (*salt*)?**
    - Texto aleatorio que bcrypt mezcla con la contraseña. Dos usuarios con la misma contraseña obtienen hashes distintos.
13. **¿Por qué el login dice "Correo o contraseña incorrectos" sin precisar cuál?**
    - Para no revelar qué correos están registrados (enumeración de usuarios). Además se usa `HASH_FALSO` para que la respuesta tarde lo mismo.
14. **¿Diferencia entre 401 y 403?**
    - 401: no sabemos quién eres (sin token, vencido o inválido). 403: sabemos quién eres pero tu rol no permite la acción (turista en `POST /tours`).
15. **Si ocultan el botón "Registrar tour", ¿es suficiente?**
    - No. Ocultarlo es comodidad. La seguridad está en el backend: `requiereRol('admin')` devuelve 403 aunque alguien llame la API con Postman.
16. **¿Qué es un middleware?**
    - Una función `(req, res, next)` que se ejecuta antes de la ruta. `requiereAuth` verifica el token y, si es válido, llama `next()`; si no, responde 401 y la ruta no corre.
17. **¿Cómo se crea un administrador y por qué no hay registro de admins en la web?**
    - Con `node scripts/crear-admin.js` desde la terminal del servidor. Si cualquiera pudiera registrarse como admin, no habría seguridad. El registro web siempre crea `turista` y el rol no se lee del `body`.
18. **¿Por qué hay dos clientes de Supabase?**
    - `supabase.js` (clave pública) para datos no secretos; `supabaseAdmin.js` (clave de servicio) para `usuarios` y `registro_login`, que tienen RLS activado sin políticas. Así la clave pública no puede leer los hashes.
19. **¿Qué es RLS?**
    - *Row Level Security*: reglas de PostgreSQL que deciden qué filas puede ver o modificar cada cliente. Con RLS activado y sin políticas, el cliente con clave pública no accede a nada de esa tabla.
20. **¿Qué pasa si el token vence mientras el usuario llena el formulario?**
    - Al enviar, el backend responde 401 y `fetchAuth` cierra la sesión: la persona vuelve al login con el aviso "Tu sesión expiró". Además, el frontend programa un cierre automático al llegar `exp`.
21. **¿Se puede "revocar" un token antes de que venza?**
    - No en este diseño (JWT sin estado: el servidor no guarda los tokens emitidos). "Cerrar sesión" borra el token del navegador, pero el token sigue siendo válido hasta `exp`. Por eso la duración es corta. Revocar requeriría una lista de tokens bloqueados o *refresh tokens*.
22. **¿Qué protege el límite de intentos (`express-rate-limit`)?**
    - Frena la fuerza bruta: más de 20 intentos en 15 minutos desde la misma IP reciben 429.
23. **¿Para qué sirve el historial de accesos?**
    - Auditoría: el admin ve quién entró y los intentos fallidos. Solo el admin puede consultarlo (`GET /auth/registros` con `requiereRol('admin')`) y nunca se guarda la contraseña.
24. **¿Por qué `JWT_SECRET` debe tener 32+ caracteres y estar en `.env`?**
    - Un secreto corto se puede adivinar y permitiría fabricar tokens falsos. En `.env` para no subirlo a GitHub. Si falta, el servidor no arranca.
25. **¿Cómo se vuelve admin a un usuario ya existente?**
    - Volviendo a ejecutar `node scripts/crear-admin.js` con su correo (hace `upsert` y le pone rol `admin`), o con SQL: `UPDATE usuarios SET rol = 'admin' WHERE correo = 'x@y.com';`.

**Sobre días ocupados, reservas y stock (nuevas)**

26. **¿Cómo valida el sistema los días ocupados?**
    - Regla: un tour admite **un grupo por día**. El formulario muestra los días ocupados (`GET /tours/:id/fechas-ocupadas`) y valida antes de enviar; el backend vuelve a consultar en `POST /reservas` y, si el día está tomado, responde **409**; y la base de datos tiene un índice único `(tour_id, fecha)`.
27. **¿Por qué se valida en tres lugares?**
    - El frontend mejora la experiencia (avisa sin esperar al servidor), el backend es la seguridad real (no se puede saltar desde el navegador) y el índice único evita el caso de **dos personas reservando el mismo día al mismo tiempo** (condición de carrera), que las dos primeras capas podrían no ver.
28. **¿Por qué 409 y no 400 cuando el día está ocupado?**
    - `400` = la petición está mal formada o con datos inválidos. `409 Conflict` = la petición es válida pero **choca con el estado actual** del recurso (ese día ya fue reservado).
29. **¿El mismo día se puede reservar en otro tour?**
    - Sí. El índice es sobre la **pareja** `(tour_id, fecha)`, así que cada tour tiene sus propios días.
30. **¿Por qué el calendario no bloquea las fechas ocupadas?**
    - El `<input type="date">` de HTML no permite desactivar fechas individuales. Por eso se muestran en un texto ("Días ocupados: …") y se validan al enviar.
31. **¿Por qué `GET /tours/:id/fechas-ocupadas` es público?**
    - Porque solo devuelve fechas, sin nombres ni correos, y el visitante necesita verlas antes de decidir si crea una cuenta. Los datos de quién reservó solo salen por `GET /reservas`, que es solo para admin.
32. **¿Cómo se calcula el stock?**
    - `cupos_disponibles` es el campo `cupos` de `tours`, que baja con cada reserva. `personas_reservadas` es la suma de `personas` de las reservas de ese tour y `total_reservas` es cuántas son. Lo calcula el backend en `GET /stock` y la página solo lo muestra.
33. **¿Qué es la "relación incrustada" `tours(nombre, canton)` del `select`?**
    - Supabase sigue la clave foránea `reservas.tour_id → tours.id` y trae, junto a cada reserva, el nombre y el cantón de su tour en una sola consulta (equivale a un `JOIN`).
34. **¿Por qué se piden `/stock` y `/reservas` con `Promise.all`?**
    - Son dos peticiones independientes; en paralelo la página carga en el tiempo de la más lenta en vez de sumar ambas.

---

### B. Cambios en vivo (sin IA)

> Recuerda: cada vez que cambies archivos del **backend** hay que reiniciarlo (`Ctrl + C` y `npm start` dentro de `api-turismo`). El frontend (Vite) se actualiza solo.

#### B.1. Agregar el campo obligatorio `telefono` a la reserva

1. **Supabase (SQL Editor):**
   ```sql
   ALTER TABLE reservas ADD COLUMN telefono TEXT;
   ```
2. **Backend (`api-turismo/index.js`, dentro de `POST /reservas`):**
   - Leerlo (línea 165): `const { tour_id, nombre, correo, telefono, fecha, personas } = req.body;`
   - Validarlo: agregar `!telefono ||` junto a las demás condiciones del `if` (líneas 169–180).
   - Guardarlo: dentro del `.insert([{ ... }])` (líneas 229–237) agregar `telefono: String(telefono).trim(),`.
3. **Frontend (`web-turismo/src/pages/Reserva.jsx`):**
   - En **`formularioInicial`** (líneas 18–25), agregar `telefono: "",` (ahora es una función, ya no existe `formularioVacio`).
   - En `validar()` (línea 72):
     ```javascript
     if (datos.telefono.trim() === "") {
       nuevos.telefono = "Escribe tu número de teléfono.";
     }
     ```
   - En el `JSON.stringify({ ... })` del `fetchAuth` (líneas 121–127): `telefono: datos.telefono.trim(),`.
   - En el JSX del `<form>`, junto a los otros campos:
     ```jsx
     <CampoFormulario
       id="telefono"
       etiqueta="Teléfono"
       tipo="tel"
       valor={datos.telefono}
       onChange={manejarCambio}
       error={errores.telefono}
       obligatorio
       autoComplete="tel"
     />
     ```

#### B.2. Cambiar una validación (ej.: "si el precio es mayor a 500, devolver 400")

En `api-turismo/index.js`, dentro de `POST /tours` (condición de las líneas 116–129), agrega `|| Number(precio) > 500`. Guarda y reinicia el backend.

#### B.3. Cambiar la duración del token (ej.: 15 minutos)

1. En `api-turismo/.env`: `JWT_EXPIRES_IN=15m`.
2. Reinicia el backend.
3. Inicia sesión de nuevo (los tokens ya emitidos conservan su vencimiento anterior). **No hay que tocar el frontend**: lee la hora de vencimiento desde el propio token (`leerExpiracion`).

#### B.4. Exigir contraseñas de mínimo 10 caracteres

- Backend `routes/auth.js` línea 79: `clave.length < 10` y el mensaje de la línea 80.
- Frontend `Registro.jsx` líneas 37–38 (`datos.password.length < 10` y su texto) y la etiqueta de la línea 116.
- (Opcional) `scripts/crear-admin.js` línea 40.

#### B.5. Agregar una ruta nueva solo para admin (ej.: listar los usuarios registrados)

En `api-turismo/index.js`, arriba agrega `const supabaseAdmin = require('./supabaseAdmin');` y, antes de `app.listen`:

```javascript
app.get('/usuarios', requiereAuth, requiereRol('admin'), async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('usuarios')
    .select('id, nombre, correo, rol, created_at') // NUNCA password_hash
    .order('id', { ascending: true });

  if (error) return res.status(500).json({ error: error.message });
  return res.status(200).json(data);
});
```

Se usa `supabaseAdmin` porque la tabla `usuarios` solo la puede leer la clave de servicio, y se listan las columnas una por una para **no devolver nunca `password_hash`**. Pruébala en Postman con el token del admin. Sin token → 401; con token de turista → 403.

#### B.6. Cambiar la regla de días ocupados (ej.: permitir hasta 2 grupos por día)

El índice único `(tour_id, fecha)` impone "un grupo por día" en la base de datos. Para permitir 2 grupos habría que **quitarlo** (`DROP INDEX reservas_tour_fecha_unico;`), cambiar en `POST /reservas` (`index.js`, líneas 201–214) la condición `reservasDelDia.length > 0` por `reservasDelDia.length >= 2` (y quitar `.limit(1)` o subirlo a 2), y en `GET /tours/:id/fechas-ocupadas` devolver solo las fechas que aparezcan 2 veces. Es una buena pregunta para ver si entiendes que la regla vive en **tres** lugares.

#### B.7. Proteger una ruta que hoy es pública (ej.: `GET /tours/:id` solo con sesión)

- Backend: `app.get('/tours/:id', requiereAuth, async (req, res) => { ... })`.
- Frontend: `DetalleTour.jsx` y `Reserva.jsx` deberían usar `fetchAuth` en lugar de `fetch` para ese pedido, y `/tour/:id` envolverse en `<RutaProtegida>` en `App.jsx`.

---

## 8. Cómo ejecutar el proyecto

1. **Supabase → SQL Editor**, en orden: `database.sql`, `database_auth.sql`, `database_registro_login.sql`, `database_dias_ocupados.sql` (si este último falla por reservas repetidas de tus pruebas, el propio archivo explica cómo encontrarlas).
2. **Backend:**
   ```bash
   cd api-turismo
   npm install
   ```
   Copia `.env.example` a `.env` y completa: `SUPABASE_URL`, `SUPABASE_KEY`, `SUPABASE_SERVICE_KEY`, `JWT_SECRET` (genera uno con `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) y `JWT_EXPIRES_IN=1h`. **Guarda el archivo** (Ctrl + S).
3. **Crear el administrador (una vez):**
   ```bash
   node scripts/crear-admin.js
   ```
4. **Iniciar el backend:** `npm start` → `http://localhost:3000`.
5. **Frontend** (otra terminal):
   ```bash
   cd web-turismo
   npm install
   npm run dev
   ```
   → `http://localhost:5173`.

Errores típicos: ejecutar `npm install` o `node scripts/...` desde la carpeta equivocada (hay que estar dentro de `api-turismo`); `node server` en vez de `npm start`; `.env` sin guardar ("Falta SUPABASE_SERVICE_KEY"); no haber ejecutado `database_registro_login.sql` (el historial da error); si `database_dias_ocupados.sql` no se ejecutó, el sistema valida los días igual, pero sin la protección contra reservas simultáneas.

**Antes de comprimir el proyecto:** no incluyas `.env` (tiene claves), ni `node_modules/` ni `dist/`. Sí incluye `.env.example`.

---

## 9. Limitaciones conocidas (para responder con honestidad)

| Limitación | Comentario |
| :--- | :--- |
| `tours` y `reservas` tienen RLS **desactivado** | Aceptable para el proyecto académico; en producción se activaría con políticas. |
| Posible condición de carrera en los cupos | Dos reservas simultáneas podrían leer los mismos cupos antes de descontarlos. Se resolvería con una función SQL transaccional. |
| No hay recuperación de contraseña ni verificación de correo | Requeriría enviar correos. |
| No hay *refresh token* ni revocación de tokens | La sesión simplemente vence a la hora; después se inicia sesión de nuevo. |
| Token en `localStorage` | Cómodo, pero expuesto si hubiera XSS (ver pregunta 10). |
| CORS abierto (`cors()` sin restricciones) | En producción se limitaría al dominio del frontend. |
| Los **cupos** siguen siendo del tour completo, no por fecha | Cada reserva descuenta de `tours.cupos` sin importar el día. La regla de día ocupado ("un grupo por día") es adicional. Cupos por fecha requeriría una tabla de disponibilidad por día. |
| No hay cancelación de reservas | Por eso los cupos y los días ocupados nunca se liberan. Agregarla implicaría borrar la reserva y devolver los cupos. |
| El registro de reservas muestra las 500 más recientes | Sin paginación ni filtros por tour o fecha. |
| El backend guarda `ip` y `user_agent`, aunque la página no los muestra | Se podría dejar de guardarlos si no se necesitan. |
| El proyecto no incluye pruebas automáticas | Las rutas se probaron con la colección de Postman (`API_Turismo_Imbabura.postman_collection.json`, pruebas A1–A8 para el login). |
