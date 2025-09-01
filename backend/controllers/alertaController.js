const { executeQuery } = require('../db/connection');

const alertaController = {
    // Obtener todas las alertas del sistema
    getAll: async (req, res) => {
        try {
            const alertas = [];

            // 1. Alertas de medicamentos que vencen en 7 días
            const medicamentosQuery = `
                SELECT 
                    'medicamento_vence' as tipo_alerta,
                    'warning' as nivel,
                    'Medicamento próximo a vencer' as titulo,
                    CONCAT('El medicamento "', m.nombre_del_medicamento, '" del paciente ', a.nombre, ' ', a.apellido, ' vence el ', FORMAT(m.fecha_fin, 'dd/MM/yyyy')) as mensaje,
                    m.id_medicamento_rut as referencia_id,
                    m.fecha_fin as fecha_limite,
                    a.codigo as adulto_mayor_codigo,
                    a.nombre + ' ' + a.apellido as nombre_paciente
                FROM medicamento m
                JOIN adulto_mayor a ON m.adulto_mayor_codigo = a.codigo
                WHERE m.fecha_fin IS NOT NULL 
                AND m.fecha_fin <= DATEADD(day, 7, GETDATE())
                AND m.fecha_fin >= GETDATE()
                ORDER BY m.fecha_fin ASC
            `;
            const medicamentosResult = await executeQuery(medicamentosQuery);
            alertas.push(...medicamentosResult.recordset);

            // 2. Alertas de pagos vencidos
            const pagosQuery = `
                SELECT 
                    'pago_vencido' as tipo_alerta,
                    'danger' as nivel,
                    'Pago vencido' as titulo,
                    CONCAT('Pago vencido de ', a.nombre, ' ', a.apellido, ' por ', FORMAT(p.monto, 'C'), '. Vencimiento: ', FORMAT(p.fecha_vencimiento, 'dd/MM/yyyy')) as mensaje,
                    p.id_pagos_rut as referencia_id,
                    p.fecha_vencimiento as fecha_limite,
                    a.codigo as adulto_mayor_codigo,
                    a.nombre + ' ' + a.apellido as nombre_paciente
                FROM pago p
                JOIN adulto_mayor a ON p.adulto_mayor_codigo = a.codigo
                WHERE p.estado_pago = 'Pendiente' 
                AND p.fecha_vencimiento < GETDATE()
                ORDER BY p.fecha_vencimiento ASC
            `;
            const pagosResult = await executeQuery(pagosQuery);
            alertas.push(...pagosResult.recordset);

            // 3. Alertas de pagos próximos a vencer (3 días)
            const pagosProximosQuery = `
                SELECT 
                    'pago_proximo' as tipo_alerta,
                    'warning' as nivel,
                    'Pago próximo a vencer' as titulo,
                    CONCAT('Pago de ', a.nombre, ' ', a.apellido, ' por ', FORMAT(p.monto, 'C'), ' vence el ', FORMAT(p.fecha_vencimiento, 'dd/MM/yyyy')) as mensaje,
                    p.id_pagos_rut as referencia_id,
                    p.fecha_vencimiento as fecha_limite,
                    a.codigo as adulto_mayor_codigo,
                    a.nombre + ' ' + a.apellido as nombre_paciente
                FROM pago p
                JOIN adulto_mayor a ON p.adulto_mayor_codigo = a.codigo
                WHERE p.estado_pago = 'Pendiente' 
                AND p.fecha_vencimiento <= DATEADD(day, 3, GETDATE())
                AND p.fecha_vencimiento >= GETDATE()
                ORDER BY p.fecha_vencimiento ASC
            `;
            const pagosProximosResult = await executeQuery(pagosProximosQuery);
            alertas.push(...pagosProximosResult.recordset);

            // 4. Alertas de visitantes no autorizados
            const visitantesQuery = `
                SELECT 
                    'visitante_no_autorizado' as tipo_alerta,
                    'info' as nivel,
                    'Visitante pendiente de autorización' as titulo,
                    CONCAT('El visitante ', v.nombre, ' ', v.apellido, ' está pendiente de autorización para visitar a ', a.nombre, ' ', a.apellido) as mensaje,
                    v.id_visitante as referencia_id,
                    GETDATE() as fecha_limite,
                    a.codigo as adulto_mayor_codigo,
                    a.nombre + ' ' + a.apellido as nombre_paciente
                FROM visitante v
                JOIN adulto_mayor a ON v.adulto_mayor_codigo = a.codigo
                WHERE v.autorizacion = 'Pendiente'
                ORDER BY v.id_visitante DESC
            `;
            const visitantesResult = await executeQuery(visitantesQuery);
            alertas.push(...visitantesResult.recordset);

            // 5. Alertas de visitas activas muy largas (más de 4 horas)
            const visitasLargasQuery = `
                SELECT 
                    'visita_larga' as tipo_alerta,
                    'warning' as nivel,
                    'Visita de larga duración' as titulo,
                    CONCAT('La visita de ', v.nombre, ' ', v.apellido, ' a ', a.nombre, ' ', a.apellido, ' lleva más de 4 horas activa') as mensaje,
                    r.id as referencia_id,
                    r.hora_entrada as fecha_limite,
                    a.codigo as adulto_mayor_codigo,
                    a.nombre + ' ' + a.apellido as nombre_paciente
                FROM registro r
                JOIN visitante v ON r.visitante_id = v.id_visitante
                JOIN adulto_mayor a ON v.adulto_mayor_codigo = a.codigo
                WHERE r.hora_salida IS NULL
                AND DATEDIFF(hour, r.hora_entrada, GETDATE()) >= 4
                ORDER BY r.hora_entrada ASC
            `;
            const visitasLargasResult = await executeQuery(visitasLargasQuery);
            alertas.push(...visitasLargasResult.recordset);

            // Ordenar todas las alertas por prioridad y fecha
            const prioridades = { 'danger': 1, 'warning': 2, 'info': 3 };
            alertas.sort((a, b) => {
                if (prioridades[a.nivel] !== prioridades[b.nivel]) {
                    return prioridades[a.nivel] - prioridades[b.nivel];
                }
                return new Date(a.fecha_limite) - new Date(b.fecha_limite);
            });

            res.json({
                success: true,
                data: alertas,
                total: alertas.length,
                resumen: {
                    danger: alertas.filter(a => a.nivel === 'danger').length,
                    warning: alertas.filter(a => a.nivel === 'warning').length,
                    info: alertas.filter(a => a.nivel === 'info').length
                }
            });

        } catch (error) {
            console.error('Error obteniendo alertas:', error);
            res.status(500).json({
                success: false,
                message: 'Error obteniendo alertas del sistema'
            });
        }
    },

    // Obtener alertas críticas (solo danger y warning)
    getCriticas: async (req, res) => {
        try {
            // Reutilizar la lógica de getAll pero filtrar solo críticas
            const allAlertas = await alertaController.getAll({ params: {} }, { json: () => {} });
            
            // Simular respuesta para obtener datos
            let alertas = [];
            await alertaController.getAll(req, {
                json: (data) => { alertas = data.data; }
            });

            const alertasCriticas = alertas.filter(a => a.nivel === 'danger' || a.nivel === 'warning');

            res.json({
                success: true,
                data: alertasCriticas,
                total: alertasCriticas.length
            });

        } catch (error) {
            console.error('Error obteniendo alertas críticas:', error);
            res.status(500).json({
                success: false,
                message: 'Error obteniendo alertas críticas'
            });
        }
    },

    // Marcar alerta como vista/resuelta
    marcarVista: async (req, res) => {
        try {
            const { tipo_alerta, referencia_id } = req.body;

            // Aquí podrías implementar una tabla de alertas_vistas si quieres persistir el estado
            // Por ahora, solo devolvemos éxito
            
            res.json({
                success: true,
                message: 'Alerta marcada como vista'
            });

        } catch (error) {
            console.error('Error marcando alerta como vista:', error);
            res.status(500).json({
                success: false,
                message: 'Error marcando alerta como vista'
            });
        }
    },

    // Obtener estadísticas de alertas para el dashboard
    getEstadisticas: async (req, res) => {
        // TEMPORAL: Verificar si llega al controlador
        console.log('🎯 ALERTA CONTROLLER - Usuario que accede:', req.user);
        try {
            const stats = {
                medicamentos_vencen: 0,
                pagos_vencidos: 0,
                pagos_proximos: 0,
                visitantes_pendientes: 0,
                visitas_largas: 0
            };

            // Medicamentos que vencen en 7 días
            const medicamentosQuery = `
                SELECT COUNT(*) as total
                FROM medicamento m
                WHERE m.fecha_fin IS NOT NULL 
                AND m.fecha_fin <= DATEADD(day, 7, GETDATE())
                AND m.fecha_fin >= GETDATE()
            `;
            const medicamentosResult = await executeQuery(medicamentosQuery);
            stats.medicamentos_vencen = medicamentosResult.recordset[0].total;

            // Pagos vencidos
            const pagosVencidosQuery = `
                SELECT COUNT(*) as total
                FROM pago
                WHERE estado_pago = 'Pendiente' 
                AND fecha_vencimiento < GETDATE()
            `;
            const pagosVencidosResult = await executeQuery(pagosVencidosQuery);
            stats.pagos_vencidos = pagosVencidosResult.recordset[0].total;

            // Pagos próximos a vencer
            const pagosProximosQuery = `
                SELECT COUNT(*) as total
                FROM pago
                WHERE estado_pago = 'Pendiente' 
                AND fecha_vencimiento <= DATEADD(day, 3, GETDATE())
                AND fecha_vencimiento >= GETDATE()
            `;
            const pagosProximosResult = await executeQuery(pagosProximosQuery);
            stats.pagos_proximos = pagosProximosResult.recordset[0].total;

            // Visitantes pendientes
            const visitantesPendientesQuery = `
                SELECT COUNT(*) as total
                FROM visitante
                WHERE autorizacion = 'Pendiente'
            `;
            const visitantesPendientesResult = await executeQuery(visitantesPendientesQuery);
            stats.visitantes_pendientes = visitantesPendientesResult.recordset[0].total;

            // Visitas largas
            const visitasLargasQuery = `
                SELECT COUNT(*) as total
                FROM registro r
                WHERE r.hora_salida IS NULL
                AND DATEDIFF(hour, r.hora_entrada, GETDATE()) >= 4
            `;
            const visitasLargasResult = await executeQuery(visitasLargasQuery);
            stats.visitas_largas = visitasLargasResult.recordset[0].total;

            const totalAlertas = Object.values(stats).reduce((sum, val) => sum + val, 0);

            res.json({
                success: true,
                data: stats,
                total_alertas: totalAlertas
            });

        } catch (error) {
            console.error('Error obteniendo estadísticas de alertas:', error);
            res.status(500).json({
                success: false,
                message: 'Error obteniendo estadísticas de alertas'
            });
        }
    }
};

module.exports = alertaController;
