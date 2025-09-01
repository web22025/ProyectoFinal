const bcrypt = require('bcryptjs');
const { executeQuery } = require('../db/connection');

const trabajadorController = {
    // Obtener todos los trabajadores con información completa
    getAll: async (req, res) => {
        try {
            const { page = 1, limit = 10, search = '', role = '' } = req.query;
            const offset = (page - 1) * limit;

            let whereClause = '';
            const params = {};

            // Filtros de búsqueda
            if (search) {
                whereClause += ` AND (t.nombre LIKE @search OR t.apellido LIKE @search OR t.usuario LIKE @search OR t.email LIKE @search)`;
                params.search = `%${search}%`;
            }

            if (role) {
                whereClause += ` AND r.nombre = @role`;
                params.role = role;
            }

            // Consulta principal con paginación
            const query = `
                SELECT 
                    t.id,
                    t.nombre,
                    t.apellido,
                    t.usuario,
                    t.email,
                    t.telefono,
                    t.direccion,
                    t.fecha_contratacion,
                    t.activo,
                    r.id as rol_id,
                    r.nombre as rol_nombre,
                    ru.id as ruta_id,
                    ru.nombre as ruta_nombre,
                    ru.descripcion as ruta_descripcion
                FROM trabajador t
                INNER JOIN roles r ON t.roles_id = r.id
                INNER JOIN rutas ru ON t.rutas_id = ru.id
                WHERE 1=1 ${whereClause}
                ORDER BY t.apellido, t.nombre
                OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
            `;

            params.offset = offset;
            params.limit = parseInt(limit);

            // Consulta para obtener total de registros
            const countQuery = `
                SELECT COUNT(*) as total
                FROM trabajador t
                INNER JOIN roles r ON t.roles_id = r.id
                INNER JOIN rutas ru ON t.rutas_id = ru.id
                WHERE 1=1 ${whereClause}
            `;

            const [result, countResult] = await Promise.all([
                executeQuery(query, params),
                executeQuery(countQuery, { search: params.search, role: params.role })
            ]);

            const total = countResult.recordset[0].total;
            const totalPages = Math.ceil(total / limit);

            res.json({
                success: true,
                message: 'Trabajadores obtenidos exitosamente',
                data: {
                    trabajadores: result.recordset,
                    pagination: {
                        current_page: parseInt(page),
                        total_pages: totalPages,
                        total_records: total,
                        records_per_page: parseInt(limit)
                    }
                }
            });

        } catch (error) {
            console.error('Error obteniendo trabajadores:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Obtener trabajador por ID
    getById: async (req, res) => {
        try {
            const { id } = req.params;

            const query = `
                SELECT 
                    t.id,
                    t.nombre,
                    t.apellido,
                    t.usuario,
                    t.email,
                    t.telefono,
                    t.direccion,
                    t.fecha_contratacion,
                    t.activo,
                    t.fecha_creacion,
                    t.fecha_actualizacion,
                    r.id as rol_id,
                    r.nombre as rol_nombre,
                    r.descripcion as rol_descripcion,
                    ru.id as ruta_id,
                    ru.nombre as ruta_nombre,
                    ru.descripcion as ruta_descripcion
                FROM trabajador t
                INNER JOIN roles r ON t.roles_id = r.id
                INNER JOIN rutas ru ON t.rutas_id = ru.id
                WHERE t.id = @id
            `;

            const result = await executeQuery(query, { id });

            if (!result.recordset || result.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Trabajador no encontrado'
                });
            }

            res.json({
                success: true,
                message: 'Trabajador obtenido exitosamente',
                data: result.recordset[0]
            });

        } catch (error) {
            console.error('Error obteniendo trabajador:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Crear nuevo trabajador
    create: async (req, res) => {
        try {
            const {
                nombre,
                apellido,
                usuario,
                password,
                email,
                telefono,
                direccion,
                roles_id,
                rutas_id,
                activo = true
            } = req.body;

            // Validaciones básicas
            if (!nombre || !apellido || !usuario || !password || !email || !roles_id || !rutas_id) {
                return res.status(400).json({
                    success: false,
                    message: 'Campos requeridos: nombre, apellido, usuario, password, email, roles_id, rutas_id'
                });
            }

            // Verificar si ya existe el usuario
            const checkUserQuery = 'SELECT id FROM trabajador WHERE usuario = @usuario OR email = @email';
            const checkResult = await executeQuery(checkUserQuery, { usuario, email });

            if (checkResult.recordset.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: 'Ya existe un trabajador con este usuario o email'
                });
            }

            // Verificar que existan el rol y la ruta
            const checkRoleQuery = 'SELECT id FROM roles WHERE id = @roles_id';
            const checkRouteQuery = 'SELECT id FROM rutas WHERE id = @rutas_id';
            
            const [roleResult, routeResult] = await Promise.all([
                executeQuery(checkRoleQuery, { roles_id }),
                executeQuery(checkRouteQuery, { rutas_id })
            ]);

            if (roleResult.recordset.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'El rol especificado no existe'
                });
            }

            if (routeResult.recordset.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'La ruta especificada no existe'
                });
            }

            // Encriptar contraseña
            const saltRounds = 12;
            const password_hash = await bcrypt.hash(password, saltRounds);

            // Insertar nuevo trabajador
            const insertQuery = `
                INSERT INTO trabajador (
                    nombre, apellido, usuario, password_hash, email, telefono, 
                    direccion, roles_id, rutas_id, activo, fecha_contratacion,
                    fecha_creacion, fecha_actualizacion
                )
                OUTPUT INSERTED.id
                VALUES (
                    @nombre, @apellido, @usuario, @password_hash, @email, @telefono,
                    @direccion, @roles_id, @rutas_id, @activo, GETDATE(),
                    GETDATE(), GETDATE()
                )
            `;

            const insertResult = await executeQuery(insertQuery, {
                nombre,
                apellido,
                usuario,
                password_hash,
                email,
                telefono,
                direccion,
                roles_id,
                rutas_id,
                activo
            });

            const newWorkerId = insertResult.recordset[0].id;

            // Obtener el trabajador creado con información completa
            const getCreatedQuery = `
                SELECT 
                    t.id, t.nombre, t.apellido, t.usuario, t.email, t.telefono,
                    t.direccion, t.fecha_contratacion, t.activo,
                    r.nombre as rol_nombre, ru.nombre as ruta_nombre
                FROM trabajador t
                INNER JOIN roles r ON t.roles_id = r.id
                INNER JOIN rutas ru ON t.rutas_id = ru.id
                WHERE t.id = @id
            `;

            const createdResult = await executeQuery(getCreatedQuery, { id: newWorkerId });

            res.status(201).json({
                success: true,
                message: 'Trabajador creado exitosamente',
                data: createdResult.recordset[0]
            });

        } catch (error) {
            console.error('Error creando trabajador:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Actualizar trabajador
    update: async (req, res) => {
        try {
            const { id } = req.params;
            const {
                nombre,
                apellido,
                usuario,
                email,
                telefono,
                direccion,
                roles_id,
                rutas_id,
                activo
            } = req.body;

            // Verificar que el trabajador existe
            const checkQuery = 'SELECT id FROM trabajador WHERE id = @id';
            const checkResult = await executeQuery(checkQuery, { id });

            if (checkResult.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Trabajador no encontrado'
                });
            }

            // Verificar duplicados de usuario/email (excluyendo el actual)
            if (usuario || email) {
                const duplicateQuery = `
                    SELECT id FROM trabajador 
                    WHERE (usuario = @usuario OR email = @email) AND id != @id
                `;
                const duplicateResult = await executeQuery(duplicateQuery, { 
                    usuario: usuario || '', 
                    email: email || '', 
                    id 
                });

                if (duplicateResult.recordset.length > 0) {
                    return res.status(409).json({
                        success: false,
                        message: 'Ya existe otro trabajador con este usuario o email'
                    });
                }
            }

            // Verificar que existan el rol y la ruta si se proporcionan
            if (roles_id) {
                const roleCheck = await executeQuery('SELECT id FROM roles WHERE id = @roles_id', { roles_id });
                if (roleCheck.recordset.length === 0) {
                    return res.status(400).json({
                        success: false,
                        message: 'El rol especificado no existe'
                    });
                }
            }

            if (rutas_id) {
                const routeCheck = await executeQuery('SELECT id FROM rutas WHERE id = @rutas_id', { rutas_id });
                if (routeCheck.recordset.length === 0) {
                    return res.status(400).json({
                        success: false,
                        message: 'La ruta especificada no existe'
                    });
                }
            }

            // Construir query de actualización dinámicamente
            const updateFields = [];
            const params = { id };

            if (nombre !== undefined) {
                updateFields.push('nombre = @nombre');
                params.nombre = nombre;
            }
            if (apellido !== undefined) {
                updateFields.push('apellido = @apellido');
                params.apellido = apellido;
            }
            if (usuario !== undefined) {
                updateFields.push('usuario = @usuario');
                params.usuario = usuario;
            }
            if (email !== undefined) {
                updateFields.push('email = @email');
                params.email = email;
            }
            if (telefono !== undefined) {
                updateFields.push('telefono = @telefono');
                params.telefono = telefono;
            }
            if (direccion !== undefined) {
                updateFields.push('direccion = @direccion');
                params.direccion = direccion;
            }
            if (roles_id !== undefined) {
                updateFields.push('roles_id = @roles_id');
                params.roles_id = roles_id;
            }
            if (rutas_id !== undefined) {
                updateFields.push('rutas_id = @rutas_id');
                params.rutas_id = rutas_id;
            }
            if (activo !== undefined) {
                updateFields.push('activo = @activo');
                params.activo = activo;
            }

            if (updateFields.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'No se proporcionaron campos para actualizar'
                });
            }

            updateFields.push('fecha_actualizacion = GETDATE()');

            const updateQuery = `
                UPDATE trabajador 
                SET ${updateFields.join(', ')}
                WHERE id = @id
            `;

            await executeQuery(updateQuery, params);

            // Obtener el trabajador actualizado
            const getUpdatedQuery = `
                SELECT 
                    t.id, t.nombre, t.apellido, t.usuario, t.email, t.telefono,
                    t.direccion, t.fecha_contratacion, t.activo,
                    r.nombre as rol_nombre, ru.nombre as ruta_nombre
                FROM trabajador t
                INNER JOIN roles r ON t.roles_id = r.id
                INNER JOIN rutas ru ON t.rutas_id = ru.id
                WHERE t.id = @id
            `;

            const updatedResult = await executeQuery(getUpdatedQuery, { id });

            res.json({
                success: true,
                message: 'Trabajador actualizado exitosamente',
                data: updatedResult.recordset[0]
            });

        } catch (error) {
            console.error('Error actualizando trabajador:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Cambiar contraseña de trabajador
    changePassword: async (req, res) => {
        try {
            const { id } = req.params;
            const { currentPassword, newPassword } = req.body;

            if (!currentPassword || !newPassword) {
                return res.status(400).json({
                    success: false,
                    message: 'Se requiere la contraseña actual y la nueva contraseña'
                });
            }

            // Obtener trabajador actual
            const getWorkerQuery = 'SELECT password_hash FROM trabajador WHERE id = @id';
            const workerResult = await executeQuery(getWorkerQuery, { id });

            if (workerResult.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Trabajador no encontrado'
                });
            }

            // Verificar contraseña actual
            const isValidPassword = await bcrypt.compare(currentPassword, workerResult.recordset[0].password_hash);
            if (!isValidPassword) {
                return res.status(401).json({
                    success: false,
                    message: 'Contraseña actual incorrecta'
                });
            }

            // Encriptar nueva contraseña
            const saltRounds = 12;
            const newPasswordHash = await bcrypt.hash(newPassword, saltRounds);

            // Actualizar contraseña
            const updatePasswordQuery = `
                UPDATE trabajador 
                SET password_hash = @password_hash, fecha_actualizacion = GETDATE()
                WHERE id = @id
            `;

            await executeQuery(updatePasswordQuery, { 
                id, 
                password_hash: newPasswordHash 
            });

            res.json({
                success: true,
                message: 'Contraseña actualizada exitosamente'
            });

        } catch (error) {
            console.error('Error cambiando contraseña:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Eliminar trabajador (soft delete)
    delete: async (req, res) => {
        try {
            const { id } = req.params;

            // Verificar que el trabajador existe
            const checkQuery = 'SELECT id, activo FROM trabajador WHERE id = @id';
            const checkResult = await executeQuery(checkQuery, { id });

            if (checkResult.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Trabajador no encontrado'
                });
            }

            // Realizar soft delete desactivando el trabajador
            const softDeleteQuery = `
                UPDATE trabajador 
                SET activo = 0, fecha_actualizacion = GETDATE()
                WHERE id = @id
            `;

            await executeQuery(softDeleteQuery, { id });

            res.json({
                success: true,
                message: 'Trabajador desactivado exitosamente'
            });

        } catch (error) {
            console.error('Error eliminando trabajador:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Reactivar trabajador
    reactivate: async (req, res) => {
        try {
            const { id } = req.params;

            // Verificar que el trabajador existe
            const checkQuery = 'SELECT id, activo FROM trabajador WHERE id = @id';
            const checkResult = await executeQuery(checkQuery, { id });

            if (checkResult.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Trabajador no encontrado'
                });
            }

            // Reactivar trabajador
            const reactivateQuery = `
                UPDATE trabajador 
                SET activo = 1, fecha_actualizacion = GETDATE()
                WHERE id = @id
            `;

            await executeQuery(reactivateQuery, { id });

            res.json({
                success: true,
                message: 'Trabajador reactivado exitosamente'
            });

        } catch (error) {
            console.error('Error reactivando trabajador:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Obtener roles disponibles
    getRoles: async (req, res) => {
        try {
            console.log('🔍 Iniciando obtención de roles...');
            
            // Verificar si la tabla roles existe
            const tableExistsQuery = `
                SELECT COUNT(*) as table_exists 
                FROM INFORMATION_SCHEMA.TABLES 
                WHERE TABLE_NAME = 'roles'
            `;
            
            const tableCheck = await executeQuery(tableExistsQuery);
            console.log('📋 Verificación de tabla roles:', tableCheck.recordset[0]);
            
            if (tableCheck.recordset[0].table_exists === 0) {
                console.log('❌ La tabla roles no existe');
                return res.status(500).json({
                    success: false,
                    message: 'La tabla roles no existe en la base de datos'
                });
            }

            const query = 'SELECT id, nombre, descripcion FROM roles WHERE activo = 1 ORDER BY nombre';
            console.log('🔍 Ejecutando query roles:', query);
            
            const result = await executeQuery(query);
            console.log('✅ Roles obtenidos:', result.recordset);

            res.json({
                success: true,
                message: 'Roles obtenidos exitosamente',
                data: result.recordset || []
            });

        } catch (error) {
            console.error('❌ Error obteniendo roles:', error);
            console.error('❌ Error completo:', error.message);
            
            res.status(500).json({
                success: false,
                message: `Error interno del servidor: ${error.message}`
            });
        }
    },

    // Obtener rutas disponibles
    getRutas: async (req, res) => {
        try {
            console.log('🔍 Iniciando obtención de rutas...');
            
            // Verificar si la tabla rutas existe
            const tableExistsQuery = `
                SELECT COUNT(*) as table_exists 
                FROM INFORMATION_SCHEMA.TABLES 
                WHERE TABLE_NAME = 'rutas'
            `;
            
            const tableCheck = await executeQuery(tableExistsQuery);
            console.log('📋 Verificación de tabla rutas:', tableCheck.recordset[0]);
            
            if (tableCheck.recordset[0].table_exists === 0) {
                console.log('❌ La tabla rutas no existe');
                return res.status(500).json({
                    success: false,
                    message: 'La tabla rutas no existe en la base de datos. Ejecuta el script FIX-RUTAS-ERROR.sql'
                });
            }

            // Consultar rutas
            const query = 'SELECT id, nombre, descripcion FROM rutas WHERE activo = 1 ORDER BY nombre';
            console.log('🔍 Ejecutando query:', query);
            
            const result = await executeQuery(query);
            console.log('✅ Resultado obtenido:', result.recordset);

            res.json({
                success: true,
                message: 'Rutas obtenidas exitosamente',
                data: result.recordset || []
            });

        } catch (error) {
            console.error('❌ Error obteniendo rutas:', error);
            console.error('❌ Error completo:', error.message);
            console.error('❌ Stack trace:', error.stack);
            
            res.status(500).json({
                success: false,
                message: `Error interno del servidor: ${error.message}`
            });
        }
    },

    // Obtener estadísticas de trabajadores
    getStats: async (req, res) => {
        try {
            const statsQuery = `
                SELECT 
                    COUNT(*) as total_trabajadores,
                    SUM(CASE WHEN activo = 1 THEN 1 ELSE 0 END) as activos,
                    SUM(CASE WHEN activo = 0 THEN 1 ELSE 0 END) as inactivos,
                    COUNT(DISTINCT roles_id) as roles_distintos,
                    COUNT(DISTINCT rutas_id) as rutas_distintas
                FROM trabajador
            `;

            const roleStatsQuery = `
                SELECT 
                    r.nombre as rol,
                    COUNT(t.id) as cantidad
                FROM roles r
                LEFT JOIN trabajador t ON r.id = t.roles_id AND t.activo = 1
                GROUP BY r.id, r.nombre
                ORDER BY cantidad DESC
            `;

            const [statsResult, roleStatsResult] = await Promise.all([
                executeQuery(statsQuery),
                executeQuery(roleStatsQuery)
            ]);

            const stats = statsResult.recordset[0];
            const roleStats = roleStatsResult.recordset;

            res.json({
                success: true,
                message: 'Estadísticas obtenidas exitosamente',
                data: {
                    resumen: stats,
                    por_rol: roleStats
                }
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

module.exports = trabajadorController;