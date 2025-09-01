const { executeQuery } = require('../db/connection');

const medicamentoController = {
    // Traer todos los medicamentos del centro
    getAll: async (req, res) => {
        try {
            console.log('🔍 Obteniendo todos los medicamentos...');
            const query = `
                SELECT 
                    m.id_medicamento_rut,
                    m.cedula,
                    m.nombre_del_medicamento,
                    m.dosis,
                    m.frecuencia,
                    m.fecha_de_inicio,
                    m.fecha_fin,
                    m.notas,
                    m.medico_prescriptor,
                    m.adulto_mayor_codigo,
                    a.nombre + ' ' + a.apellido as nombre_adulto,
                    a.codigo as codigo_adulto
                FROM medicamento m
                JOIN adulto_mayor a ON m.adulto_mayor_codigo = a.codigo
                ORDER BY a.nombre, a.apellido, m.nombre_del_medicamento
            `;
            const result = await executeQuery(query);
            console.log(`✅ Medicamentos obtenidos: ${result.recordset.length} registros`);

            res.json({
                success: true,
                message: 'Medicamentos obtenidos exitosamente',
                data: result.recordset
            });
        } catch (error) {
            console.error('❌ Error obteniendo medicamentos:', error);
            res.status(500).json({
                success: false,
                message: 'Error obteniendo medicamentos'
            });
        }
    },

    // Medicamentos de un residente específico
    getByAdulto: async (req, res) => {
        try {
            const { codigo_adulto } = req.params;
            const query = `
                SELECT 
                    m.id_medicamento_rut,
                    m.cedula,
                    m.nombre_del_medicamento,
                    m.dosis,
                    m.frecuencia,
                    m.fecha_de_inicio,
                    m.fecha_fin,
                    m.notas,
                    m.medico_prescriptor,
                    m.adulto_mayor_codigo,
                    a.nombre + ' ' + a.apellido as nombre_adulto
                FROM medicamento m
                JOIN adulto_mayor a ON m.adulto_mayor_codigo = a.codigo
                WHERE m.adulto_mayor_codigo = @codigo_adulto 
                ORDER BY m.nombre_del_medicamento
            `;
            const result = await executeQuery(query, { codigo_adulto });

            res.json({
                success: true,
                message: 'Medicamentos del adulto mayor obtenidos exitosamente',
                data: result.recordset
            });
        } catch (error) {
            console.error('Error obteniendo medicamentos por adulto:', error);
            res.status(500).json({
                success: false,
                message: 'Error obteniendo medicamentos del adulto mayor'
            });
        }
    },

    // Crear nuevo medicamento
    create: async (req, res) => {
        try {
            const {
                cedula,
                nombre_del_medicamento,
                dosis,
                frecuencia,
                fecha_de_inicio,
                fecha_fin,
                notas,
                medico_prescriptor,
                adulto_mayor_codigo
            } = req.body;

            // Validaciones básicas
            if (!cedula || !nombre_del_medicamento || !dosis || !frecuencia || !adulto_mayor_codigo) {
                return res.status(400).json({
                    success: false,
                    message: 'Todos los campos obligatorios deben ser proporcionados'
                });
            }

            // Verificar que el adulto mayor existe
            const checkAdultoQuery = 'SELECT codigo FROM adulto_mayor WHERE codigo = @adulto_mayor_codigo';
            const checkAdultoResult = await executeQuery(checkAdultoQuery, { adulto_mayor_codigo });

            if (checkAdultoResult.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Adulto mayor no encontrado'
                });
            }

            const insertQuery = `
                INSERT INTO medicamento (
                    cedula, nombre_del_medicamento, dosis, frecuencia,
                    fecha_de_inicio, fecha_fin, notas, medico_prescriptor,
                    adulto_mayor_codigo
                ) OUTPUT INSERTED.id_medicamento_rut VALUES (
                    @cedula, @nombre_del_medicamento, @dosis, @frecuencia,
                    @fecha_de_inicio, @fecha_fin, @notas, @medico_prescriptor,
                    @adulto_mayor_codigo
                )
            `;

            const result = await executeQuery(insertQuery, {
                cedula,
                nombre_del_medicamento,
                dosis,
                frecuencia,
                fecha_de_inicio: fecha_de_inicio || null,
                fecha_fin: fecha_fin || null,
                notas: notas || null,
                medico_prescriptor: medico_prescriptor || null,
                adulto_mayor_codigo
            });

            res.status(201).json({
                success: true,
                message: 'Medicamento registrado exitosamente',
                data: { id: result.recordset[0].id_medicamento_rut }
            });

        } catch (error) {
            console.error('Error creando medicamento:', error);
            res.status(500).json({
                success: false,
                message: 'Error registrando medicamento'
            });
        }
    },

    // Actualizar medicamento
    update: async (req, res) => {
        try {
            const { id } = req.params;
            const {
                cedula,
                nombre_del_medicamento,
                dosis,
                frecuencia,
                fecha_de_inicio,
                fecha_fin,
                notas,
                medico_prescriptor
            } = req.body;

            // Verificar que el medicamento existe
            const checkQuery = 'SELECT id_medicamento_rut FROM medicamento WHERE id_medicamento_rut = @id';
            const checkResult = await executeQuery(checkQuery, { id });

            if (checkResult.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Medicamento no encontrado'
                });
            }

            const updateQuery = `
                UPDATE medicamento SET
                    cedula = @cedula,
                    nombre_del_medicamento = @nombre_del_medicamento,
                    dosis = @dosis,
                    frecuencia = @frecuencia,
                    fecha_de_inicio = @fecha_de_inicio,
                    fecha_fin = @fecha_fin,
                    notas = @notas,
                    medico_prescriptor = @medico_prescriptor
                WHERE id_medicamento_rut = @id
            `;

            await executeQuery(updateQuery, {
                id,
                cedula,
                nombre_del_medicamento,
                dosis,
                frecuencia,
                fecha_de_inicio: fecha_de_inicio || null,
                fecha_fin: fecha_fin || null,
                notas: notas || null,
                medico_prescriptor: medico_prescriptor || null
            });

            res.json({
                success: true,
                message: 'Medicamento actualizado exitosamente'
            });

        } catch (error) {
            console.error('Error actualizando medicamento:', error);
            res.status(500).json({
                success: false,
                message: 'Error actualizando medicamento'
            });
        }
    },

    // Eliminar medicamento
    delete: async (req, res) => {
        try {
            const { id } = req.params;

            // Verificar que el medicamento existe
            const checkQuery = 'SELECT id_medicamento_rut FROM medicamento WHERE id_medicamento_rut = @id';
            const checkResult = await executeQuery(checkQuery, { id });

            if (checkResult.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Medicamento no encontrado'
                });
            }

            const deleteQuery = 'DELETE FROM medicamento WHERE id_medicamento_rut = @id';
            await executeQuery(deleteQuery, { id });

            res.json({
                success: true,
                message: 'Medicamento eliminado exitosamente'
            });

        } catch (error) {
            console.error('Error eliminando medicamento:', error);
            res.status(500).json({
                success: false,
                message: 'Error eliminando medicamento'
            });
        }
    },

    // Obtener medicamentos que vencen pronto
    getExpiringSoon: async (req, res) => {
        try {
            const query = `
                SELECT 
                    m.id_medicamento_rut,
                    m.cedula,
                    m.nombre_del_medicamento,
                    m.dosis,
                    m.frecuencia,
                    m.fecha_de_inicio,
                    m.fecha_fin,
                    m.notas,
                    m.medico_prescriptor,
                    m.adulto_mayor_codigo,
                    a.nombre + ' ' + a.apellido as nombre_adulto,
                    a.codigo as codigo_adulto
                FROM medicamento m
                JOIN adulto_mayor a ON m.adulto_mayor_codigo = a.codigo
                WHERE m.fecha_fin IS NOT NULL 
                AND m.fecha_fin <= DATEADD(day, 7, GETDATE())
                AND m.fecha_fin >= GETDATE()
                ORDER BY m.fecha_fin
            `;
            const result = await executeQuery(query);

            res.json({
                success: true,
                message: 'Medicamentos que vencen pronto obtenidos exitosamente',
                data: result.recordset
            });
        } catch (error) {
            console.error('Error obteniendo medicamentos que vencen pronto:', error);
            res.status(500).json({
                success: false,
                message: 'Error obteniendo medicamentos que vencen pronto'
            });
        }
    }
};

module.exports = medicamentoController;
