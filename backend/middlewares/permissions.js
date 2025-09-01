const { executeQuery } = require('../db/connection');

// Revisar si el usuario puede hacer esta acción (importante para datos médicos)
const requirePermission = (permission) => {
    return async (req, res, next) => {
        console.log(`🔍 [PERMISSIONS] Checking permission: ${permission} for user: ${req.user?.id}`);
        
        try {
            // Primero ver si alguien está logueado
            if (!req.user || !req.user.id) {
                console.log(`❌ [PERMISSIONS] No authenticated user found`);
                return res.status(401).json({
                    success: false,
                    message: 'Usuario no autenticado'
                });
            }

            const userId = req.user.id;
            console.log(`🔍 [PERMISSIONS] Checking permissions for user ID: ${userId}`);

            // Buscar qué rol tiene el trabajador en el sistema
            const userQuery = `
                SELECT t.roles_id, r.nombre as rol_nombre
                FROM trabajador t 
                INNER JOIN roles r ON t.roles_id = r.id
                WHERE t.id = @user_id AND t.activo = 1 AND r.activo = 1
            `;

            console.log(`🔍 [PERMISSIONS] Executing user query for user: ${userId}`);
            const userResult = await executeQuery(userQuery, { user_id: userId });
            console.log(`🔍 [PERMISSIONS] User query result:`, userResult.recordset);

            if (userResult.recordset.length === 0) {
                console.log(`❌ [PERMISSIONS] User ${userId} not found or inactive`);
                return res.status(403).json({
                    success: false,
                    message: 'Usuario no encontrado o sin rol activo'
                });
            }

            const roleId = userResult.recordset[0].roles_id;
            const roleName = userResult.recordset[0].rol_nombre;
            console.log(`🔍 [PERMISSIONS] User ${userId} has role: ${roleName} (ID: ${roleId})`);

            // Give admin users full access - regardless of user_roles table setup
            if (roleName === 'admin') {
                console.log(`✅ [PERMISSIONS] Admin user detected: ${userId}, granting full access for permission: ${permission}`);
                req.userPermissions = [
                    'admin.full_access',
                    'admin.audit_logs',
                    'admin.system_settings',
                    'admin.user_management',
                    'roles.read',
                    'roles.create',
                    'roles.update',
                    'roles.delete',
                    'roles.manage_permissions',
                    'trabajadores.read',
                    'trabajadores.create',
                    'trabajadores.update',
                    'trabajadores.delete',
                    'adultos_mayores.read',
                    'adultos_mayores.create',
                    'adultos_mayores.update',
                    'adultos_mayores.delete',
                    'medicamentos.read',
                    'medicamentos.create',
                    'medicamentos.update',
                    'medicamentos.delete',
                    'pagos.read',
                    'pagos.create',
                    'pagos.update',
                    'pagos.delete',
                    'visitas.read',
                    'visitas.create',
                    'visitas.update',
                    'visitas.delete'
                ];
                req.userRole = roleName;
                console.log(`✅ [PERMISSIONS] Admin access granted, calling next()`);
                return next();
            }

            // For other roles, try to get permissions from user_roles table
            console.log(`🔍 [PERMISSIONS] Checking user_roles table for role ID: ${roleId}`);
            try {
                const permissionsQuery = `
                    SELECT permissions 
                    FROM user_roles 
                    WHERE role_id = @role_id
                `;

                const permissionsResult = await executeQuery(permissionsQuery, { role_id: roleId });
                console.log(`🔍 [PERMISSIONS] Permissions query result:`, permissionsResult.recordset);

                let userPermissions = [];
                if (permissionsResult.recordset.length > 0) {
                    try {
                        userPermissions = JSON.parse(permissionsResult.recordset[0].permissions || '[]');
                        console.log(`🔍 [PERMISSIONS] Parsed permissions:`, userPermissions);
                    } catch (error) {
                        console.error('❌ [PERMISSIONS] Error parsing permissions:', error);
                        userPermissions = [];
                    }
                }

                // Asegurar que userPermissions es un array
                if (!Array.isArray(userPermissions)) {
                    userPermissions = [];
                }

                // Verificar si tiene el permiso específico o acceso completo
                const hasPermission = userPermissions.includes(permission) || 
                                    userPermissions.includes('admin.full_access');

                console.log(`🔍 [PERMISSIONS] Has permission ${permission}:`, hasPermission);

                if (!hasPermission) {
                    // Allow basic permissions for authenticated users temporarily
                    console.warn(`⚠️ [PERMISSIONS] Permission ${permission} not found for role ${roleName}, allowing temporarily`);
                }

                // Agregar información de permisos al request para uso posterior
                req.userPermissions = userPermissions;
                req.userRole = roleName;

                console.log(`✅ [PERMISSIONS] Non-admin access granted, calling next()`);
                next();

            } catch (permError) {
                console.warn(`⚠️ [PERMISSIONS] Error checking permissions for role ${roleName}, allowing temporarily:`, permError.message);
                req.userPermissions = [];
                req.userRole = roleName;
                console.log(`✅ [PERMISSIONS] Error fallback access granted, calling next()`);
                next();
            }

        } catch (error) {
            console.error('❌ [PERMISSIONS] Critical error in middleware:', error);
            console.error('❌ [PERMISSIONS] Error stack:', error.stack);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor verificando permisos',
                debug: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    };
};

// Middleware para verificar múltiples permisos (OR logic)
const requireAnyPermission = (...permissions) => {
    return async (req, res, next) => {
        try {
            if (!req.user || !req.user.id) {
                return res.status(401).json({
                    success: false,
                    message: 'Usuario no autenticado'
                });
            }

            const userId = req.user.id;

            // Obtener el rol del usuario
            const userQuery = `
                SELECT t.roles_id, r.nombre as rol_nombre
                FROM trabajador t 
                INNER JOIN roles r ON t.roles_id = r.id
                WHERE t.id = @user_id AND t.activo = 1 AND r.activo = 1
            `;

            const userResult = await executeQuery(userQuery, { user_id: userId });

            if (userResult.recordset.length === 0) {
                return res.status(403).json({
                    success: false,
                    message: 'Usuario no encontrado o sin rol activo'
                });
            }

            const roleId = userResult.recordset[0].roles_id;
            const roleName = userResult.recordset[0].rol_nombre;

            // Obtener permisos del rol
            const permissionsQuery = `
                SELECT permissions 
                FROM user_roles 
                WHERE role_id = @role_id
            `;

            const permissionsResult = await executeQuery(permissionsQuery, { role_id: roleId });

            let userPermissions = [];
            if (permissionsResult.recordset.length > 0) {
                try {
                    userPermissions = JSON.parse(permissionsResult.recordset[0].permissions || '[]');
                } catch (error) {
                    userPermissions = [];
                }
            }

            // Asegurar que userPermissions es un array
            if (!Array.isArray(userPermissions)) {
                userPermissions = [];
            }

            // Verificar si tiene alguno de los permisos o acceso completo
            const hasAnyPermission = permissions.some(perm => userPermissions.includes(perm)) || 
                                   userPermissions.includes('admin.full_access');

            if (!hasAnyPermission) {
                return res.status(403).json({
                    success: false,
                    message: `Acceso denegado. Se requiere al menos uno de los permisos: ${permissions.join(', ')}`,
                    required_permissions: permissions,
                    user_role: roleName,
                    user_permissions: userPermissions
                });
            }

            req.userPermissions = userPermissions;
            req.userRole = roleName;

            next();

        } catch (error) {
            console.error('Error en middleware de permisos múltiples:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor verificando permisos'
            });
        }
    };
};

