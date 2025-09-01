const { executeQuery } = require('../db/connection');

// Definir permisos disponibles en el sistema
const SYSTEM_PERMISSIONS = {
    // Gestión de Adultos Mayores
    'adultos_mayores.read': 'Ver adultos mayores',
    'adultos_mayores.create': 'Crear adultos mayores',
    'adultos_mayores.update': 'Actualizar adultos mayores', 
    'adultos_mayores.delete': 'Eliminar adultos mayores',
    'adultos_mayores.stats': 'Ver estadísticas de adultos mayores',

    // Gestión de Medicamentos
    'medicamentos.read': 'Ver medicamentos',
    'medicamentos.create': 'Crear medicamentos',
    'medicamentos.update': 'Actualizar medicamentos',
    'medicamentos.delete': 'Eliminar medicamentos',
    'medicamentos.expiring': 'Ver medicamentos próximos a vencer',

    // Gestión de Visitas
    'visitas.read': 'Ver visitas',
    'visitas.create': 'Crear visitas',
    'visitas.update': 'Actualizar visitas',
    'visitas.delete': 'Eliminar visitas',
    'visitas.entry': 'Registrar entradas',
    'visitas.exit': 'Registrar salidas',

    // Gestión de Pagos
    'pagos.read': 'Ver pagos',
    'pagos.create': 'Crear pagos',
    'pagos.update': 'Actualizar pagos',
    'pagos.delete': 'Eliminar pagos',
    'pagos.mark_paid': 'Marcar como pagado',
    'pagos.financial_summary': 'Ver resumen financiero',

    // Gestión de Trabajadores
    'trabajadores.read': 'Ver trabajadores',
    'trabajadores.create': 'Crear trabajadores',
    'trabajadores.update': 'Actualizar trabajadores',
    'trabajadores.delete': 'Eliminar trabajadores',
    'trabajadores.reactivate': 'Reactivar trabajadores',
    'trabajadores.stats': 'Ver estadísticas de trabajadores',

    // Gestión de Roles y Permisos
    'roles.read': 'Ver roles',
    'roles.create': 'Crear roles',
    'roles.update': 'Actualizar roles',
    'roles.delete': 'Eliminar roles',
    'roles.manage_permissions': 'Gestionar permisos',

    // Gestión de Alertas
    'alertas.read': 'Ver alertas',
    'alertas.create': 'Crear alertas',
    'alertas.update': 'Actualizar alertas',
    'alertas.mark_viewed': 'Marcar alertas como vistas',

    // Gestión de Historiales Médicos
    'historial_medico.read': 'Ver historial médico',
    'historial_medico.create': 'Crear historial médico',
    'historial_medico.update': 'Actualizar historial médico',
    'historial_medico.delete': 'Eliminar historial médico',

    // Gestión de Imágenes
    'imagenes.read': 'Ver imágenes',
    'imagenes.upload': 'Subir imágenes',
    'imagenes.delete': 'Eliminar imágenes',

    // Gestión de Contactos Familiares
    'contactos_familiares.read': 'Ver contactos familiares',
    'contactos_familiares.create': 'Crear contactos familiares',
    'contactos_familiares.update': 'Actualizar contactos familiares',
    'contactos_familiares.delete': 'Eliminar contactos familiares',

    // Administración del Sistema
    'admin.full_access': 'Acceso completo de administrador',
    'admin.system_settings': 'Configuración del sistema',
    'admin.user_management': 'Gestión de usuarios',
    'admin.audit_logs': 'Ver registros de auditoría'
};

