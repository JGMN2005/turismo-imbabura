-- ==========================================================
-- SCRIPT SQL PARA SUPABASE - PROYECTO API TURISMO IMBABURA
-- ==========================================================

-- 1. Crear tabla de tours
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

-- 2. Crear tabla de reservas (Relación 1 a muchos con tours)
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

-- 3. Insertar 8 tours reales de la provincia de Imbabura (en 4 cantones)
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
(
    'Ruta Cultural Plaza de Ponchos y Cascada de Peguche',
    'Otavalo',
    'cascada',
    20.00,
    20,
    'Visita al mercado artesanal indígena más grande de Sudamérica en la Plaza de los Ponchos y caminata ecológica por el Bosque Protector Cascada de Peguche.',
    'https://images.unsplash.com/photo-1587595431973-160d0d94add1?auto=format&fit=crop&w=800&q=80',
    'Textiles artesanales coloridos exhibidos en el mercado tradicional de la Plaza de los Ponchos en Otavalo'
),
(
    'Aventura en Yahuarcocha y Mirador San Miguel Arcángel',
    'Ibarra',
    'lago',
    18.00,
    12,
    'Paseo por el anillo vial de la Laguna de Yahuarcocha, degustación de tilapias tradicionales y visita panorámica a la Ciudad Blanca desde el mirador.',
    'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80',
    'Vista de la Laguna de Yahuarcocha rodeada de montañas desde el mirador de Ibarra'
),
(
    'Ruta Textil en Atuntaqui y Gastronomía de Chaltura',
    'Antonio Ante',
    'mercado',
    22.00,
    18,
    'Tour de compras por las fábricas textiles de Atuntaqui, visita al Museo Fábrica Imbabura y almuerzo tradicional de cuyes y fritadas en Chaltura.',
    'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
    'Plato típico imbabureño con fritada, mote, tostado y maduro servido en mesa rústica'
),
(
    'Trekking a las Lagunas de Mojanda y Fuya Fuya',
    'Otavalo',
    'montana',
    35.00,
    10,
    'Caminata de alta montaña por el páramo andino rodeando las tres lagunas de Mojanda (Caricocha, Huarmicocha y Yanacocha) con ascenso opcional al Fuya Fuya.',
    'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80',
    'Laguna de Caricocha en Mojanda rodeada de pajonales de páramo y el cerro Fuya Fuya al fondo'
),
(
    'Ruta del Cuero y Valle Subtropical de Intag',
    'Cotacachi',
    'mercado',
    30.00,
    14,
    'Recorrido por las tiendas de talabartería fina en la calle 10 de Agosto de Cotacachi seguido de una visita a fincas cafetaleras y aguas termales en Nangulví.',
    'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=800&q=80',
    'Artesanías y chaquetas de cuero exhibidas en una tienda tradicional del centro de Cotacachi'
),
(
    'Centro Histórico de Ibarra y Helados de Paila en Caranqui',
    'Ibarra',
    'mercado',
    15.00,
    25,
    'Caminata por el Parque Pedro Moncayo y el Cuartel, finalizando en Caranqui para conocer la preparación artesanal de los tradicionales helados de paila y pan de leche.',
    'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=800&q=80',
    'Preparación artesanal de helado de paila de mora en una paila de bronce sobre hielo y paja'
),
(
    'Parque del Agua y Avistamiento de Aves en el Lago San Pablo',
    'Otavalo',
    'lago',
    16.00,
    16,
    'Recorrido familiar a orillas del Lago San Pablo (Imbakucha) con vista directa al volcán Imbabura, avistamiento de garzas y talleres de tejidos en totora.',
    'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=800&q=80',
    'Lago San Pablo al amanecer con embarcaciones de totora y el volcán Imbabura en el horizonte'
);

-- 4. Desactivar Row Level Security (RLS)
-- NOTA: Se desactiva RLS únicamente para facilitar las pruebas académicas desde el backend sin configurar políticas complejas.
ALTER TABLE tours DISABLE ROW LEVEL SECURITY;
ALTER TABLE reservas DISABLE ROW LEVEL SECURITY;
