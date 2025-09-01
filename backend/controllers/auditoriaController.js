const { executeQuery } = require('../db/connection');

// Qué acciones del sistema se registran en los logs
const AUDIT_ACTIONS = {
    CREATE: 'CREATE',
    UPDATE: 'UPDATE',
    DELETE: 'DELETE',
    LOGIN: 'LOGIN',
    LOGOUT: 'LOGOUT',
    ACCESS: 'ACCESS',
    EXPORT: 'EXPORT',
    IMPORT: 'IMPORT',
    BACKUP: 'BACKUP',
    RESTORE: 'RESTORE',
    PERMISSION_CHANGE: 'PERMISSION_CHANGE',
    PASSWORD_CHANGE: 'PASSWORD_CHANGE'
};

// Qué tan importante es cada acción
const AUDIT_LEVELS = {
    LOW: 'LOW',           // Consultas normales
    MEDIUM: 'MEDIUM',     // Cambios en datos
    HIGH: 'HIGH',         // Cambios importantes
    CRITICAL: 'CRITICAL'  // Cambios críticos del sistema
};

// Qué tan importantes son los cambios en cada tabla
const CRITICAL_TABLES = {
    'trabajador': 'HIGH',
    'roles': 'CRITICAL',
    'user_roles': 'CRITICAL',
    'adulto_mayor': 'HIGH',
    'pago': 'MEDIUM',
    'medicamento': 'HIGH',
    'usuarios': 'CRITICAL'
};

