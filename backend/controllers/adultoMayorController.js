const { executeQuery, sql } = require('../db/connection');

const adultoMayorController = {
    // Traer la lista completa de residentes
    getAll: async (req, res) => {
        try {
            console.log('🔍 Obteniendo todos los adultos mayores...');
            
            // Mae, mejor usar la tabla directa porque las vistas a veces fallan
            const query = `
                SELECT 
                    am.codigo,
                    am.cedula_dni,
                    am.nombre,
                    am.apellido,
                    am.fecha_de_nacimiento,
                    am.sexo,
                    am.nacionalidad,
                    am.habitacion_asignada,
                    am.contacto_emergencia,
                    am.cama_asignada,
                    i.fecha_ingreso
                FROM adulto_mayor am
                LEFT JOIN ingreso i ON am.ingreso_id = i.id
                ORDER BY am.nombre, am.apellido
            `;
            
            const result = await executeQuery(query);
            console.log(`✅ Adultos mayores obtenidos: ${result.recordset.length} registros`);

            // Armar el nombre completo para que sea más fácil mostrarlo
            const dataWithFullName = result.recordset.map(adulto => ({
                ...adulto,
                nombre_completo: `${adulto.nombre} ${adulto.apellido}`
            }));

            res.json({
                success: true,
                message: 'Adultos mayores obtenidos exitosamente',
                data: dataWithFullName
            });
        } catch (error) {
            console.error('❌ Error obteniendo adultos mayores:', error);
            res.status(500).json({
                success: false,
                message: 'Error obteniendo adultos mayores',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    },

    // Buscar un residente específico por su código
    getByCode: async (req, res) => {
        try {
            const { codigo } = req.params;
            console.log(`🔍 Buscando adulto mayor con código: ${codigo}`);
            
            const query = `
                SELECT 
                    am.codigo,
                    am.cedula_dni,
                    am.nombre,
                    am.apellido,
                    am.fecha_de_nacimiento,
                    am.sexo,
                    am.nacionalidad,
                    am.habitacion_asignada,
                    am.contacto_emergencia,
                    am.cama_asignada,
                    i.fecha_ingreso
                FROM adulto_mayor am
                LEFT JOIN ingreso i ON am.ingreso_id = i.id
                WHERE am.codigo = @codigo
            `;
            
            const result = await executeQuery(query, { codigo });

            if (result.recordset.length === 0) {
                console.log(`❌ Adulto mayor no encontrado con código: ${codigo}`);
                return res.status(404).json({
                    success: false,
                    message: 'Adulto mayor no encontrado'
                });
            }

            const adulto = result.recordset[0];
            const adultoWithFullName = {
                ...adulto,
                nombre_completo: `${adulto.nombre} ${adulto.apellido}`
            };

            console.log(`✅ Adulto mayor encontrado: ${adulto.nombre} ${adulto.apellido}`);
            res.json({
                success: true,
                message: 'Adulto mayor encontrado',
                data: adultoWithFullName
            });
        } catch (error) {
            console.error('❌ Error obteniendo adulto mayor:', error);
            res.status(500).json({
                success: false,
                message: 'Error obteniendo adulto mayor',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    },

    // Registrar un nuevo residente en el sistema
    create: async (req, res) => {
        try {
            console.log('🔍 Creando nuevo adulto mayor...');
            console.log('📝 Datos recibidos:', req.body);
            
            const {
                codigo,
                cedula_dni,
                nombre,
                apellido,
                fecha_de_nacimiento,
                sexo,
                nacionalidad,
                habitacion_asignada,
                contacto_emergencia,
                cama_asignada
            } = req.body;

            // Revisar que no falten datos importantes
            if (!codigo || !cedula_dni || !nombre || !apellido || !fecha_de_nacimiento || !sexo) {
                console.log('❌ Validación fallida: campos obligatorios faltantes');
                return res.status(400).json({
                    success: false,
                    message: 'Todos los campos obligatorios deben ser proporcionados',
                    required: ['codigo', 'cedula_dni', 'nombre', 'apellido', 'fecha_de_nacimiento', 'sexo']
                });
            }

            // Ver si ya tenemos este residente registrado
            console.log('🔍 Verificando si existe adulto mayor con código o cédula...');
            const checkQuery = 'SELECT codigo, cedula_dni FROM adulto_mayor WHERE codigo = @codigo OR cedula_dni = @cedula_dni';
            const checkResult = await executeQuery(checkQuery, { codigo, cedula_dni });

            if (checkResult.recordset.length > 0) {
                console.log('❌ Adulto mayor ya existe');
                
                const existing = checkResult.recordset[0];
                let conflictMessage = 'Ya existe un adulto mayor con ';
                if (existing.codigo === codigo) {
                    conflictMessage += `el código "${codigo}"`;
                }
                if (existing.cedula_dni === cedula_dni) {
                    if (existing.codigo === codigo) {
                        conflictMessage += ` y la cédula "${cedula_dni}"`;
                    } else {
                        conflictMessage += `la cédula "${cedula_dni}"`;
                    }
                }
                
                return res.status(409).json({
                    success: false,
                    message: conflictMessage
                });
            }

            // Crear el registro de cuando llegó al centro
            console.log('📅 Creando registro de ingreso...');
            const ingresoQuery = 'INSERT INTO ingreso (fecha_ingreso) OUTPUT INSERTED.id VALUES (GETDATE())';
            const ingresoResult = await executeQuery(ingresoQuery);
            const ingreso_id = ingresoResult.recordset[0].id;
            console.log(`✅ Ingreso creado con ID: ${ingreso_id}`);

            // Guardar los datos del nuevo residente
            console.log('👤 Insertando adulto mayor...');
            const insertQuery = `
                INSERT INTO adulto_mayor (
                    codigo, cedula_dni, nombre, apellido, fecha_de_nacimiento,
                    sexo, nacionalidad, habitacion_asignada,
                    contacto_emergencia, cama_asignada, ingreso_id
                ) VALUES (
                    @codigo, @cedula_dni, @nombre, @apellido, @fecha_de_nacimiento,
                    @sexo, @nacionalidad, @habitacion_asignada,
                    @contacto_emergencia, @cama_asignada, @ingreso_id
                )
            `;

            await executeQuery(insertQuery, {
                codigo,
                cedula_dni,
                nombre,
                apellido,
                fecha_de_nacimiento,
                sexo,
                nacionalidad,
                habitacion_asignada,
                contacto_emergencia,
                cama_asignada,
                ingreso_id
            });

            console.log(`✅ Adulto mayor creado exitosamente: ${codigo}`);
            res.status(201).json({
                success: true,
                message: 'Adulto mayor registrado exitosamente',
                data: { codigo, ingreso_id }
            });

        } catch (error) {
            console.error('❌ Error creando adulto mayor:', error);
            
            // Atrapar errores de cédula o código duplicado
            if (error.number === 2627 || error.number === 2601) {
                // Ya existe alguien con esos datos
                return res.status(409).json({
                    success: false,
                    message: 'Ya existe un adulto mayor con ese código o cédula'
                });
            }
            
            res.status(500).json({
                success: false,
                message: 'Error registrando adulto mayor',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    },

    // Modificar información de un residente
    update: async (req, res) => {
        try {
            const { codigo } = req.params;
            const {
                cedula_dni,
                nombre,
                apellido,
                fecha_de_nacimiento,
                sexo,
                nacionalidad,
                habitacion_asignada,
                contacto_emergencia,
                cama_asignada
            } = req.body;

            // Primero ver si el residente existe
            const checkQuery = 'SELECT codigo FROM adulto_mayor WHERE codigo = @codigo';
            const checkResult = await executeQuery(checkQuery, { codigo });

            if (checkResult.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Adulto mayor no encontrado'
                });
            }

            const updateQuery = `
                UPDATE adulto_mayor SET
                    cedula_dni = @cedula_dni,
                    nombre = @nombre,
                    apellido = @apellido,
                    fecha_de_nacimiento = @fecha_de_nacimiento,
                    sexo = @sexo,
                    nacionalidad = @nacionalidad,
                    habitacion_asignada = @habitacion_asignada,
                    contacto_emergencia = @contacto_emergencia,
                    cama_asignada = @cama_asignada
                WHERE codigo = @codigo
            `;

            await executeQuery(updateQuery, {
                codigo,
                cedula_dni,
                nombre,
                apellido,
                fecha_de_nacimiento,
                sexo,
                nacionalidad,
                habitacion_asignada,
                contacto_emergencia,
                cama_asignada
            });

            res.json({
                success: true,
                message: 'Adulto mayor actualizado exitosamente'
            });

        } catch (error) {
            console.error('Error actualizando adulto mayor:', error);
            res.status(500).json({
                success: false,
                message: 'Error actualizando adulto mayor'
            });
        }
    },

    // Dar de baja a un residente (cuidado con esto)
    delete: async (req, res) => {
        try {
            const { codigo } = req.params;

            // Ver si el residente realmente existe
            const checkQuery = 'SELECT codigo FROM adulto_mayor WHERE codigo = @codigo';
            const checkResult = await executeQuery(checkQuery, { codigo });

            if (checkResult.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Adulto mayor no encontrado'
                });
            }

            // Borrar todo lo relacionado primero para no romper la BD
            await executeQuery('DELETE FROM contacto WHERE adulto_mayor_codigo = @codigo', { codigo });
            await executeQuery('DELETE FROM medicamento WHERE adulto_mayor_codigo = @codigo', { codigo });
            await executeQuery('DELETE FROM pago WHERE adulto_mayor_codigo = @codigo', { codigo });
            await executeQuery('DELETE FROM visitante WHERE adulto_mayor_codigo = @codigo', { codigo });

            // Finalmente eliminar el residente
            const deleteQuery = 'DELETE FROM adulto_mayor WHERE codigo = @codigo';
            await executeQuery(deleteQuery, { codigo });

            res.json({
                success: true,
                message: 'Adulto mayor eliminado exitosamente'
            });

        } catch (error) {
            console.error('Error eliminando adulto mayor:', error);
            res.status(500).json({
                success: false,
                message: 'Error eliminando adulto mayor'
            });
        }
    },

    // Números para el dashboard principal
    getStats: async (req, res) => {
        try {
            // Consultas para los contadores del dashboard - probadas con la BD real
            const queries = {
                totalAdultos: 'SELECT COUNT(*) as total FROM adulto_mayor',
                totalHombres: 'SELECT COUNT(*) as total FROM adulto_mayor WHERE sexo = \'M\'',
                totalMujeres: 'SELECT COUNT(*) as total FROM adulto_mayor WHERE sexo = \'F\'',
                totalVisitantes: 'SELECT COUNT(*) as total FROM visitante',
                totalVisitas: 'SELECT COUNT(*) as total FROM registro',
                pagosPendientes: 'SELECT COUNT(*) as total FROM pago WHERE estado_pago = \'Pendiente\'',
                pagosVencidos: 'SELECT COUNT(*) as total FROM pago WHERE fecha_vencimiento < GETDATE() AND estado_pago = \'Pendiente\'',
                totalMedicamentos: 'SELECT COUNT(*) as total FROM medicamento'
            };

            const results = {};
            for (const [key, query] of Object.entries(queries)) {
                try {
                    console.log(`Ejecutando query ${key}: ${query}`);
                    const result = await executeQuery(query);
                    results[key] = result.recordset[0].total;
                    console.log(`Resultado ${key}: ${results[key]}`);
                } catch (queryError) {
                    console.error(`Error en query ${key}:`, queryError);
                    // Si algo falla, mejor poner 0 que romper todo el dashboard
                    results[key] = 0;
                }
            }

            res.json({
                success: true,
                message: 'Estadísticas obtenidas exitosamente',
                data: results
            });

        } catch (error) {
            console.error('Error obteniendo estadísticas:', error);
            res.status(500).json({
                success: false,
                message: 'Error obteniendo estadísticas'
            });
        }
    }
};

module.exports = adultoMayorController;