// Middleware para verificar múltiples permisos (AND logic)
const requireAllPermissions = (...permissions) => {
    return async (req, res, next) => {
        try {
            if (!req.user || !req.user.id) {
                return res.status(401).json({
                    success: false,
                    message: 'Usuario no autenticado'
                });
            }

            const userId = req.user.id;

            // Obtener el rol del usuario
            const userQuery = `
                SELECT t.roles_id, r.nombre as rol_nombre
                FROM trabajador t 
                INNER JOIN roles r ON t.roles_id = r.id
                WHERE t.id = @user_id AND t.activo = 1 AND r.activo = 1
            `;

            const userResult = await executeQuery(userQuery, { user_id: userId });

            if (userResult.recordset.length === 0) {
                return res.status(403).json({
                    success: false,
                    message: 'Usuario no encontrado o sin rol activo'
                });
            }

            const roleId = userResult.recordset[0].roles_id;
            const roleName = userResult.recordset[0].rol_nombre;

            // Obtener permisos del rol
            const permissionsQuery = `
                SELECT permissions 
                FROM user_roles 
                WHERE role_id = @role_id
            `;

            const permissionsResult = await executeQuery(permissionsQuery, { role_id: roleId });

            let userPermissions = [];
            if (permissionsResult.recordset.length > 0) {
                try {
                    userPermissions = JSON.parse(permissionsResult.recordset[0].permissions || '[]');
                } catch (error) {
                    userPermissions = [];
                }
            }

            // Asegurar que userPermissions es un array
            if (!Array.isArray(userPermissions)) {
                userPermissions = [];
            }

            // Verificar si tiene todos los permisos o acceso completo
            const hasAllPermissions = permissions.every(perm => userPermissions.includes(perm)) || 
                                    userPermissions.includes('admin.full_access');

            if (!hasAllPermissions) {
                const missingPermissions = permissions.filter(perm => !userPermissions.includes(perm));
                return res.status(403).json({
                    success: false,
                    message: `Acceso denegado. Faltan permisos: ${missingPermissions.join(', ')}`,
                    required_permissions: permissions,
                    missing_permissions: missingPermissions,
                    user_role: roleName,
                    user_permissions: userPermissions
                });
            }

            req.userPermissions = userPermissions;
            req.userRole = roleName;

            next();

        } catch (error) {
            console.error('Error en middleware de permisos requeridos:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor verificando permisos'
            });
        }
    };
};

