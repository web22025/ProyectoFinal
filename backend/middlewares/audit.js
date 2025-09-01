const auditoriaController = require('../controllers/auditoriaController');

// Middleware para registrar automáticamente eventos de auditoría
const auditMiddleware = (config = {}) => {
    const {
        action = 'ACCESS',
        table = null,
        description = null,
        level = auditoriaController.AUDIT_LEVELS.LOW,
        extractRecordId = null, // Función para extraer ID del registro
        includeRequestData = false,
        includeResponseData = false
    } = config;

    return async (req, res, next) => {
        const originalSend = res.send;
        let responseData = null;

        // Interceptar la respuesta si se solicita
        if (includeResponseData) {
            res.send = function(data) {
                try {
                    responseData = typeof data === 'string' ? JSON.parse(data) : data;
                } catch (error) {
                    responseData = data;
                }
                return originalSend.call(this, data);
            };
        }

        // Continuar con el siguiente middleware
        next();

        // Registrar auditoría después de que la respuesta se haya enviado
        res.on('finish', async () => {
            try {
                // Solo auditar si la respuesta fue exitosa (códigos 2xx)
                if (res.statusCode >= 200 && res.statusCode < 300) {
                    const auditData = {
                        usuario_id: req.user ? req.user.id : null,
                        accion: action,
                        tabla_afectada: table,
                        descripcion: description || `${req.method} ${req.originalUrl}`,
                        nivel: level,
                        ip_address: req.ip || req.connection.remoteAddress,
                        user_agent: req.get('User-Agent')
                    };

                    // Extraer ID del registro si se proporciona función
                    if (extractRecordId && typeof extractRecordId === 'function') {
                        try {
                            auditData.registro_id = extractRecordId(req, res, responseData);
                        } catch (error) {
                            console.warn('Error extrayendo ID del registro para auditoría:', error.message);
                        }
                    }

                    // Incluir datos de la request si se solicita
                    if (includeRequestData) {
                        auditData.datos_nuevos = {
                            method: req.method,
                            url: req.originalUrl,
                            params: req.params,
                            query: req.query,
                            body: req.body
                        };
                    }

                    // Incluir datos de la respuesta si se solicita
                    if (includeResponseData && responseData) {
                        auditData.datos_nuevos = {
                            ...auditData.datos_nuevos,
                            response: responseData
                        };
                    }

                    // Registrar la auditoría
                    await auditoriaController.logAudit(auditData);
                }
            } catch (error) {
                console.error('Error en middleware de auditoría:', error);
                // No interrumpir el flujo por errores de auditoría
            }
        });
    };
};

// Middleware específico para auditoría de login
const auditLogin = async (req, res, next) => {
    const originalSend = res.send;
    
    res.send = function(data) {
        // Interceptar la respuesta
        let responseData;
        try {
            responseData = typeof data === 'string' ? JSON.parse(data) : data;
        } catch (error) {
            responseData = data;
        }

        // Si el login fue exitoso, registrar auditoría
        if (res.statusCode === 200 && responseData.success) {
            setImmediate(async () => {
                try {
                    const user = responseData.data?.user;
                    await auditoriaController.logAudit({
                        usuario_id: user?.id,
                        accion: auditoriaController.AUDIT_ACTIONS.LOGIN,
                        descripcion: `Login exitoso para usuario: ${user?.username}`,
                        nivel: auditoriaController.AUDIT_LEVELS.MEDIUM,
                        ip_address: req.ip || req.connection.remoteAddress,
                        user_agent: req.get('User-Agent')
                    });
                } catch (error) {
                    console.error('Error auditando login:', error);
                }
            });
        } else if (res.statusCode === 401) {
            // Registrar intento de login fallido
            setImmediate(async () => {
                try {
                    await auditoriaController.logAudit({
                        accion: auditoriaController.AUDIT_ACTIONS.LOGIN,
                        descripcion: `Intento de login fallido desde IP: ${req.ip}, Usuario: ${req.body?.username || 'desconocido'}`,
                        nivel: auditoriaController.AUDIT_LEVELS.HIGH,
                        ip_address: req.ip || req.connection.remoteAddress,
                        user_agent: req.get('User-Agent')
                    });
                } catch (error) {
                    console.error('Error auditando login fallido:', error);
                }
            });
        }

        return originalSend.call(this, data);
    };

    next();
};