const auditoriaController = {
    // Guarda un registro de lo que hace cada usuario
    logAudit: async (auditData) => {
        try {
            const {
                usuario_id,
                accion,
                tabla_afectada,
                registro_id,
                descripcion,
                datos_anteriores = null,
                datos_nuevos = null,
                ip_address = null,
                user_agent = null,
                nivel = AUDIT_LEVELS.MEDIUM
            } = auditData;

            // Determinar nivel de criticidad automáticamente si no se especifica
            let auditLevel = nivel;
            if (tabla_afectada && CRITICAL_TABLES[tabla_afectada]) {
                auditLevel = CRITICAL_TABLES[tabla_afectada];
            }

            const insertQuery = `
                INSERT INTO auditoria (
                    usuario_id, accion, tabla_afectada, registro_id, descripcion,
                    datos_anteriores, datos_nuevos, ip_address, user_agent,
                    nivel, fecha_creacion
                )
                OUTPUT INSERTED.id
                VALUES (
                    @usuario_id, @accion, @tabla_afectada, @registro_id, @descripcion,
                    @datos_anteriores, @datos_nuevos, @ip_address, @user_agent,
                    @nivel, GETDATE()
                )
            `;

            // Función helper para serializar datos de forma segura
            const safeStringify = (data) => {
                if (!data) return null;
                if (typeof data === 'string') return data;
                try {
                    return JSON.stringify(data);
                } catch (error) {
                    console.warn('Error serializando datos para auditoría:', error);
                    return String(data);
                }
            };

            const result = await executeQuery(insertQuery, {
                usuario_id,
                accion,
                tabla_afectada,
                registro_id,
                descripcion,
                datos_anteriores: safeStringify(datos_anteriores),
                datos_nuevos: safeStringify(datos_nuevos),
                ip_address,
                user_agent,
                nivel: auditLevel
            });

            return {
                success: true,
                audit_id: result.recordset[0].id
            };

        } catch (error) {
            console.error('Error registrando auditoría:', error);
            // No fallar la operación principal por error de auditoría
            return {
                success: false,
                error: error.message
            };
        }
    },

    // Obtener logs de auditoría con filtros
    getAll: async (req, res) => {
        try {
            const { 
                page = 1, 
                limit = 50, 
                usuario_id,
                accion,
                tabla_afectada,
                nivel,
                fecha_desde,
                fecha_hasta,
                search = ''
            } = req.query;

            const offset = (page - 1) * limit;

            let whereClause = 'WHERE 1=1';
            const params = {};

            // Aplicar filtros
            if (usuario_id) {
                whereClause += ' AND a.usuario_id = @usuario_id';
                params.usuario_id = usuario_id;
            }

            if (accion) {
                whereClause += ' AND a.accion = @accion';
                params.accion = accion;
            }

            if (tabla_afectada) {
                whereClause += ' AND a.tabla_afectada = @tabla_afectada';
                params.tabla_afectada = tabla_afectada;
            }

            if (nivel) {
                whereClause += ' AND a.nivel = @nivel';
                params.nivel = nivel;
            }

            if (fecha_desde) {
                whereClause += ' AND a.fecha_creacion >= @fecha_desde';
                params.fecha_desde = fecha_desde;
            }

            if (fecha_hasta) {
                whereClause += ' AND a.fecha_creacion <= @fecha_hasta';
                params.fecha_hasta = fecha_hasta;
            }

            if (search) {
                whereClause += ' AND (a.descripcion LIKE @search OR t.usuario LIKE @search OR t.nombre LIKE @search OR t.apellido LIKE @search)';
                params.search = `%${search}%`;
            }

            // Consulta principal
            const query = `
                SELECT 
                    a.id,
                    a.usuario_id,
                    a.accion,
                    a.tabla_afectada,
                    a.registro_id,
                    a.descripcion,
                    a.datos_anteriores,
                    a.datos_nuevos,
                    a.ip_address,
                    a.user_agent,
                    a.nivel,
                    a.fecha_creacion,
                    t.usuario as nombre_usuario,
                    t.nombre + ' ' + t.apellido as nombre_completo
                FROM auditoria a
                LEFT JOIN trabajador t ON a.usuario_id = t.id
                ${whereClause}
                ORDER BY a.fecha_creacion DESC
                OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
            `;

            params.offset = offset;
            params.limit = parseInt(limit);

            // Consulta para contar total
            const countQuery = `
                SELECT COUNT(*) as total
                FROM auditoria a
                LEFT JOIN trabajador t ON a.usuario_id = t.id
                ${whereClause}
            `;

            const [result, countResult] = await Promise.all([
                executeQuery(query, params),
                executeQuery(countQuery, params)
            ]);

            // Función helper para parsear datos de forma segura
            const safeParse = (data) => {
                if (!data || typeof data !== 'string') return data;
                try {
                    return JSON.parse(data);
                } catch (error) {
                    // Si no es JSON válido, mantener como string
                    return data;
                }
            };

            // Procesar datos JSON
            const auditorias = result.recordset.map(audit => {
                audit.datos_anteriores = safeParse(audit.datos_anteriores);
                audit.datos_nuevos = safeParse(audit.datos_nuevos);
                return audit;
            });

            const total = countResult.recordset[0].total;
            const totalPages = Math.ceil(total / limit);

            res.json({
                success: true,
                message: 'Logs de auditoría obtenidos exitosamente',
                data: {
                    auditorias,
                    pagination: {
                        current_page: parseInt(page),
                        total_pages: totalPages,
                        total_records: total,
                        records_per_page: parseInt(limit)
                    }
                }
            });

        } catch (error) {
            console.error('Error obteniendo auditorías:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Obtener estadísticas de auditoría
    getStats: async (req, res) => {
        try {
            const { fecha_desde, fecha_hasta } = req.query;

            let whereClause = 'WHERE 1=1';
            const params = {};

            if (fecha_desde) {
                whereClause += ' AND fecha_creacion >= @fecha_desde';
                params.fecha_desde = fecha_desde;
            }

            if (fecha_hasta) {
                whereClause += ' AND fecha_creacion <= @fecha_hasta';
                params.fecha_hasta = fecha_hasta;
            }

            // Estadísticas generales
            const generalStatsQuery = `
                SELECT 
                    COUNT(*) as total_eventos,
                    COUNT(DISTINCT usuario_id) as usuarios_activos,
                    COUNT(DISTINCT tabla_afectada) as tablas_afectadas,
                    SUM(CASE WHEN nivel = 'CRITICAL' THEN 1 ELSE 0 END) as eventos_criticos,
                    SUM(CASE WHEN nivel = 'HIGH' THEN 1 ELSE 0 END) as eventos_importantes,
                    SUM(CASE WHEN fecha_creacion >= DATEADD(day, -1, GETDATE()) THEN 1 ELSE 0 END) as eventos_ultimas_24h,
                    SUM(CASE WHEN fecha_creacion >= DATEADD(day, -7, GETDATE()) THEN 1 ELSE 0 END) as eventos_ultimas_7d
                FROM auditoria
                ${whereClause}
            `;

            // Eventos por acción
            const actionStatsQuery = `
                SELECT 
                    accion,
                    COUNT(*) as cantidad,
                    COUNT(DISTINCT usuario_id) as usuarios_distintos
                FROM auditoria
                ${whereClause}
                GROUP BY accion
                ORDER BY cantidad DESC
            `;

            // Eventos por tabla
            const tableStatsQuery = `
                SELECT 
                    tabla_afectada,
                    COUNT(*) as cantidad,
                    MAX(fecha_creacion) as ultimo_evento
                FROM auditoria
                ${whereClause}
                AND tabla_afectada IS NOT NULL
                GROUP BY tabla_afectada
                ORDER BY cantidad DESC
            `;

            // Usuarios más activos
            const userStatsQuery = `
                SELECT TOP 10
                    t.usuario,
                    t.nombre + ' ' + t.apellido as nombre_completo,
                    COUNT(a.id) as eventos_total,
                    MAX(a.fecha_creacion) as ultimo_evento
                FROM auditoria a
                INNER JOIN trabajador t ON a.usuario_id = t.id
                ${whereClause}
                GROUP BY t.id, t.usuario, t.nombre, t.apellido
                ORDER BY eventos_total DESC
            `;

            // Eventos por nivel de criticidad
            const levelStatsQuery = `
                SELECT 
                    nivel,
                    COUNT(*) as cantidad
                FROM auditoria
                ${whereClause}
                GROUP BY nivel
                ORDER BY 
                    CASE nivel 
                        WHEN 'CRITICAL' THEN 1
                        WHEN 'HIGH' THEN 2
                        WHEN 'MEDIUM' THEN 3
                        WHEN 'LOW' THEN 4
                    END
            `;

            const [
                generalResult,
                actionResult,
                tableResult,
                userResult,
                levelResult
            ] = await Promise.all([
                executeQuery(generalStatsQuery, params),
                executeQuery(actionStatsQuery, params),
                executeQuery(tableStatsQuery, params),
                executeQuery(userStatsQuery, params),
                executeQuery(levelStatsQuery, params)
            ]);

            // Extraer datos del resumen general para el formato esperado por el frontend
            const resumenGeneral = generalResult.recordset[0];
            
            res.json({
                success: true,
                message: 'Estadísticas de auditoría obtenidas exitosamente',
                data: {
                    // Formato específico para las métricas del dashboard
                    total: resumenGeneral.total_eventos || 0,
                    criticos: resumenGeneral.eventos_criticos || 0,
                    hoy: resumenGeneral.eventos_ultimas_24h || 0,
                    semana: resumenGeneral.eventos_ultimas_7d || 0,
                    
                    // Datos completos para otros usos
                    resumen_general: resumenGeneral,
                    eventos_por_accion: actionResult.recordset,
                    eventos_por_tabla: tableResult.recordset,
                    usuarios_mas_activos: userResult.recordset,
                    eventos_por_nivel: levelResult.recordset
                }
            });

        } catch (error) {
            console.error('Error obteniendo estadísticas de auditoría:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Obtener eventos críticos recientes
    getCriticalEvents: async (req, res) => {
        try {
            const { limit = 100, horas = 24 } = req.query;

            const query = `
                SELECT TOP (@limit)
                    a.id,
                    a.usuario_id,
                    a.accion,
                    a.tabla_afectada,
                    a.registro_id,
                    a.descripcion,
                    a.ip_address,
                    a.nivel,
                    a.fecha_creacion,
                    t.usuario as nombre_usuario,
                    t.nombre + ' ' + t.apellido as nombre_completo
                FROM auditoria a
                LEFT JOIN trabajador t ON a.usuario_id = t.id
                WHERE a.nivel IN ('CRITICAL', 'HIGH')
                AND a.fecha_creacion >= DATEADD(hour, -@horas, GETDATE())
                ORDER BY 
                    CASE a.nivel 
                        WHEN 'CRITICAL' THEN 1
                        WHEN 'HIGH' THEN 2
                        ELSE 3
                    END,
                    a.fecha_creacion DESC
            `;

            const result = await executeQuery(query, {
                limit: parseInt(limit),
                horas: parseInt(horas)
            });

            res.json({
                success: true,
                message: 'Eventos críticos obtenidos exitosamente',
                data: result.recordset
            });

        } catch (error) {
            console.error('Error obteniendo eventos críticos:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Limpiar registros con datos JSON corruptos
    cleanCorruptedData: async (req, res) => {
        try {
            const updateQuery = `
                UPDATE auditoria 
                SET 
                    datos_anteriores = NULL,
                    datos_nuevos = NULL
                WHERE 
                    datos_anteriores = '[object Object]' 
                    OR datos_nuevos = '[object Object]'
                    OR datos_anteriores LIKE '%[object Object]%'
                    OR datos_nuevos LIKE '%[object Object]%'
            `;

            const result = await executeQuery(updateQuery);

            res.json({
                success: true,
                message: 'Datos corruptos limpiados exitosamente',
                registros_afectados: result.rowsAffected[0] || 0
            });

        } catch (error) {
            console.error('Error limpiando datos corruptos:', error);
            res.status(500).json({
                success: false,
                message: 'Error limpiando datos corruptos'
            });
        }
    },

    // Obtener detalles de un evento de auditoría específico
    getById: async (req, res) => {
        try {
            const { id } = req.params;

            const query = `
                SELECT 
                    a.*,
                    t.usuario as nombre_usuario,
                    t.nombre + ' ' + t.apellido as nombre_completo,
                    t.email as email_usuario
                FROM auditoria a
                LEFT JOIN trabajador t ON a.usuario_id = t.id
                WHERE a.id = @id
            `;

            const result = await executeQuery(query, { id });

            if (!result.recordset || result.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Evento de auditoría no encontrado'
                });
            }

            const audit = result.recordset[0];

            // Función helper para parsear datos de forma segura  
            const safeParse = (data) => {
                if (!data || typeof data !== 'string') return data;
                try {
                    return JSON.parse(data);
                } catch (error) {
                    return data;
                }
            };

            // Procesar datos JSON
            audit.datos_anteriores = safeParse(audit.datos_anteriores);
            audit.datos_nuevos = safeParse(audit.datos_nuevos);

            res.json({
                success: true,
                message: 'Evento de auditoría obtenido exitosamente',
                data: audit
            });

        } catch (error) {
            console.error('Error obteniendo evento de auditoría:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    }
};

// Exportar también las constantes para uso en otros controladores
auditoriaController.AUDIT_ACTIONS = AUDIT_ACTIONS;
auditoriaController.AUDIT_LEVELS = AUDIT_LEVELS;
auditoriaController.CRITICAL_TABLES = CRITICAL_TABLES;

module.exports = auditoriaController;