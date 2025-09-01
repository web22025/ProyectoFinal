const { executeQuery } = require('../db/connection');

const pagoController = {
    // Obtener todos los pagos
    getAll: async (req, res) => {
        try {
            console.log('🔍 Obteniendo todos los pagos...');
            const query = `
                SELECT 
                    p.id_pagos_rut as id_pago,
                    p.adulto_mayor_codigo,
                    p.monto,
                    p.estado_pago,
                    p.fecha_vencimiento as fecha,
                    p.fecha_pago,
                    p.fecha_primera_visita,
                    p.notas,
                    p.cedula,
                    a.nombre + ' ' + a.apellido as nombre_completo,
                    CASE 
                        WHEN p.estado_pago = 'Pagado' OR p.estado_pago = 'pagado' THEN 1 
                        ELSE 0 
                    END as pagado,
                    CASE 
                        WHEN p.fecha_vencimiento < GETDATE() AND (p.estado_pago != 'Pagado' AND p.estado_pago != 'pagado') THEN 1 
                        ELSE 0 
                    END as vencido
                FROM pago p
                JOIN adulto_mayor a ON p.adulto_mayor_codigo = a.codigo
                ORDER BY p.fecha_vencimiento DESC
            `;
            const result = await executeQuery(query);
            console.log(`✅ Pagos obtenidos: ${result.recordset.length} registros`);
            res.json({ success: true, data: result.recordset });
        } catch (error) {
            console.error('❌ Error obteniendo pagos:', error);
            res.status(500).json({ success: false, message: 'Error obteniendo pagos' });
        }
    },

    // Obtener pagos por adulto mayor
    getByAdulto: async (req, res) => {
        try {
            const { codigo_adulto } = req.params;
            const query = `
                SELECT 
                    id_pagos_rut as id_pago,
                    adulto_mayor_codigo,
                    monto,
                    estado_pago as pagado,
                    fecha_vencimiento as fecha,
                    fecha_pago,
                    CONCAT('Pago ', id_pagos_rut) as descripcion
                FROM pago 
                WHERE adulto_mayor_codigo = @codigo_adulto 
                ORDER BY fecha_vencimiento DESC
            `;
            const result = await executeQuery(query, { codigo_adulto });
            res.json({ success: true, data: result.recordset });
        } catch (error) {
            console.error('Error obteniendo pagos por adulto:', error);
            res.status(500).json({ success: false, message: 'Error obteniendo pagos del adulto mayor' });
        }
    },

    // Crear nuevo pago
    create: async (req, res) => {
        try {
            const { 
                monto, 
                fecha_vencimiento, 
                adulto_mayor_codigo, 
                estado_pago = 'Pendiente',
                tipo_pago = 'Mensualidad',
                metodo_pago = 'Efectivo',
                notas 
            } = req.body;
            
            if (!monto || !fecha_vencimiento || !adulto_mayor_codigo) {
                return res.status(400).json({ 
                    success: false, 
                    message: 'Monto, fecha de vencimiento y código de adulto mayor son obligatorios' 
                });
            }

            // Validar que el adulto mayor existe
            const checkAdultoQuery = 'SELECT codigo FROM adulto_mayor WHERE codigo = @adulto_mayor_codigo';
            const checkAdultoResult = await executeQuery(checkAdultoQuery, { adulto_mayor_codigo });
            
            if (checkAdultoResult.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Adulto mayor no encontrado'
                });
            }

            const insertQuery = `
                INSERT INTO pago (
                    monto, 
                    fecha_vencimiento, 
                    fecha_emision,
                    estado_pago, 
                    adulto_mayor_codigo,
                    tipo_pago,
                    metodo_pago,
                    notas
                )
                OUTPUT INSERTED.id_pagos_rut 
                VALUES (
                    @monto, 
                    @fecha_vencimiento, 
                    GETDATE(),
                    @estado_pago, 
                    @adulto_mayor_codigo,
                    @tipo_pago,
                    @metodo_pago,
                    @notas
                )
            `;
            
            const result = await executeQuery(insertQuery, {
                monto: parseFloat(monto),
                fecha_vencimiento,
                estado_pago,
                adulto_mayor_codigo,
                tipo_pago,
                metodo_pago,
                notas: notas || null
            });

            res.status(201).json({ 
                success: true, 
                message: 'Pago registrado exitosamente', 
                data: { id: result.recordset[0].id_pagos_rut } 
            });
        } catch (error) {
            console.error('Error creando pago:', error);
            res.status(500).json({ success: false, message: 'Error registrando pago' });
        }
    },

    // Actualizar pago
    update: async (req, res) => {
        try {
            const { id } = req.params;
            console.log('🔧 Actualizando pago con ID:', id);
            console.log('📝 Datos recibidos:', req.body);
            
            const { 
                monto, 
                fecha_vencimiento, 
                estado_pago, 
                adulto_mayor_codigo, 
                notas,
                tipo_pago,
                metodo_pago
            } = req.body;

            // Verificar que el pago existe antes de actualizar
            const checkQuery = 'SELECT id_pagos_rut FROM pago WHERE id_pagos_rut = @id';
            const checkResult = await executeQuery(checkQuery, { id: parseInt(id) });
            
            console.log('🔍 Buscando pago con ID:', id);
            console.log('📊 Resultado de búsqueda:', checkResult.recordset);

            if (checkResult.recordset.length === 0) {
                console.log('❌ Pago no encontrado con ID:', id);
                
                // Ver qué pagos existen
                const allPagosQuery = 'SELECT id_pagos_rut FROM pago ORDER BY id_pagos_rut';
                const allPagos = await executeQuery(allPagosQuery);
                console.log('📋 Pagos disponibles:', allPagos.recordset.map(p => p.id_pagos_rut));
                
                return res.status(404).json({ 
                    success: false, 
                    message: `Pago no encontrado con ID ${id}. Pagos disponibles: ${allPagos.recordset.map(p => p.id_pagos_rut).join(', ')}` 
                });
            }
            
            const updateQuery = `
                UPDATE pago 
                SET 
                    monto = @monto, 
                    fecha_vencimiento = @fecha_vencimiento, 
                    estado_pago = @estado_pago, 
                    adulto_mayor_codigo = @adulto_mayor_codigo,
                    notas = @notas
                WHERE id_pagos_rut = @id
            `;
            
            const result = await executeQuery(updateQuery, {
                id: parseInt(id),
                monto: parseFloat(monto),
                fecha_vencimiento,
                estado_pago,
                adulto_mayor_codigo,
                notas: notas || ''
            });

            console.log('✅ Filas afectadas:', result.rowsAffected[0]);
            res.json({ success: true, message: 'Pago actualizado exitosamente' });
            
        } catch (error) {
            console.error('❌ Error actualizando pago:', error);
            res.status(500).json({ 
                success: false, 
                message: 'Error actualizando pago',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    },

    // Eliminar pago
    delete: async (req, res) => {
        try {
            const { id } = req.params;
            const delQuery = `DELETE FROM pago WHERE id_pagos_rut=@id`;
            const result = await executeQuery(delQuery, { id });
            
            if (result.rowsAffected[0] === 0) {
                return res.status(404).json({ success: false, message: 'Pago no encontrado' });
            }
            
            res.json({ success: true, message: 'Pago eliminado' });
        } catch (error) {
            console.error('Error eliminando pago:', error);
            res.status(500).json({ success: false, message: 'Error eliminando pago' });
        }
    },

    // Marcar pago como pagado
    marcarPagado: async (req, res) => {
        try {
            const { id } = req.params;
            
            const updateQuery = `
                UPDATE pago 
                SET estado_pago='pagado', fecha_pago=GETDATE() 
                WHERE id_pagos_rut=@id
            `;
            
            const result = await executeQuery(updateQuery, { id });
            
            if (result.rowsAffected[0] === 0) {
                return res.status(404).json({ success: false, message: 'Pago no encontrado' });
            }
            
            res.json({ success: true, message: 'Pago marcado como pagado' });
        } catch (error) {
            console.error('Error marcando pago como pagado:', error);
            res.status(500).json({ success: false, message: 'Error actualizando estado del pago' });
        }
    },

    // Obtener pagos pendientes
    getPendientes: async (req, res) => {
        try {
            const query = `
                SELECT 
                    p.id_pagos_rut as id_pago,
                    p.adulto_mayor_codigo,
                    p.monto,
                    p.estado_pago,
                    p.fecha_vencimiento as fecha,
                    p.fecha_pago,
                    p.fecha_emision,
                    p.notas,
                    p.tipo_pago,
                    p.metodo_pago,
                    a.nombre + ' ' + a.apellido as nombre_completo,
                    CASE 
                        WHEN p.fecha_vencimiento < GETDATE() THEN 1 
                        ELSE 0 
                    END as vencido
                FROM pago p
                JOIN adulto_mayor a ON p.adulto_mayor_codigo = a.codigo
                WHERE p.estado_pago = 'Pendiente' 
                ORDER BY p.fecha_vencimiento ASC
            `;
            const result = await executeQuery(query);
            res.json({ success: true, data: result.recordset });
        } catch (error) {
            console.error('Error obteniendo pagos pendientes:', error);
            res.status(500).json({ success: false, message: 'Error obteniendo pagos pendientes' });
        }
    },

    // Resumen financiero
    getResumenFinanciero: async (req, res) => {
        try {
            const query = `
                SELECT 
                    COUNT(*) as total_pagos, 
                    COALESCE(SUM(monto), 0) as total_monto, 
                    COALESCE(SUM(CASE WHEN estado_pago = 'Pagado' THEN monto ELSE 0 END), 0) as total_pagado,
                    COALESCE(SUM(CASE WHEN estado_pago = 'Pendiente' THEN monto ELSE 0 END), 0) as total_pendiente,
                    COUNT(CASE WHEN estado_pago = 'Pendiente' THEN 1 END) as pagos_pendientes,
                    COUNT(CASE WHEN estado_pago = 'Pagado' THEN 1 END) as pagos_completados,
                    COUNT(CASE WHEN estado_pago = 'Pendiente' AND fecha_vencimiento < GETDATE() THEN 1 END) as pagos_vencidos
                FROM pago
            `;
            const result = await executeQuery(query);
            console.log('Datos del resumen financiero desde BD:', result.recordset[0]);
            
            res.json({ success: true, data: result.recordset[0] });
        } catch (error) {
            console.error('Error obteniendo resumen financiero:', error);
            res.status(500).json({ success: false, message: 'Error obteniendo resumen financiero' });
        }
    },

    // Crear subsidio
    createSubsidio: async (req, res) => {
        try {
            const { 
                monto, 
                fecha_aplicacion,
                adulto_mayor_codigo, 
                descripcion = 'Subsidio aplicado',
                tipo_subsidio = 'Gubernamental'
            } = req.body;
            
            if (!monto || !fecha_aplicacion || !adulto_mayor_codigo) {
                return res.status(400).json({ 
                    success: false, 
                    message: 'Monto, fecha de aplicación y código de adulto mayor son obligatorios' 
                });
            }

            // Validar que el adulto mayor existe
            const checkAdultoQuery = 'SELECT codigo FROM adulto_mayor WHERE codigo = @adulto_mayor_codigo';
            const checkAdultoResult = await executeQuery(checkAdultoQuery, { adulto_mayor_codigo });
            
            if (checkAdultoResult.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Adulto mayor no encontrado'
                });
            }

            const insertQuery = `
                INSERT INTO pago (
                    monto, 
                    fecha_vencimiento, 
                    fecha_emision,
                    fecha_pago,
                    estado_pago, 
                    adulto_mayor_codigo,
                    tipo_pago,
                    metodo_pago,
                    notas
                )
                OUTPUT INSERTED.id_pagos_rut 
                VALUES (
                    @monto, 
                    @fecha_aplicacion, 
                    GETDATE(),
                    @fecha_aplicacion,
                    'Pagado', 
                    @adulto_mayor_codigo,
                    @tipo_subsidio,
                    'Subsidio',
                    @descripcion
                )
            `;
            
            const result = await executeQuery(insertQuery, {
                monto: -Math.abs(parseFloat(monto)), // Negativo para indicar crédito
                fecha_aplicacion,
                adulto_mayor_codigo,
                tipo_subsidio,
                descripcion
            });

            res.status(201).json({ 
                success: true, 
                message: 'Subsidio registrado exitosamente', 
                data: { id: result.recordset[0].id_pagos_rut } 
            });
        } catch (error) {
            console.error('Error creando subsidio:', error);
            res.status(500).json({ success: false, message: 'Error registrando subsidio' });
        }
    },

    // Obtener saldo pendiente por adulto mayor
    getSaldoByAdulto: async (req, res) => {
        try {
            const { codigo_adulto } = req.params;
            
            const query = `
                SELECT 
                    a.codigo,
                    a.nombre + ' ' + a.apellido as nombre_completo,
                    COALESCE(SUM(CASE WHEN p.estado_pago = 'Pendiente' THEN p.monto ELSE 0 END), 0) as saldo_pendiente,
                    COALESCE(SUM(CASE WHEN p.estado_pago = 'Pagado' AND p.monto < 0 THEN ABS(p.monto) ELSE 0 END), 0) as total_subsidios,
                    COALESCE(SUM(CASE WHEN p.estado_pago = 'Pagado' AND p.monto > 0 THEN p.monto ELSE 0 END), 0) as total_pagado,
                    COUNT(CASE WHEN p.estado_pago = 'Pendiente' AND p.fecha_vencimiento < GETDATE() THEN 1 END) as pagos_vencidos
                FROM adulto_mayor a
                LEFT JOIN pago p ON a.codigo = p.adulto_mayor_codigo
                WHERE a.codigo = @codigo_adulto
                GROUP BY a.codigo, a.nombre, a.apellido
            `;
            
            const result = await executeQuery(query, { codigo_adulto });
            
            if (result.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Adulto mayor no encontrado'
                });
            }
            
            res.json({ success: true, data: result.recordset[0] });
        } catch (error) {
            console.error('Error obteniendo saldo por adulto:', error);
            res.status(500).json({ success: false, message: 'Error obteniendo saldo del adulto mayor' });
        }
    }
};

module.exports = pagoController;