// Middleware para auditoría de cambios de datos (CREATE, UPDATE, DELETE)
const auditDataChange = (tableName, options = {}) => {
    const {
        extractRecordId = (req, res, responseData) => {
            return req.params.id || req.params.codigo || responseData?.data?.id;
        },
        extractOldData = null,
        extractNewData = null,
        level = auditoriaController.AUDIT_LEVELS.MEDIUM
    } = options;

    return async (req, res, next) => {
        const originalSend = res.send;
        let responseData = null;

        // Interceptar respuesta
        res.send = function(data) {
            try {
                responseData = typeof data === 'string' ? JSON.parse(data) : data;
            } catch (error) {
                responseData = data;
            }
            return originalSend.call(this, data);
        };

        next();

        // Registrar auditoría después de la respuesta
        res.on('finish', async () => {
            try {
                if (res.statusCode >= 200 && res.statusCode < 300 && req.user) {
                    let action;
                    let description;

                    // Determinar acción basada en método HTTP
                    switch (req.method.toUpperCase()) {
                        case 'POST':
                            action = auditoriaController.AUDIT_ACTIONS.CREATE;
                            description = `Creado nuevo registro en ${tableName}`;
                            break;
                        case 'PUT':
                        case 'PATCH':
                            action = auditoriaController.AUDIT_ACTIONS.UPDATE;
                            description = `Actualizado registro en ${tableName}`;
                            break;
                        case 'DELETE':
                            action = auditoriaController.AUDIT_ACTIONS.DELETE;
                            description = `Eliminado registro en ${tableName}`;
                            break;
                        default:
                            return; // No auditar otros métodos
                    }

                    const auditData = {
                        usuario_id: req.user.id,
                        accion: action,
                        tabla_afectada: tableName,
                        descripcion: description,
                        nivel: level,
                        ip_address: req.ip || req.connection.remoteAddress,
                        user_agent: req.get('User-Agent')
                    };

                    // Extraer ID del registro
                    if (extractRecordId) {
                        try {
                            auditData.registro_id = extractRecordId(req, res, responseData);
                        } catch (error) {
                            console.warn('Error extrayendo ID para auditoría:', error.message);
                        }
                    }

                    // Extraer datos anteriores (para UPDATE y DELETE)
                    if (extractOldData && (action === 'UPDATE' || action === 'DELETE')) {
                        try {
                            auditData.datos_anteriores = extractOldData(req, res, responseData);
                        } catch (error) {
                            console.warn('Error extrayendo datos anteriores para auditoría:', error.message);
                        }
                    }

                    // Extraer datos nuevos (para CREATE y UPDATE)
                    if (extractNewData && (action === 'CREATE' || action === 'UPDATE')) {
                        try {
                            auditData.datos_nuevos = extractNewData(req, res, responseData);
                        } catch (error) {
                            auditData.datos_nuevos = req.body;
                        }
                    } else if (action === 'CREATE' || action === 'UPDATE') {
                        // Datos por defecto
                        auditData.datos_nuevos = req.body;
                    }

                    await auditoriaController.logAudit(auditData);
                }
            } catch (error) {
                console.error('Error en middleware de auditoría de datos:', error);
            }
        });
    };
};

// Middleware para auditar cambios de contraseña
const auditPasswordChange = async (req, res, next) => {
    const originalSend = res.send;
    
    res.send = function(data) {
        let responseData;
        try {
            responseData = typeof data === 'string' ? JSON.parse(data) : data;
        } catch (error) {
            responseData = data;
        }

        if (res.statusCode === 200 && responseData.success && req.user) {
            setImmediate(async () => {
                try {
                    await auditoriaController.logAudit({
                        usuario_id: req.user.id,
                        accion: auditoriaController.AUDIT_ACTIONS.PASSWORD_CHANGE,
                        tabla_afectada: 'trabajador',
                        registro_id: req.params.id || req.user.id,
                        descripcion: `Cambio de contraseña para usuario ID: ${req.params.id || req.user.id}`,
                        nivel: auditoriaController.AUDIT_LEVELS.HIGH,
                        ip_address: req.ip || req.connection.remoteAddress,
                        user_agent: req.get('User-Agent')
                    });
                } catch (error) {
                    console.error('Error auditando cambio de contraseña:', error);
                }
            });
        }

        return originalSend.call(this, data);
    };

    next();
};

// Middleware para auditar cambios de permisos
const auditPermissionChange = async (req, res, next) => {
    const originalSend = res.send;
    
    res.send = function(data) {
        let responseData;
        try {
            responseData = typeof data === 'string' ? JSON.parse(data) : data;
        } catch (error) {
            responseData = data;
        }

        if (res.statusCode === 200 && responseData.success && req.user) {
            setImmediate(async () => {
                try {
                    const description = req.method === 'POST' ? 
                        'Creado nuevo rol con permisos' : 
                        'Modificados permisos de rol existente';
                    
                    await auditoriaController.logAudit({
                        usuario_id: req.user.id,
                        accion: auditoriaController.AUDIT_ACTIONS.PERMISSION_CHANGE,
                        tabla_afectada: req.method === 'POST' ? 'roles' : 'user_roles',
                        registro_id: req.params.id || responseData.data?.id,
                        descripcion: description,
                        datos_nuevos: {
                            permissions: req.body.permissions,
                            role_name: req.body.nombre
                        },
                        nivel: auditoriaController.AUDIT_LEVELS.CRITICAL,
                        ip_address: req.ip || req.connection.remoteAddress,
                        user_agent: req.get('User-Agent')
                    });
                } catch (error) {
                    console.error('Error auditando cambio de permisos:', error);
                }
            });
        }

        return originalSend.call(this, data);
    };

    next();
};

// Función helper para extraer IP real considerando proxies
const getClientIP = (req) => {
    return req.ip || 
           req.connection.remoteAddress || 
           req.socket.remoteAddress ||
           (req.connection.socket ? req.connection.socket.remoteAddress : null) ||
           req.headers['x-forwarded-for']?.split(',')[0] ||
           req.headers['x-real-ip'];
};

// Middleware para agregar información de auditoría al request
const enrichAuditContext = (req, res, next) => {
    req.auditContext = {
        ip: getClientIP(req),
        userAgent: req.get('User-Agent'),
        timestamp: new Date().toISOString(),
        method: req.method,
        url: req.originalUrl,
        userId: req.user ? req.user.id : null,
        sessionId: req.sessionID
    };
    next();
};

module.exports = {
    auditMiddleware,
    auditLogin,
    auditDataChange,
    auditPasswordChange,
    auditPermissionChange,
    enrichAuditContext,
    getClientIP
};