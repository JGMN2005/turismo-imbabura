# Guía del código — Turismo en Imbabura

Guía para **entender, explicar y defender** el proyecto: qué hace cada archivo, cada bloque de código y cada función, y cómo se conectan entre sí. El código que aparece en cada bloque es **el código real del proyecto**, con sus números de línea.

> **Nota sobre los números de línea:** corresponden a los archivos tal como están hoy. Si editas un archivo, los números pueden moverse unas líneas, pero el contenido de cada bloque sigue siendo el mismo.

## Índice

- [1. Qué es el proyecto](#1-qué-es-el-proyecto)
- [2. Cómo se comunican las partes](#2-cómo-se-comunican-las-partes)
- [3. Conceptos clave (glosario con analogías)](#3-conceptos-clave-glosario-con-analogías)
- [4. Estructura de carpetas](#4-estructura-de-carpetas)
- [5. Backend (`api-turismo`)](#5-backend-api-turismo)
- [6. Frontend (`web-turismo`)](#6-frontend-web-turismo)
- [7. Flujos completos paso a paso](#7-flujos-completos-paso-a-paso)
- [8. Seguridad: amenazas y defensas](#8-seguridad-amenazas-y-defensas)
- [9. Preguntas frecuentes para la exposición](#9-preguntas-frecuentes-para-la-exposición)
- [10. Cómo ejecutar el proyecto](#10-cómo-ejecutar-el-proyecto)
- [11. Limitaciones conocidas (para ser honestos en la exposición)](#11-limitaciones-conocidas-para-ser-honestos-en-la-exposición)

---

## 1. Qué es el proyecto

Es un sistema web para una **agencia de turismo comunitario en Imbabura (Ecuador)**. Tiene tres tipos de visitante:

| Quién | Qué puede hacer |
| :--- | :--- |
| **Visitante sin cuenta** | Ver los tours, buscarlos por nombre o cantón y ver el detalle de cada uno. |
| **Turista** (con cuenta) | Todo lo anterior + **reservar** tours. Su reserva queda ligada a su cuenta. |
| **Administrador** (personal de la agencia) | Todo lo anterior + **registrar tours nuevos** y ver el **historial de inicios de sesión**. |

Tecnologías:

| Parte | Tecnología | Para qué sirve |
| :--- | :--- | :--- |
| Frontend | **React 18 + Vite + Bootstrap 5 + React Router** | Lo que ve y toca el usuario en el navegador. |
| Backend | **Node.js + Express 5** | La API: recibe pedidos, valida y habla con la base de datos. |
| Base de datos | **Supabase (PostgreSQL)** | Guarda tours, reservas, usuarios y el historial de accesos. |
| Seguridad | **JWT + bcrypt** | Login con token temporal y contraseñas cifradas. |

---

## 2. Cómo se comunican las partes

```text
┌──────────────────┐    fetch (HTTP + JSON)    ┌──────────────────┐   supabase-js   ┌──────────────────┐
│    NAVEGADOR     │ ────────────────────────▶ │   API (Express)  │ ──────────────▶ │     SUPABASE     │
│  React + Vite    │ ◀──────────────────────── │     Node.js      │ ◀────────────── │    PostgreSQL    │
│ localhost:5173   │     respuesta en JSON     │  localhost:3000  │    resultados   │     (tablas)     │
└──────────────────┘                           └──────────────────┘                 └──────────────────┘
   "el cliente"                                  "el mesero + la cocina"               "la despensa"
```

Una analogía para tenerla siempre presente: **el navegador es el cliente de un restaurante**, la **API es el mesero** (toma el pedido, revisa que esté bien hecho y que el cliente tenga permiso) y **Supabase es la despensa** (guarda los ingredientes). El cliente nunca entra a la despensa: todo pasa por el mesero.

---

## 3. Conceptos clave (glosario con analogías)

| Concepto | Qué es | Analogía |
| :--- | :--- | :--- |
| **API REST** | Conjunto de direcciones (rutas) del servidor a las que el frontend hace pedidos. | La carta del restaurante: lo que se puede pedir. |
| **Endpoint** | Una ruta concreta + un método, por ejemplo `GET /tours`. | Un plato específico de la carta. |
| **Método HTTP** | `GET` = leer, `POST` = crear. | "Quiero ver" vs. "quiero registrar". |
| **JSON** | Formato de texto para enviar datos: `{ "nombre": "Ana" }`. | El idioma común entre mesero y cliente. |
| **Código de estado** | Número de respuesta: `200` bien, `201` creado, `400` datos malos, `401` no autenticado, `403` sin permiso, `404` no existe, `409` duplicado, `429` demasiados intentos, `500` error del servidor. | La cara del mesero al responder. |
| **fetch / async / await** | Forma de hacer un pedido a la API sin congelar la página y "esperar" la respuesta. | Pedir y esperar sentado, sin bloquear la cocina. |
| **Middleware** | Función que se ejecuta **antes** del código de una ruta y puede dejarla pasar o frenarla. | Los guardias de una fila de puertas: cada uno revisa algo. |
| **JWT (token)** | Texto firmado que prueba quién eres y **vence** a la hora. Lleva dentro `id`, `nombre`, `rol` y fecha de expiración. | Una **pulsera de evento** con hora de caducidad: no necesitas mostrar tu identificación cada vez, solo la pulsera. |
| **Firma del JWT** | Sello que solo el servidor puede crear (con `JWT_SECRET`). Si alguien cambia el contenido, la firma deja de coincidir. | Un sello de cera: se nota si lo rompen. |
| **bcrypt / hash** | Convierte la contraseña en un texto irreconocible e irreversible. Para comprobar, se vuelve a cifrar lo que escribe el usuario y se comparan. | Una licuadora: del batido no se recupera la fruta, pero se puede comprobar que dos batidos salieron de la misma fruta. |
| **Rol** | Etiqueta del usuario: `turista` o `admin`. Decide qué puede hacer. | El color del carné: visitante, personal. |
| **RLS** (Row Level Security) | Reglas de Supabase sobre quién puede leer o escribir cada tabla. Activado y sin reglas = nadie entra con la clave pública. | Una bóveda sin llave pública: solo abre con la llave del dueño (la clave de servicio). |
| **Componente** (React) | Función que devuelve "pedazos" de pantalla (JSX). | Una pieza de Lego. |
| **Props** | Datos que un componente recibe de su padre. | Los ingredientes que le entregas a una receta. |
| **Estado** (`useState`) | Memoria de un componente: cuando cambia, la pantalla se redibuja. | La pizarra del salón: si cambias lo escrito, todos ven el cambio. |
| **Efecto** (`useEffect`) | Código que corre cuando el componente aparece o cuando cambia algo. | "Cuando llegue un cliente, tráele agua." |
| **Context** | Un "tablero compartido" accesible desde cualquier componente sin pasar props uno a uno. Aquí guarda la sesión. | El parlante de un edificio: todos los pisos escuchan lo mismo. |
| **Ruta protegida** | Página que solo se muestra si hay sesión (y rol correcto). | Una puerta con guardia. |
| **localStorage** | Memoria del navegador que sobrevive a recargar la página. Aquí se guarda la sesión. | Una libreta en el bolsillo. |
| **Rate limit** | Límite de intentos por IP en un tiempo. | "Máximo 20 intentos cada 15 minutos": frena a quien prueba contraseñas al azar. |
| **CORS** | Permiso para que una página en un origen (`:5173`) llame a un servidor en otro (`:3000`). | Que el guardia deje pasar a un visitante de otro edificio. |

---

## 4. Estructura de carpetas

```text
turismo-imbabura-final/
├── README.md                          # Documentación general
├── GUIA_CODIGO.md                     # Esta guía
├── api-turismo/                       # BACKEND
│   ├── index.js                       # Servidor Express y rutas de tours/reservas
│   ├── config.js                      # Lee JWT_SECRET y la duración del token
│   ├── supabase.js                    # Cliente Supabase (clave pública)
│   ├── supabaseAdmin.js               # Cliente Supabase (clave de servicio)
│   ├── middleware/auth.js             # requiereAuth (token) y requiereRol (rol)
│   ├── routes/auth.js                 # /auth/registro, /auth/login, /auth/me, /auth/registros
│   ├── scripts/crear-admin.js         # Crea el usuario administrador
│   ├── database.sql                   # Tablas tours y reservas + 8 tours
│   ├── database_auth.sql              # Tabla usuarios
│   ├── database_registro_login.sql    # Tabla del historial de accesos
│   ├── .env / .env.example            # Variables secretas / plantilla
│   └── package.json                   # Dependencias
└── web-turismo/                       # FRONTEND
    ├── index.html                     # Documento base
    ├── vite.config.js                 # Configuración de Vite
    └── src/
        ├── main.jsx                   # Punto de entrada de React
        ├── App.jsx                    # Rutas de la aplicación
        ├── utilidades.js              # Constantes y funciones pequeñas
        ├── estilos.css                # Ajustes de accesibilidad sobre Bootstrap
        ├── auth/AuthContext.jsx       # Sesión: token, usuario, cierre al expirar
        ├── components/                # Piezas reutilizables
        │   ├── Encabezado.jsx  PiePagina.jsx  TarjetaTour.jsx
        │   ├── AlertaMensaje.jsx  CampoFormulario.jsx  RutaProtegida.jsx
        └── pages/                     # Una por cada pantalla
            ├── Inicio.jsx  Tours.jsx  DetalleTour.jsx  Reserva.jsx  NuevoTour.jsx
            ├── Login.jsx  Registro.jsx  HistorialLogin.jsx  NoEncontrada.jsx
```

---


## 5. Backend (`api-turismo`)

El backend es una **API REST** hecha con Express. Recibe pedidos del navegador, valida los datos, comprueba la sesión y los permisos, y guarda o lee en Supabase. Orden recomendado para estudiarlo: **base de datos → configuración → middleware → rutas de autenticación → `index.js`**.

### Mapa de rutas (endpoints)

| Método | Ruta | Quién puede | Qué hace |
| :--- | :--- | :--- | :--- |
| GET | `/tours` | Todos | Lista tours (con `?buscar=`) |
| GET | `/tours/:id` | Todos | Detalle de un tour |
| POST | `/tours` | **Admin** | Crea un tour |
| POST | `/reservas` | **Con sesión** | Crea una reserva y descuenta cupos |
| POST | `/auth/registro` | Todos | Crea cuenta de turista y devuelve token |
| POST | `/auth/login` | Todos | Valida credenciales y devuelve token |
| GET | `/auth/me` | **Con sesión** | Devuelve el usuario del token |
| GET | `/auth/registros` | **Admin** | Historial de inicios de sesión |

### Cómo viaja un pedido protegido por el backend

```text
POST /tours ─▶ [ cors ] ─▶ [ express.json ] ─▶ [ requiereAuth ] ─▶ [ requiereRol('admin') ] ─▶ código de la ruta
                                                  │ sin token / vencido      │ rol distinto de admin
                                                  ▼                          ▼
                                                 401                        403
```


### `api-turismo/database.sql`

Crea las tablas del negocio. Se ejecuta **una sola vez** en el *SQL Editor* de Supabase.

**Líneas 6–16**

```sql
CREATE TABLE IF NOT EXISTS tours (
    id SERIAL PRIMARY KEY,
    nombre TEXT NOT NULL,
    canton TEXT NOT NULL,
    tipo TEXT NOT NULL,
    precio NUMERIC NOT NULL,
    cupos INTEGER NOT NULL,
    descripcion TEXT NOT NULL,
    imagen_url TEXT,
    imagen_alt TEXT
);
```

Tabla **`tours`**: cada fila es un tour.
- `id SERIAL PRIMARY KEY`: número que se autoincrementa; identifica de forma única cada tour.
- `NOT NULL`: el campo es obligatorio; la base rechaza filas sin él.
- `precio NUMERIC`: número con decimales (dólares). `cupos INTEGER`: cuántas personas aún caben.
- `imagen_url` e `imagen_alt` **no** llevan `NOT NULL`: son opcionales en la base (el formulario del frontend sí los pide, por accesibilidad: `alt` describe la imagen a quien no puede verla).
- `IF NOT EXISTS`: si la tabla ya existe, no da error ni la borra.

**Líneas 19–28**

```sql
CREATE TABLE IF NOT EXISTS reservas (
    id SERIAL PRIMARY KEY,
    tour_id INTEGER REFERENCES tours(id) NOT NULL,
    nombre TEXT NOT NULL,
    correo TEXT NOT NULL,
    fecha DATE NOT NULL,
    personas INTEGER NOT NULL,
    total NUMERIC NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);
```

Tabla **`reservas`**: cada fila es una reserva.
- `tour_id INTEGER REFERENCES tours(id)`: **llave foránea**. Obliga a que el `tour_id` exista en `tours`. Es la relación **1 a muchos**: un tour puede tener muchas reservas; cada reserva pertenece a un solo tour.
- `fecha DATE`: día del tour. `personas`: cuántas personas reservan. `total`: precio × personas, calculado por el backend.
- `created_at ... DEFAULT NOW()`: la base escribe sola la fecha y hora de creación.

**Líneas 31–41**

```sql
INSERT INTO tours (nombre, canton, tipo, precio, cupos, descripcion, imagen_url, imagen_alt) VALUES
(
    'Tour Laguna de Cuicocha y Paseo en Lancha',
    'Cotacachi',
    'lago',
    25.00,
    15,
    'Recorrido guiado por el sendero del cráter volcánico de Cuicocha con paseo en lancha alrededor de los islotes Yerovi y Teodoro Wolf.',
    'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80',
    'Vista panorámica de la Laguna de Cuicocha con sus dos islotes centrales bajo un cielo despejado'
),
```

Inserta datos de ejemplo. Aquí se ve **el primero** de los 8 tours reales de Imbabura (Cuicocha, Peguche, Yahuarcocha, Atuntaqui, Mojanda, Intag, Ibarra, Lago San Pablo); los demás siguen el mismo formato: un paréntesis por tour con los 8 valores en el mismo orden que las columnas.

**Líneas 115–116**

```sql
ALTER TABLE tours DISABLE ROW LEVEL SECURITY;
ALTER TABLE reservas DISABLE ROW LEVEL SECURITY;
```

Desactiva **RLS** en estas dos tablas para simplificar las pruebas académicas. Consecuencia importante: con RLS desactivado, quien tenga la clave pública de Supabase podría leer o escribir estas tablas **sin pasar por la API**. Para producción se debe activar RLS (como se hizo en `usuarios`).


### `api-turismo/database_auth.sql`

Tabla de usuarios para el login. Se ejecuta **después** de `database.sql`.

**Líneas 7–14**

```sql
CREATE TABLE IF NOT EXISTS usuarios (
    id SERIAL PRIMARY KEY,
    nombre TEXT NOT NULL,
    correo TEXT NOT NULL UNIQUE CHECK (correo = lower(correo)),
    password_hash TEXT NOT NULL,
    rol TEXT NOT NULL DEFAULT 'turista' CHECK (rol IN ('turista', 'admin')),
    created_at TIMESTAMP DEFAULT NOW()
);
```

- `correo TEXT NOT NULL UNIQUE`: no pueden existir dos cuentas con el mismo correo (si se intenta, Postgres responde con el código de error `23505`, que el backend convierte en `409`).
- `CHECK (correo = lower(correo))`: la base **obliga** a que el correo esté en minúsculas, así `Ana@X.com` y `ana@x.com` no son cuentas distintas.
- `password_hash`: aquí va el resultado de bcrypt, **nunca** la contraseña real.
- `rol ... DEFAULT 'turista' CHECK (rol IN ('turista','admin'))`: solo se aceptan esos dos roles; si no se indica, es turista.

**Línea 19**

```sql
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
```

**RLS activado y sin políticas**: con la clave pública (`anon`) nadie puede leer ni escribir `usuarios`, así que nadie puede robar los hashes. Solo el backend, que usa la **clave de servicio** (salta RLS), accede a esta tabla.

**Línea 22**

```sql
ALTER TABLE reservas ADD COLUMN IF NOT EXISTS usuario_id INTEGER REFERENCES usuarios(id);
```

Agrega a `reservas` la columna `usuario_id`, que apunta a `usuarios(id)`. Así cada reserva queda ligada a la cuenta que la hizo. Es opcional (permite `NULL`) para no romper las reservas antiguas.


### `api-turismo/database_registro_login.sql`

Tabla del **historial de inicios de sesión** (auditoría). Se ejecuta después de `database_auth.sql`.

**Líneas 6–15**

```sql
CREATE TABLE IF NOT EXISTS registro_login (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL, -- vacío si el correo no existe
    correo TEXT NOT NULL,           -- correo que se escribió en el login
    exito BOOLEAN NOT NULL,         -- true = entró, false = intento fallido
    motivo TEXT,                    -- 'Inicio de sesión correcto', 'Contraseña incorrecta', 'Correo no registrado'
    ip TEXT,
    user_agent TEXT,                -- navegador y sistema desde donde se intentó
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

Cada intento de login (bueno o malo) es una fila.
- `usuario_id ... ON DELETE SET NULL`: apunta al usuario, pero si ese usuario se borra, la fila **se conserva** con `NULL`. Para correos que no existen también queda `NULL`.
- `correo`: lo que se escribió en el formulario. `exito`: `true` entró, `false` falló. `motivo`: texto del resultado.
- `ip` y `user_agent`: desde dónde y con qué navegador se intentó (la página de admin ya no los muestra, pero se guardan).
- `creado_en TIMESTAMPTZ`: fecha y hora **con zona horaria**, para ordenar bien los eventos.

**Línea 17**

```sql
CREATE INDEX IF NOT EXISTS registro_login_creado_en_idx ON registro_login (creado_en DESC);
```

Índice por fecha descendente: hace rápida la consulta "los más recientes primero".

**Línea 21**

```sql
ALTER TABLE registro_login ENABLE ROW LEVEL SECURITY;
```

Igual que `usuarios`: RLS activado y sin políticas; solo el backend puede usarla.


### `api-turismo/package.json`

Describe el proyecto Node y sus dependencias.

**Líneas 2–23**

```json
  "name": "api-turismo",
  "version": "1.0.0",
  "description": "API REST para el sistema de Turismo en Imbabura (Node.js + Express + Supabase)",
  "main": "index.js",
  "scripts": {
    "start": "node index.js",
    "test": "echo \"Error: no test specified\" && exit 1"
  },
  "keywords": [],
  "author": "",
  "license": "ISC",
  "type": "commonjs",
  "dependencies": {
    "@supabase/supabase-js": "^2.119.2",
    "bcryptjs": "^3.0.3",
    "cors": "^2.8.6",
    "dotenv": "^18.0.10",
    "express": "^5.3.0",
    "express-rate-limit": "^8.7.5",
    "jsonwebtoken": "^9.0.3"
  }
}
```

- `"scripts": { "start": "node index.js" }`: por eso se arranca con `npm start`.
- `"type": "commonjs"`: los archivos usan `require(...)` y `module.exports` (no `import`).
- Dependencias:
  - **express**: el servidor web y el sistema de rutas.
  - **cors**: permite que el frontend (`:5173`) llame a la API (`:3000`).
  - **dotenv**: carga el archivo `.env` en `process.env`.
  - **@supabase/supabase-js**: cliente para hablar con la base de datos.
  - **bcryptjs**: cifrado de contraseñas (versión en JavaScript puro, sin compilar nada en Windows).
  - **jsonwebtoken**: crea y verifica los tokens JWT.
  - **express-rate-limit**: limita los intentos de login y registro.


### `api-turismo/.env.example`

Plantilla de variables de entorno. El archivo real se llama `.env`, **no se sube a Git ni se comparte** (contiene claves). Se copia esta plantilla a `.env` y se rellena.

**Líneas 1–13**

```bash
PORT=3000
SUPABASE_URL=
SUPABASE_KEY=

# Clave de servicio de Supabase (service_role / secret). Solo para el backend, nunca en el frontend.
SUPABASE_SERVICE_KEY=

# Secreto para firmar los tokens (mínimo 32 caracteres). Genera uno con:
# node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
JWT_SECRET=

# Duración del token temporal (15m, 1h, 8h...)
JWT_EXPIRES_IN=1h
```

- `PORT`: puerto del servidor (3000).
- `SUPABASE_URL` y `SUPABASE_KEY`: dirección del proyecto y clave **pública** (anon).
- `SUPABASE_SERVICE_KEY`: clave **de servicio**; da acceso total a la base. Solo el backend la conoce.
- `JWT_SECRET`: texto largo y aleatorio con el que se **firman** los tokens. Si alguien lo supiera, podría fabricar tokens falsos.
- `JWT_EXPIRES_IN`: cuánto dura el token (`1h`).


### `api-turismo/supabase.js`

Crea la conexión a Supabase con la **clave pública**. La usan las rutas de `tours` y `reservas`.

**Líneas 1–2**

```js
// Cargar variables de entorno desde el archivo .env
require('dotenv').config();
```

Lee el archivo `.env` y pone sus valores en `process.env`.

**Línea 3**

```js
const { createClient } = require('@supabase/supabase-js');
```

Importa la función que crea el cliente de Supabase.

**Líneas 5–7**

```js
// Leer la URL y la clave de Supabase desde las variables de entorno
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
```

Toma la URL y la clave pública desde las variables de entorno (así no quedan escritas en el código).

**Líneas 9–10**

```js
// Inicializar el cliente de Supabase
const supabase = createClient(supabaseUrl, supabaseKey);
```

Crea el cliente: es el objeto que se usa luego como `supabase.from('tours').select(...)`.

**Líneas 12–13**

```js
// Exportar la conexión para usarla en index.js
module.exports = supabase;
```

Lo exporta para que otros archivos hagan `require('./supabase')`.


### `api-turismo/supabaseAdmin.js`

Segundo cliente de Supabase, con la **clave de servicio**. Se usa **solo** para las tablas `usuarios` y `registro_login`. Separarlo del anterior es una decisión de seguridad: las tablas sensibles no se tocan con la clave pública.

**Líneas 1–8**

```js
// Cliente de Supabase con la clave de servicio (service_role / secret key).
// Solo se usa para la tabla "usuarios", que tiene RLS activado y sin políticas:
// así nadie puede leer los hashes de contraseñas usando la clave pública (anon).
// ¡Nunca pongas esta clave en el frontend ni la subas a Git!
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
```

Comentario de advertencia, imports y lectura de la URL. **Esta clave jamás debe ir en el frontend ni en Git.**

**Línea 9**

```js
const serviceKey = process.env.SUPABASE_SERVICE_KEY;
```

Lee `SUPABASE_SERVICE_KEY` del `.env`.

**Líneas 11–17**

```js
if (!serviceKey) {
  console.error(
    'Falta SUPABASE_SERVICE_KEY en el archivo .env.\n' +
      'La encuentras en Supabase → Project Settings → API (clave "service_role" o "secret").'
  );
  process.exit(1);
}
```

**Falla rápido**: si falta la clave, el servidor imprime un mensaje claro y se detiene (`process.exit(1)`) en vez de arrancar roto y fallar después con errores confusos.

**Líneas 19–21**

```js
module.exports = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false }
});
```

Crea y exporta el cliente. `persistSession: false` y `autoRefreshToken: false` desactivan funciones de sesión de Supabase Auth que aquí no se usan (el backend maneja sus propios JWT).


### `api-turismo/config.js`

Centraliza la configuración de autenticación y **se niega a arrancar** con un secreto débil.

**Líneas 1–2**

```js
// Configuración de la autenticación (se lee del archivo .env)
require('dotenv').config();
```

Carga el `.env`.

**Línea 4**

```js
const JWT_SECRET = process.env.JWT_SECRET;
```

Lee el secreto con el que se firmarán los tokens.

**Líneas 6–13**

```js
// Si no hay un secreto largo, el servidor no arranca: un secreto débil permitiría falsificar tokens.
if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.error(
    'Falta JWT_SECRET en el archivo .env (mínimo 32 caracteres).\n' +
      'Genera uno con: node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"'
  );
  process.exit(1);
}
```

Si falta el secreto **o tiene menos de 32 caracteres**, el servidor no arranca. Un secreto corto se puede adivinar por fuerza bruta y permitiría falsificar tokens (por ejemplo, fabricar uno de administrador). El mensaje incluso explica cómo generar uno seguro con `crypto.randomBytes`.

**Líneas 15–19**

```js
module.exports = {
  JWT_SECRET,
  // Duración del token temporal. Ejemplos: 15m, 1h, 8h
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '1h'
};
```

Exporta el secreto y la duración (`JWT_EXPIRES_IN`, por defecto `1h`).


### `api-turismo/middleware/auth.js`

Contiene los dos **guardias** (middlewares) que protegen rutas. Un middleware recibe `(req, res, next)`: si todo está bien llama `next()` y la petición sigue; si no, responde con un error y la petición **se detiene ahí**.

**Líneas 1–2**

```js
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config');
```

Importa la librería de tokens y el secreto.

**Líneas 4–7**

```js
// Exige un token válido en la cabecera:  Authorization: Bearer <token>
// Si todo está bien, deja los datos del usuario en req.usuario.
function requiereAuth(req, res, next) {
  const coincidencia = /^Bearer\s+(\S+)$/i.exec(req.headers.authorization || '');
```

`requiereAuth` es el guardia **"¿tienes sesión?"**.
- `req.headers.authorization` es la cabecera que el frontend envía: `Authorization: Bearer <token>`.
- La **expresión regular** comprueba que el texto sea la palabra `Bearer`, espacios y luego el token (sin espacios). `coincidencia[1]` será el token.

**Líneas 9–11**

```js
  if (!coincidencia) {
    return res.status(401).json({ error: 'Debes iniciar sesión.', codigo: 'NO_AUTENTICADO' });
  }
```

Si no vino la cabecera o tiene mal formato → **401** con el código `NO_AUTENTICADO`. El `return` evita que siga ejecutándose.

**Líneas 13–17**

```js
  try {
    // Solo aceptamos HS256: evita tokens firmados con otro algoritmo (por ejemplo "none").
    const payload = jwt.verify(coincidencia[1], JWT_SECRET, { algorithms: ['HS256'] });
    req.usuario = { id: Number(payload.sub), nombre: payload.nombre, rol: payload.rol };
    return next();
```

- `jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] })` hace tres cosas: comprueba que la **firma** sea auténtica, que el token **no haya vencido** y que use el algoritmo esperado. Fijar `HS256` bloquea un ataque clásico: tokens con algoritmo `none` (sin firma) o con otro algoritmo.
- Si es válido, deja en `req.usuario` el `id` (`sub`), `nombre` y `rol` que venían dentro del token. Las rutas siguientes pueden leer `req.usuario`.
- `return next()` → pasa al siguiente guardia o a la ruta.

**Líneas 18–28**

```js
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res
        .status(401)
        .json({ error: 'Tu sesión expiró. Inicia sesión de nuevo.', codigo: 'TOKEN_EXPIRADO' });
    }
    return res
      .status(401)
      .json({ error: 'Sesión no válida. Inicia sesión de nuevo.', codigo: 'TOKEN_INVALIDO' });
  }
}
```

Si `verify` lanza un error:
- `TokenExpiredError` → **401 `TOKEN_EXPIRADO`** ("tu sesión expiró"). El frontend lo usa para cerrar la sesión.
- Cualquier otro (firma falsa, token manipulado, basura) → **401 `TOKEN_INVALIDO`**.

**Líneas 30–40**

```js
// Exige que el usuario (ya autenticado) tenga uno de los roles indicados. Va después de requiereAuth.
function requiereRol(...rolesPermitidos) {
  return (req, res, next) => {
    if (!req.usuario || !rolesPermitidos.includes(req.usuario.rol)) {
      return res
        .status(403)
        .json({ error: 'No tienes permiso para realizar esta acción.', codigo: 'SIN_PERMISO' });
    }
    return next();
  };
}
```

`requiereRol('admin')` es el guardia **"¿tienes permiso?"**. Es una **función que devuelve una función**: se le pasan los roles permitidos y devuelve el middleware. Si `req.usuario` no existe o su rol no está en la lista → **403** (autenticado pero sin permiso). Se usa **después** de `requiereAuth`, porque necesita `req.usuario`.

**Línea 42**

```js
module.exports = { requiereAuth, requiereRol };
```

Exporta ambos guardias.



### `api-turismo/routes/auth.js`

Todas las rutas de **cuentas y sesión**. Usa `express.Router()`: un mini-servidor que `index.js` monta bajo el prefijo `/auth` (por eso `router.post('/login')` queda como `POST /auth/login`).

**Líneas 1–9**

```js
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { rateLimit } = require('express-rate-limit');
const supabaseAdmin = require('../supabaseAdmin');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config');
const { requiereAuth, requiereRol } = require('../middleware/auth');

const router = express.Router();
```

Importa Express, **bcryptjs** (cifrado), **jsonwebtoken** (tokens), **express-rate-limit**, el cliente de servicio de Supabase, la configuración y los guardias. Crea el `router`.

**Líneas 11–16**

```js
const COSTO_BCRYPT = 12;
const correoRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Hash de mentira para comparar cuando el correo no existe: así la respuesta tarda lo mismo
// y nadie puede averiguar qué correos están registrados.
const HASH_FALSO = bcrypt.hashSync('contrasena-falsa-para-igualar-tiempos', COSTO_BCRYPT);
```

- `COSTO_BCRYPT = 12`: cuántas vueltas de cifrado hace bcrypt (2¹² = 4096 repeticiones). Más alto = más difícil de atacar, pero más lento (≈ 0,25 s). 12 es un equilibrio habitual.
- `correoRegex`: expresión regular que acepta algo como `texto@dominio.ext` (sin espacios).
- `HASH_FALSO`: un hash de mentira calculado al arrancar. Se usa en el login cuando el correo **no existe**, para comparar igual y tardar lo mismo. Si no, un atacante notaría que "correo inexistente" responde más rápido que "contraseña mala" y sabría qué correos están registrados (*timing attack*).

**Líneas 18–25**

```js
// Máximo 20 intentos cada 15 minutos por IP (frena ataques de fuerza bruta)
const limitador = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.' }
});
```

**Limitador de intentos**: máximo 20 peticiones por IP cada 15 minutos (`windowMs` en milisegundos). Al pasarse, responde **429** con el mensaje. Frena a quien prueba contraseñas una tras otra. `standardHeaders: 'draft-7'` agrega cabeceras informativas estándar.

**Líneas 27–34**

```js
// Crea el token temporal. Dentro viaja el id (sub), el nombre y el rol; expira según JWT_EXPIRES_IN.
function crearToken(usuario) {
  return jwt.sign({ nombre: usuario.nombre, rol: usuario.rol }, JWT_SECRET, {
    algorithm: 'HS256',
    subject: String(usuario.id),
    expiresIn: JWT_EXPIRES_IN
  });
}
```

**`crearToken(usuario)`** fabrica el JWT:
- Dentro (payload) viajan `nombre` y `rol`; `subject` guarda el `id` (campo estándar `sub`).
- `expiresIn: JWT_EXPIRES_IN` → el token **vence** (1 hora). Es lo que lo hace "temporal".
- Se firma con `JWT_SECRET` y `HS256`.

Un JWT tiene 3 partes separadas por puntos: `cabecera.contenido.firma`. El contenido **se puede leer** (no es secreto; por eso nunca lleva contraseñas); lo que no se puede es **modificarlo** sin invalidar la firma.

**Líneas 36–39**

```js
// Datos del usuario que sí se pueden enviar al frontend (nunca el password_hash)
function usuarioPublico(u) {
  return { id: u.id, nombre: u.nombre, correo: u.correo, rol: u.rol };
}
```

**`usuarioPublico(u)`** devuelve solo los campos seguros para enviar al navegador. **Nunca** incluye `password_hash`.

**Líneas 41–60**

```js
// Guarda un intento de login (correcto o fallido) en la tabla registro_login.
// Nunca se guarda la contraseña. Si falla el guardado solo se anota en consola:
// el login del usuario no debe romperse por culpa del historial.
async function registrarAcceso(req, { usuario_id = null, correo, exito, motivo }) {
  try {
    const { error } = await supabaseAdmin.from('registro_login').insert([
      {
        usuario_id,
        correo: String(correo).slice(0, 254),
        exito,
        motivo,
        ip: req.ip || null,
        user_agent: String(req.headers['user-agent'] || '').slice(0, 255) || null
      }
    ]);
    if (error) console.error('No se pudo guardar el registro de login:', error.message);
  } catch (err) {
    console.error('No se pudo guardar el registro de login:', err.message);
  }
}
```

**`registrarAcceso(req, {...})`** escribe una fila en `registro_login`.
- Guarda correo (máx. 254 caracteres), resultado, motivo, IP (`req.ip`) y navegador (`user-agent`, recortado a 255). **Nunca la contraseña.**
- Todo va dentro de `try/catch` y solo hace `console.error` si falla: **el historial nunca debe romper el login**.
- Se llama **sin `await`** (el login no espera a que se guarde).

**Líneas 63–70**

```js
// POST /auth/registro - Crear cuenta de turista
// ==========================================
router.post('/registro', limitador, async (req, res) => {
  try {
    const { nombre, correo, password } = req.body || {};
    const nombreLimpio = String(nombre ?? '').trim();
    const correoLimpio = String(correo ?? '').trim().toLowerCase();
    const clave = typeof password === 'string' ? password : '';
```

**`POST /auth/registro`** — crea una cuenta de turista.
- `limitador` va como segundo argumento: es un middleware que se ejecuta antes del código de la ruta.
- `req.body || {}` evita errores si no llega cuerpo.
- Se **normalizan** los datos: `String(...)` convierte a texto, `.trim()` quita espacios, `.toLowerCase()` pasa el correo a minúsculas. `??` usa `''` si el valor es `undefined` o `null`.
- `typeof password === 'string'` rechaza contraseñas que no sean texto (por ejemplo un objeto malicioso `{ "$ne": 1 }`).

**Líneas 72–81**

```js
    if (nombreLimpio.length < 2 || nombreLimpio.length > 100) {
      return res.status(400).json({ error: 'El nombre debe tener entre 2 y 100 caracteres.' });
    }
    if (!correoRegex.test(correoLimpio) || correoLimpio.length > 254) {
      return res.status(400).json({ error: 'El correo no es válido.' });
    }
    // bcrypt solo usa los primeros 72 bytes de la contraseña
    if (clave.length < 8 || Buffer.byteLength(clave, 'utf8') > 72) {
      return res.status(400).json({ error: 'La contraseña debe tener entre 8 y 72 caracteres.' });
    }
```

**Validaciones** (si algo falla → **400** y se detiene con `return`):
- Nombre: 2 a 100 caracteres.
- Correo: cumple el formato y no pasa de 254 caracteres.
- Contraseña: mínimo 8 caracteres y **máximo 72 bytes**, porque bcrypt solo usa los primeros 72 bytes (`Buffer.byteLength` cuenta bytes, no letras; una `ñ` pesa 2).

**Línea 83**

```js
    const password_hash = await bcrypt.hash(clave, COSTO_BCRYPT);
```

**Cifra la contraseña**: `bcrypt.hash` genera un hash con una "sal" aleatoria incluida. Dos usuarios con la misma contraseña tienen hashes distintos. Es `await` porque tarda (a propósito).

**Líneas 85–90**

```js
    // El rol NUNCA se lee del body: toda cuenta creada desde la web es "turista".
    const { data, error } = await supabaseAdmin
      .from('usuarios')
      .insert([{ nombre: nombreLimpio, correo: correoLimpio, password_hash, rol: 'turista' }])
      .select('id, nombre, correo, rol')
      .single();
```

Inserta el usuario en la tabla `usuarios`.
- **`rol: 'turista'` está escrito fijo**: el rol jamás se lee del `req.body`. Aunque alguien envíe `"rol": "admin"` desde Postman, se ignora. Los admins solo se crean con el script `crear-admin.js`.
- `.select('id, nombre, correo, rol')` pide de vuelta solo esas columnas (no el hash). `.single()` espera una sola fila.

**Líneas 92–98**

```js
    if (error) {
      if (error.code === '23505') {
        return res.status(409).json({ error: 'Ese correo ya está registrado.' });
      }
      console.error('Error al registrar usuario:', error.message);
      return res.status(500).json({ error: 'Error interno del servidor' });
    }
```

Si la base de datos devuelve error:
- Código `23505` = violación de `UNIQUE` → el correo ya existe → **409**.
- Cualquier otro: se registra en consola y se responde un **500 genérico** (no se filtran detalles internos al usuario).

**Líneas 100–105**

```js
    return res.status(201).json({ token: crearToken(data), usuario: usuarioPublico(data) });
  } catch (err) {
    console.error('Error en /auth/registro:', err);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
});
```

Éxito: **201 Created** con `{ token, usuario }`. La cuenta recién creada **entra directo** (recibe token), sin pedir login otra vez. El `catch` final captura errores inesperados y responde 500.

**Líneas 108–114**

```js
// POST /auth/login - Iniciar sesión y recibir el token temporal
// ==========================================
router.post('/login', limitador, async (req, res) => {
  try {
    const { correo, password } = req.body || {};
    const correoLimpio = String(correo ?? '').trim().toLowerCase();
    const clave = typeof password === 'string' ? password : '';
```

**`POST /auth/login`** — valida credenciales. Mismo limitador y misma normalización del correo.

**Líneas 116–118**

```js
    if (!correoLimpio || !clave) {
      return res.status(400).json({ error: 'Escribe tu correo y tu contraseña.' });
    }
```

Si falta correo o contraseña → **400**. (Estos intentos vacíos no se guardan en el historial.)

**Líneas 120–129**

```js
    const { data: usuario, error } = await supabaseAdmin
      .from('usuarios')
      .select('id, nombre, correo, rol, password_hash')
      .eq('correo', correoLimpio)
      .maybeSingle();

    if (error) {
      console.error('Error al buscar usuario:', error.message);
      return res.status(500).json({ error: 'Error interno del servidor' });
    }
```

Busca el usuario por correo con el cliente de servicio. `.maybeSingle()` devuelve `null` si no existe (en vez de error). Si la consulta en sí falla → 500.

**Línea 131**

```js
    const coincide = await bcrypt.compare(clave, usuario ? usuario.password_hash : HASH_FALSO);
```

`bcrypt.compare(clave, hash)` cifra lo que escribió el usuario y lo compara con el hash guardado. Si el correo no existe, compara contra `HASH_FALSO` para **tardar igual** (ver explicación anterior).

**Líneas 133–143**

```js
    // Mismo mensaje si el correo no existe o la contraseña está mal
    // (el motivo exacto solo queda en el historial, que ve únicamente el admin)
    if (!usuario || !coincide) {
      registrarAcceso(req, {
        usuario_id: usuario ? usuario.id : null,
        correo: correoLimpio,
        exito: false,
        motivo: usuario ? 'Contraseña incorrecta' : 'Correo no registrado'
      });
      return res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
    }
```

Si el usuario no existe **o** la contraseña no coincide:
- Se guarda el intento **fallido** en el historial, con el motivo exacto ("Contraseña incorrecta" o "Correo no registrado"). Ese detalle solo lo ve el administrador.
- Al usuario se le responde siempre el **mismo mensaje genérico** con **401**: "Correo o contraseña incorrectos". Así nadie puede descubrir qué correos están registrados.

**Líneas 145–150**

```js
    registrarAcceso(req, {
      usuario_id: usuario.id,
      correo: correoLimpio,
      exito: true,
      motivo: 'Inicio de sesión correcto'
    });
```

Si todo coincide, se guarda el intento **exitoso** (con el `usuario_id`).

**Líneas 151–156**

```js
    return res.status(200).json({ token: crearToken(usuario), usuario: usuarioPublico(usuario) });
  } catch (err) {
    console.error('Error en /auth/login:', err);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
});
```

Responde **200** con `{ token, usuario }`. El frontend guarda el token y lo envía en cada pedido protegido.

**Líneas 159–179**

```js
// GET /auth/me - Devuelve el usuario dueño del token (sirve para comprobar que la sesión sigue activa)
// ==========================================
router.get('/me', requiereAuth, async (req, res) => {
  try {
    const { data: usuario, error } = await supabaseAdmin
      .from('usuarios')
      .select('id, nombre, correo, rol')
      .eq('id', req.usuario.id)
      .maybeSingle();

    if (error) {
      return res.status(500).json({ error: 'Error interno del servidor' });
    }
    if (!usuario) {
      return res.status(401).json({ error: 'Sesión no válida. Inicia sesión de nuevo.', codigo: 'TOKEN_INVALIDO' });
    }
    return res.status(200).json({ usuario: usuarioPublico(usuario) });
  } catch (err) {
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
});
```

**`GET /auth/me`** — pasa por `requiereAuth`. Busca en la base al usuario dueño del token y lo devuelve. Sirve para comprobar que la sesión sigue siendo válida y que el usuario **todavía existe**; si lo borraron, responde 401.

**Líneas 182–188**

```js
// GET /auth/registros - Historial de inicios de sesión (solo administradores)
//   ?exito=true | ?exito=false   filtra por resultado
//   ?limite=100                  cuántos devolver (1 a 500, los más recientes primero)
// ==========================================
router.get('/registros', requiereAuth, requiereRol('admin'), async (req, res) => {
  try {
    const limite = Math.min(Math.max(parseInt(req.query.limite, 10) || 100, 1), 500);
```

**`GET /auth/registros`** — historial de accesos. Doble guardia: `requiereAuth` y luego `requiereRol('admin')`. Parámetros opcionales en la URL: `?exito=true|false` y `?limite=N`.

**Líneas 190–197**

```js
    let consulta = supabaseAdmin
      .from('registro_login')
      .select('id, usuario_id, correo, exito, motivo, ip, user_agent, creado_en')
      .order('creado_en', { ascending: false })
      .limit(limite);

    if (req.query.exito === 'true') consulta = consulta.eq('exito', true);
    if (req.query.exito === 'false') consulta = consulta.eq('exito', false);
```

- `limite`: `parseInt` lo convierte a número; si no es válido usa **100**; `Math.max(…,1)` y `Math.min(…,500)` lo **limitan entre 1 y 500** (nadie puede pedir un millón de filas).
- La consulta se construye por partes: selecciona columnas, `.order('creado_en', { ascending: false })` (más recientes primero) y `.limit(limite)`.
- Si viene `?exito=true` o `?exito=false`, agrega `.eq('exito', ...)` para filtrar.

**Líneas 199–209**

```js
    const { data, error } = await consulta;
    if (error) {
      console.error('Error al leer registro_login:', error.message);
      return res.status(500).json({ error: 'No se pudo leer el historial. ¿Ejecutaste database_registro_login.sql en Supabase?' });
    }
    return res.status(200).json(data);
  } catch (err) {
    console.error('Error en /auth/registros:', err);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
});
```

Ejecuta la consulta. Si falla, el mensaje sugiere ejecutar `database_registro_login.sql` (la causa más común). Si va bien → **200** con la lista.

**Línea 211**

```js
module.exports = router;
```

Exporta el router para que `index.js` lo monte en `/auth`.



### `api-turismo/index.js`

Es el **punto de entrada del servidor**: configura Express, monta las rutas de autenticación y define los endpoints de tours y reservas.

**Líneas 1–6**

```js
const express = require('express');
const cors = require('cors');
require('dotenv').config();
const supabase = require('./supabase');
const rutasAuth = require('./routes/auth');
const { requiereAuth, requiereRol } = require('./middleware/auth');
```

Importa Express, CORS, dotenv, el cliente de Supabase, las rutas de autenticación y los dos guardias.

**Líneas 8–16**

```js
const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares básicos
app.use(cors());
app.use(express.json());

// Rutas de autenticación: /auth/registro, /auth/login y /auth/me
app.use('/auth', rutasAuth);
```

- `app = express()` crea la aplicación; `PORT` viene del `.env` o es 3000.
- `app.use(cors())` permite que el frontend (otro puerto) llame a la API.
- `app.use(express.json())` convierte el cuerpo de las peticiones de JSON a un objeto JavaScript (`req.body`). Sin esto, `req.body` estaría vacío.
- `app.use('/auth', rutasAuth)` monta todas las rutas de `routes/auth.js` bajo `/auth`.

**Líneas 18–25**

```js
// Función auxiliar: obtiene la fecha local de hoy en formato AAAA-MM-DD
function obtenerFechaHoy() {
  const ahora = new Date();
  const anio = ahora.getFullYear();
  const mes = String(ahora.getMonth() + 1).padStart(2, '0');
  const dia = String(ahora.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}
```

**`obtenerFechaHoy()`** devuelve la fecha de hoy como `AAAA-MM-DD` (con ceros a la izquierda: `padStart(2,'0')`; `getMonth()` empieza en 0, por eso `+ 1`). Se usa para impedir reservas en fechas pasadas. Como el formato es `AAAA-MM-DD`, dos fechas se pueden comparar como texto.

**Líneas 28–32**

```js
// 1. GET /tours - Listar o buscar tours
// ==========================================
app.get('/tours', async (req, res) => {
  try {
    const { buscar } = req.query;
```

**`GET /tours`** — lista o busca tours. Es pública (sin guardias). `req.query` contiene lo que va después del `?` en la URL.

**Líneas 34–39**

```js
    let consulta = supabase.from('tours').select('*');

    // Si viene el parámetro "buscar", filtramos por nombre o cantón (insensible a mayúsculas)
    if (buscar) {
      consulta = consulta.or(`nombre.ilike.%${buscar}%,canton.ilike.%${buscar}%`);
    }
```

`supabase.from('tours').select('*')` = "dame todas las columnas de `tours`". Si llegó `buscar`, se agrega un filtro `.or(...)`: nombre **o** cantón que contengan el texto, sin distinguir mayúsculas (`ilike` con `%texto%`).

**Líneas 41–52**

```js
    // Ordenar siempre por id ascendente
    const { data, error } = await consulta.order('id', { ascending: true });

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
});
```

`.order('id', { ascending: true })` ordena por id. Se ejecuta con `await`; si hay error → 500, si no → **200** con la lista. El `catch` responde 500 genérico para errores inesperados.

**Líneas 55–75**

```js
// 2. GET /tours/:id - Obtener un tour por ID
// ==========================================
app.get('/tours/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from('tours')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      return res.status(404).json({ error: 'Tour no encontrado' });
    }

    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
});
```

**`GET /tours/:id`** — un solo tour. `:id` es un parámetro de la URL (`/tours/3` → `req.params.id = "3"`). `.eq('id', id)` filtra por id y `.single()` espera una fila. Si no existe → **404**.

**Líneas 78–82**

```js
// 3. POST /tours - Crear un nuevo tour (solo administradores)
// ==========================================
app.post('/tours', requiereAuth, requiereRol('admin'), async (req, res) => {
  try {
    const { nombre, canton, tipo, precio, cupos, descripcion, imagen_url, imagen_alt } = req.body;
```

**`POST /tours`** — crea un tour. **Dos guardias en fila:** primero `requiereAuth` (¿hay token válido?) y luego `requiereRol('admin')` (¿es administrador?). Solo si ambos dejan pasar se ejecuta el código de la ruta. Aquí se extraen los campos del cuerpo (`req.body`).

**Líneas 84–100**

```js
    // Validar que los campos obligatorios existan y que precio > 0 y cupos >= 0
    if (
      !nombre ||
      !canton ||
      !tipo ||
      precio === undefined ||
      precio === '' ||
      cupos === undefined ||
      cupos === '' ||
      !descripcion ||
      isNaN(Number(precio)) ||
      Number(precio) <= 0 ||
      !Number.isInteger(Number(cupos)) ||
      Number(cupos) < 0
    ) {
      return res.status(400).json({ error: 'Faltan datos obligatorios o valores inválidos' });
    }
```

**Validación**: si falta cualquier campo, el precio no es un número mayor que 0, o los cupos no son un entero ≥ 0 → **400**. `isNaN(Number(precio))` detecta texto no numérico; `Number.isInteger` exige cupos enteros.

**Líneas 102–123**

```js
    const { data, error } = await supabase
      .from('tours')
      .insert([
        {
          nombre: String(nombre).trim(),
          canton: String(canton).trim(),
          tipo: String(tipo).trim(),
          precio: Number(precio),
          cupos: Number(cupos),
          descripcion: String(descripcion).trim(),
          imagen_url: imagen_url ? String(imagen_url).trim() : null,
          imagen_alt: imagen_alt ? String(imagen_alt).trim() : null
        }
      ])
      .select()
      .single();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    return res.status(201).json(data);
```

Inserta el tour. Cada texto pasa por `String(...).trim()` y los números por `Number(...)` para guardar datos limpios; imagen y alt son opcionales (`? ... : null`). `.select().single()` devuelve la fila creada. Respuesta **201 Created**.

**Líneas 124–127**

```js
  } catch (err) {
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
});
```

Errores inesperados → 500.

**Líneas 130–134**

```js
// 4. POST /reservas - Crear una reserva (requiere haber iniciado sesión)
// ==========================================
app.post('/reservas', requiereAuth, async (req, res) => {
  try {
    const { tour_id, nombre, correo, fecha, personas } = req.body;
```

**`POST /reservas`** — crea una reserva. Lleva `requiereAuth`: **hay que tener sesión**. No lleva `requiereRol`: turistas y admins pueden reservar.

**Líneas 136–150**

```js
    // 1. Validar que no falten campos, correo válido y personas >= 1
    const correoRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (
      !tour_id ||
      !nombre ||
      !correo ||
      !correoRegex.test(String(correo).trim()) ||
      !fecha ||
      personas === undefined ||
      personas === '' ||
      !Number.isInteger(Number(personas)) ||
      Number(personas) < 1
    ) {
      return res.status(400).json({ error: 'Faltan datos obligatorios o valores inválidos' });
    }
```

**Paso 1 — validar**: todos los campos presentes, correo con formato válido y `personas` entero ≥ 1. Si no → **400**.

**Líneas 152–156**

```js
    // Validar que la fecha no sea anterior a la fecha actual (formato YYYY-MM-DD)
    const hoy = obtenerFechaHoy();
    if (fecha < hoy) {
      return res.status(400).json({ error: 'La fecha de la reserva no puede ser anterior a la fecha actual' });
    }
```

La fecha no puede ser anterior a hoy (compara los textos `AAAA-MM-DD`). → **400**.

**Líneas 158–173**

```js
    // 2. Buscar el tour por tour_id
    const { data: tour, error: tourError } = await supabase
      .from('tours')
      .select('*')
      .eq('id', tour_id)
      .single();

    if (tourError || !tour) {
      return res.status(404).json({ error: 'Tour no encontrado' });
    }

    // 3. Verificar disponibilidad de cupos
    const cantidadPersonas = Number(personas);
    if (cantidadPersonas > tour.cupos) {
      return res.status(400).json({ error: 'No hay suficientes cupos disponibles' });
    }
```

**Pasos 2 y 3**: busca el tour (si no existe → **404**) y comprueba que `personas` no supere los `cupos` disponibles (si supera → **400**).

**Líneas 175–176**

```js
    // 4. Calcular el total a pagar
    const total = Number(tour.precio) * cantidadPersonas;
```

**Paso 4**: `total = precio × personas`. **Lo calcula el servidor**, no el navegador: así nadie puede mandar un total manipulado.

**Líneas 178–197**

```js
    // 5. Insertar la reserva en la tabla "reservas"
    const { data: reserva, error: reservaError } = await supabase
      .from('reservas')
      .insert([
        {
          tour_id: Number(tour_id),
          nombre: String(nombre).trim(),
          correo: String(correo).trim(),
          fecha,
          personas: cantidadPersonas,
          total,
          usuario_id: req.usuario.id // la reserva queda ligada a la cuenta que la hizo
        }
      ])
      .select()
      .single();

    if (reservaError) {
      return res.status(500).json({ error: reservaError.message });
    }
```

**Paso 5**: inserta la reserva. Aquí se guarda **`usuario_id: req.usuario.id`**: el id sale del **token** (lo dejó `requiereAuth`), no del cuerpo de la petición. Así nadie puede reservar "a nombre de otro".

**Líneas 199–208**

```js
    // 6. Actualizar la tabla "tours" descontando los cupos reservados
    const nuevosCupos = tour.cupos - cantidadPersonas;
    const { error: updateError } = await supabase
      .from('tours')
      .update({ cupos: nuevosCupos })
      .eq('id', tour_id);

    if (updateError) {
      return res.status(500).json({ error: updateError.message });
    }
```

**Paso 6**: descuenta los cupos del tour (`cupos - personas`).

**Líneas 210–219**

```js
    // 7. Responder 201 con el mensaje, total y reserva creada
    return res.status(201).json({
      mensaje: 'Reserva confirmada',
      total,
      reserva
    });
  } catch (err) {
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
});
```

**Paso 7**: responde **201** con mensaje, total y la reserva creada.

**Líneas 221–224**

```js
// Iniciar el servidor
app.listen(PORT, () => {
  console.log(`Servidor de API Turismo corriendo en http://localhost:${PORT}`);
});
```

`app.listen(PORT, ...)` pone el servidor a escuchar y muestra en consola la dirección.


### `api-turismo/scripts/crear-admin.js`

Script de **consola** (no es parte del servidor) para crear al administrador. Se ejecuta con `node scripts/crear-admin.js`. Es la **única** forma de tener un admin: la web nunca lo permite.

**Líneas 1–6**

```js
// Crea (o actualiza) un usuario administrador del personal de la agencia.
// Uso:   node scripts/crear-admin.js
// Si el correo ya existe, se le cambia la contraseña y se le deja el rol "admin".
const readline = require('readline');
const bcrypt = require('bcryptjs');
const supabaseAdmin = require('../supabaseAdmin');
```

Importa `readline` (leer lo que se escribe en la terminal), bcrypt y el cliente de servicio.

**Líneas 8–14**

```js
// Una sola interfaz de lectura para todas las preguntas
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: Boolean(process.stdin.isTTY)
});
const lineas = rl[Symbol.asyncIterator]();
```

Crea **una** interfaz de lectura para todas las preguntas. `lineas` es un iterador asíncrono: cada `await lineas.next()` entrega la siguiente línea escrita.

**Líneas 16–19**

```js
// Mientras rl.oculto sea true, lo que se escribe no se muestra en pantalla (para la contraseña)
rl._writeToOutput = (texto) => {
  if (!rl.oculto) rl.output.write(texto);
};
```

Truco para **ocultar la contraseña**: se reemplaza la función que escribe en pantalla por una que solo escribe cuando `rl.oculto` es `false`. Mientras se pide la contraseña, `oculto = true` y lo que se teclea no se muestra.

**Líneas 21–30**

```js
async function preguntar(texto, { oculto = false } = {}) {
  rl.oculto = false;
  rl.setPrompt(texto);
  rl.prompt();
  rl.oculto = oculto;
  const { value } = await lineas.next();
  rl.oculto = false;
  if (oculto && process.stdin.isTTY) process.stdout.write('\n');
  return value ?? '';
}
```

`preguntar(texto, { oculto })`: muestra la pregunta (`prompt`), activa o desactiva el modo oculto, espera la línea escrita (`await lineas.next()`) y la devuelve. Si se ocultó, imprime un salto de línea para que el cursor baje.

**Líneas 32–42**

```js
async function main() {
  const nombre = (await preguntar('Nombre completo: ')).trim();
  const correo = (await preguntar('Correo: ')).trim().toLowerCase();
  const password = await preguntar('Contraseña (mínimo 8 caracteres): ', { oculto: true });

  if (nombre.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    throw new Error('Nombre o correo no válidos.');
  }
  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('La contraseña debe tener entre 8 y 72 caracteres.');
  }
```

`main()` pide **nombre, correo y contraseña**, normaliza el correo y **valida** (nombre ≥ 2, correo válido, contraseña de 8 a 72 bytes). Si algo falla lanza un `Error` que se muestra al final.

**Líneas 44–52**

```js
  const password_hash = await bcrypt.hash(password, 12);

  const { error } = await supabaseAdmin
    .from('usuarios')
    .upsert([{ nombre, correo, password_hash, rol: 'admin' }], { onConflict: 'correo' });

  if (error) throw new Error(error.message);
  console.log(`Listo: ${correo} ahora es administrador.`);
}
```

Cifra la contraseña y hace **`upsert`**: si el correo no existe, crea el usuario; si ya existe (`onConflict: 'correo'`), **le cambia la contraseña y lo deja como `admin`**. Por eso sirve también para recuperar una contraseña de admin olvidada.

**Líneas 54–59**

```js
main()
  .catch((err) => {
    console.error('No se pudo crear el administrador:', err.message);
    process.exitCode = 1;
  })
  .finally(() => rl.close());
```

Ejecuta `main()`. `.catch` imprime el error y marca código de salida 1; `.finally` **siempre** cierra la lectura de la terminal (si no, el programa se quedaría colgado).


---

## 6. Frontend (`web-turismo`)

El frontend es una **SPA** (*Single Page Application*): el navegador carga **una sola página HTML** y React cambia lo que se ve según la URL, sin recargar. Orden recomendado: **index.html → main.jsx → App.jsx → utilidades → AuthContext → componentes → páginas**.

### Cómo se arma la pantalla

```text
index.html ──▶ main.jsx ──▶ <BrowserRouter> ──▶ <AuthProvider> ──▶ <App>
                                (URLs)           (sesión global)      │
                                                                      ├── <Encabezado />        (siempre arriba)
                                                                      ├── <Routes> según la URL:
                                                                      │      /              → Inicio
                                                                      │      /tours         → Tours  ──▶ <TarjetaTour /> × N
                                                                      │      /tour/3        → DetalleTour
                                                                      │      /login         → Login
                                                                      │      /registro      → Registro
                                                                      │      /reserva/3     → <RutaProtegida> Reserva
                                                                      │      /nuevo         → <RutaProtegida rol="admin"> NuevoTour
                                                                      │      /historial-login → <RutaProtegida rol="admin"> HistorialLogin
                                                                      │      cualquier otra → NoEncontrada
                                                                      └── <PiePagina />         (siempre abajo)
```

### Patrón que se repite en casi todas las páginas

1. **Estados** (`useState`) para los datos, el "cargando", los errores y lo que se escribe en el formulario.
2. **Efecto** (`useEffect`) que pide datos a la API al abrir la página.
3. **Funciones manejadoras** (`manejarCambio`, `manejarEnvio`) que reaccionan a lo que hace el usuario.
4. **Retorno (JSX)** que dibuja la pantalla según los estados: cargando → error → datos.


### `web-turismo/index.html`

El **único** documento HTML del proyecto. React se "dibuja" dentro de él.

**Líneas 1–12**

```html
<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Turismo en Imbabura | Agencia Comunitaria</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

- `lang="es"`: declara el idioma (los lectores de pantalla pronuncian bien el texto). Es parte de la accesibilidad WCAG.
- `<meta name="viewport" ...>`: hace que se vea bien en celulares.
- `<div id="root"></div>`: el **contenedor vacío** donde React monta toda la aplicación.
- `<script type="module" src="/src/main.jsx">`: carga el punto de entrada de React.


### `web-turismo/vite.config.js`

Configuración de **Vite**, la herramienta que sirve el proyecto en desarrollo (`npm run dev`) y lo empaqueta (`npm run build`).

**Líneas 1–7**

```js
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Configuración mínima de Vite: solo activa el soporte para React (JSX).
export default defineConfig({
  plugins: [react()],
});
```

Solo activa el plugin de React para que Vite entienda **JSX** (el HTML dentro de JavaScript).


### `web-turismo/package.json`

Dependencias y comandos del frontend.

**Líneas 2–21**

```json
  "name": "web-turismo",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "bootstrap": "^5.3.3",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.28.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.3.4",
    "vite": "^5.4.11"
  }
}
```

- Scripts: `npm run dev` (servidor de desarrollo con recarga automática), `npm run build` (genera la versión final en `dist/`) y `npm run preview` (prueba esa versión).
- `"type": "module"`: aquí los archivos usan `import`/`export` (a diferencia del backend, que usa `require`).
- Dependencias: **react** y **react-dom** (la interfaz), **react-router-dom** (las rutas) y **bootstrap** (estilos).
- `devDependencies` (solo para desarrollar): **vite** y su plugin de React.


### `web-turismo/src/main.jsx`

**Punto de entrada de React**: lo primero que se ejecuta.

**Líneas 1–6**

```jsx
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import "./estilos.css";
import App from "./App.jsx";
import { AuthProvider } from "./auth/AuthContext.jsx";
```

Importa: ReactDOM (conecta React con la página), `BrowserRouter` (sistema de rutas), los estilos de **Bootstrap**, los estilos propios, el componente `App` y el `AuthProvider` (la sesión).

**Líneas 8–17**

```jsx
// Punto de entrada: monta <App /> dentro del <div id="root"> de index.html.
// BrowserRouter activa las rutas (URLs) en toda la aplicación.
// AuthProvider guarda la sesión (token) para que toda la aplicación sepa quién inició sesión.
ReactDOM.createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <AuthProvider>
      <App />
    </AuthProvider>
  </BrowserRouter>
);
```

`createRoot(document.getElementById("root")).render(...)` monta la aplicación dentro del `<div id="root">`. Las tres capas se anidan como muñecas rusas:
1. **`BrowserRouter`**: activa las URLs; cualquier componente de adentro puede navegar.
2. **`AuthProvider`**: guarda la sesión y la comparte con todo lo de adentro. Va **dentro** del router para poder usarse en rutas.
3. **`App`**: la aplicación.


### `web-turismo/src/App.jsx`

Define **qué página se muestra para cada URL** y la estructura fija (encabezado arriba, contenido al centro, pie abajo).

**Líneas 1–13**

```jsx
import { Routes, Route } from "react-router-dom";
import Encabezado from "./components/Encabezado.jsx";
import PiePagina from "./components/PiePagina.jsx";
import Inicio from "./pages/Inicio.jsx";
import Tours from "./pages/Tours.jsx";
import DetalleTour from "./pages/DetalleTour.jsx";
import Reserva from "./pages/Reserva.jsx";
import NuevoTour from "./pages/NuevoTour.jsx";
import NoEncontrada from "./pages/NoEncontrada.jsx";
import Login from "./pages/Login.jsx";
import Registro from "./pages/Registro.jsx";
import HistorialLogin from "./pages/HistorialLogin.jsx";
import RutaProtegida from "./components/RutaProtegida.jsx";
```

Importa las piezas de React Router, el encabezado, el pie, **todas las páginas** y `RutaProtegida`.

**Líneas 15–23**

```jsx
// Estructura fija de todas las páginas: encabezado arriba, contenido en el medio, pie abajo.
// Solo cambia lo que está dentro de <Routes> según la URL.
function App() {
  return (
    <div className="d-flex flex-column min-vh-100">
      <a href="#contenido" className="visually-hidden-focusable">
        Saltar al contenido principal
      </a>
      <Encabezado />
```

- `d-flex flex-column min-vh-100` (clases de Bootstrap): hace que la página ocupe al menos toda la altura de la pantalla, para que el pie quede abajo aunque haya poco contenido.
- El enlace **"Saltar al contenido principal"** (`visually-hidden-focusable`) es invisible hasta que se presiona Tab: permite a quien navega con teclado o lector de pantalla saltarse el menú. Es accesibilidad (WCAG).
- `<Encabezado />` aparece en **todas** las páginas.

**Líneas 24–25**

```jsx
      <main id="contenido" tabIndex="-1" className="container py-4 flex-grow-1">
        <Routes>
```

`<main id="contenido">` es el contenido principal (el enlace anterior apunta aquí). `<Routes>` agrupa las rutas: React Router elige **la primera que coincida** con la URL.

**Líneas 26–28**

```jsx
          <Route path="/" element={<Inicio />} />
          <Route path="/tours" element={<Tours />} />
          <Route path="/tour/:id" element={<DetalleTour />} />
```

Rutas **públicas** de tours: `/` (inicio), `/tours` (lista) y `/tour/:id` (detalle; `:id` es un parámetro que `DetalleTour` lee con `useParams`).

**Líneas 29–30**

```jsx
          <Route path="/login" element={<Login />} />
          <Route path="/registro" element={<Registro />} />
```

Rutas **públicas** de cuenta: iniciar sesión y crear cuenta.

**Líneas 31–39**

```jsx
          {/* Reservar necesita sesión; registrar tours es solo para el personal (admin) */}
          <Route
            path="/reserva/:id"
            element={
              <RutaProtegida>
                <Reserva />
              </RutaProtegida>
            }
          />
```

**Ruta protegida**: `/reserva/:id` está envuelta en `<RutaProtegida>`. Sin sesión, no muestra `Reserva`: manda al login. Con sesión, muestra la página.

**Líneas 40–47**

```jsx
          <Route
            path="/nuevo"
            element={
              <RutaProtegida rol="admin">
                <NuevoTour />
              </RutaProtegida>
            }
          />
```

**Ruta protegida solo para admin**: `<RutaProtegida rol="admin">`. Un turista que escriba `/nuevo` en la barra verá "Acceso restringido".

**Líneas 48–55**

```jsx
          <Route
            path="/historial-login"
            element={
              <RutaProtegida rol="admin">
                <HistorialLogin />
              </RutaProtegida>
            }
          />
```

Igual para el **historial de accesos** (`/historial-login`): solo admin.

**Líneas 56–64**

```jsx
          <Route path="*" element={<NoEncontrada />} />
        </Routes>
      </main>
      <PiePagina />
    </div>
  );
}

export default App;
```

`path="*"` coincide con **cualquier URL que no coincidió antes** → página de "no encontrada" (error 404 del frontend). Después se cierra el `<main>`, se pone el `<PiePagina />` y se exporta `App`.


### `web-turismo/src/utilidades.js`

Constantes y funciones pequeñas que usan **varias páginas**. Tenerlas en un solo lugar evita repetir código (principio DRY).

**Líneas 1–4**

```js
// Funciones y constantes pequeñas que usan varias páginas.

// Dirección del backend (Integrante 2). Si cambia el puerto, se cambia solo aquí.
export const API_URL = "http://localhost:3000";
```

**`API_URL`**: dirección del backend. Si cambia el puerto o el servidor, se cambia **solo aquí**.

**Líneas 6–9**

```js
export const MENSAJE_SERVIDOR_APAGADO =
  "No se pudo conectar con el servidor. Verifica que el backend esté encendido en " +
  API_URL +
  " e inténtalo de nuevo.";
```

Mensaje que se muestra cuando `fetch` no logra conectar (backend apagado). Se arma con la `API_URL` para decir exactamente dónde debería estar.

**Líneas 11–17**

```js
// Opciones del campo "tipo" (valor que se envía a la API y texto que ve el usuario)
export const TIPOS = [
  { valor: "lago", etiqueta: "Lago" },
  { valor: "cascada", etiqueta: "Cascada" },
  { valor: "mercado", etiqueta: "Mercado" },
  { valor: "montana", etiqueta: "Montaña" },
];
```

Lista de tipos de tour: `valor` (lo que se envía a la API) y `etiqueta` (lo que ve el usuario). Se usa en el `<select>` del formulario y para mostrar el nombre.

**Líneas 19–23**

```js
// Convierte "montana" en "Montaña" para mostrarlo en pantalla
export function nombreTipo(tipo) {
  const encontrado = TIPOS.find((t) => t.valor === tipo);
  return encontrado ? encontrado.etiqueta : tipo;
}
```

**`nombreTipo(tipo)`**: busca el tipo en la lista (`find`) y devuelve su etiqueta. `"montana"` → `"Montaña"`. Si no lo encuentra, devuelve el valor tal cual.

**Líneas 25–31**

```js
// Texto claro de cupos (no depende solo del color)
export function textoCupos(cupos) {
  const n = Number(cupos);
  if (n === 0) return "Sin cupos disponibles";
  if (n === 1) return "Queda 1 cupo";
  return "Quedan " + n + " cupos";
}
```

**`textoCupos(cupos)`**: "Sin cupos disponibles" / "Queda 1 cupo" / "Quedan N cupos". Está en **texto** para que la información no dependa solo del color (accesibilidad).

**Líneas 33–36**

```js
// Fecha de hoy con formato AAAA-MM-DD (el mismo que usa <input type="date">)
export function fechaHoy() {
  return new Date().toLocaleDateString("en-CA");
}
```

**`fechaHoy()`**: fecha actual como `AAAA-MM-DD`. Se usa el formato de fecha `en-CA` porque justamente produce ese orden; es el mismo formato de `<input type="date">`.

**Líneas 38–41**

```js
// Revisa que el correo tenga la forma algo@dominio.ext
export function correoValido(correo) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
}
```

**`correoValido(correo)`**: `.test()` aplica una expresión regular: algo + `@` + algo + `.` + algo, sin espacios.

**Líneas 43–51**

```js
// Lee el mensaje de error que devuelve la API (por ejemplo { error: "..." })
export async function leerErrorApi(respuesta, textoPorDefecto) {
  try {
    const datos = await respuesta.json();
    return datos.error || datos.mensaje || datos.message || textoPorDefecto;
  } catch {
    return textoPorDefecto;
  }
}
```

**`leerErrorApi(respuesta, textoPorDefecto)`**: la API responde errores como `{ "error": "..." }`. Esta función intenta leer ese mensaje del JSON; si no puede (`catch`), usa un texto por defecto. `async` porque leer el JSON toma tiempo.


### `web-turismo/src/auth/AuthContext.jsx`

El **corazón del login en el frontend**. Guarda la sesión (token + datos del usuario) y la comparte con toda la aplicación mediante **Context**. También se encarga de que la sesión **se cierre sola cuando el token vence**.

**Líneas 1–8**

```jsx
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

// Guarda la sesión (token + datos del usuario) para que siga abierta al recargar la página.
// El token es temporal: el backend lo hace expirar (por defecto, 1 hora).
const CLAVE_SESION = "turismo_sesion";
const MENSAJE_EXPIRADA = "Tu sesión expiró. Inicia sesión de nuevo.";

const AuthContext = createContext(null);
```

- Importa los hooks de React que se usan.
- `CLAVE_SESION`: nombre bajo el cual se guarda la sesión en `localStorage`.
- `createContext(null)` crea el "tablero compartido" (aún vacío). El `AuthProvider` lo llenará.

**Líneas 10–19**

```jsx
// Lee el momento en que vence el token (en milisegundos). El token es: cabecera.contenido.firma
// Aquí solo leemos el contenido para saber cuándo cerrar la sesión; quien valida de verdad es el backend.
function leerExpiracion(token) {
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(base64)).exp * 1000;
  } catch {
    return 0;
  }
}
```

**`leerExpiracion(token)`**: lee **cuándo vence** el token, **sin** validarlo (validar es trabajo del backend).
- Un JWT es `cabecera.contenido.firma`; `split(".")[1]` toma el contenido.
- El contenido va en *base64url*: se reemplazan `-` y `_` por `+` y `/` para que `atob` (decodificador de base64) lo entienda, y `JSON.parse` lo convierte en objeto.
- `exp` viene en **segundos**; `* 1000` lo pasa a milisegundos (lo que usa `Date.now()`).
- Si algo sale mal devuelve `0` (= "ya venció").

**Líneas 21–33**

```jsx
// Devuelve la sesión guardada si todavía no venció; si no, la borra y devuelve null
function leerSesionGuardada() {
  try {
    const guardada = JSON.parse(localStorage.getItem(CLAVE_SESION));
    if (guardada && guardada.token && guardada.usuario && leerExpiracion(guardada.token) > Date.now()) {
      return guardada;
    }
    localStorage.removeItem(CLAVE_SESION);
  } catch {
    // el navegador puede bloquear el almacenamiento: en ese caso no hay sesión guardada
  }
  return null;
}
```

**`leerSesionGuardada()`**: al abrir o recargar la página, intenta recuperar la sesión de `localStorage`. Solo la acepta si tiene token y usuario **y no ha vencido**; si no, la borra y devuelve `null`. El `try/catch` cubre navegadores que bloquean el almacenamiento.

**Líneas 35–37**

```jsx
export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(leerSesionGuardada); // { token, usuario } o null
  const [aviso, setAviso] = useState(""); // mensaje para la pantalla de login (por ejemplo "tu sesión expiró")
```

**`AuthProvider`** envuelve a la aplicación. Dos estados:
- `sesion`: `{ token, usuario }` o `null`. `useState(leerSesionGuardada)` pasa la **función** (no su resultado) para que React la ejecute **una sola vez**, al crear el componente.
- `aviso`: mensaje para la pantalla de login (por ejemplo, "Tu sesión expiró").

**Líneas 39–48**

```jsx
  const iniciarSesion = useCallback((token, usuario) => {
    const nueva = { token, usuario };
    try {
      localStorage.setItem(CLAVE_SESION, JSON.stringify(nueva));
    } catch {
      // si no se puede guardar, la sesión dura solo mientras la pestaña esté abierta
    }
    setAviso("");
    setSesion(nueva);
  }, []);
```

**`iniciarSesion(token, usuario)`**: guarda la sesión en `localStorage` y en el estado. `useCallback(..., [])` hace que la función **no se recree** en cada render (estable). Al cambiar el estado, toda la aplicación se redibuja: aparece el nombre en el menú, `Login` redirige, etc.

**Líneas 50–58**

```jsx
  const cerrarSesion = useCallback((motivo = "") => {
    try {
      localStorage.removeItem(CLAVE_SESION);
    } catch {
      // nada que borrar
    }
    setAviso(typeof motivo === "string" ? motivo : "");
    setSesion(null);
  }, []);
```

**`cerrarSesion(motivo)`**: borra la sesión del almacenamiento y del estado, y guarda un `aviso` opcional (el motivo). Se usa al presionar "Cerrar sesión", al vencer el token o cuando la API responde 401.

**Líneas 60–80**

```jsx
  // Cierra la sesión sola cuando el token vence
  useEffect(() => {
    if (!sesion) return undefined;
    const restante = leerExpiracion(sesion.token) - Date.now();
    if (restante <= 0) {
      cerrarSesion(MENSAJE_EXPIRADA);
      return undefined;
    }
    // Los temporizadores se pausan si el equipo se suspende, por eso también revisamos al volver a la pestaña.
    const temporizador = setTimeout(() => cerrarSesion(MENSAJE_EXPIRADA), Math.min(restante, 2147483647));
    function alVolver() {
      if (leerExpiracion(sesion.token) <= Date.now()) cerrarSesion(MENSAJE_EXPIRADA);
    }
    window.addEventListener("focus", alVolver);
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      clearTimeout(temporizador);
      window.removeEventListener("focus", alVolver);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, [sesion, cerrarSesion]);
```

**Efecto de expiración automática** (corre cada vez que cambia `sesion`):
1. Calcula cuánto falta para que venza (`restante`). Si ya venció, cierra la sesión de inmediato.
2. Si no, programa un `setTimeout` que cierra la sesión **justo cuando venza** (`Math.min(..., 2147483647)` evita el límite máximo de los temporizadores).
3. Los temporizadores se pausan si el computador se suspende; por eso también se revisa al **volver a la pestaña** (`focus` y `visibilitychange`).
4. La función que retorna (`return () => {...}`) es la **limpieza**: cancela el temporizador y los listeners cuando la sesión cambia, para no acumularlos.

**Líneas 82–89**

```jsx
  // Si se inicia o cierra sesión en otra pestaña, esta se entera
  useEffect(() => {
    function alCambiarAlmacenamiento(evento) {
      if (evento.key === CLAVE_SESION) setSesion(leerSesionGuardada());
    }
    window.addEventListener("storage", alCambiarAlmacenamiento);
    return () => window.removeEventListener("storage", alCambiarAlmacenamiento);
  }, []);
```

**Sincronización entre pestañas**: el evento `storage` se dispara cuando **otra pestaña** modifica `localStorage`. Así, si cierras sesión en una pestaña, las demás se enteran.

**Líneas 91–101**

```jsx
  // Igual que fetch, pero agrega el token. Si el backend responde 401, la sesión ya no sirve y se cierra.
  const fetchAuth = useCallback(
    async (url, opciones = {}) => {
      const headers = { ...(opciones.headers || {}) };
      if (sesion) headers.Authorization = "Bearer " + sesion.token;
      const respuesta = await fetch(url, { ...opciones, headers });
      if (respuesta.status === 401 && sesion) cerrarSesion(MENSAJE_EXPIRADA);
      return respuesta;
    },
    [sesion, cerrarSesion]
  );
```

**`fetchAuth(url, opciones)`**: es un `fetch` que **agrega el token** automáticamente (`Authorization: Bearer <token>`). Si la API responde **401** estando con sesión, la sesión ya no sirve y se cierra con el mensaje "Tu sesión expiró". Las páginas protegidas (`Reserva`, `NuevoTour`, `HistorialLogin`) usan esto en lugar de `fetch`.

**Líneas 103–116**

```jsx
  const valor = useMemo(
    () => ({
      usuario: sesion ? sesion.usuario : null,
      esAdmin: Boolean(sesion && sesion.usuario.rol === "admin"),
      aviso,
      iniciarSesion,
      cerrarSesion,
      fetchAuth,
    }),
    [sesion, aviso, iniciarSesion, cerrarSesion, fetchAuth]
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}
```

Arma el **valor del Context** que recibirán los demás componentes: `usuario`, `esAdmin` (true si el rol es admin), `aviso` y las tres funciones. `useMemo` evita recrear el objeto si nada cambió. Finalmente `AuthContext.Provider` lo comparte con sus hijos (`children` = toda la app).

**Líneas 118–124**

```jsx
// Uso:  const { usuario, esAdmin, fetchAuth } = useAuth();
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const contexto = useContext(AuthContext);
  if (!contexto) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return contexto;
}
```

**`useAuth()`**: atajo para leer el Context desde cualquier componente: `const { usuario, esAdmin, fetchAuth } = useAuth();`. Lanza un error claro si alguien lo usa fuera del `AuthProvider`.



### `web-turismo/src/components/RutaProtegida.jsx`

El **guardia de las páginas**. Se usa envolviendo una ruta: `<RutaProtegida><Reserva /></RutaProtegida>`. Sin sesión redirige al login; con sesión pero rol incorrecto muestra "Acceso restringido".

**Líneas 1–3**

```jsx
import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import AlertaMensaje from "./AlertaMensaje.jsx";
```

Importa `Navigate` (redirigir), `useLocation` (saber en qué URL estamos), `useAuth` (la sesión) y la alerta.

**Líneas 5–11**

```jsx
// Envuelve una página que necesita sesión.
//   <RutaProtegida>                  -> cualquier usuario con sesión
//   <RutaProtegida rol="admin">      -> solo el personal de la agencia
// Si no hay sesión, manda a /login y, al entrar, regresa a la página que se quería abrir.
function RutaProtegida({ rol, children }) {
  const { usuario } = useAuth();
  const ubicacion = useLocation();
```

Recibe por props: `rol` (opcional: si se indica, se exige ese rol) y `children` (la página que protege). Lee `usuario` del Context y `ubicacion` (URL actual).

**Líneas 13–21**

```jsx
  if (!usuario) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ desde: ubicacion.pathname, aviso: "Inicia sesión para continuar." }}
      />
    );
  }
```

**Sin sesión** → `<Navigate to="/login" replace state={...} />`.
- `replace`: reemplaza la entrada en el historial, para que el botón "Atrás" no lleve de nuevo a una página prohibida.
- `state`: viaja con la redirección y lleva la página que se quería abrir (`desde`) y un aviso. `Login` lo usa para **regresar a esa página** después de entrar.

**Líneas 23–33**

```jsx
  if (rol && usuario.rol !== rol) {
    return (
      <>
        <h1 className="h3 mb-3">Acceso restringido</h1>
        <AlertaMensaje tipo="danger" texto="Esta página es solo para el personal de la agencia." />
        <Link to="/" className="btn btn-primary">
          Volver al inicio
        </Link>
      </>
    );
  }
```

**Con sesión pero rol incorrecto** (por ejemplo, un turista en `/nuevo`) → muestra un mensaje "Acceso restringido" y un enlace al inicio. Aun si alguien lograra ver esta página, el **backend** igualmente rechazaría la acción con 403: la protección del frontend es comodidad, la del backend es la que manda.

**Líneas 35–38**

```jsx
  return children;
}

export default RutaProtegida;
```

Si pasó todas las revisiones, muestra la página protegida (`children`).


### `web-turismo/src/components/Encabezado.jsx`

Barra superior visible en **todas** las páginas. Cambia según quién esté conectado.

**Líneas 1–2**

```jsx
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
```

`Link` y `NavLink` crean enlaces que **no recargan la página** (`NavLink` además marca el enlace de la página actual con la clase `active`). `useNavigate` permite redirigir desde código.

**Líneas 4–13**

```jsx
// Encabezado visible en todas las páginas.
// NavLink agrega solo la clase "active" (y aria-current="page") al enlace de la página actual.
function Encabezado() {
  const { usuario, esAdmin, cerrarSesion } = useAuth();
  const navegar = useNavigate();

  function salir() {
    cerrarSesion();
    navegar("/");
  }
```

- Lee del Context: `usuario` (o `null`), `esAdmin` y `cerrarSesion`.
- **`salir()`**: cierra la sesión y navega a `/`. Se hacen las dos cosas juntas para que el usuario no se quede en una página protegida.

**Líneas 15–22**

```jsx
  return (
    <header className="bg-light border-bottom">
      <div className="container py-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
        <Link to="/" className="fs-5 fw-bold text-decoration-none">
          Turismo en Imbabura
        </Link>
        <nav aria-label="Menú principal">
          <ul className="nav nav-pills align-items-center">
```

Estructura semántica: `<header>` con el nombre de la agencia (un `Link` al inicio) y un `<nav aria-label="Menú principal">` (el `aria-label` identifica el menú a los lectores de pantalla).

**Líneas 23–32**

```jsx
            <li className="nav-item">
              <NavLink to="/" end className="nav-link">
                Inicio
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink to="/tours" className="nav-link">
                Tours
              </NavLink>
            </li>
```

Enlaces **públicos**: Inicio (`end` hace que solo se marque activo en `/` exacto) y Tours.

**Líneas 33–46**

```jsx
            {esAdmin && (
              <>
                <li className="nav-item">
                  <NavLink to="/nuevo" className="nav-link">
                    Registrar tour
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink to="/historial-login" className="nav-link">
                    Historial de accesos
                  </NavLink>
                </li>
              </>
            )}
```

**Solo para admin**: `{esAdmin && (...)}` es un "renderizado condicional": si `esAdmin` es falso, no se dibuja nada. Aquí aparecen "Registrar tour" y "Historial de accesos".

**Líneas 47–69**

```jsx
            {usuario ? (
              <>
                <li className="nav-item px-2">Hola, {usuario.nombre.split(" ")[0]}</li>
                <li className="nav-item">
                  <button type="button" className="btn btn-outline-secondary btn-sm" onClick={salir}>
                    Cerrar sesión
                  </button>
                </li>
              </>
            ) : (
              <>
                <li className="nav-item">
                  <NavLink to="/login" className="nav-link">
                    Iniciar sesión
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink to="/registro" className="nav-link">
                    Crear cuenta
                  </NavLink>
                </li>
              </>
            )}
```

**Operador ternario** `condición ? A : B`:
- **Con sesión**: saludo con el primer nombre (`split(" ")[0]`) y el botón **"Cerrar sesión"**.
- **Sin sesión**: enlaces "Iniciar sesión" y "Crear cuenta".

**Líneas 70–77**

```jsx
          </ul>
        </nav>
      </div>
    </header>
  );
}

export default Encabezado;
```

Cierra la lista, el menú y el encabezado, y exporta el componente.


### `web-turismo/src/components/CampoFormulario.jsx`

Un **campo de formulario reutilizable**: etiqueta + control + mensaje de error. Se usa en todos los formularios, así todos tienen el mismo comportamiento y la misma accesibilidad.

**Líneas 1–20**

```jsx
// Un campo de formulario completo: <label> + control + mensaje de error.
//
// Props:
//   id, etiqueta, valor, onChange  -> básicos (id se usa también como "name")
//   tipo        -> "text" (por defecto), "email", "date", "number", "textarea" o "select"
//   opciones    -> solo para "select": [{ valor, etiqueta }]
//   error       -> texto del error (si está vacío no se muestra nada)
//   obligatorio -> true agrega "(obligatorio)" a la etiqueta
//   ...extra    -> cualquier otro atributo (min, max, step, autoComplete, placeholder...)
function CampoFormulario({
  id,
  etiqueta,
  valor,
  onChange,
  tipo = "text",
  opciones = [],
  error = "",
  obligatorio = false,
  ...extra
}) {
```

Recibe por props: `id`, `etiqueta`, `valor`, `onChange`, y opcionales: `tipo` (`text` por defecto, `email`, `date`, `number`, `password`, `textarea` o `select`), `opciones` (para `select`), `error` y `obligatorio`. `...extra` recoge cualquier otro atributo (`min`, `max`, `autoComplete`, `placeholder`...).

**Línea 21**

```jsx
  const idError = id + "-error";
```

El mensaje de error tendrá un id propio (`nombre-error`) para poder **enlazarlo** con el campo.

**Líneas 23–32**

```jsx
  const atributos = {
    id: id,
    name: id,
    value: valor,
    onChange: onChange,
    required: obligatorio,
    "aria-invalid": error ? "true" : "false",
    "aria-describedby": error ? idError : undefined,
    ...extra,
  };
```

Atributos comunes del control:
- `id` y `name` iguales: así `manejarCambio` sabe qué campo cambió (`evento.target.name`).
- `value` + `onChange`: **componente controlado** (React es la fuente de verdad del valor).
- `required`: marca el campo como obligatorio.
- `aria-invalid` y `aria-describedby`: avisan a los lectores de pantalla que el campo tiene un error y dónde está su descripción.

**Línea 33**

```jsx
  const clase = error ? " is-invalid" : "";
```

Si hay error, agrega la clase `is-invalid` de Bootstrap (borde rojo).

**Líneas 35–51**

```jsx
  let control;
  if (tipo === "textarea") {
    control = <textarea rows="4" className={"form-control" + clase} {...atributos} />;
  } else if (tipo === "select") {
    control = (
      <select className={"form-select" + clase} {...atributos}>
        <option value="">Selecciona una opción</option>
        {opciones.map((opcion) => (
          <option key={opcion.valor} value={opcion.valor}>
            {opcion.etiqueta}
          </option>
        ))}
      </select>
    );
  } else {
    control = <input type={tipo} className={"form-control" + clase} {...atributos} />;
  }
```

Según `tipo`, se construye el control correcto: `<textarea>`, `<select>` con sus opciones (la primera, "Selecciona una opción", está vacía) o un `<input>` normal.

**Líneas 53–67**

```jsx
  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label">
        {etiqueta}
        {obligatorio && <span> (obligatorio)</span>}
      </label>
      {control}
      {error && (
        <div id={idError} className="invalid-feedback">
          {error}
        </div>
      )}
    </div>
  );
}
```

- `<label htmlFor={id}>`: la etiqueta **conectada** al control (al hacer clic en ella se enfoca el campo, y los lectores de pantalla la leen). Si es obligatorio agrega "(obligatorio)" en texto, no solo con color.
- Se muestra el control y, **solo si hay error**, el mensaje (`{error && (...)}`) con el `id` que referencia `aria-describedby`.

**Línea 69**

```jsx
export default CampoFormulario;
```

Exporta el componente.


### `web-turismo/src/components/AlertaMensaje.jsx`

Caja de mensaje de **éxito o error**.

**Líneas 1–12**

```jsx
// Mensaje de éxito o de error.
// tipo: "success" (verde) o "danger" (rojo). texto: lo que se muestra.
// role="alert" hace que los lectores de pantalla lo anuncien al aparecer.
function AlertaMensaje({ tipo, texto }) {
  return (
    <div className={"alert alert-" + tipo} role="alert">
      {texto}
    </div>
  );
}

export default AlertaMensaje;
```

`tipo` puede ser `success` (verde), `danger` (rojo) o `warning` (amarillo): se concatena a la clase `alert alert-<tipo>` de Bootstrap. **`role="alert"`** hace que los lectores de pantalla **anuncien** el mensaje apenas aparece.


### `web-turismo/src/components/TarjetaTour.jsx`

Tarjeta que resume **un** tour en la lista. Recibe el objeto `tour` por **props**.

**Líneas 1–2**

```jsx
import { Link } from "react-router-dom";
import { nombreTipo, textoCupos } from "../utilidades.js";
```

Importa `Link` y las dos funciones de formato (`nombreTipo`, `textoCupos`).

**Líneas 4–7**

```jsx
// Tarjeta de un tour. Recibe el objeto "tour" por props.
// El <div> exterior es la columna de la cuadrícula de Bootstrap.
function TarjetaTour({ tour }) {
  const hayCupos = Number(tour.cupos) > 0;
```

`hayCupos` es `true` si quedan cupos. `Number(...)` por si la API devolviera el número como texto.

**Líneas 9–11**

```jsx
  return (
    <div className="col-12 col-md-6 col-lg-4">
      <article className="card h-100">
```

El `<div>` exterior es una **columna de la cuadrícula de Bootstrap**: 1 columna en celular, 2 en tablet, 3 en pantalla grande. Cada tarjeta es un `<article>` (etiqueta semántica).

**Líneas 12–19**

```jsx
        {tour.imagen_url && (
          <img
            src={tour.imagen_url}
            alt={tour.imagen_alt}
            className="card-img-top tarjeta-imagen"
            loading="lazy"
          />
        )}
```

La imagen solo se dibuja **si el tour tiene `imagen_url`**. `alt` describe la imagen (accesibilidad) y `loading="lazy"` hace que no se descargue hasta que esté cerca de verse (carga más rápida).

**Líneas 20–39**

```jsx
        <div className="card-body d-flex flex-column">
          <h2 className="h5 card-title">{tour.nombre}</h2>
          <p className="mb-1">
            <strong>Cantón:</strong> {tour.canton}
          </p>
          <p className="mb-1">
            <strong>Tipo:</strong> {nombreTipo(tour.tipo)}
          </p>
          <p className="mb-2">
            <strong>Precio:</strong> ${tour.precio} por persona
          </p>
          <p className="mb-3">
            <span className={"badge " + (hayCupos ? "text-bg-success" : "text-bg-danger")}>
              {textoCupos(tour.cupos)}
            </span>
          </p>
          <Link to={"/tour/" + tour.id} className="btn btn-primary mt-auto">
            Ver detalle<span className="visually-hidden"> de {tour.nombre}</span>
          </Link>
        </div>
```

Datos del tour. El **badge de cupos** cambia de verde a rojo según `hayCupos`, **y además dice el texto** (no depende solo del color). El `Link` lleva a `/tour/<id>`; el texto oculto `visually-hidden` (" de nombre del tour") le da contexto a quien usa lector de pantalla ("Ver detalle de ...").

**Líneas 40–45**

```jsx
      </article>
    </div>
  );
}

export default TarjetaTour;
```

Cierra la tarjeta y exporta.


### `web-turismo/src/components/PiePagina.jsx`

Pie de página con los datos de la agencia. Es **texto fijo**: no usa estado ni props.

**Líneas 1–15**

```jsx
// Pie de página con los datos básicos de la agencia.
function PiePagina() {
  return (
    <footer className="bg-dark text-white py-4 mt-4">
      <div className="container">
        <p className="fw-bold mb-1">Agencia Comunitaria Imbabura Viva</p>
        <p className="mb-1">Ibarra, Imbabura, Ecuador</p>
        <p className="mb-1">Teléfono: 06 000 0000 · Correo: reservas@imbaburaviva.example</p>
        <p className="mb-0">Atención: lunes a sábado, de 08:00 a 17:00</p>
      </div>
    </footer>
  );
}

export default PiePagina;
```

Un `<footer>` con fondo oscuro (`bg-dark text-white`) y la información de contacto.


### `web-turismo/src/estilos.css`

Ajustes **pequeños** sobre Bootstrap para cumplir **accesibilidad WCAG 2.1 AA**: contraste suficiente de colores y foco visible con el teclado.

**Líneas 1–8**

```css
/* Ajustes mínimos sobre Bootstrap: contraste suficiente (WCAG AA) y foco visible. */

:root {
  --bs-link-color: #0a58ca;
  --bs-link-color-rgb: 10, 88, 202;
  --bs-link-hover-color: #084298;
  --bs-link-hover-color-rgb: 8, 66, 152;
}
```

Sobrescribe las variables de Bootstrap para los enlaces con un azul más oscuro (`#0a58ca`) que tiene mejor contraste sobre fondo claro.

**Líneas 10–20**

```css
/* Botón principal un poco más oscuro que el de Bootstrap para mejor contraste */
.btn-primary {
  --bs-btn-bg: #0a58ca;
  --bs-btn-border-color: #0a58ca;
  --bs-btn-hover-bg: #084298;
  --bs-btn-hover-border-color: #084298;
  --bs-btn-active-bg: #073984;
  --bs-btn-active-border-color: #073984;
  --bs-btn-disabled-bg: #0a58ca;
  --bs-btn-disabled-border-color: #0a58ca;
}
```

Botón principal con azul más oscuro (también en hover, activo y deshabilitado).

**Líneas 22–27**

```css
/* Menú: color de enlace y fondo de la página activa */
.nav-pills {
  --bs-nav-link-color: #0a58ca;
  --bs-nav-link-hover-color: #084298;
  --bs-nav-pills-link-active-bg: #0a58ca;
}
```

Colores de los enlaces del menú y de la página activa.

**Líneas 29–33**

```css
/* Foco siempre visible al navegar con Tab */
:focus-visible {
  outline: 3px solid #0a58ca;
  outline-offset: 2px;
}
```

`:focus-visible`: contorno grueso y visible alrededor del elemento enfocado al navegar con **Tab**. Sin esto, quien usa solo teclado no sabría dónde está.

**Líneas 35–38**

```css
.tarjeta-imagen {
  height: 200px;
  object-fit: cover;
}
```

Imágenes de las tarjetas: altura fija de 200 px; `object-fit: cover` recorta sin deformar.

**Líneas 40–44**

```css
.detalle-imagen {
  width: 100%;
  max-height: 420px;
  object-fit: cover;
}
```

Imagen del detalle: ocupa el ancho disponible con altura máxima de 420 px.

**Líneas 46–54**

```css
/* Botón con borde: mismo azul oscuro para que el texto tenga buen contraste */
.btn-outline-primary {
  --bs-btn-color: #0a58ca;
  --bs-btn-border-color: #0a58ca;
  --bs-btn-hover-bg: #0a58ca;
  --bs-btn-hover-border-color: #0a58ca;
  --bs-btn-active-bg: #0a58ca;
  --bs-btn-active-border-color: #0a58ca;
}
```

Botones con borde (`btn-outline-primary`) con el mismo azul oscuro para buen contraste.



### `web-turismo/src/pages/Inicio.jsx`

Página de bienvenida (`/`). Es casi **solo presentación**: no pide datos a la API.

**Líneas 1–2**

```jsx
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
```

`Link` para navegar sin recargar y `useAuth` para saber si el usuario es admin.

**Líneas 4–6**

```jsx
// Página de inicio: presentación de la agencia y accesos rápidos.
function Inicio() {
  const { esAdmin } = useAuth(); // el botón "Registrar tour" es solo para el personal (admin)
```

Lee `esAdmin` del Context: se usa para decidir si se muestra el botón "Registrar tour".

**Líneas 8–17**

```jsx
  return (
    <>
      <section className="p-4 p-md-5 mb-4 bg-light rounded-3">
        <h1 className="display-5 fw-bold">Descubre Imbabura con turismo comunitario</h1>
        <p className="fs-5">
          Somos una agencia comunitaria de Ibarra. Organizamos tours a lagunas, cascadas,
          mercados y montañas de la provincia, junto a las comunidades que cuidan estos
          lugares. Consulta los tours, revisa los cupos disponibles y reserva en línea.
        </p>
        <div className="d-flex flex-wrap gap-2">
```

Sección principal ("hero") con título, descripción y la caja de botones. `<>...</>` es un **fragmento**: permite devolver varios elementos sin un `<div>` extra.

**Líneas 18–25**

```jsx
          <Link to="/tours" className="btn btn-primary btn-lg">
            Ver tours
          </Link>
          {esAdmin && (
            <Link to="/nuevo" className="btn btn-outline-primary btn-lg">
              Registrar tour
            </Link>
          )}
```

Botón **"Ver tours"** para todos, y botón **"Registrar tour"** solo si `esAdmin` (renderizado condicional). Así un turista no ve un botón que lo llevaría a "Acceso restringido".

**Líneas 26–56**

```jsx
        </div>
      </section>

      <section aria-labelledby="titulo-destinos">
        <h2 id="titulo-destinos" className="h3 mb-3">
          Algunos destinos de Imbabura
        </h2>
        <div className="row g-3">
          <div className="col-12 col-md-6">
            <h3 className="h5">Laguna de Yahuarcocha</h3>
            <p>Un lago cercano a Ibarra, ideal para caminar y pasear en familia.</p>
          </div>
          <div className="col-12 col-md-6">
            <h3 className="h5">Laguna de Cuicocha</h3>
            <p>Una laguna dentro de un cráter, en el cantón Cotacachi, con islotes en el centro.</p>
          </div>
          <div className="col-12 col-md-6">
            <h3 className="h5">Cascada de Peguche</h3>
            <p>Una caída de agua rodeada de bosque, cerca de Otavalo.</p>
          </div>
          <div className="col-12 col-md-6">
            <h3 className="h5">Mercado de Otavalo</h3>
            <p>Un mercado de artesanías y tejidos, famoso en todo el país.</p>
          </div>
        </div>
      </section>
    </>
  );
}

export default Inicio;
```

Cierra los botones y muestra una segunda sección con cuatro destinos (texto fijo) en una cuadrícula de Bootstrap (`row`, `col-12 col-md-6`: 1 columna en celular, 2 en pantallas medianas). `aria-labelledby` vincula la sección con su título, para lectores de pantalla.


### `web-turismo/src/pages/Tours.jsx`

Lista de tours (`/tours`) con **buscador**. Es el ejemplo más claro del patrón *estado + efecto + fetch*.

**Líneas 1–4**

```jsx
import { useState, useEffect } from "react";
import TarjetaTour from "../components/TarjetaTour.jsx";
import AlertaMensaje from "../components/AlertaMensaje.jsx";
import { API_URL, MENSAJE_SERVIDOR_APAGADO } from "../utilidades.js";
```

Importa los hooks, la tarjeta, la alerta y las constantes.

**Líneas 6–12**

```jsx
// Lista de tours con buscador. Los datos vienen de la API (fetch).
function Tours() {
  const [tours, setTours] = useState([]); // tours que se muestran
  const [cargando, setCargando] = useState(true); // true mientras llegan los datos
  const [error, setError] = useState(""); // mensaje si algo falla
  const [texto, setTexto] = useState(""); // lo que se escribe en el buscador
  const [buscado, setBuscado] = useState(""); // la última búsqueda enviada
```

Cinco estados:
- `tours`: la lista que se muestra.
- `cargando`: `true` mientras llegan los datos (para mostrar "Cargando...").
- `error`: mensaje si algo falla.
- `texto`: lo que se escribe en el buscador (en vivo).
- `buscado`: la última búsqueda **enviada** (para decir "No se encontraron tours para «...»").

**Líneas 14–35**

```jsx
  // Pide los tours a la API. Si "busqueda" tiene texto, agrega ?buscar=texto
  async function cargarTours(busqueda) {
    setCargando(true);
    setError("");
    try {
      let url = API_URL + "/tours";
      if (busqueda) {
        url = url + "?buscar=" + encodeURIComponent(busqueda);
      }
      const respuesta = await fetch(url);
      if (!respuesta.ok) {
        throw new Error("Respuesta con error");
      }
      const datos = await respuesta.json();
      setTours(datos);
      setBuscado(busqueda);
    } catch {
      setError(MENSAJE_SERVIDOR_APAGADO);
      setTours([]);
    }
    setCargando(false);
  }
```

**`cargarTours(busqueda)`**:
1. Pone `cargando = true` y limpia el error.
2. Arma la URL: `/tours` o `/tours?buscar=texto`. `encodeURIComponent` codifica caracteres especiales (espacios, tildes) para que viajen bien en la URL.
3. `await fetch(url)` hace el pedido; si la respuesta no es `ok` (200–299) lanza un error para saltar al `catch`.
4. `await respuesta.json()` convierte el cuerpo a objeto y se guarda en `tours`.
5. Si falla (`catch`): muestra el mensaje de servidor apagado y vacía la lista.
6. Al final `cargando = false`.

**Líneas 37–40**

```jsx
  // Se ejecuta una sola vez, al abrir la página: carga todos los tours
  useEffect(() => {
    cargarTours("");
  }, []);
```

**`useEffect(..., [])`**: el arreglo vacío `[]` significa "ejecuta esto **una sola vez**, al abrir la página". Carga todos los tours.

**Líneas 42–45**

```jsx
  function manejarBusqueda(evento) {
    evento.preventDefault(); // evita que el formulario recargue la página
    cargarTours(texto.trim());
  }
```

Al enviar el formulario: `preventDefault()` evita que el navegador **recargue la página** (comportamiento normal de un `<form>`), y busca con el texto sin espacios sobrantes (`trim`).

**Líneas 47–50**

```jsx
  function verTodos() {
    setTexto("");
    cargarTours("");
  }
```

Limpia el buscador y vuelve a cargar todos los tours.

**Líneas 52–54**

```jsx
  return (
    <>
      <h1 className="mb-3">Tours disponibles</h1>
```

Comienza el JSX con el título.

**Líneas 56–79**

```jsx
      <form onSubmit={manejarBusqueda} role="search" className="row g-2 mb-4">
        <div className="col-12 col-md">
          <label htmlFor="buscar" className="form-label">
            Buscar por nombre o cantón
          </label>
          <input
            id="buscar"
            name="buscar"
            type="search"
            className="form-control"
            placeholder="Ejemplo: Cuicocha u Otavalo"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
        </div>
        <div className="col-12 col-md-auto d-flex gap-2 align-items-end">
          <button type="submit" className="btn btn-primary">
            Buscar tours
          </button>
          <button type="button" className="btn btn-outline-secondary" onClick={verTodos}>
            Ver todos
          </button>
        </div>
      </form>
```

Formulario de búsqueda. `role="search"` lo identifica como buscador para tecnologías de apoyo. El `<input>` es **controlado**: `value={texto}` y `onChange` actualiza `texto` en cada tecla. Dos botones: "Buscar tours" (`type="submit"`) y "Ver todos" (`type="button"`, no envía el formulario).

**Líneas 81–83**

```jsx
      {cargando && <p role="status">Cargando...</p>}

      {error && <AlertaMensaje tipo="danger" texto={error} />}
```

Indicador de carga y alerta de error. `role="status"` hace que el lector de pantalla anuncie "Cargando...".

**Líneas 85–91**

```jsx
      {!cargando && !error && tours.length === 0 && (
        <p role="status">
          {buscado
            ? "No se encontraron tours para «" + buscado + "». Prueba con otro nombre o cantón."
            : "Todavía no hay tours registrados."}
        </p>
      )}
```

**Sin resultados**: si no hay error ni carga y la lista está vacía, muestra un mensaje distinto según haya habido búsqueda o no.

**Líneas 93–101**

```jsx
      {!cargando && !error && tours.length > 0 && (
        <section aria-label="Lista de tours">
          <div className="row g-4">
            {tours.map((tour) => (
              <TarjetaTour key={tour.id} tour={tour} />
            ))}
          </div>
        </section>
      )}
```

**Con resultados**: `tours.map(...)` recorre la lista y dibuja una `<TarjetaTour>` por cada tour. `key={tour.id}` es el identificador único que React necesita para saber qué elemento es cuál al actualizar la lista.

**Líneas 102–106**

```jsx
    </>
  );
}

export default Tours;
```

Cierra y exporta.


### `web-turismo/src/pages/DetalleTour.jsx`

Detalle de **un** tour (`/tour/:id`).

**Líneas 1–4**

```jsx
import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import AlertaMensaje from "../components/AlertaMensaje.jsx";
import { API_URL, MENSAJE_SERVIDOR_APAGADO, nombreTipo, textoCupos } from "../utilidades.js";
```

Importa `useParams` (leer el `:id` de la URL) y `Link`.

**Líneas 6–11**

```jsx
// Detalle de un tour. El id viene de la URL: /tour/:id
function DetalleTour() {
  const { id } = useParams();
  const [tour, setTour] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
```

`useParams()` devuelve `{ id }` tomado de la URL (`/tour/3` → `id = "3"`). Tres estados: el tour, `cargando` y `error`.

**Líneas 13–33**

```jsx
  // Cada vez que cambia el id, se vuelve a pedir el tour
  useEffect(() => {
    async function cargarTour() {
      setCargando(true);
      setError("");
      try {
        const respuesta = await fetch(API_URL + "/tours/" + id);
        if (respuesta.status === 404) {
          setError("No encontramos ese tour. Puede que ya no exista.");
        } else if (!respuesta.ok) {
          setError("El servidor no pudo entregar el tour. Inténtalo más tarde.");
        } else {
          setTour(await respuesta.json());
        }
      } catch {
        setError(MENSAJE_SERVIDOR_APAGADO);
      }
      setCargando(false);
    }
    cargarTour();
  }, [id]);
```

Efecto que pide el tour a `GET /tours/:id`. La lista `[id]` significa "vuelve a ejecutarlo **cada vez que cambie el id**". Maneja tres casos: **404** (no existe), otro error del servidor, o éxito. Si `fetch` falla del todo (`catch`) el backend está apagado.

**Líneas 35–37**

```jsx
  if (cargando) {
    return <p role="status">Cargando...</p>;
  }
```

Mientras carga, solo muestra "Cargando..." y **sale de la función** (`return`): nada más se dibuja.

**Líneas 39–49**

```jsx
  if (error) {
    return (
      <>
        <h1 className="h3 mb-3">No se pudo mostrar el tour</h1>
        <AlertaMensaje tipo="danger" texto={error} />
        <Link to="/tours" className="btn btn-primary">
          Volver a los tours
        </Link>
      </>
    );
  }
```

Si hubo error, muestra el mensaje y un botón para volver a la lista.

**Línea 51**

```jsx
  const hayCupos = Number(tour.cupos) > 0;
```

A partir de aquí ya hay un tour cargado. `hayCupos` decide si se puede reservar.

**Líneas 53–55**

```jsx
  return (
    <article>
      <h1 className="mb-3">{tour.nombre}</h1>
```

Un `<article>` con el nombre del tour como título principal.

**Líneas 58–66**

```jsx
        {tour.imagen_url && (
          <div className="col-12 col-lg-6">
            <img
              src={tour.imagen_url}
              alt={tour.imagen_alt}
              className="img-fluid rounded detalle-imagen"
            />
          </div>
        )}
```

Imagen (solo si existe), con su texto alternativo `alt`. `img-fluid` la hace adaptable al ancho.

**Líneas 69–91**

```jsx
          <section aria-labelledby="titulo-info">
            <h2 id="titulo-info" className="h4">
              Información del tour
            </h2>
            <p>{tour.descripcion}</p>
            <ul className="list-unstyled">
              <li>
                <strong>Cantón:</strong> {tour.canton}
              </li>
              <li>
                <strong>Tipo:</strong> {nombreTipo(tour.tipo)}
              </li>
              <li>
                <strong>Precio:</strong> ${tour.precio} por persona
              </li>
              <li>
                <strong>Cupos:</strong>{" "}
                <span className={"badge " + (hayCupos ? "text-bg-success" : "text-bg-danger")}>
                  {textoCupos(tour.cupos)}
                </span>
              </li>
            </ul>
          </section>
```

Sección de **información**: descripción, cantón, tipo (con `nombreTipo`), precio y cupos con su badge de color + texto.

**Líneas 93–114**

```jsx
          <section aria-labelledby="titulo-reservar">
            <h2 id="titulo-reservar" className="h4">
              ¿Quieres ir?
            </h2>
            <div className="d-flex flex-wrap gap-2 align-items-center">
              {hayCupos ? (
                <Link to={"/reserva/" + tour.id} className="btn btn-primary btn-lg">
                  Reservar tour
                </Link>
              ) : (
                <>
                  <button type="button" className="btn btn-primary btn-lg" disabled>
                    Reservar tour
                  </button>
                  <span>Sin cupos disponibles</span>
                </>
              )}
              <Link to="/tours" className="btn btn-outline-secondary btn-lg">
                Volver a los tours
              </Link>
            </div>
          </section>
```

Sección de **reserva**: si `hayCupos`, un `Link` a `/reserva/<id>` ("Reservar tour"). Si no hay cupos, un **botón deshabilitado** y el texto "Sin cupos disponibles". Nota: este enlace lo ve cualquiera; si no tiene sesión, `RutaProtegida` lo lleva al login y luego lo **devuelve a la reserva**.

**Líneas 115–121**

```jsx
        </div>
      </div>
    </article>
  );
}

export default DetalleTour;
```

Cierra las capas y exporta.


### `web-turismo/src/pages/Reserva.jsx`

Formulario para **reservar** un tour (`/reserva/:id`). Es una **ruta protegida**: exige sesión.

**Líneas 1–13**

```jsx
import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import AlertaMensaje from "../components/AlertaMensaje.jsx";
import CampoFormulario from "../components/CampoFormulario.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import {
  API_URL,
  MENSAJE_SERVIDOR_APAGADO,
  fechaHoy,
  correoValido,
  leerErrorApi,
  textoCupos,
} from "../utilidades.js";
```

Importa hooks, `useParams`, `Link`, los componentes, **`useAuth`** y las utilidades.

**Líneas 15–24**

```jsx
// Formulario inicial: se usa al inicio y para limpiar después de reservar.
// Con la sesión iniciada, el nombre y el correo ya vienen llenos.
function formularioInicial(usuario) {
  return {
    nombre: usuario ? usuario.nombre : "",
    correo: usuario ? usuario.correo : "",
    fecha: "",
    personas: "",
  };
}
```

**`formularioInicial(usuario)`**: valores iniciales del formulario. **Si hay sesión, el nombre y el correo ya vienen llenos** con los datos de la cuenta; fecha y personas empiezan vacíos. Se usa al abrir la página y para limpiar después de reservar.

**Líneas 26–37**

```jsx
function Reserva() {
  const { id } = useParams();
  const { usuario, fetchAuth } = useAuth(); // fetchAuth envía el token de la sesión

  const [tour, setTour] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");

  const [datos, setDatos] = useState(() => formularioInicial(usuario)); // valores del formulario
  const [errores, setErrores] = useState({}); // errores por campo
  const [mensaje, setMensaje] = useState(null); // { tipo, texto } o null
  const [enviando, setEnviando] = useState(false);
```

- `id`: el tour a reservar (de la URL).
- `usuario` y **`fetchAuth`**: del Context. `fetchAuth` es el `fetch` que **agrega el token**.
- Estados: `tour` (para conocer precio y cupos), `cargando`, `errorCarga`, `datos` (lo escrito en el formulario), `errores` (por campo), `mensaje` (éxito o error general) y `enviando` (para deshabilitar el botón).

**Líneas 39–59**

```jsx
  // Carga el tour para conocer su precio y sus cupos
  useEffect(() => {
    async function cargarTour() {
      setCargando(true);
      setErrorCarga("");
      try {
        const respuesta = await fetch(API_URL + "/tours/" + id);
        if (respuesta.status === 404) {
          setErrorCarga("No encontramos ese tour. Puede que ya no exista.");
        } else if (!respuesta.ok) {
          setErrorCarga("El servidor no pudo entregar el tour. Inténtalo más tarde.");
        } else {
          setTour(await respuesta.json());
        }
      } catch {
        setErrorCarga(MENSAJE_SERVIDOR_APAGADO);
      }
      setCargando(false);
    }
    cargarTour();
  }, [id]);
```

Al abrir la página pide `GET /tours/:id` (público, por eso usa `fetch` normal y no `fetchAuth`). Necesita el **precio** (para mostrar el total) y los **cupos** (para validar).

**Líneas 61–64**

```jsx
  // Se ejecuta en cada tecla: actualiza solo el campo que cambió
  function manejarCambio(evento) {
    setDatos({ ...datos, [evento.target.name]: evento.target.value });
  }
```

**`manejarCambio`**: se ejecuta en cada tecla. `{ ...datos, [evento.target.name]: evento.target.value }` copia los datos actuales y cambia **solo el campo que se editó** (`name` del input). Los corchetes `[ ]` permiten usar una variable como nombre de propiedad.

**Líneas 66–69**

```jsx
  // Revisa los datos y devuelve un objeto con los errores (vacío = todo bien)
  function validar() {
    const nuevos = {};
    const personas = Number(datos.personas);
```

**`validar()`** revisa el formulario **antes de enviar** y devuelve un objeto con los errores (vacío = todo bien). Así el usuario recibe retroalimentación inmediata sin molestar al servidor.

**Líneas 71–73**

```jsx
    if (datos.nombre.trim() === "") {
      nuevos.nombre = "Escribe tu nombre completo.";
    }
```

Nombre obligatorio (el `trim()` evita aceptar solo espacios).

**Líneas 75–79**

```jsx
    if (datos.correo.trim() === "") {
      nuevos.correo = "Escribe tu correo electrónico.";
    } else if (!correoValido(datos.correo.trim())) {
      nuevos.correo = "El correo no es válido. Ejemplo: nombre@correo.com";
    }
```

Correo: obligatorio y con formato válido (`correoValido`).

**Líneas 81–85**

```jsx
    if (datos.fecha === "") {
      nuevos.fecha = "Elige la fecha del tour.";
    } else if (datos.fecha < fechaHoy()) {
      nuevos.fecha = "La fecha no puede ser anterior a hoy.";
    }
```

Fecha: obligatoria y **no anterior a hoy** (se comparan como texto `AAAA-MM-DD`).

**Líneas 87–93**

```jsx
    if (datos.personas === "") {
      nuevos.personas = "Indica el número de personas.";
    } else if (!Number.isInteger(personas) || personas < 1) {
      nuevos.personas = "El número de personas debe ser un entero de 1 o más.";
    } else if (personas > Number(tour.cupos)) {
      nuevos.personas = "Este tour admite máximo " + tour.cupos + " personas. Reduce el número.";
    }
```

Personas: obligatorio, entero ≥ 1 y **no mayor que los cupos** del tour.

**Líneas 95–96**

```jsx
    return nuevos;
  }
```

Devuelve el objeto de errores.

**Líneas 98–100**

```jsx
  async function manejarEnvio(evento) {
    evento.preventDefault();
    setMensaje(null);
```

**`manejarEnvio`**: se ejecuta al enviar el formulario. `preventDefault()` evita que el navegador recargue la página. Se borra el mensaje anterior.

**Líneas 102–107**

```jsx
    const nuevosErrores = validar();
    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) {
      setMensaje({ tipo: "danger", texto: "Revisa los campos marcados e inténtalo de nuevo." });
      return; // no se envía nada a la API
    }
```

Valida. Si hay errores, los muestra bajo cada campo y **no envía nada** a la API (`return`).

**Líneas 109–121**

```jsx
    setEnviando(true);
    try {
      const respuesta = await fetchAuth(API_URL + "/reservas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tour_id: tour.id,
          nombre: datos.nombre.trim(),
          correo: datos.correo.trim(),
          fecha: datos.fecha,
          personas: Number(datos.personas),
        }),
      });
```

Deshabilita el botón (evita doble clic) y hace **`POST /reservas`** con **`fetchAuth`**, que agrega la cabecera `Authorization: Bearer <token>`. El cuerpo va en JSON (`JSON.stringify`) con `Content-Type: application/json`. Se envían los datos limpios (`trim`, `Number`).

**Líneas 123–141**

```jsx
      if (respuesta.ok) {
        const datosRespuesta = await respuesta.json();
        const personas = Number(datos.personas);
        const total =
          datosRespuesta.total !== undefined
            ? Number(datosRespuesta.total).toFixed(2)
            : (Number(tour.precio) * personas).toFixed(2);
        setMensaje({
          tipo: "success",
          texto:
            "¡Reserva confirmada, " + datos.nombre.trim() + "! Total a pagar: $" + total + ".",
        });
        setTour({ ...tour, cupos: Number(tour.cupos) - personas }); // actualiza los cupos en pantalla
        setDatos(formularioInicial(usuario)); // limpia el formulario
        setErrores({});
      } else {
        const texto = await leerErrorApi(respuesta, "No se pudo registrar la reserva.");
        setMensaje({ tipo: "danger", texto: texto });
      }
```

Si la API responde bien: muestra "¡Reserva confirmada!" con el **total que calculó el servidor**, **actualiza los cupos en pantalla** sin recargar, y limpia el formulario (volviendo a poner nombre y correo de la cuenta). Si responde error, muestra el mensaje que envió la API (`leerErrorApi`).

**Líneas 142–147**

```jsx
    } catch {
      setMensaje({ tipo: "danger", texto: MENSAJE_SERVIDOR_APAGADO });
    }
    setEnviando(false);
    window.scrollTo(0, 0); // sube para que se vea el mensaje
  }
```

Si `fetch` falla (backend apagado) muestra ese mensaje. Al final reactiva el botón y sube al inicio para que se vea el mensaje. Si la API respondió **401** (token vencido), `fetchAuth` ya cerró la sesión y `RutaProtegida` redirige al login.

**Líneas 149–151**

```jsx
  if (cargando) {
    return <p role="status">Cargando...</p>;
  }
```

Estados de carga y error de la **carga del tour** (antes de poder mostrar el formulario).

**Líneas 153–163**

```jsx
  if (errorCarga) {
    return (
      <>
        <h1 className="h3 mb-3">No se pudo cargar la reserva</h1>
        <AlertaMensaje tipo="danger" texto={errorCarga} />
        <Link to="/tours" className="btn btn-primary">
          Volver a los tours
        </Link>
      </>
    );
  }
```

Si no se pudo cargar el tour, muestra el error y un enlace para volver.

**Líneas 165–167**

```jsx
  const personasNumero = Number(datos.personas);
  const total = personasNumero > 0 ? Number(tour.precio) * personasNumero : 0;
  const sinCupos = Number(tour.cupos) === 0;
```

Calcula el **total en vivo** (`precio × personas`) para mostrarlo mientras el usuario escribe, y si el tour está agotado (`sinCupos`).

**Líneas 169–176**

```jsx
  return (
    <>
      <h1 className="mb-3">Reservar: {tour.nombre}</h1>
      <p>
        Precio por persona: <strong>${tour.precio}</strong> · {textoCupos(tour.cupos)}
      </p>

      {mensaje && <AlertaMensaje tipo={mensaje.tipo} texto={mensaje.texto} />}
```

Título, precio por persona y cupos restantes, y el mensaje de éxito o error si existe.

**Líneas 178–188**

```jsx
      {sinCupos ? (
        <>
          <p>Este tour no tiene cupos disponibles por ahora.</p>
          <Link to={"/tour/" + tour.id} className="btn btn-primary me-2">
            Volver al detalle
          </Link>
          <Link to="/tours" className="btn btn-outline-secondary">
            Ver otros tours
          </Link>
        </>
      ) : (
```

Si **no hay cupos**, en vez del formulario se muestra un aviso con enlaces para volver. (`condición ? A : B`).

**Líneas 189–229**

```jsx
        <form onSubmit={manejarEnvio} noValidate>
          <CampoFormulario
            id="nombre"
            etiqueta="Nombre completo"
            valor={datos.nombre}
            onChange={manejarCambio}
            error={errores.nombre}
            obligatorio
            autoComplete="name"
          />
          <CampoFormulario
            id="correo"
            etiqueta="Correo electrónico"
            tipo="email"
            valor={datos.correo}
            onChange={manejarCambio}
            error={errores.correo}
            obligatorio
            autoComplete="email"
          />
          <CampoFormulario
            id="fecha"
            etiqueta="Fecha del tour"
            tipo="date"
            valor={datos.fecha}
            onChange={manejarCambio}
            error={errores.fecha}
            obligatorio
            min={fechaHoy()}
          />
          <CampoFormulario
            id="personas"
            etiqueta="Número de personas"
            tipo="number"
            valor={datos.personas}
            onChange={manejarCambio}
            error={errores.personas}
            obligatorio
            min="1"
            max={tour.cupos}
          />
```

El formulario (`noValidate` desactiva la validación automática del navegador para usar la propia, con mensajes en español). Cuatro `CampoFormulario`: nombre, correo, fecha (`min={fechaHoy()}` bloquea fechas pasadas en el calendario) y personas (`max` = cupos). `autoComplete` ayuda al navegador a autocompletar.

**Líneas 231–237**

```jsx
          <p className="fs-5 fw-bold" aria-live="polite">
            Total a pagar: ${total.toFixed(2)}
          </p>

          <button type="submit" className="btn btn-primary btn-lg" disabled={enviando}>
            {enviando ? "Enviando reserva..." : "Reservar tour"}
          </button>
```

Muestra el **total a pagar en vivo** (`aria-live="polite"` hace que el lector de pantalla lo anuncie al cambiar) y el botón de envío, que cambia su texto y se deshabilita mientras se envía.

**Líneas 238–244**

```jsx
        </form>
      )}
    </>
  );
}

export default Reserva;
```

Cierra el formulario y exporta.


### `web-turismo/src/pages/NuevoTour.jsx`

Formulario para **registrar un tour** (`/nuevo`). Es una **ruta protegida solo para admin**. Sigue exactamente el mismo patrón que `Reserva`.

**Líneas 1–5**

```jsx
import { useState } from "react";
import AlertaMensaje from "../components/AlertaMensaje.jsx";
import CampoFormulario from "../components/CampoFormulario.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { API_URL, MENSAJE_SERVIDOR_APAGADO, TIPOS, leerErrorApi } from "../utilidades.js";
```

Importa el estado, la alerta, el campo reutilizable, `useAuth` y las utilidades (incluida la lista `TIPOS`).

**Líneas 7–17**

```jsx
// Formulario vacío: se usa al inicio y para limpiar después de registrar
const formularioVacio = {
  nombre: "",
  canton: "",
  tipo: "",
  precio: "",
  cupos: "",
  descripcion: "",
  imagen_url: "",
  imagen_alt: "",
};
```

Objeto con los 8 campos vacíos: valores iniciales y de limpieza tras guardar.

**Líneas 19–24**

```jsx
function NuevoTour() {
  const { fetchAuth } = useAuth(); // fetch que envía el token de la sesión
  const [datos, setDatos] = useState(formularioVacio);
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState(null);
  const [enviando, setEnviando] = useState(false);
```

`fetchAuth` (fetch con token) y los estados: `datos`, `errores`, `mensaje`, `enviando`.

**Líneas 26–28**

```jsx
  function manejarCambio(evento) {
    setDatos({ ...datos, [evento.target.name]: evento.target.value });
  }
```

Actualiza solo el campo editado (mismo mecanismo que en `Reserva`).

**Líneas 30–31**

```jsx
  function validar() {
    const nuevos = {};
```

Empieza la validación: objeto de errores vacío.

**Líneas 33–35**

```jsx
    if (datos.nombre.trim() === "") nuevos.nombre = "Escribe el nombre del tour.";
    if (datos.canton.trim() === "") nuevos.canton = "Escribe el cantón.";
    if (datos.tipo === "") nuevos.tipo = "Elige el tipo de tour.";
```

Nombre, cantón y tipo son obligatorios.

**Líneas 37–41**

```jsx
    if (datos.precio === "") {
      nuevos.precio = "Escribe el precio por persona.";
    } else if (isNaN(Number(datos.precio)) || Number(datos.precio) <= 0) {
      nuevos.precio = "El precio debe ser un número mayor que 0.";
    }
```

Precio: obligatorio, número y **mayor que 0**.

**Líneas 43–47**

```jsx
    if (datos.cupos === "") {
      nuevos.cupos = "Escribe los cupos disponibles.";
    } else if (!Number.isInteger(Number(datos.cupos)) || Number(datos.cupos) < 0) {
      nuevos.cupos = "Los cupos deben ser un número entero de 0 o más.";
    }
```

Cupos: obligatorio, **entero** (`Number.isInteger`) y **0 o más**.

**Líneas 49–53**

```jsx
    if (datos.descripcion.trim() === "") nuevos.descripcion = "Escribe una descripción.";
    if (datos.imagen_url.trim() === "") nuevos.imagen_url = "Escribe la dirección (URL) de la imagen.";
    if (datos.imagen_alt.trim() === "") {
      nuevos.imagen_alt = "Describe la imagen para personas que no la pueden ver.";
    }
```

Descripción, URL de imagen y **texto alternativo** obligatorios (el `alt` es accesibilidad: describe la imagen a quien no puede verla).

**Líneas 55–56**

```jsx
    return nuevos;
  }
```

Devuelve los errores.

**Líneas 58–60**

```jsx
  async function manejarEnvio(evento) {
    evento.preventDefault();
    setMensaje(null);
```

Inicio del envío: evita recargar la página y limpia el mensaje.

**Líneas 62–68**

```jsx
    const nuevosErrores = validar();
    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) {
      setMensaje({ tipo: "danger", texto: "Revisa los campos marcados e inténtalo de nuevo." });
      window.scrollTo(0, 0);
      return;
    }
```

Si hay errores de validación, los muestra y **no envía** nada. También sube al inicio (`scrollTo`) para que se vea el aviso.

**Líneas 70–85**

```jsx
    setEnviando(true);
    try {
      const respuesta = await fetchAuth(API_URL + "/tours", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: datos.nombre.trim(),
          canton: datos.canton.trim(),
          tipo: datos.tipo,
          precio: Number(datos.precio),
          cupos: Number(datos.cupos),
          descripcion: datos.descripcion.trim(),
          imagen_url: datos.imagen_url.trim(),
          imagen_alt: datos.imagen_alt.trim(),
        }),
      });
```

Envía **`POST /tours`** con `fetchAuth` (lleva el token). Convierte precio y cupos a número. **Solo un admin con token válido pasa los guardias del backend** (`requiereAuth` + `requiereRol('admin')`).

**Líneas 87–94**

```jsx
      if (respuesta.ok) {
        setMensaje({ tipo: "success", texto: "El tour «" + datos.nombre.trim() + "» se registró correctamente." });
        setDatos(formularioVacio); // limpia el formulario
        setErrores({});
      } else {
        const texto = await leerErrorApi(respuesta, "No se pudo registrar el tour.");
        setMensaje({ tipo: "danger", texto: texto });
      }
```

Si salió bien, muestra confirmación y limpia el formulario. Si no, muestra el error de la API.

**Líneas 95–100**

```jsx
    } catch {
      setMensaje({ tipo: "danger", texto: MENSAJE_SERVIDOR_APAGADO });
    }
    setEnviando(false);
    window.scrollTo(0, 0);
  }
```

Backend apagado → mensaje correspondiente. Reactiva el botón y sube al inicio.

**Líneas 102–107**

```jsx
  return (
    <>
      <h1 className="mb-3">Registrar un tour nuevo</h1>
      <p>Completa todos los campos. Los tours nuevos aparecen en la lista de tours.</p>

      {mensaje && <AlertaMensaje tipo={mensaje.tipo} texto={mensaje.texto} />}
```

Título, descripción y el mensaje (si hay).

**Líneas 109–185**

```jsx
      <form onSubmit={manejarEnvio} noValidate>
        <CampoFormulario
          id="nombre"
          etiqueta="Nombre del tour"
          valor={datos.nombre}
          onChange={manejarCambio}
          error={errores.nombre}
          obligatorio
        />
        <CampoFormulario
          id="canton"
          etiqueta="Cantón"
          valor={datos.canton}
          onChange={manejarCambio}
          error={errores.canton}
          obligatorio
        />
        <CampoFormulario
          id="tipo"
          etiqueta="Tipo de tour"
          tipo="select"
          opciones={TIPOS}
          valor={datos.tipo}
          onChange={manejarCambio}
          error={errores.tipo}
          obligatorio
        />
        <CampoFormulario
          id="precio"
          etiqueta="Precio por persona (USD)"
          tipo="number"
          valor={datos.precio}
          onChange={manejarCambio}
          error={errores.precio}
          obligatorio
          min="0"
          step="0.01"
        />
        <CampoFormulario
          id="cupos"
          etiqueta="Cupos disponibles"
          tipo="number"
          valor={datos.cupos}
          onChange={manejarCambio}
          error={errores.cupos}
          obligatorio
          min="0"
          step="1"
        />
        <CampoFormulario
          id="descripcion"
          etiqueta="Descripción"
          tipo="textarea"
          valor={datos.descripcion}
          onChange={manejarCambio}
          error={errores.descripcion}
          obligatorio
        />
        <CampoFormulario
          id="imagen_url"
          etiqueta="Dirección (URL) de la imagen"
          tipo="url"
          valor={datos.imagen_url}
          onChange={manejarCambio}
          error={errores.imagen_url}
          obligatorio
          placeholder="https://..."
        />
        <CampoFormulario
          id="imagen_alt"
          etiqueta="Descripción de la imagen (texto alternativo)"
          valor={datos.imagen_alt}
          onChange={manejarCambio}
          error={errores.imagen_alt}
          obligatorio
          placeholder="Ejemplo: Laguna de Cuicocha con sus islotes al fondo"
        />
```

El formulario: **8 `CampoFormulario`**. Observa cómo `CampoFormulario` evita repetir `<label>`, `<input>` y el mensaje de error ocho veces: solo se cambian las propiedades (`tipo="number"`, `tipo="select"`, `tipo="textarea"`...).

**Líneas 187–189**

```jsx
        <button type="submit" className="btn btn-primary btn-lg" disabled={enviando}>
          {enviando ? "Guardando tour..." : "Guardar tour"}
        </button>
```

Botón que se deshabilita mientras se guarda ("Guardando tour...").

**Líneas 190–195**

```jsx
      </form>
    </>
  );
}

export default NuevoTour;
```

Cierra y exporta.



### `web-turismo/src/pages/Login.jsx`

Pantalla de **inicio de sesión** (`/login`). Es la que obtiene el **token temporal** del backend y lo entrega al Context.

**Líneas 1–6**

```jsx
import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import AlertaMensaje from "../components/AlertaMensaje.jsx";
import CampoFormulario from "../components/CampoFormulario.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { API_URL, MENSAJE_SERVIDOR_APAGADO, correoValido, leerErrorApi } from "../utilidades.js";
```

Importa el estado, `Link`, `Navigate`, `useLocation`, la alerta, el campo reutilizable, `useAuth` y utilidades.

**Líneas 8–12**

```jsx
function Login() {
  const { usuario, iniciarSesion, aviso } = useAuth();
  const ubicacion = useLocation();
  const desde = (ubicacion.state && ubicacion.state.desde) || "/"; // página a la que volver después de entrar
  const avisoRuta = ubicacion.state && ubicacion.state.aviso;
```

- `usuario`, `iniciarSesion` y `aviso` vienen del Context.
- `useLocation().state` trae lo que dejó `RutaProtegida` al redirigir: `desde` (la página que se quería abrir) y `aviso` ("Inicia sesión para continuar"). Si no hay `desde`, se vuelve a `/`.

**Líneas 14–17**

```jsx
  const [datos, setDatos] = useState({ correo: "", password: "" });
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState(null);
  const [enviando, setEnviando] = useState(false);
```

Estados: `datos` (correo y contraseña escritos), `errores` por campo, `mensaje` general y `enviando`.

**Líneas 19–22**

```jsx
  // Si ya hay sesión (por ejemplo, justo después de iniciar), se sale de esta pantalla
  if (usuario) {
    return <Navigate to={desde} replace />;
  }
```

Si **ya hay sesión**, esta pantalla no tiene sentido y redirige a `desde`. Esto también hace la magia del login: al guardar la sesión, `usuario` deja de ser `null`, React redibuja `Login` y esta línea **redirige automáticamente**. (Va después de los hooks porque React exige llamar a los hooks siempre en el mismo orden.)

**Líneas 24–26**

```jsx
  function manejarCambio(evento) {
    setDatos({ ...datos, [evento.target.name]: evento.target.value });
  }
```

Actualiza solo el campo editado.

**Líneas 28–37**

```jsx
  function validar() {
    const nuevos = {};
    if (datos.correo.trim() === "") {
      nuevos.correo = "Escribe tu correo electrónico.";
    } else if (!correoValido(datos.correo.trim())) {
      nuevos.correo = "El correo no es válido. Ejemplo: nombre@correo.com";
    }
    if (datos.password === "") nuevos.password = "Escribe tu contraseña.";
    return nuevos;
  }
```

Validación previa en el navegador: correo obligatorio y con formato válido, contraseña obligatoria. (La contraseña **no** se recorta con `trim`: los espacios podrían ser parte de ella.)

**Líneas 39–41**

```jsx
  async function manejarEnvio(evento) {
    evento.preventDefault();
    setMensaje(null);
```

Se ejecuta al enviar; evita recargar la página.

**Líneas 43–48**

```jsx
    const nuevosErrores = validar();
    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) {
      setMensaje({ tipo: "danger", texto: "Revisa los campos marcados e inténtalo de nuevo." });
      return;
    }
```

Si no pasa la validación local, no se llama a la API.

**Líneas 50–56**

```jsx
    setEnviando(true);
    try {
      const respuesta = await fetch(API_URL + "/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ correo: datos.correo.trim(), password: datos.password }),
      });
```

Deshabilita el botón y hace **`POST /auth/login`** con el correo y la contraseña en JSON. Aquí se usa `fetch` normal (no `fetchAuth`) porque **todavía no hay token**.

**Líneas 58–62**

```jsx
      if (respuesta.ok) {
        const { token, usuario: datosUsuario } = await respuesta.json();
        iniciarSesion(token, datosUsuario); // al guardar la sesión, esta pantalla redirige sola
        return;
      }
```

**Éxito**: la API devuelve `{ token, usuario }`. `iniciarSesion(token, datosUsuario)` los guarda (estado + `localStorage`). El `return` termina la función: no hace falta `setEnviando(false)` porque la pantalla se redirige.

**Líneas 63–69**

```jsx
      const texto = await leerErrorApi(respuesta, "No se pudo iniciar sesión.");
      setMensaje({ tipo: "danger", texto: texto });
    } catch {
      setMensaje({ tipo: "danger", texto: MENSAJE_SERVIDOR_APAGADO });
    }
    setEnviando(false);
  }
```

**Error**: muestra el mensaje de la API ("Correo o contraseña incorrectos", o "Demasiados intentos..." si se activó el límite) o el de servidor apagado, y reactiva el botón.

**Líneas 71–73**

```jsx
  return (
    <div className="mx-auto" style={{ maxWidth: "28rem" }}>
      <h1 className="mb-3">Iniciar sesión</h1>
```

Contenedor centrado de ancho limitado (`mx-auto` + `maxWidth`) con el título.

**Líneas 75–76**

```jsx
      {!mensaje && (aviso || avisoRuta) && <AlertaMensaje tipo="warning" texto={aviso || avisoRuta} />}
      {mensaje && <AlertaMensaje tipo={mensaje.tipo} texto={mensaje.texto} />}
```

Dos avisos posibles:
- **Amarillo informativo** (`warning`): "Tu sesión expiró..." (del Context) o "Inicia sesión para continuar" (de la redirección). Solo se muestra si no hay un error del formulario.
- **Rojo** (`danger`): el error del intento actual.

**Líneas 78–103**

```jsx
      <form onSubmit={manejarEnvio} noValidate>
        <CampoFormulario
          id="correo"
          etiqueta="Correo electrónico"
          tipo="email"
          valor={datos.correo}
          onChange={manejarCambio}
          error={errores.correo}
          obligatorio
          autoComplete="email"
        />
        <CampoFormulario
          id="password"
          etiqueta="Contraseña"
          tipo="password"
          valor={datos.password}
          onChange={manejarCambio}
          error={errores.password}
          obligatorio
          autoComplete="current-password"
        />

        <button type="submit" className="btn btn-primary btn-lg w-100" disabled={enviando}>
          {enviando ? "Ingresando..." : "Iniciar sesión"}
        </button>
      </form>
```

Formulario con dos `CampoFormulario`. `tipo="password"` oculta los caracteres. **`autoComplete`** (`email` y `current-password`) permite que los **gestores de contraseñas** del navegador funcionen bien.

**Líneas 105–116**

```jsx
      <p className="mt-3">
        ¿No tienes cuenta?{" "}
        <Link to="/registro" state={ubicacion.state}>
          Crea una aquí
        </Link>
        .
      </p>
    </div>
  );
}

export default Login;
```

Enlace a "Crear cuenta". Se le pasa el mismo `state` (`desde`) para que, si el usuario crea una cuenta, también **vuelva a la página que quería abrir**.


### `web-turismo/src/pages/Registro.jsx`

Pantalla para **crear cuenta** (`/registro`). Muy parecida a `Login`; la cuenta nueva es siempre de **turista**.

**Líneas 1–6**

```jsx
import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import AlertaMensaje from "../components/AlertaMensaje.jsx";
import CampoFormulario from "../components/CampoFormulario.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { API_URL, MENSAJE_SERVIDOR_APAGADO, correoValido, leerErrorApi } from "../utilidades.js";
```

Mismos imports que `Login`.

**Líneas 8–11**

```jsx
function Registro() {
  const { usuario, iniciarSesion } = useAuth();
  const ubicacion = useLocation();
  const desde = (ubicacion.state && ubicacion.state.desde) || "/";
```

Lee `usuario` e `iniciarSesion` del Context y la página a la que volver (`desde`).

**Líneas 13–16**

```jsx
  const [datos, setDatos] = useState({ nombre: "", correo: "", password: "", confirmar: "" });
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState(null);
  const [enviando, setEnviando] = useState(false);
```

Cuatro campos: nombre, correo, contraseña y **confirmar contraseña** (esta última solo existe en el frontend, nunca se envía).

**Líneas 18–20**

```jsx
  if (usuario) {
    return <Navigate to={desde} replace />;
  }
```

Si ya hay sesión (incluyendo justo después de crear la cuenta), redirige.

**Líneas 22–24**

```jsx
  function manejarCambio(evento) {
    setDatos({ ...datos, [evento.target.name]: evento.target.value });
  }
```

Actualiza solo el campo editado.

**Líneas 26–27**

```jsx
  function validar() {
    const nuevos = {};
```

Inicia la validación local.

**Línea 29**

```jsx
    if (datos.nombre.trim().length < 2) nuevos.nombre = "Escribe tu nombre completo.";
```

Nombre de al menos 2 caracteres.

**Líneas 31–35**

```jsx
    if (datos.correo.trim() === "") {
      nuevos.correo = "Escribe tu correo electrónico.";
    } else if (!correoValido(datos.correo.trim())) {
      nuevos.correo = "El correo no es válido. Ejemplo: nombre@correo.com";
    }
```

Correo obligatorio y con formato válido.

**Líneas 37–41**

```jsx
    if (datos.password.length < 8) {
      nuevos.password = "La contraseña debe tener al menos 8 caracteres.";
    } else if (datos.password.length > 72) {
      nuevos.password = "La contraseña puede tener máximo 72 caracteres.";
    }
```

Contraseña de **8 a 72 caracteres** (el mismo rango que valida el backend).

**Líneas 43–47**

```jsx
    if (datos.confirmar === "") {
      nuevos.confirmar = "Repite la contraseña.";
    } else if (datos.confirmar !== datos.password) {
      nuevos.confirmar = "Las contraseñas no coinciden.";
    }
```

La confirmación debe estar escrita y **ser igual** a la contraseña. Así se evitan errores de tipeo.

**Líneas 49–50**

```jsx
    return nuevos;
  }
```

Devuelve los errores.

**Líneas 52–54**

```jsx
  async function manejarEnvio(evento) {
    evento.preventDefault();
    setMensaje(null);
```

Inicio del envío.

**Líneas 56–61**

```jsx
    const nuevosErrores = validar();
    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) {
      setMensaje({ tipo: "danger", texto: "Revisa los campos marcados e inténtalo de nuevo." });
      return;
    }
```

Valida antes de llamar a la API.

**Líneas 63–73**

```jsx
    setEnviando(true);
    try {
      const respuesta = await fetch(API_URL + "/auth/registro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: datos.nombre.trim(),
          correo: datos.correo.trim(),
          password: datos.password,
        }),
      });
```

**`POST /auth/registro`** con `nombre`, `correo` y `password`. **No se envía ningún rol**: el backend siempre crea cuentas de turista.

**Líneas 75–79**

```jsx
      if (respuesta.ok) {
        const { token, usuario: datosUsuario } = await respuesta.json();
        iniciarSesion(token, datosUsuario); // la cuenta nueva entra directo, sin pedir login otra vez
        return;
      }
```

Si se creó la cuenta, la API ya devuelve un token: se inicia sesión **directamente** (el usuario no tiene que volver a escribir sus datos).

**Líneas 80–86**

```jsx
      const texto = await leerErrorApi(respuesta, "No se pudo crear la cuenta.");
      setMensaje({ tipo: "danger", texto: texto });
    } catch {
      setMensaje({ tipo: "danger", texto: MENSAJE_SERVIDOR_APAGADO });
    }
    setEnviando(false);
  }
```

Errores posibles: **409** ("Ese correo ya está registrado"), **400** (datos inválidos) o **429** (demasiados intentos).

**Líneas 88–90**

```jsx
  return (
    <div className="mx-auto" style={{ maxWidth: "28rem" }}>
      <h1 className="mb-3">Crear cuenta</h1>
```

Contenedor y título.

**Línea 92**

```jsx
      {mensaje && <AlertaMensaje tipo={mensaje.tipo} texto={mensaje.texto} />}
```

Mensaje de error general, si lo hay.

**Líneas 94–138**

```jsx
      <form onSubmit={manejarEnvio} noValidate>
        <CampoFormulario
          id="nombre"
          etiqueta="Nombre completo"
          valor={datos.nombre}
          onChange={manejarCambio}
          error={errores.nombre}
          obligatorio
          autoComplete="name"
        />
        <CampoFormulario
          id="correo"
          etiqueta="Correo electrónico"
          tipo="email"
          valor={datos.correo}
          onChange={manejarCambio}
          error={errores.correo}
          obligatorio
          autoComplete="email"
        />
        <CampoFormulario
          id="password"
          etiqueta="Contraseña (mínimo 8 caracteres)"
          tipo="password"
          valor={datos.password}
          onChange={manejarCambio}
          error={errores.password}
          obligatorio
          autoComplete="new-password"
        />
        <CampoFormulario
          id="confirmar"
          etiqueta="Repite la contraseña"
          tipo="password"
          valor={datos.confirmar}
          onChange={manejarCambio}
          error={errores.confirmar}
          obligatorio
          autoComplete="new-password"
        />

        <button type="submit" className="btn btn-primary btn-lg w-100" disabled={enviando}>
          {enviando ? "Creando cuenta..." : "Crear cuenta"}
        </button>
      </form>
```

Cuatro campos. `autoComplete="new-password"` le indica al navegador que es una contraseña **nueva** (puede ofrecer generar una segura).

**Líneas 140–151**

```jsx
      <p className="mt-3">
        ¿Ya tienes cuenta?{" "}
        <Link to="/login" state={ubicacion.state}>
          Inicia sesión
        </Link>
        .
      </p>
    </div>
  );
}

export default Registro;
```

Enlace a "Inicia sesión" para quien ya tiene cuenta.


### `web-turismo/src/pages/HistorialLogin.jsx`

Página **solo para el admin** (`/historial-login`): tabla con los últimos intentos de inicio de sesión.

**Líneas 1–4**

```jsx
import { useEffect, useState } from "react";
import AlertaMensaje from "../components/AlertaMensaje.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { API_URL, MENSAJE_SERVIDOR_APAGADO, leerErrorApi } from "../utilidades.js";
```

Importa hooks, la alerta, `useAuth` y utilidades.

**Líneas 6–11**

```jsx
// Opciones del filtro (valor = lo que entiende la API en ?exito=...)
const FILTROS = [
  { valor: "", etiqueta: "Todos los intentos" },
  { valor: "true", etiqueta: "Solo exitosos" },
  { valor: "false", etiqueta: "Solo fallidos" },
];
```

Opciones del filtro: `valor` es lo que entiende la API en `?exito=...` (vacío = todos).

**Líneas 13–15**

```jsx
function formatearFecha(iso) {
  return new Date(iso).toLocaleString("es-EC", { dateStyle: "medium", timeStyle: "medium" });
}
```

Convierte la fecha ISO que llega de la base (`2026-12-06T15:00:00Z`) en texto legible **en la hora local** del usuario, con formato ecuatoriano (`es-EC`).

**Líneas 17–25**

```jsx
// Página solo para el administrador: lista de intentos de inicio de sesión (el más reciente primero)
function HistorialLogin() {
  const { fetchAuth } = useAuth();

  const [filtro, setFiltro] = useState(""); // "", "true" o "false"
  const [recarga, setRecarga] = useState(0); // al sumarle 1 se vuelve a pedir la lista
  const [registros, setRegistros] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
```

Estados: `filtro` (todos / exitosos / fallidos), `recarga` (un contador: al sumarle 1 se vuelve a pedir la lista), `registros`, `cargando` y `error`.

**Líneas 27–52**

```jsx
  useEffect(() => {
    let vigente = true; // evita mostrar la respuesta de una consulta vieja si cambiaste el filtro rápido

    async function cargar() {
      setCargando(true);
      setError("");
      try {
        const url = API_URL + "/auth/registros?limite=200" + (filtro ? "&exito=" + filtro : "");
        const respuesta = await fetchAuth(url);
        if (!vigente) return;
        if (respuesta.ok) {
          setRegistros(await respuesta.json());
        } else {
          setError(await leerErrorApi(respuesta, "No se pudo cargar el historial."));
        }
      } catch {
        if (vigente) setError(MENSAJE_SERVIDOR_APAGADO);
      }
      if (vigente) setCargando(false);
    }

    cargar();
    return () => {
      vigente = false;
    };
  }, [filtro, recarga, fetchAuth]);
```

Efecto que pide `GET /auth/registros` con `fetchAuth` (lleva el token de admin). Se **vuelve a ejecutar** cuando cambia el filtro o se presiona "Actualizar" (la lista `[filtro, recarga, fetchAuth]`).
- La variable **`vigente`** evita un fallo sutil: si el usuario cambia el filtro dos veces rápido, la respuesta **vieja** podría llegar después y pisar a la nueva. La función de limpieza (`return () => { vigente = false }`) descarta las respuestas viejas.
- Pide máximo 200 registros y agrega `&exito=true|false` solo si hay filtro.

**Líneas 54–85**

```jsx
  return (
    <>
      <h1 className="mb-3">Historial de inicios de sesión</h1>
      <p>Aquí ves quién entró al sistema y los intentos que fallaron. Se muestran los 200 más recientes.</p>

      <div className="d-flex flex-wrap align-items-end gap-3 mb-3">
        <div>
          <label htmlFor="filtro" className="form-label">
            Mostrar
          </label>
          <select
            id="filtro"
            className="form-select"
            value={filtro}
            onChange={(evento) => setFiltro(evento.target.value)}
          >
            {FILTROS.map((opcion) => (
              <option key={opcion.valor} value={opcion.valor}>
                {opcion.etiqueta}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          className="btn btn-outline-primary"
          onClick={() => setRecarga(recarga + 1)}
          disabled={cargando}
        >
          Actualizar
        </button>
      </div>
```

Título, explicación y la fila de controles: el `<select>` del filtro (con su `<label>`) y el botón **"Actualizar"** (se deshabilita mientras carga).

**Líneas 87–91**

```jsx
      {error && <AlertaMensaje tipo="danger" texto={error} />}

      {cargando && <p role="status">Cargando...</p>}

      {!cargando && !error && registros.length === 0 && <p role="status">Todavía no hay registros.</p>}
```

Muestra el error (por ejemplo, "¿Ejecutaste database_registro_login.sql?"), el indicador de carga o "Todavía no hay registros".

**Líneas 93–127**

```jsx
      {!cargando && !error && registros.length > 0 && (
        <>
          <p role="status">
            {registros.length === 1 ? "1 registro" : registros.length + " registros"}
          </p>
          <div className="table-responsive">
            <table className="table table-striped table-hover align-middle">
              <caption>Intentos de inicio de sesión, del más reciente al más antiguo</caption>
              <thead>
                <tr>
                  <th scope="col">Fecha y hora</th>
                  <th scope="col">Correo</th>
                  <th scope="col">Resultado</th>
                  <th scope="col">Detalle</th>
                </tr>
              </thead>
              <tbody>
                {registros.map((registro) => (
                  <tr key={registro.id}>
                    <td>{formatearFecha(registro.creado_en)}</td>
                    <td>{registro.correo}</td>
                    <td>
                      {/* El texto dice el resultado; el color solo lo refuerza */}
                      <span className={"badge " + (registro.exito ? "text-bg-success" : "text-bg-danger")}>
                        {registro.exito ? "Exitoso" : "Fallido"}
                      </span>
                    </td>
                    <td>{registro.motivo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
```

Con datos: un contador y la **tabla**.
- `table-responsive`: en celular se puede desplazar horizontalmente.
- `<caption>` y `<th scope="col">`: describen la tabla y sus columnas a los lectores de pantalla.
- Por cada registro (`registros.map`) se dibuja una fila: fecha, correo, **resultado** (insignia verde "Exitoso" o roja "Fallido" — con **texto**, no solo color) y el detalle.

**Líneas 128–132**

```jsx
    </>
  );
}

export default HistorialLogin;
```

Cierra y exporta.


### `web-turismo/src/pages/NoEncontrada.jsx`

Se muestra cuando la URL **no coincide con ninguna ruta** (`path="*"`).

**Líneas 1–16**

```jsx
import { Link } from "react-router-dom";

// Se muestra cuando la URL no coincide con ninguna ruta (path="*")
function NoEncontrada() {
  return (
    <section>
      <h1 className="mb-3">Página no encontrada</h1>
      <p>La dirección que buscas no existe o fue movida.</p>
      <Link to="/" className="btn btn-primary">
        Volver al inicio
      </Link>
    </section>
  );
}

export default NoEncontrada;
```

Mensaje "Página no encontrada" y un botón para volver al inicio.


---

## 7. Flujos completos paso a paso

### 7.1 Iniciar sesión

```text
 NAVEGADOR (Login.jsx)                         API (routes/auth.js)                    SUPABASE
        │                                              │                                  │
 1. escribe correo + contraseña                        │                                  │
 2. validar() en el navegador                          │                                  │
 3. POST /auth/login {correo, password} ─────────────▶ │                                  │
        │                          4. limitador: ¿menos de 20 intentos?                   │
        │                          5. normaliza el correo (minúsculas) ─────────────────▶ │ busca en "usuarios"
        │                          6. bcrypt.compare(contraseña, hash)  ◀──────────────── │ devuelve la fila
        │                          7a. ❌ falla → guarda intento fallido en registro_login │
        │ ◀───────────────────────── 401 "Correo o contraseña incorrectos"                │
        │                          7b. ✅ ok → guarda intento exitoso, crearToken()       │
        │ ◀───────────────────────── 200 { token, usuario }                               │
 8. iniciarSesion(): guarda en localStorage + estado                                      
 9. Login detecta "ya hay usuario" → redirige a la página que se quería abrir
```

### 7.2 Reservar un tour

```text
 Usuario sin sesión pulsa "Reservar" ──▶ /reserva/3 ──▶ RutaProtegida: no hay usuario
                                                  └──▶ redirige a /login (state: desde=/reserva/3)
 ... inicia sesión (flujo 7.1) ... ──▶ vuelve a /reserva/3

 Reserva.jsx                                   API                                   SUPABASE
     │ GET /tours/3 ───────────────────────────▶ (público) ─────────────────────────▶ tours
     │ ◀──────────────────────── precio y cupos
     │ el usuario llena fecha y personas; validar() en el navegador
     │ POST /reservas  + "Authorization: Bearer <token>" ─▶ requiereAuth: verifica firma y vencimiento
     │                                                      valida datos, fecha, cupos
     │                                                      total = precio × personas (en el servidor)
     │                                                      INSERT reservas (usuario_id = el del token) ─▶
     │                                                      UPDATE tours SET cupos = cupos - personas ───▶
     │ ◀──────────────────────── 201 { mensaje, total, reserva }
     │ muestra "¡Reserva confirmada!" y actualiza los cupos en pantalla
```

### 7.3 Registrar un tour (solo admin)

```text
 Turista escribe /nuevo ──▶ RutaProtegida rol="admin" ──▶ "Acceso restringido"   (frontend)
 Admin en /nuevo ──▶ POST /tours + Bearer token ──▶ requiereAuth ──▶ requiereRol('admin') ──▶ valida ──▶ INSERT ──▶ 201
 Turista que hace el POST a mano (Postman) ──────────────────────────▶ requiereRol ──▶ 403   (backend)
```

### 7.4 Expiración del token

```text
 t = 0        inicia sesión → token con exp = t + 1 hora
 t = 59:59    todo funciona
 t = 60:00    setTimeout del AuthContext → cerrarSesion("Tu sesión expiró...")
              └─▶ usuario = null ─▶ RutaProtegida redirige a /login con el aviso amarillo

 Si el computador estuvo suspendido: al volver a la pestaña (focus) se revisa el vencimiento.
 Si el token vence justo antes de un pedido: la API responde 401 TOKEN_EXPIRADO ─▶ fetchAuth cierra la sesión.
```

### 7.5 Historial de accesos

```text
 Cada POST /auth/login (con correo y contraseña escritos) ─▶ registrarAcceso() ─▶ INSERT registro_login
 Admin abre /historial-login ─▶ GET /auth/registros?limite=200[&exito=false] + token ─▶ requiereAuth ─▶ requiereRol('admin')
                              ─▶ SELECT ... ORDER BY creado_en DESC LIMIT n ─▶ tabla en pantalla
```

---

## 8. Seguridad: amenazas y defensas

| Amenaza | Defensa en el proyecto | Dónde |
| :--- | :--- | :--- |
| Robo de contraseñas de la base de datos | Solo se guarda el **hash bcrypt**; la tabla tiene **RLS activado** y solo el backend la lee | `routes/auth.js`, `database_auth.sql` |
| Adivinar contraseñas probando muchas | **Límite de 20 intentos / 15 min por IP** + bcrypt lento a propósito | `routes/auth.js` (`limitador`, `COSTO_BCRYPT`) |
| Descubrir qué correos existen | Mismo mensaje y mismo tiempo de respuesta (`HASH_FALSO`) | `routes/auth.js` (login) |
| Falsificar un token | Firma con `JWT_SECRET` de ≥ 32 caracteres; solo se acepta `HS256` | `config.js`, `middleware/auth.js` |
| Usar un token viejo | El token **vence** (1 h) y el frontend cierra la sesión | `AuthContext.jsx`, `JWT_EXPIRES_IN` |
| Un turista hace cosas de admin | `requiereRol('admin')` en el backend + `RutaProtegida` en el frontend | `middleware/auth.js`, `App.jsx` |
| Crearse una cuenta admin desde la web | El rol **nunca** se lee del formulario; los admin solo con el script | `routes/auth.js`, `scripts/crear-admin.js` |
| Reservar "a nombre de otro" / manipular el total | `usuario_id` sale del **token** y el `total` lo calcula el **servidor** | `index.js` |
| Datos inválidos o maliciosos | Validación en el **frontend** (comodidad) **y** en el **backend** (la que manda) | páginas + `index.js` |
| Filtrar secretos | `.env` ignorado por Git; la clave de servicio solo en el backend | `.gitignore`, `supabaseAdmin.js` |
| El historial rompe el login | `registrarAcceso` no bloquea ni lanza errores hacia el usuario | `routes/auth.js` |

---

## 9. Preguntas frecuentes para la exposición

**¿Qué es un JWT y por qué lo usan?**
Es un texto firmado con tres partes (`cabecera.contenido.firma`). Contiene el id, nombre, rol y fecha de vencimiento del usuario. El servidor lo firma con una clave secreta: si alguien cambia algo, la firma no coincide. Se usa para no tener que enviar la contraseña en cada pedido: después del login, basta con mostrar el token.

**¿Por qué el token es "temporal"?**
Porque tiene una fecha de vencimiento (`exp`, 1 hora). Si alguien lo robara, solo le serviría un rato. Al vencer hay que iniciar sesión otra vez.

**¿Dónde se guarda el token en el navegador?**
En `localStorage` (clave `turismo_sesion`). Es práctico para un proyecto académico. Su desventaja es que un ataque XSS podría leerlo; en producción se prefiere una cookie `httpOnly`.

**¿Por qué usan bcrypt y no "encriptar" la contraseña?**
Encriptar es reversible (con la clave se recupera el texto); un hash **no**. Con bcrypt ni siquiera nosotros podemos saber la contraseña. Para comprobarla se cifra lo que escribe el usuario y se compara. Además bcrypt es lento a propósito y usa una "sal" aleatoria.

**¿Cuál es la diferencia entre 401 y 403?**
**401**: "no sabemos quién eres" (sin token, token vencido o inválido). **403**: "sabemos quién eres, pero no tienes permiso" (un turista intentando crear un tour).

**¿Por qué validan en el frontend y en el backend?**
El frontend da respuesta rápida al usuario. Pero el frontend **se puede saltar** (con Postman o editando la página), así que la validación que realmente protege está en el backend.

**¿Por qué dos clientes de Supabase?**
`supabase.js` usa la clave pública (para tours y reservas). `supabaseAdmin.js` usa la clave de servicio y solo toca `usuarios` y `registro_login`, que tienen RLS sin políticas. Así, aunque alguien tenga la clave pública, no puede leer los hashes.

**¿Qué es un middleware?**
Una función que se ejecuta antes de la ruta y decide si la petición continúa (`next()`) o se detiene con un error. `requiereAuth` y `requiereRol` son middlewares.

**¿Cómo funciona `RutaProtegida`?**
Lee la sesión del Context. Sin sesión redirige a `/login` guardando la página que se quería abrir; con sesión pero sin el rol pedido muestra "Acceso restringido"; si todo está bien, muestra la página.

**¿Qué es Context y por qué lo usan?**
Es una forma de compartir datos con toda la app sin pasarlos de componente en componente. Aquí comparte la sesión (usuario, token, funciones de iniciar/cerrar sesión).

**¿Qué hace `useEffect` con `[]` y con `[id]`?**
`[]`: se ejecuta una sola vez, al abrir la página. `[id]`: se vuelve a ejecutar cada vez que cambia `id`.

**¿Qué es un componente controlado?**
Un campo cuyo valor lo maneja React: `value={datos.nombre}` y `onChange` que actualiza el estado. React es la "fuente de verdad" y siempre sabe qué hay escrito.

**¿Por qué es una SPA?**
Porque hay un solo HTML y React cambia la pantalla según la URL (React Router) sin recargar la página. Los datos se piden a la API con `fetch`.

**¿Cómo se crea el administrador?**
Solo con `node scripts/crear-admin.js` (pide nombre, correo y contraseña). Si el correo ya existe, le cambia la contraseña y lo deja como admin. No hay forma de crear admins desde la web.

**¿Cómo se cierra la sesión automáticamente?**
`AuthContext` lee el `exp` del token y programa un `setTimeout` para ese momento. También revisa al volver a la pestaña y, si la API responde 401, `fetchAuth` cierra la sesión.

**¿Qué guarda el historial de accesos?**
Fecha, correo escrito, si entró o falló, el motivo, la IP y el navegador. Nunca la contraseña. Solo el admin lo ve.

**¿Qué mejorarían para producción?**
Activar RLS en `tours` y `reservas`; arreglar la condición de carrera de los cupos (dos reservas a la vez); recuperar contraseña y verificar correo; renovar tokens (refresh token) o usar cookies `httpOnly`; restringir CORS; agregar pruebas automáticas; desplegar en un servidor con HTTPS.

---

## 10. Cómo ejecutar el proyecto

1. **Base de datos** (Supabase → SQL Editor), en este orden: `database.sql` → `database_auth.sql` → `database_registro_login.sql`.
2. **Backend** (`api-turismo`): copiar `.env.example` a `.env` y completar `SUPABASE_URL`, `SUPABASE_KEY`, `SUPABASE_SERVICE_KEY`, `JWT_SECRET` (≥ 32 caracteres) y `JWT_EXPIRES_IN`. Luego:
   ```powershell
   cd api-turismo
   npm install
   node scripts/crear-admin.js     # crea el administrador (solo la primera vez)
   npm start                       # http://localhost:3000
   ```
3. **Frontend** (`web-turismo`), en otra terminal:
   ```powershell
   cd web-turismo
   npm install
   npm run dev                     # http://localhost:5173
   ```
4. **Probar**: crear cuenta de turista → reservar → cerrar sesión → entrar como admin → registrar un tour → abrir "Historial de accesos".

---

## 11. Limitaciones conocidas (para ser honestos en la exposición)

- `tours` y `reservas` siguen con **RLS desactivado**: quien tenga la clave pública podría escribir directo en la base sin pasar por la API.
- Si dos personas reservan a la vez, los **cupos** pueden calcularse mal (no hay transacción).
- No hay **recuperación de contraseña**, **verificación de correo** ni **renovación del token**.
- El token está en `localStorage` (vulnerable a XSS); en producción convendría una cookie `httpOnly`.
- CORS está abierto a cualquier origen.
- No hay pruebas automáticas dentro del proyecto ni TypeScript.
