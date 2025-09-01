const { executeQuery } = require('../db/connection');

const pesoAlturaController = {
    // Obtener historial de peso y altura por adulto mayor
    getByAdulto: async (req, res) => {
        try {
            const { codigo_adulto } = req.params;
            const { limite = 10 } = req.query; // Por defecto últimos 10 registros
            
            if (!codigo_adulto) {
                return res.status(400).json({
                    success: false,
                    message: 'Código de adulto mayor es requerido'
                });
            }

            const query = `
                SELECT TOP (@limite)
                    pa.id,
                    pa.adulto_mayor_codigo,
                    pa.peso,
                    pa.altura,
                    pa.imc,
                    pa.fecha_registro,
                    pa.fecha_actualizacion,
                    pa.notas,
                    t.nombre + ' ' + t.apellido as registrado_por_nombre,
                    am.nombre + ' ' + am.apellido as nombre_completo
                FROM peso_altura pa
                INNER JOIN adulto_mayor am ON pa.adulto_mayor_codigo = am.codigo
                LEFT JOIN trabajador t ON pa.registrado_por = t.id
                WHERE pa.adulto_mayor_codigo = @codigo_adulto 
                AND pa.activo = 1
                ORDER BY pa.fecha_registro DESC
            `;
            
            const result = await executeQuery(query, { 
                codigo_adulto, 
                limite: parseInt(limite) 
            });

            res.json({
                success: true,
                data: result.recordset,
                message: 'Historial de peso y altura obtenido exitosamente'
            });
        } catch (error) {
            console.error('Error obteniendo historial peso/altura:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Obtener último registro de peso y altura
    getLatestByAdulto: async (req, res) => {
        try {
            const { codigo_adulto } = req.params;
            
            if (!codigo_adulto) {
                return res.status(400).json({
                    success: false,
                    message: 'Código de adulto mayor es requerido'
                });
            }

            const query = `
                SELECT TOP 1
                    pa.id,
                    pa.adulto_mayor_codigo,
                    pa.peso,
                    pa.altura,
                    pa.imc,
                    pa.fecha_registro,
                    pa.notas,
                    t.nombre + ' ' + t.apellido as registrado_por_nombre,
                    am.nombre + ' ' + am.apellido as nombre_completo,
                    -- Calcular cambios respecto al registro anterior
                    LAG(pa.peso) OVER (ORDER BY pa.fecha_registro) as peso_anterior,
                    LAG(pa.altura) OVER (ORDER BY pa.fecha_registro) as altura_anterior
                FROM peso_altura pa
                INNER JOIN adulto_mayor am ON pa.adulto_mayor_codigo = am.codigo
                LEFT JOIN trabajador t ON pa.registrado_por = t.id
                WHERE pa.adulto_mayor_codigo = @codigo_adulto 
                AND pa.activo = 1
                ORDER BY pa.fecha_registro DESC
            `;
            
            const result = await executeQuery(query, { codigo_adulto });

            if (result.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'No se encontraron registros de peso y altura para este adulto mayor'
                });
            }

            // Calcular cambios si hay registro anterior
            const registro = result.recordset[0];
            if (registro.peso_anterior) {
                registro.cambio_peso = (registro.peso - registro.peso_anterior).toFixed(2);
            }
            if (registro.altura_anterior) {
                registro.cambio_altura = (registro.altura - registro.altura_anterior).toFixed(2);
            }

            res.json({
                success: true,
                data: registro,
                message: 'Último registro de peso y altura obtenido exitosamente'
            });
        } catch (error) {
            console.error('Error obteniendo último registro peso/altura:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Crear nuevo registro de peso y altura
    create: async (req, res) => {
        try {
            const {
                codigo_adulto,
                peso,
                altura,
                notas,
                registrado_por
            } = req.body;

            // Validaciones básicas
            if (!codigo_adulto) {
                return res.status(400).json({
                    success: false,
                    message: 'Código de adulto mayor es requerido'
                });
            }

            // Validaciones de rangos realistas
            if (peso && (peso < 10 || peso > 300)) {
                return res.status(400).json({
                    success: false,
                    message: 'El peso debe estar entre 10 y 300 kg'
                });
            }

            if (altura && (altura < 0.5 || altura > 2.5)) {
                return res.status(400).json({
                    success: false,
                    message: 'La altura debe estar entre 0.5 y 2.5 metros'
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

            // Verificar que el trabajador existe (si se proporciona)
            if (registrado_por) {
                const trabajadorQuery = 'SELECT id FROM trabajador WHERE id = @registrado_por';
                const trabajadorResult = await executeQuery(trabajadorQuery, { registrado_por });
                
                if (trabajadorResult.recordset.length === 0) {
                    return res.status(404).json({
                        success: false,
                        message: 'Trabajador no encontrado'
                    });
                }
            }

            // Crear el registro
            const insertQuery = `
                INSERT INTO peso_altura (
                    adulto_mayor_codigo,
                    peso,
                    altura,
                    notas,
                    registrado_por
                )
                OUTPUT INSERTED.id, INSERTED.imc
                VALUES (
                    @codigo_adulto,
                    @peso,
                    @altura,
                    @notas,
                    @registrado_por
                )
            `;

            const result = await executeQuery(insertQuery, {
                codigo_adulto,
                peso,
                altura,
                notas,
                registrado_por
            });

            res.status(201).json({
                success: true,
                data: { 
                    id: result.recordset[0].id,
                    imc: result.recordset[0].imc 
                },
                message: 'Registro de peso y altura creado exitosamente'
            });
        } catch (error) {
            console.error('Error creando registro peso/altura:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Actualizar registro de peso y altura
    update: async (req, res) => {
        try {
            const { id } = req.params;
            const { peso, altura, notas } = req.body;

            if (!id) {
                return res.status(400).json({
                    success: false,
                    message: 'ID del registro es requerido'
                });
            }

            // Validaciones de rangos realistas
            if (peso && (peso < 10 || peso > 300)) {
                return res.status(400).json({
                    success: false,
                    message: 'El peso debe estar entre 10 y 300 kg'
                });
            }

            if (altura && (altura < 0.5 || altura > 2.5)) {
                return res.status(400).json({
                    success: false,
                    message: 'La altura debe estar entre 0.5 y 2.5 metros'
                });
            }

            const updateQuery = `
                UPDATE peso_altura 
                SET peso = @peso,
                    altura = @altura,
                    notas = @notas,
                    fecha_actualizacion = GETDATE()
                WHERE id = @id AND activo = 1
            `;

            const result = await executeQuery(updateQuery, { id, peso, altura, notas });

            if (result.rowsAffected[0] === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Registro no encontrado'
                });
            }

            res.json({
                success: true,
                message: 'Registro de peso y altura actualizado exitosamente'
            });
        } catch (error) {
            console.error('Error actualizando registro peso/altura:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Eliminar registro (soft delete)
    delete: async (req, res) => {
        try {
            const { id } = req.params;

            if (!id) {
                return res.status(400).json({
                    success: false,
                    message: 'ID del registro es requerido'
                });
            }

            const deleteQuery = `
                UPDATE peso_altura 
                SET activo = 0, fecha_actualizacion = GETDATE()
                WHERE id = @id AND activo = 1
            `;
            
            const result = await executeQuery(deleteQuery, { id });

            if (result.rowsAffected[0] === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Registro no encontrado'
                });
            }

            res.json({
                success: true,
                message: 'Registro de peso y altura eliminado exitosamente'
            });
        } catch (error) {
            console.error('Error eliminando registro peso/altura:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Obtener estadísticas y tendencias
    getStatsByAdulto: async (req, res) => {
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
                    COUNT(*) as total_registros,
                    MIN(peso) as peso_minimo,
                    MAX(peso) as peso_maximo,
                    AVG(peso) as peso_promedio,
                    MIN(altura) as altura_minima,
                    MAX(altura) as altura_maxima,
                    AVG(altura) as altura_promedio,
                    MIN(imc) as imc_minimo,
                    MAX(imc) as imc_maximo,
                    AVG(imc) as imc_promedio,
                    MIN(fecha_registro) as primer_registro,
                    MAX(fecha_registro) as ultimo_registro
                FROM peso_altura
                WHERE adulto_mayor_codigo = @codigo_adulto 
                AND activo = 1
                AND peso IS NOT NULL
                AND altura IS NOT NULL
            `;
            
            const result = await executeQuery(query, { codigo_adulto });

            res.json({
                success: true,
                data: result.recordset[0],
                message: 'Estadísticas obtenidas exitosamente'
            });
        } catch (error) {
            console.error('Error obteniendo estadísticas peso/altura:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    }
};

module.exports = pesoAlturaController;