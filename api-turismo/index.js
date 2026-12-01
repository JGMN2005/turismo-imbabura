const express = require('express');
const cors = require('cors');
require('dotenv').config();
const supabase = require('./supabase');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares básicos
app.use(cors());
app.use(express.json());

// Función auxiliar: obtiene la fecha local de hoy en formato AAAA-MM-DD
function obtenerFechaHoy() {
  const ahora = new Date();
  const anio = ahora.getFullYear();
  const mes = String(ahora.getMonth() + 1).padStart(2, '0');
  const dia = String(ahora.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

// ==========================================
// 1. GET /tours - Listar o buscar tours
// ==========================================
app.get('/tours', async (req, res) => {
  try {
    const { buscar } = req.query;

    let consulta = supabase.from('tours').select('*');

    // Si viene el parámetro "buscar", filtramos por nombre o cantón (insensible a mayúsculas)
    if (buscar) {
      consulta = consulta.or(`nombre.ilike.%${buscar}%,canton.ilike.%${buscar}%`);
    }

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

// ==========================================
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

// ==========================================
// 3. POST /tours - Crear un nuevo tour
// ==========================================
app.post('/tours', async (req, res) => {
  try {
    const { nombre, canton, tipo, precio, cupos, descripcion, imagen_url, imagen_alt } = req.body;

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
  } catch (err) {
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// ==========================================
// 4. POST /reservas - Crear una reserva
// ==========================================
app.post('/reservas', async (req, res) => {
  try {
    const { tour_id, nombre, correo, fecha, personas } = req.body;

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

    // Validar que la fecha no sea anterior a la fecha actual (formato YYYY-MM-DD)
    const hoy = obtenerFechaHoy();
    if (fecha < hoy) {
      return res.status(400).json({ error: 'La fecha de la reserva no puede ser anterior a la fecha actual' });
    }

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

    // 4. Calcular el total a pagar
    const total = Number(tour.precio) * cantidadPersonas;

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
          total
        }
      ])
      .select()
      .single();

    if (reservaError) {
      return res.status(500).json({ error: reservaError.message });
    }

    // 6. Actualizar la tabla "tours" descontando los cupos reservados
    const nuevosCupos = tour.cupos - cantidadPersonas;
    const { error: updateError } = await supabase
      .from('tours')
      .update({ cupos: nuevosCupos })
      .eq('id', tour_id);

    if (updateError) {
      return res.status(500).json({ error: updateError.message });
    }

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

// Iniciar el servidor
app.listen(PORT, () => {
  console.log(`Servidor de API Turismo corriendo en http://localhost:${PORT}`);
});