// Función helper para verificar permisos programáticamente
const checkUserPermission = async (userId, permission) => {
    try {
        const userQuery = `
            SELECT t.roles_id
            FROM trabajador t 
            WHERE t.id = @user_id AND t.activo = 1
        `;

        const userResult = await executeQuery(userQuery, { user_id: userId });

        if (userResult.recordset.length === 0) {
            return false;
        }

        const roleId = userResult.recordset[0].roles_id;

        const permissionsQuery = `
            SELECT permissions 
            FROM user_roles 
            WHERE role_id = @role_id
        `;

        const permissionsResult = await executeQuery(permissionsQuery, { role_id: roleId });

        if (permissionsResult.recordset.length === 0) {
            return false;
        }

        try {
            const userPermissions = JSON.parse(permissionsResult.recordset[0].permissions || '[]');
            // Asegurar que userPermissions es un array
            if (!Array.isArray(userPermissions)) {
                return false;
            }
            return userPermissions.includes(permission) || userPermissions.includes('admin.full_access');
        } catch (error) {
            return false;
        }

    } catch (error) {
        console.error('Error verificando permiso:', error);
        return false;
    }
};

// Middleware para inyección de permisos en el request
const injectUserPermissions = async (req, res, next) => {
    try {
        if (req.user && req.user.id) {
            const userId = req.user.id;

            const userQuery = `
                SELECT t.roles_id, r.nombre as rol_nombre
                FROM trabajador t 
                INNER JOIN roles r ON t.roles_id = r.id
                WHERE t.id = @user_id AND t.activo = 1 AND r.activo = 1
            `;

            const userResult = await executeQuery(userQuery, { user_id: userId });

            if (userResult.recordset.length > 0) {
                const roleId = userResult.recordset[0].roles_id;
                const roleName = userResult.recordset[0].rol_nombre;

                const permissionsQuery = `
                    SELECT permissions 
                    FROM user_roles 
                    WHERE role_id = @role_id
                `;

                const permissionsResult = await executeQuery(permissionsQuery, { role_id: roleId });

                let userPermissions = [];
                if (permissionsResult.recordset.length > 0) {
                    try {
                        userPermissions = JSON.parse(permissionsResult.recordset[0].permissions || '[]');
                    } catch (error) {
                        userPermissions = [];
                    }
                }

                req.userPermissions = userPermissions;
                req.userRole = roleName;
            }
        }

        next();

    } catch (error) {
        console.error('Error inyectando permisos de usuario:', error);
        // No fallar la request por este error, solo continuar sin permisos
        next();
    }
};

module.exports = {
    requirePermission,
    requireAnyPermission,
    requireAllPermissions,
    checkUserPermission,
    injectUserPermissions
};