const { executeQuery } = require('../db/connection');

const revisionDiariaController = {
    // Obtener revisiones por adulto mayor
    getByAdulto: async (req, res) => {
        try {
            const { codigo_adulto } = req.params;
            const { dias = 30 } = req.query; // Por defecto últimos 30 días
            
            if (!codigo_adulto) {
                return res.status(400).json({
                    success: false,
                    message: 'Código de adulto mayor es requerido'
                });
            }

            const query = `
                SELECT 
                    rd.id_revision,
                    rd.adulto_mayor_codigo,
                    rd.prueba_glucosa,
                    rd.presion_sistolica,
                    rd.presion_diastolica,
                    rd.presion,
                    rd.ritmo_cardiaco,
                    rd.temperatura,
                    rd.saturacion_oxigeno,
                    rd.estado_general,
                    rd.notas,
                    rd.fecha_revision,
                    rd.hora_revision,
                    rd.fecha_creacion,
                    t.nombre + ' ' + t.apellido as registrado_por_nombre,
                    am.nombre + ' ' + am.apellido as nombre_completo
                FROM revision_diaria rd
                INNER JOIN adulto_mayor am ON rd.adulto_mayor_codigo = am.codigo
                INNER JOIN trabajador t ON rd.registrado_por = t.id
                WHERE rd.adulto_mayor_codigo = @codigo_adulto 
                AND rd.activo = 1
                AND rd.fecha_revision >= DATEADD(day, -@dias, GETDATE())
                ORDER BY rd.fecha_revision DESC, rd.hora_revision DESC
            `;
            
            const result = await executeQuery(query, { codigo_adulto, dias: parseInt(dias) });

            res.json({
                success: true,
                data: result.recordset,
                message: 'Revisiones diarias obtenidas exitosamente'
            });
        } catch (error) {
            console.error('Error obteniendo revisiones diarias:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Crear nueva revisión diaria
    create: async (req, res) => {
        try {
            const {
                codigo_adulto,
                prueba_glucosa,
                presion_sistolica,
                presion_diastolica,
                ritmo_cardiaco,
                temperatura,
                saturacion_oxigeno,
                estado_general,
                notas,
                fecha_revision,
                registrado_por
            } = req.body;

            // Validaciones básicas
            if (!codigo_adulto || !registrado_por) {
                return res.status(400).json({
                    success: false,
                    message: 'Código de adulto mayor y registrado_por son requeridos'
                });
            }

            // Verificar que el adulto mayor existe
            const adultoQuery = 'SELECT codigo FROM adulto_mayor WHERE codigo = @codigo_adulto';
            const adultoResult = await executeQuery(adultoQuery, { codigo_adulto });
            
            if (adultoResult.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Adulto mayor no encontrado'
                });
            }

            // Verificar que el trabajador existe
            const trabajadorQuery = 'SELECT id FROM trabajador WHERE id = @registrado_por';
            const trabajadorResult = await executeQuery(trabajadorQuery, { registrado_por });
            
            if (trabajadorResult.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Trabajador no encontrado'
                });
            }

            // Usar fecha actual si no se proporciona
            const fechaRevision = fecha_revision || new Date().toISOString().split('T')[0];

            // Verificar si ya existe una revisión para este adulto en esta fecha
            const existsQuery = `
                SELECT id_revision FROM revision_diaria 
                WHERE adulto_mayor_codigo = @codigo_adulto 
                AND fecha_revision = @fecha_revision 
                AND activo = 1
            `;
            const existsResult = await executeQuery(existsQuery, { 
                codigo_adulto, 
                fecha_revision: fechaRevision 
            });

            if (existsResult.recordset.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: 'Ya existe una revisión para este adulto mayor en la fecha especificada'
                });
            }

            // Crear la revisión
            const insertQuery = `
                INSERT INTO revision_diaria (
                    adulto_mayor_codigo,
                    prueba_glucosa,
                    presion_sistolica,
                    presion_diastolica,
                    ritmo_cardiaco,
                    temperatura,
                    saturacion_oxigeno,
                    estado_general,
                    notas,
                    fecha_revision,
                    registrado_por
                )
                OUTPUT INSERTED.id_revision
                VALUES (
                    @codigo_adulto,
                    @prueba_glucosa,
                    @presion_sistolica,
                    @presion_diastolica,
                    @ritmo_cardiaco,
                    @temperatura,
                    @saturacion_oxigeno,
                    @estado_general,
                    @notas,
                    @fecha_revision,
                    @registrado_por
                )
            `;

            const result = await executeQuery(insertQuery, {
                codigo_adulto,
                prueba_glucosa,
                presion_sistolica,
                presion_diastolica,
                ritmo_cardiaco,
                temperatura,
                saturacion_oxigeno,
                estado_general,
                notas,
                fecha_revision: fechaRevision,
                registrado_por
            });

            res.status(201).json({
                success: true,
                data: { id_revision: result.recordset[0].id_revision },
                message: 'Revisión diaria creada exitosamente'
            });
        } catch (error) {
            console.error('Error creando revisión diaria:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Obtener revisiones pendientes para hoy
    getTodayPending: async (req, res) => {
        try {
            const query = `
                SELECT 
                    am.codigo,
                    am.nombre + ' ' + am.apellido as nombre_completo,
                    am.cedula_dni,
                    am.habitacion_asignada,
                    am.cama_asignada,
                    CASE 
                        WHEN rd.id_revision IS NULL THEN 'Pendiente'
                        ELSE 'Completada'
                    END as estado_revision
                FROM adulto_mayor am
                LEFT JOIN revision_diaria rd ON am.codigo = rd.adulto_mayor_codigo 
                    AND rd.fecha_revision = CAST(GETDATE() AS DATE)
                    AND rd.activo = 1
                WHERE rd.id_revision IS NULL -- Solo los que NO tienen revisión hoy
                ORDER BY am.habitacion_asignada, am.cama_asignada
            `;
            
            const result = await executeQuery(query);

            res.json({
                success: true,
                data: result.recordset,
                message: 'Revisiones pendientes obtenidas exitosamente',
                total_pendientes: result.recordset.length
            });
        } catch (error) {
            console.error('Error obteniendo revisiones pendientes:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Actualizar revisión diaria
    update: async (req, res) => {
        try {
            const { id_revision } = req.params;
            const {
                prueba_glucosa,
                presion_sistolica,
                presion_diastolica,
                ritmo_cardiaco,
                temperatura,
                saturacion_oxigeno,
                estado_general,
                notas
            } = req.body;

            if (!id_revision) {
                return res.status(400).json({
                    success: false,
                    message: 'ID de revisión es requerido'
                });
            }

            const updateQuery = `
                UPDATE revision_diaria 
                SET prueba_glucosa = @prueba_glucosa,
                    presion_sistolica = @presion_sistolica,
                    presion_diastolica = @presion_diastolica,
                    ritmo_cardiaco = @ritmo_cardiaco,
                    temperatura = @temperatura,
                    saturacion_oxigeno = @saturacion_oxigeno,
                    estado_general = @estado_general,
                    notas = @notas
                WHERE id_revision = @id_revision AND activo = 1
            `;

            const result = await executeQuery(updateQuery, {
                id_revision,
                prueba_glucosa,
                presion_sistolica,
                presion_diastolica,
                ritmo_cardiaco,
                temperatura,
                saturacion_oxigeno,
                estado_general,
                notas
            });

            if (result.rowsAffected[0] === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Revisión no encontrada'
                });
            }

            res.json({
                success: true,
                message: 'Revisión diaria actualizada exitosamente'
            });
        } catch (error) {
            console.error('Error actualizando revisión diaria:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Eliminar revisión diaria (soft delete)
    delete: async (req, res) => {
        try {
            const { id_revision } = req.params;

            if (!id_revision) {
                return res.status(400).json({
                    success: false,
                    message: 'ID de revisión es requerido'
                });
            }

            const deleteQuery = `
                UPDATE revision_diaria 
                SET activo = 0
                WHERE id_revision = @id_revision AND activo = 1
            `;
            
            const result = await executeQuery(deleteQuery, { id_revision });

            if (result.rowsAffected[0] === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Revisión no encontrada'
                });
            }

            res.json({
                success: true,
                message: 'Revisión diaria eliminada exitosamente'
            });
        } catch (error) {
            console.error('Error eliminando revisión diaria:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Obtener estadísticas de revisiones
    getStats: async (req, res) => {
        try {
            const query = `
                SELECT 
                    COUNT(*) as total_adultos,
                    COUNT(rd.id_revision) as revisiones_hoy,
                    COUNT(*) - COUNT(rd.id_revision) as pendientes_hoy,
                    CAST(
                        (COUNT(rd.id_revision) * 100.0 / COUNT(*)) 
                        AS DECIMAL(5,2)
                    ) as porcentaje_completado
                FROM adulto_mayor am
                LEFT JOIN revision_diaria rd ON am.codigo = rd.adulto_mayor_codigo 
                    AND rd.fecha_revision = CAST(GETDATE() AS DATE)
                    AND rd.activo = 1
            `;
            
            const result = await executeQuery(query);

            res.json({
                success: true,
                data: result.recordset[0],
                message: 'Estadísticas obtenidas exitosamente'
            });
        } catch (error) {
            console.error('Error obteniendo estadísticas:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    }
};

module.exports = revisionDiariaController;