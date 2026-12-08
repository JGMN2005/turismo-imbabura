const express = require('express');
const cors = require('cors');
require('dotenv').config();
const supabase = require('./supabase');
const rutasAuth = require('./routes/auth');
const { requiereAuth, requiereRol } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares básicos
app.use(cors());
app.use(express.json());

// Rutas de autenticación: /auth/registro, /auth/login y /auth/me
app.use('/auth', rutasAuth);

// Función auxiliar: obtiene la fecha local de hoy en formato AAAA-MM-DD
function obtenerFechaHoy() {
  const ahora = new Date();
  const anio = ahora.getFullYear();
  const mes = String(ahora.getMonth() + 1).padStart(2, '0');
  const dia = String(ahora.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

const MENSAJE_DIA_OCUPADO = 'Ese día ya está reservado para este tour. Elige otra fecha.';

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
// GET /tours/:id/fechas-ocupadas - Días (desde hoy) en que el tour ya está reservado
// ==========================================
app.get('/tours/:id/fechas-ocupadas', async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^\d+$/.test(id)) {
      return res.status(404).json({ error: 'Tour no encontrado' });
    }

    const { data, error } = await supabase
      .from('reservas')
      .select('fecha')
      .eq('tour_id', id)
      .gte('fecha', obtenerFechaHoy())
      .order('fecha', { ascending: true });

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    // Solo se devuelven las fechas (AAAA-MM-DD), nunca datos de quién reservó
    return res.status(200).json(data.map((fila) => fila.fecha));
  } catch (err) {
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// ==========================================
// 3. POST /tours - Crear un nuevo tour (solo administradores)
// ==========================================
app.post('/tours', requiereAuth, requiereRol('admin'), async (req, res) => {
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
// 4. POST /reservas - Crear una reserva (requiere haber iniciado sesión)
// ==========================================
app.post('/reservas', requiereAuth, async (req, res) => {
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
      !/^\d{4}-\d{2}-\d{2}$/.test(String(fecha)) ||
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

    // 2.1 Verificar que el día no esté ocupado: un tour solo admite un grupo por día
    const { data: reservasDelDia, error: diaError } = await supabase
      .from('reservas')
      .select('id')
      .eq('tour_id', tour.id)
      .eq('fecha', fecha)
      .limit(1);

    if (diaError) {
      return res.status(500).json({ error: diaError.message });
    }
    if (reservasDelDia.length > 0) {
      return res.status(409).json({ error: MENSAJE_DIA_OCUPADO, codigo: 'DIA_OCUPADO' });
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
          total,
          usuario_id: req.usuario.id // la reserva queda ligada a la cuenta que la hizo
        }
      ])
      .select()
      .single();

    if (reservaError) {
      // 23505 = el índice único (tour_id, fecha) detectó que otra persona acaba de reservar ese día
      if (reservaError.code === '23505') {
        return res.status(409).json({ error: MENSAJE_DIA_OCUPADO, codigo: 'DIA_OCUPADO' });
      }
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

// ==========================================
// 5. GET /reservas - Registro de tours reservados (solo administradores)
// ==========================================
app.get('/reservas', requiereAuth, requiereRol('admin'), async (req, res) => {
  try {
    // Las 500 más recientes; cada reserva trae el nombre y el cantón de su tour
    const { data, error } = await supabase
      .from('reservas')
      .select('id, tour_id, usuario_id, nombre, correo, fecha, personas, total, created_at, tours(nombre, canton)')
      .order('created_at', { ascending: false })
      .limit(500);

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// ==========================================
// 6. GET /stock - Stock de cupos por tour (solo administradores)
// ==========================================
app.get('/stock', requiereAuth, requiereRol('admin'), async (req, res) => {
  try {
    const { data: tours, error: toursError } = await supabase
      .from('tours')
      .select('id, nombre, canton, cupos')
      .order('id', { ascending: true });

    if (toursError) {
      return res.status(500).json({ error: toursError.message });
    }

    const { data: reservas, error: reservasError } = await supabase
      .from('reservas')
      .select('tour_id, personas');

    if (reservasError) {
      return res.status(500).json({ error: reservasError.message });
    }

    // Por cada tour: cupos que quedan, personas ya reservadas y cuántas reservas tiene
    const stock = tours.map((tour) => {
      const deEsteTour = reservas.filter((r) => r.tour_id === tour.id);
      return {
        tour_id: tour.id,
        nombre: tour.nombre,
        canton: tour.canton,
        cupos_disponibles: tour.cupos,
        personas_reservadas: deEsteTour.reduce((suma, r) => suma + Number(r.personas), 0),
        total_reservas: deEsteTour.length
      };
    });

    return res.status(200).json(stock);
  } catch (err) {
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// ==========================================
// 7. PATCH /tours/:id/cupos - Aumentar los cupos de un tour (solo administradores)
//    Body: { "cantidad": 5 } suma 5 cupos a los que ya tiene el tour.
// ==========================================
const MAX_AUMENTO_CUPOS = 1000; // lo máximo que se puede sumar en una sola operación
const MAX_CUPOS_TOUR = 10000; // lo máximo que puede tener un tour en total

app.patch('/tours/:id/cupos', requiereAuth, requiereRol('admin'), async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(404).json({ error: 'Tour no encontrado' });
    }

    // La cantidad debe ser un número entero entre 1 y MAX_AUMENTO_CUPOS
    const { cantidad } = req.body || {};
    const aumento = Number(cantidad);
    if (
      cantidad === undefined ||
      cantidad === null ||
      cantidad === '' ||
      !Number.isInteger(aumento) ||
      aumento < 1 ||
      aumento > MAX_AUMENTO_CUPOS
    ) {
      return res
        .status(400)
        .json({ error: `La cantidad debe ser un número entero entre 1 y ${MAX_AUMENTO_CUPOS}.` });
    }

    // Se intenta hasta 3 veces: si alguien reserva justo mientras se guarda, los cupos cambian
    // y la actualización no se aplica (así nunca se pisa una reserva con un valor viejo).
    for (let intento = 0; intento < 3; intento++) {
      const { data: tour, error: tourError } = await supabase
        .from('tours')
        .select('id, nombre, cupos')
        .eq('id', id)
        .maybeSingle();

      if (tourError) {
        return res.status(500).json({ error: tourError.message });
      }
      if (!tour) {
        return res.status(404).json({ error: 'Tour no encontrado' });
      }

      const nuevosCupos = Number(tour.cupos) + aumento;
      if (nuevosCupos > MAX_CUPOS_TOUR) {
        return res
          .status(400)
          .json({ error: `Un tour no puede tener más de ${MAX_CUPOS_TOUR} cupos en total.` });
      }

      // Solo actualiza si los cupos siguen valiendo lo mismo que acabamos de leer
      const { data: actualizados, error: updateError } = await supabase
        .from('tours')
        .update({ cupos: nuevosCupos })
        .eq('id', id)
        .eq('cupos', tour.cupos)
        .select('id, nombre, cupos');

      if (updateError) {
        return res.status(500).json({ error: updateError.message });
      }

      if (actualizados && actualizados.length === 1) {
        return res.status(200).json({
          mensaje: 'Cupos aumentados correctamente',
          tour_id: actualizados[0].id,
          nombre: actualizados[0].nombre,
          cupos_agregados: aumento,
          cupos_disponibles: actualizados[0].cupos
        });
      }
      // Si no se actualizó nada, los cupos cambiaron: se vuelve a leer y se reintenta
    }

    return res
      .status(409)
      .json({ error: 'Los cupos cambiaron mientras se guardaba. Inténtalo de nuevo.' });
  } catch (err) {
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Iniciar el servidor
app.listen(PORT, () => {
  console.log(`Servidor de API Turismo corriendo en http://localhost:${PORT}`);
});
