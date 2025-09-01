const { executeQuery } = require('../db/connection');

const datosGeneralesController = {
    // Obtener datos generales por código de adulto mayor
    getByAdulto: async (req, res) => {
        try {
            const { codigo_adulto } = req.params;
            
            if (!codigo_adulto) {
                return res.status(400).json({
                    success: false,
                    message: 'Código de adulto mayor es requerido'
                });
            }

            const query = `
                SELECT 
                    dg.id,
                    dg.adulto_mayor_codigo,
                    dg.tipo_de_sangre,
                    dg.alergias,
                    dg.fecha_registro,
                    dg.fecha_actualizacion,
                    am.nombre + ' ' + am.apellido as nombre_completo
                FROM datos_generales dg
                INNER JOIN adulto_mayor am ON dg.adulto_mayor_codigo = am.codigo
                WHERE dg.adulto_mayor_codigo = @codigo_adulto 
                AND dg.activo = 1
            `;
            
            const result = await executeQuery(query, { codigo_adulto });
            
            if (result.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Datos generales no encontrados para este adulto mayor'
                });
            }

            res.json({
                success: true,
                data: result.recordset[0],
                message: 'Datos generales obtenidos exitosamente'
            });
        } catch (error) {
            console.error('Error obteniendo datos generales:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Crear o actualizar datos generales
    createOrUpdate: async (req, res) => {
        try {
            const { codigo_adulto } = req.params;
            const { tipo_de_sangre, alergias } = req.body;

            if (!codigo_adulto) {
                return res.status(400).json({
                    success: false,
                    message: 'Código de adulto mayor es requerido'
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

            // Verificar si ya existen datos generales
            const existsQuery = `
                SELECT id FROM datos_generales 
                WHERE adulto_mayor_codigo = @codigo_adulto AND activo = 1
            `;
            const existsResult = await executeQuery(existsQuery, { codigo_adulto });

            let query;
            let message;

            if (existsResult.recordset.length > 0) {
                // Actualizar datos existentes
                query = `
                    UPDATE datos_generales 
                    SET tipo_de_sangre = @tipo_de_sangre,
                        alergias = @alergias,
                        fecha_actualizacion = GETDATE()
                    WHERE adulto_mayor_codigo = @codigo_adulto AND activo = 1
                `;
                message = 'Datos generales actualizados exitosamente';
            } else {
                // Crear nuevos datos
                query = `
                    INSERT INTO datos_generales (adulto_mayor_codigo, tipo_de_sangre, alergias)
                    VALUES (@codigo_adulto, @tipo_de_sangre, @alergias)
                `;
                message = 'Datos generales creados exitosamente';
            }

            await executeQuery(query, { codigo_adulto, tipo_de_sangre, alergias });

            res.json({
                success: true,
                message: message
            });
        } catch (error) {
            console.error('Error guardando datos generales:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Obtener todos los datos generales (para administración)
    getAll: async (req, res) => {
        try {
            const query = `
                SELECT 
                    dg.id,
                    dg.adulto_mayor_codigo,
                    dg.tipo_de_sangre,
                    dg.alergias,
                    dg.fecha_registro,
                    dg.fecha_actualizacion,
                    am.nombre + ' ' + am.apellido as nombre_completo,
                    am.cedula_dni
                FROM datos_generales dg
                INNER JOIN adulto_mayor am ON dg.adulto_mayor_codigo = am.codigo
                WHERE dg.activo = 1
                ORDER BY am.nombre, am.apellido
            `;
            
            const result = await executeQuery(query);

            res.json({
                success: true,
                data: result.recordset,
                message: 'Datos generales obtenidos exitosamente'
            });
        } catch (error) {
            console.error('Error obteniendo todos los datos generales:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Eliminar datos generales (soft delete)
    delete: async (req, res) => {
        try {
            const { codigo_adulto } = req.params;

            if (!codigo_adulto) {
                return res.status(400).json({
                    success: false,
                    message: 'Código de adulto mayor es requerido'
                });
            }

            const query = `
                UPDATE datos_generales 
                SET activo = 0, fecha_actualizacion = GETDATE()
                WHERE adulto_mayor_codigo = @codigo_adulto AND activo = 1
            `;
            
            const result = await executeQuery(query, { codigo_adulto });

            if (result.rowsAffected[0] === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Datos generales no encontrados'
                });
            }

            res.json({
                success: true,
                message: 'Datos generales eliminados exitosamente'
            });
        } catch (error) {
            console.error('Error eliminando datos generales:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    }
};

module.exports = datosGeneralesController;