const rolesController = {
    // Obtener todos los roles
    getAll: async (req, res) => {
        try {
            const { page = 1, limit = 10, search = '', includePermissions = false } = req.query;
            const offset = (page - 1) * limit;

            let whereClause = '';
            const params = {};

            if (search) {
                whereClause += ' AND (r.nombre LIKE @search OR r.descripcion LIKE @search)';
                params.search = `%${search}%`;
            }

            // Consulta principal para roles
            const query = `
                SELECT 
                    r.id,
                    r.nombre,
                    r.descripcion,
                    r.activo,
                    r.fecha_creacion,
                    r.fecha_actualizacion,
                    COUNT(t.id) as trabajadores_asignados
                FROM roles r
                LEFT JOIN trabajador t ON r.id = t.roles_id AND t.activo = 1
                WHERE 1=1 ${whereClause}
                GROUP BY r.id, r.nombre, r.descripcion, r.activo, r.fecha_creacion, r.fecha_actualizacion
                ORDER BY r.nombre
                OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
            `;

            params.offset = offset;
            params.limit = parseInt(limit);

            // Consulta para obtener total
            const countQuery = `
                SELECT COUNT(*) as total
                FROM roles r
                WHERE 1=1 ${whereClause}
            `;

            const [result, countResult] = await Promise.all([
                executeQuery(query, params),
                executeQuery(countQuery, { search: params.search })
            ]);

            let roles = result.recordset;

            // Si se solicitan permisos, obtenerlos para cada rol
            if (includePermissions === 'true') {
                for (let role of roles) {
                    const permissionsQuery = `
                        SELECT permissions 
                        FROM user_roles 
                        WHERE role_id = @role_id
                    `;
                    const permissionsResult = await executeQuery(permissionsQuery, { role_id: role.id });
                    
                    if (permissionsResult.recordset.length > 0) {
                        try {
                            role.permissions = JSON.parse(permissionsResult.recordset[0].permissions || '[]');
                        } catch (error) {
                            role.permissions = [];
                        }
                    } else {
                        role.permissions = [];
                    }
                }
            }

            const total = countResult.recordset[0].total;
            const totalPages = Math.ceil(total / limit);

            res.json({
                success: true,
                message: 'Roles obtenidos exitosamente',
                data: {
                    roles,
                    pagination: {
                        current_page: parseInt(page),
                        total_pages: totalPages,
                        total_records: total,
                        records_per_page: parseInt(limit)
                    }
                }
            });

        } catch (error) {
            console.error('Error obteniendo roles:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Obtener rol por ID
    getById: async (req, res) => {
        try {
            const { id } = req.params;

            const query = `
                SELECT 
                    r.id,
                    r.nombre,
                    r.descripcion,
                    r.activo,
                    r.fecha_creacion,
                    r.fecha_actualizacion,
                    COUNT(t.id) as trabajadores_asignados
                FROM roles r
                LEFT JOIN trabajador t ON r.id = t.roles_id AND t.activo = 1
                WHERE r.id = @id
                GROUP BY r.id, r.nombre, r.descripcion, r.activo, r.fecha_creacion, r.fecha_actualizacion
            `;

            const result = await executeQuery(query, { id });

            if (!result.recordset || result.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Rol no encontrado'
                });
            }

            const role = result.recordset[0];

            // Obtener permisos del rol
            const permissionsQuery = `
                SELECT permissions, description
                FROM user_roles 
                WHERE role_id = @role_id
            `;
            const permissionsResult = await executeQuery(permissionsQuery, { role_id: id });
            
            if (permissionsResult.recordset.length > 0) {
                try {
                    role.permissions = JSON.parse(permissionsResult.recordset[0].permissions || '[]');
                    role.user_role_description = permissionsResult.recordset[0].description;
                } catch (error) {
                    role.permissions = [];
                    role.user_role_description = '';
                }
            } else {
                role.permissions = [];
                role.user_role_description = '';
            }

            res.json({
                success: true,
                message: 'Rol obtenido exitosamente',
                data: role
            });

        } catch (error) {
            console.error('Error obteniendo rol:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Crear nuevo rol
    create: async (req, res) => {
        try {
            const {
                nombre,
                descripcion,
                permissions = [],
                user_role_description = '',
                activo = true
            } = req.body;

            // Validaciones básicas
            if (!nombre) {
                return res.status(400).json({
                    success: false,
                    message: 'El nombre del rol es requerido'
                });
            }

            // Verificar que no exista un rol con el mismo nombre
            const checkQuery = 'SELECT id FROM roles WHERE nombre = @nombre';
            const checkResult = await executeQuery(checkQuery, { nombre });

            if (checkResult.recordset.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: 'Ya existe un rol con este nombre'
                });
            }

            // Validar permisos
            const invalidPermissions = permissions.filter(perm => !SYSTEM_PERMISSIONS[perm]);
            if (invalidPermissions.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: `Permisos inválidos: ${invalidPermissions.join(', ')}`
                });
            }

            // Crear el rol en la tabla roles
            const insertRoleQuery = `
                INSERT INTO roles (nombre, descripcion, activo, fecha_creacion, fecha_actualizacion)
                OUTPUT INSERTED.id
                VALUES (@nombre, @descripcion, @activo, GETDATE(), GETDATE())
            `;

            const roleResult = await executeQuery(insertRoleQuery, {
                nombre,
                descripcion,
                activo
            });

            const newRoleId = roleResult.recordset[0].id;

            // Crear entrada en user_roles con permisos
            const insertUserRoleQuery = `
                INSERT INTO user_roles (role_id, description, permissions, fecha_creacion, fecha_actualizacion)
                VALUES (@role_id, @description, @permissions, GETDATE(), GETDATE())
            `;

            await executeQuery(insertUserRoleQuery, {
                role_id: newRoleId,
                description: user_role_description,
                permissions: JSON.stringify(permissions)
            });

            // Obtener el rol creado
            const getCreatedQuery = `
                SELECT 
                    r.id, r.nombre, r.descripcion, r.activo, r.fecha_creacion,
                    ur.description as user_role_description,
                    ur.permissions
                FROM roles r
                LEFT JOIN user_roles ur ON r.id = ur.role_id
                WHERE r.id = @id
            `;

            const createdResult = await executeQuery(getCreatedQuery, { id: newRoleId });
            const createdRole = createdResult.recordset[0];

            try {
                createdRole.permissions = JSON.parse(createdRole.permissions || '[]');
            } catch (error) {
                createdRole.permissions = [];
            }

            res.status(201).json({
                success: true,
                message: 'Rol creado exitosamente',
                data: createdRole
            });

        } catch (error) {
            console.error('Error creando rol:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Actualizar rol
    update: async (req, res) => {
        try {
            const { id } = req.params;
            const {
                nombre,
                descripcion,
                permissions,
                user_role_description,
                activo
            } = req.body;

            // Verificar que el rol existe
            const checkQuery = 'SELECT id FROM roles WHERE id = @id';
            const checkResult = await executeQuery(checkQuery, { id });

            if (checkResult.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Rol no encontrado'
                });
            }

            // Verificar duplicado de nombre (excluyendo el actual)
            if (nombre) {
                const duplicateQuery = 'SELECT id FROM roles WHERE nombre = @nombre AND id != @id';
                const duplicateResult = await executeQuery(duplicateQuery, { nombre, id });

                if (duplicateResult.recordset.length > 0) {
                    return res.status(409).json({
                        success: false,
                        message: 'Ya existe otro rol con este nombre'
                    });
                }
            }

            // Validar permisos si se proporcionan
            if (permissions && Array.isArray(permissions)) {
                const invalidPermissions = permissions.filter(perm => !SYSTEM_PERMISSIONS[perm]);
                if (invalidPermissions.length > 0) {
                    return res.status(400).json({
                        success: false,
                        message: `Permisos inválidos: ${invalidPermissions.join(', ')}`
                    });
                }
            }

            // Actualizar tabla roles
            const updateRoleFields = [];
            const roleParams = { id };

            if (nombre !== undefined) {
                updateRoleFields.push('nombre = @nombre');
                roleParams.nombre = nombre;
            }
            if (descripcion !== undefined) {
                updateRoleFields.push('descripcion = @descripcion');
                roleParams.descripcion = descripcion;
            }
            if (activo !== undefined) {
                updateRoleFields.push('activo = @activo');
                roleParams.activo = activo;
            }

            if (updateRoleFields.length > 0) {
                updateRoleFields.push('fecha_actualizacion = GETDATE()');
                const updateRoleQuery = `
                    UPDATE roles 
                    SET ${updateRoleFields.join(', ')}
                    WHERE id = @id
                `;
                await executeQuery(updateRoleQuery, roleParams);
            }

            // Actualizar user_roles si hay cambios en permisos o descripción
            if (permissions !== undefined || user_role_description !== undefined) {
                // Verificar si existe entrada en user_roles
                const userRoleExistsQuery = 'SELECT role_id FROM user_roles WHERE role_id = @role_id';
                const userRoleExists = await executeQuery(userRoleExistsQuery, { role_id: id });

                if (userRoleExists.recordset.length > 0) {
                    // Actualizar existente
                    const updateUserRoleFields = [];
                    const userRoleParams = { role_id: id };

                    if (permissions !== undefined) {
                        updateUserRoleFields.push('permissions = @permissions');
                        userRoleParams.permissions = JSON.stringify(permissions);
                    }
                    if (user_role_description !== undefined) {
                        updateUserRoleFields.push('description = @description');
                        userRoleParams.description = user_role_description;
                    }

                    if (updateUserRoleFields.length > 0) {
                        updateUserRoleFields.push('fecha_actualizacion = GETDATE()');
                        const updateUserRoleQuery = `
                            UPDATE user_roles 
                            SET ${updateUserRoleFields.join(', ')}
                            WHERE role_id = @role_id
                        `;
                        await executeQuery(updateUserRoleQuery, userRoleParams);
                    }
                } else {
                    // Crear nueva entrada
                    const insertUserRoleQuery = `
                        INSERT INTO user_roles (role_id, description, permissions, fecha_creacion, fecha_actualizacion)
                        VALUES (@role_id, @description, @permissions, GETDATE(), GETDATE())
                    `;
                    await executeQuery(insertUserRoleQuery, {
                        role_id: id,
                        description: user_role_description || '',
                        permissions: JSON.stringify(permissions || [])
                    });
                }
            }

            // Obtener el rol actualizado
            const getUpdatedQuery = `
                SELECT 
                    r.id, r.nombre, r.descripcion, r.activo, r.fecha_actualizacion,
                    ur.description as user_role_description,
                    ur.permissions
                FROM roles r
                LEFT JOIN user_roles ur ON r.id = ur.role_id
                WHERE r.id = @id
            `;

            const updatedResult = await executeQuery(getUpdatedQuery, { id });
            const updatedRole = updatedResult.recordset[0];

            try {
                updatedRole.permissions = JSON.parse(updatedRole.permissions || '[]');
            } catch (error) {
                updatedRole.permissions = [];
            }

            res.json({
                success: true,
                message: 'Rol actualizado exitosamente',
                data: updatedRole
            });

        } catch (error) {
            console.error('Error actualizando rol:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Eliminar rol (soft delete)
    delete: async (req, res) => {
        try {
            const { id } = req.params;

            // Verificar que el rol existe
            const checkQuery = 'SELECT id, nombre FROM roles WHERE id = @id';
            const checkResult = await executeQuery(checkQuery, { id });

            if (checkResult.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Rol no encontrado'
                });
            }

            // Verificar si hay trabajadores asignados a este rol
            const workersQuery = 'SELECT COUNT(*) as count FROM trabajador WHERE roles_id = @id AND activo = 1';
            const workersResult = await executeQuery(workersQuery, { id });

            if (workersResult.recordset[0].count > 0) {
                return res.status(409).json({
                    success: false,
                    message: 'No se puede eliminar el rol porque tiene trabajadores asignados activos'
                });
            }

            // Realizar soft delete
            const softDeleteQuery = `
                UPDATE roles 
                SET activo = 0, fecha_actualizacion = GETDATE()
                WHERE id = @id
            `;

            await executeQuery(softDeleteQuery, { id });

            res.json({
                success: true,
                message: 'Rol desactivado exitosamente'
            });

        } catch (error) {
            console.error('Error eliminando rol:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Reactivar rol
    reactivate: async (req, res) => {
        try {
            const { id } = req.params;

            // Verificar que el rol existe
            const checkQuery = 'SELECT id FROM roles WHERE id = @id';
            const checkResult = await executeQuery(checkQuery, { id });

            if (checkResult.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Rol no encontrado'
                });
            }

            // Reactivar rol
            const reactivateQuery = `
                UPDATE roles 
                SET activo = 1, fecha_actualizacion = GETDATE()
                WHERE id = @id
            `;

            await executeQuery(reactivateQuery, { id });

            res.json({
                success: true,
                message: 'Rol reactivado exitosamente'
            });

        } catch (error) {
            console.error('Error reactivando rol:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Obtener todos los permisos disponibles del sistema
    getSystemPermissions: async (req, res) => {
        try {
            // Organizar permisos por módulos
            const permissionsByModule = {};

            Object.keys(SYSTEM_PERMISSIONS).forEach(permission => {
                const [module, action] = permission.split('.');
                if (!permissionsByModule[module]) {
                    permissionsByModule[module] = [];
                }
                permissionsByModule[module].push({
                    key: permission,
                    name: SYSTEM_PERMISSIONS[permission],
                    action: action
                });
            });

            // Convert SYSTEM_PERMISSIONS object to array format for frontend compatibility
            const permissionsArray = Object.keys(SYSTEM_PERMISSIONS).map(key => ({
                key: key,
                name: SYSTEM_PERMISSIONS[key],
                module: key.split('.')[0],
                action: key.split('.')[1]
            }));

            res.json({
                success: true,
                message: 'Permisos del sistema obtenidos exitosamente',
                data: {
                    permissions_by_module: permissionsByModule,
                    all_permissions: SYSTEM_PERMISSIONS,
                    permissions_array: permissionsArray, // Add array version for frontend
                    permissions: permissionsArray // Alternative name that frontend might expect
                }
            });

        } catch (error) {
            console.error('Error obteniendo permisos del sistema:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Verificar si un usuario tiene un permiso específico
    hasPermission: async (req, res) => {
        try {
            const { userId, permission } = req.params;

            if (!SYSTEM_PERMISSIONS[permission]) {
                return res.status(400).json({
                    success: false,
                    message: 'Permiso no válido'
                });
            }

            // Obtener el rol del usuario desde trabajador
            const userQuery = `
                SELECT t.roles_id 
                FROM trabajador t 
                WHERE t.id = @user_id AND t.activo = 1
            `;

            const userResult = await executeQuery(userQuery, { user_id: userId });

            if (userResult.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Usuario no encontrado o inactivo'
                });
            }

            const roleId = userResult.recordset[0].roles_id;

            // Obtener permisos del rol
            const permissionsQuery = `
                SELECT permissions 
                FROM user_roles 
                WHERE role_id = @role_id
            `;

            const permissionsResult = await executeQuery(permissionsQuery, { role_id: roleId });

            let hasPermission = false;
            if (permissionsResult.recordset.length > 0) {
                try {
                    const userPermissions = JSON.parse(permissionsResult.recordset[0].permissions || '[]');
                    hasPermission = userPermissions.includes(permission) || userPermissions.includes('admin.full_access');
                } catch (error) {
                    hasPermission = false;
                }
            }

            res.json({
                success: true,
                message: 'Verificación de permiso completada',
                data: {
                    user_id: userId,
                    permission,
                    has_permission: hasPermission
                }
            });

        } catch (error) {
            console.error('Error verificando permiso:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Obtener estadísticas de roles
    getStats: async (req, res) => {
        try {
            const statsQuery = `
                SELECT 
                    COUNT(*) as total_roles,
                    SUM(CASE WHEN activo = 1 THEN 1 ELSE 0 END) as roles_activos,
                    SUM(CASE WHEN activo = 0 THEN 1 ELSE 0 END) as roles_inactivos
                FROM roles
            `;

            const roleUsageQuery = `
                SELECT 
                    r.nombre as rol,
                    COUNT(t.id) as trabajadores_asignados
                FROM roles r
                LEFT JOIN trabajador t ON r.id = t.roles_id AND t.activo = 1
                WHERE r.activo = 1
                GROUP BY r.id, r.nombre
                ORDER BY trabajadores_asignados DESC
            `;

            const [statsResult, roleUsageResult] = await Promise.all([
                executeQuery(statsQuery),
                executeQuery(roleUsageQuery)
            ]);

            res.json({
                success: true,
                message: 'Estadísticas obtenidas exitosamente',
                data: {
                    resumen: statsResult.recordset[0],
                    uso_por_rol: roleUsageResult.recordset,
                    permisos_disponibles: Object.keys(SYSTEM_PERMISSIONS).length
                }
            });

        } catch (error) {
            console.error('Error obteniendo estadísticas:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Clonar rol (crear copia con diferentes permisos)
    clone: async (req, res) => {
        try {
            const { id } = req.params;
            const { nuevo_nombre, nuevo_descripcion, modificar_permisos } = req.body;

            if (!nuevo_nombre) {
                return res.status(400).json({
                    success: false,
                    message: 'El nombre del nuevo rol es requerido'
                });
            }

            // Verificar que el rol origen existe
            const sourceQuery = `
                SELECT r.*, ur.description, ur.permissions
                FROM roles r
                LEFT JOIN user_roles ur ON r.id = ur.role_id
                WHERE r.id = @id
            `;

            const sourceResult = await executeQuery(sourceQuery, { id });

            if (sourceResult.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Rol origen no encontrado'
                });
            }

            const sourceRole = sourceResult.recordset[0];

            // Verificar que no existe rol con el nuevo nombre
            const checkQuery = 'SELECT id FROM roles WHERE nombre = @nombre';
            const checkResult = await executeQuery(checkQuery, { nombre: nuevo_nombre });

            if (checkResult.recordset.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: 'Ya existe un rol con este nombre'
                });
            }

            let permissions = [];
            try {
                permissions = JSON.parse(sourceRole.permissions || '[]');
                if (modificar_permisos && Array.isArray(modificar_permisos)) {
                    permissions = modificar_permisos;
                }
            } catch (error) {
                permissions = modificar_permisos || [];
            }

            // Crear el nuevo rol
            const createData = {
                nombre: nuevo_nombre,
                descripcion: nuevo_descripcion || sourceRole.descripcion,
                permissions,
                user_role_description: sourceRole.description,
                activo: true
            };

            // Reutilizar la función create
            req.body = createData;
            await rolesController.create(req, res);

        } catch (error) {
            console.error('Error clonando rol:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    }
};

module.exports = rolesController;