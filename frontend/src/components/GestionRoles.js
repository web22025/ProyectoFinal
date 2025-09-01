import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { rolesService } from '../services/rolesService';

const GestionRoles = () => {
    const { user, hasRole } = useAuth();
    const [roles, setRoles] = useState([]);
    const [permisos, setPermisos] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    
    // Estados para modales
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [selectedRole, setSelectedRole] = useState(null);
    const [activeTab, setActiveTab] = useState('general');
    
    // Formulario mejorado
    const [formData, setFormData] = useState({
        nombre: '',
        descripcion: '',
        permisos: [],
        plantilla: ''
    });

    // Solo administradores pueden acceder
    const canAccess = hasRole('admin');

    // Plantillas de permisos predefinidos
    const PLANTILLAS_PERMISOS = {
        'admin': {
            nombre: 'Administrador',
            descripcion: 'Acceso completo al sistema',
            permisos: ['*'] // Todos los permisos
        },
        'enfermeria': {
            nombre: 'Personal de Enfermería',
            descripcion: 'Acceso médico completo',
            permisos: [
                'adultos_mayores.read', 'adultos_mayores.create', 'adultos_mayores.update',
                'medicamentos.read', 'medicamentos.create', 'medicamentos.update', 'medicamentos.delete',
                'historial_medico.read', 'historial_medico.create', 'historial_medico.update',
                'revision_diaria.read', 'revision_diaria.create', 'revision_diaria.update',
                'contactos_familiares.read', 'contactos_familiares.create', 'contactos_familiares.update',
                'alertas.read', 'alertas.create', 'alertas.mark_viewed'
            ]
        },
        'medico': {
            nombre: 'Médico',
            descripcion: 'Acceso clínico especializado',
            permisos: [
                'adultos_mayores.read', 'adultos_mayores.update',
                'medicamentos.read', 'medicamentos.create', 'medicamentos.update',
                'historial_medico.read', 'historial_medico.create', 'historial_medico.update',
                'revision_diaria.read', 'revision_diaria.create',
                'alertas.read', 'alertas.create'
            ]
        },
        'recepcionista': {
            nombre: 'Recepcionista',
            descripcion: 'Acceso de recepción y visitas',
            permisos: [
                'adultos_mayores.read',
                'visitas.read', 'visitas.create', 'visitas.update',
                'contactos_familiares.read',
                'trabajadores.read'
            ]
        },
        'auxiliar': {
            nombre: 'Auxiliar de Enfermería',
            descripcion: 'Apoyo en cuidados básicos',
            permisos: [
                'adultos_mayores.read',
                'revision_diaria.read', 'revision_diaria.create',
                'medicamentos.read',
                'alertas.read'
            ]
        }
    };

    // Categorización de permisos
    const CATEGORIAS_PERMISOS = {
        'pacientes': {
            icono: '🏥',
            nombre: 'Gestión de Pacientes',
            permisos: ['adultos_mayores', 'contactos_familiares', 'historial_medico']
        },
        'medico': {
            icono: '💊',
            nombre: 'Gestión Médica',
            permisos: ['medicamentos', 'revision_diaria', 'alertas']
        },
        'operativo': {
            icono: '🚪',
            nombre: 'Operaciones',
            permisos: ['visitas', 'trabajadores']
        },
        'administrativo': {
            icono: '💰',
            nombre: 'Administración',
            permisos: ['pagos', 'roles', 'auditoria']
        },
        'sistema': {
            icono: '⚙️',
            nombre: 'Sistema',
            permisos: ['imagenes', 'reportes', 'configuracion']
        }
    };

    useEffect(() => {
        if (canAccess) {
            loadData();
        }
    }, [canAccess]);

    const loadData = async () => {
        try {
            setLoading(true);
            setError(null);
            
            const [rolesRes, permisosRes, statsRes] = await Promise.all([
                rolesService.getAll(),
                rolesService.getSystemPermissions(),
                rolesService.getStats()
            ]);

            if (rolesRes.success && rolesRes.data) {
                // Backend returns { success: true, data: { roles: [...] } }
                const rolesArray = rolesRes.data.roles || rolesRes.data;
                if (Array.isArray(rolesArray)) {
                    setRoles(rolesArray);
                } else {
                    console.warn('Roles data is not an array:', rolesRes.data);
                    setRoles([]);
                }
            } else {
                console.warn('Roles response failed:', rolesRes);
                setRoles([]);
            }

            if (permisosRes.success && permisosRes.data) {
                // Backend returns { success: true, data: { permissions: [...] } }
                const permisosArray = permisosRes.data.permissions || 
                                    permisosRes.data.permissions_array || 
                                    permisosRes.data;
                if (Array.isArray(permisosArray)) {
                    // Convert to simple array of strings if needed
                    const permisosSimples = permisosArray.map(p => 
                        typeof p === 'string' ? p : p.key || p
                    );
                    setPermisos(permisosSimples);
                } else {
                    console.warn('Permisos data is not an array:', permisosRes.data);
                    setPermisos([]);
                }
            } else {
                console.warn('Permisos response failed:', permisosRes);
                setPermisos([]);
            }

            if (statsRes.success) {
                setStats(statsRes.data);
            }

        } catch (err) {
            setError('Error cargando datos de roles');
            console.error('Error:', err);
            // Asegurar que los estados sean arrays vacíos en caso de error
            setRoles([]);
            setPermisos([]);
            setStats(null);
        } finally {
            setLoading(false);
        }
    };

    const aplicarPlantilla = (plantillaKey) => {
        const plantilla = PLANTILLAS_PERMISOS[plantillaKey];
        if (plantilla) {
            setFormData({
                ...formData,
                nombre: plantilla.nombre,
                descripcion: plantilla.descripcion,
                permisos: plantilla.permisos,
                plantilla: plantillaKey
            });
        }
    };

    const handlePermisoChange = (permiso, checked) => {
        if (checked) {
            setFormData({
                ...formData,
                permisos: [...formData.permisos, permiso]
            });
        } else {
            setFormData({
                ...formData,
                permisos: formData.permisos.filter(p => p !== permiso)
            });
        }
    };

    const handleSubmit = async () => {
        try {
            let response;
            if (selectedRole) {
                response = await rolesService.update(selectedRole.id, formData);
            } else {
                response = await rolesService.create(formData);
            }

            if (response.success) {
                setShowCreateModal(false);
                setShowEditModal(false);
                setSelectedRole(null);
                setFormData({ nombre: '', descripcion: '', permisos: [], plantilla: '' });
                loadData();
                alert('✅ Rol guardado exitosamente');
            } else {
                alert('❌ Error al guardar el rol');
            }
        } catch (error) {
            alert('❌ Error de conexión');
        }
    };

    const openCreateModal = () => {
        setFormData({ nombre: '', descripcion: '', permisos: [], plantilla: '' });
        setSelectedRole(null);
        setShowCreateModal(true);
        setActiveTab('general');
    };

    const openEditModal = (role) => {
        setFormData({
            nombre: role.nombre,
            descripcion: role.descripcion,
            permisos: role.permisos || [],
            plantilla: ''
        });
        setSelectedRole(role);
        setShowEditModal(true);
        setActiveTab('general');
    };

    const getModulosAccesibles = (permisos) => {
        const modulos = new Set();
        permisos.forEach(permiso => {
            const [modulo] = permiso.split('.');
            modulos.add(modulo);
        });
        return Array.from(modulos);
    };

    if (!canAccess) {
        return (
            <div style={{
                padding: '40px',
                textAlign: 'center',
                background: '#fef2f2',
                borderRadius: '12px',
                margin: '20px'
            }}>
                <h3 style={{color: '#dc2626'}}>🔒 Acceso Restringido</h3>
                <p style={{color: '#7f1d1d'}}>Solo los administradores pueden gestionar roles y permisos.</p>
            </div>
        );
    }

    if (loading) {
        return (
            <div style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                height: '400px'
            }}>
                <div style={{textAlign: 'center'}}>
                    <div style={{
                        border: '4px solid #f3f4f6',
                        borderTop: '4px solid #3b82f6',
                        borderRadius: '50%',
                        width: '40px',
                        height: '40px',
                        animation: 'spin 1s linear infinite',
                        margin: '0 auto 16px'
                    }}></div>
                    <p>Cargando gestión de roles...</p>
                </div>
            </div>
        );
    }

    return (
        <div style={{padding: '20px', maxWidth: '100%'}}>
            {/* Header */}
            <div style={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                padding: '30px',
                borderRadius: '12px',
                marginBottom: '24px'
            }}>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                    <div>
                        <h1 style={{margin: '0 0 8px 0', fontSize: '28px', fontWeight: 'bold'}}>
                            🔐 Gestión de Roles y Permisos
                        </h1>
                        <p style={{margin: '0', opacity: 0.9, fontSize: '16px'}}>
                            Control de acceso avanzado para el sistema médico
                        </p>
                    </div>
                    <button
                        onClick={openCreateModal}
                        style={{
                            padding: '12px 24px',
                            background: 'rgba(255,255,255,0.2)',
                            color: 'white',
                            border: '1px solid rgba(255,255,255,0.3)',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontSize: '16px',
                            fontWeight: '500'
                        }}
                    >
                        ➕ Nuevo Rol
                    </button>
                </div>
            </div>

            {/* Estadísticas */}
            {stats && (
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '20px',
                    marginBottom: '24px'
                }}>
                    <div style={{
                        background: 'white',
                        padding: '20px',
                        borderRadius: '12px',
                        boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                        textAlign: 'center'
                    }}>
                        <div style={{fontSize: '32px', fontWeight: 'bold', color: '#3b82f6'}}>
                            {roles.length}
                        </div>
                        <div style={{color: '#6b7280', fontSize: '14px'}}>Total Roles</div>
                    </div>

                    <div style={{
                        background: 'white',
                        padding: '20px',
                        borderRadius: '12px',
                        boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                        textAlign: 'center'
                    }}>
                        <div style={{fontSize: '32px', fontWeight: 'bold', color: '#10b981'}}>
                            {stats.usuarios_asignados || 0}
                        </div>
                        <div style={{color: '#6b7280', fontSize: '14px'}}>Usuarios Asignados</div>
                    </div>

                    <div style={{
                        background: 'white',
                        padding: '20px',
                        borderRadius: '12px',
                        boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                        textAlign: 'center'
                    }}>
                        <div style={{fontSize: '32px', fontWeight: 'bold', color: '#f59e0b'}}>
                            {permisos.length}
                        </div>
                        <div style={{color: '#6b7280', fontSize: '14px'}}>Permisos Disponibles</div>
                    </div>

                    <div style={{
                        background: 'white',
                        padding: '20px',
                        borderRadius: '12px',
                        boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                        textAlign: 'center'
                    }}>
                        <div style={{fontSize: '32px', fontWeight: 'bold', color: '#8b5cf6'}}>
                            {Object.keys(CATEGORIAS_PERMISOS).length}
                        </div>
                        <div style={{color: '#6b7280', fontSize: '14px'}}>Categorías</div>
                    </div>
                </div>
            )}

            {/* Lista de Roles */}
            <div style={{
                background: 'white',
                borderRadius: '12px',
                boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                overflow: 'hidden'
            }}>
                <div style={{
                    padding: '20px',
                    borderBottom: '1px solid #e5e7eb',
                    background: '#f9fafb'
                }}>
                    <h3 style={{margin: '0', fontSize: '18px', fontWeight: 'bold', color: '#1f2937'}}>
                        📋 Lista de Roles Activos
                    </h3>
                </div>

                <div style={{padding: '0'}}>
                    {!Array.isArray(roles) || roles.length === 0 ? (
                        <div style={{
                            padding: '40px',
                            textAlign: 'center',
                            color: '#6b7280'
                        }}>
                            <p>No hay roles configurados. Crea el primer rol.</p>
                        </div>
                    ) : (
                        roles.map((role, index) => (
                            <div key={role.id || index} style={{
                                padding: '20px',
                                borderBottom: index < roles.length - 1 ? '1px solid #f3f4f6' : 'none',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center'
                            }}>
                                <div style={{flex: 1}}>
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '12px',
                                        marginBottom: '8px'
                                    }}>
                                        <h4 style={{
                                            margin: '0',
                                            fontSize: '16px',
                                            fontWeight: 'bold',
                                            color: '#1f2937'
                                        }}>
                                            {role.nombre}
                                        </h4>
                                        <span style={{
                                            padding: '4px 8px',
                                            background: role.estado === 'activo' ? '#dcfce7' : '#fee2e2',
                                            color: role.estado === 'activo' ? '#16a34a' : '#dc2626',
                                            borderRadius: '12px',
                                            fontSize: '12px',
                                            fontWeight: '500'
                                        }}>
                                            {role.estado === 'activo' ? 'Activo' : 'Inactivo'}
                                        </span>
                                    </div>
                                    <p style={{
                                        margin: '0 0 8px 0',
                                        color: '#6b7280',
                                        fontSize: '14px'
                                    }}>
                                        {role.descripcion}
                                    </p>
                                    <div style={{
                                        display: 'flex',
                                        gap: '16px',
                                        fontSize: '12px',
                                        color: '#6b7280'
                                    }}>
                                        <span>👥 {role.usuarios_count || 0} usuarios</span>
                                        <span>🔑 {role.permisos?.length || 0} permisos</span>
                                        <span>📅 {role.fecha_creacion ? new Date(role.fecha_creacion).toLocaleDateString('es-ES') : 'N/A'}</span>
                                    </div>
                                </div>

                                <div style={{display: 'flex', gap: '8px'}}>
                                    <button
                                        onClick={() => openEditModal(role)}
                                        style={{
                                            padding: '8px 16px',
                                            background: '#3b82f6',
                                            color: 'white',
                                            border: 'none',
                                            borderRadius: '6px',
                                            cursor: 'pointer',
                                            fontSize: '14px'
                                        }}
                                    >
                                        ✏️ Editar
                                    </button>
                                    <button
                                        onClick={() => {
                                            setFormData({
                                                nombre: `Copia de ${role.nombre}`,
                                                descripcion: role.descripcion,
                                                permisos: role.permisos || [],
                                                plantilla: ''
                                            });
                                            setSelectedRole(null);
                                            setShowCreateModal(true);
                                        }}
                                        style={{
                                            padding: '8px 16px',
                                            background: '#10b981',
                                            color: 'white',
                                            border: 'none',
                                            borderRadius: '6px',
                                            cursor: 'pointer',
                                            fontSize: '14px'
                                        }}
                                    >
                                        📋 Clonar
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Modal Crear/Editar */}
            {(showCreateModal || showEditModal) && (
                <RoleModal
                    isOpen={showCreateModal || showEditModal}
                    isEdit={showEditModal}
                    formData={formData}
                    setFormData={setFormData}
                    onSubmit={handleSubmit}
                    onClose={() => {
                        setShowCreateModal(false);
                        setShowEditModal(false);
                        setSelectedRole(null);
                    }}
                    plantillas={PLANTILLAS_PERMISOS}
                    categorias={CATEGORIAS_PERMISOS}
                    permisos={permisos}
                    aplicarPlantilla={aplicarPlantilla}
                    handlePermisoChange={handlePermisoChange}
                    activeTab={activeTab}
                    setActiveTab={setActiveTab}
                />
            )}
        </div>
    );
};

// Componente Modal Mejorado
const RoleModal = ({ 
    isOpen, 
    isEdit, 
    formData, 
    setFormData, 
    onSubmit, 
    onClose, 
    plantillas, 
    categorias, 
    permisos,
    aplicarPlantilla,
    handlePermisoChange,
    activeTab,
    setActiveTab
}) => {
    if (!isOpen) return null;

    const tabs = [
        { id: 'general', label: '📝 General', icon: '📝' },
        { id: 'plantillas', label: '🎨 Plantillas', icon: '🎨' },
        { id: 'permisos', label: '🔑 Permisos', icon: '🔑' },
        { id: 'preview', label: '👁️ Vista Previa', icon: '👁️' }
    ];

    const getModulosAccesibles = () => {
        const modulos = new Set();
        formData.permisos.forEach(permiso => {
            const [modulo] = permiso.split('.');
            modulos.add(modulo);
        });
        return Array.from(modulos);
    };

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
        }}>
            <div style={{
                background: 'white',
                borderRadius: '12px',
                width: '90%',
                maxWidth: '800px',
                maxHeight: '90vh',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column'
            }}>
                {/* Header */}
                <div style={{
                    padding: '20px',
                    borderBottom: '1px solid #e5e7eb',
                    background: '#f9fafb'
                }}>
                    <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                    }}>
                        <h3 style={{margin: '0', fontSize: '20px', fontWeight: 'bold'}}>
                            {isEdit ? '✏️ Editar Rol' : '➕ Crear Nuevo Rol'}
                        </h3>
                        <button
                            onClick={onClose}
                            style={{
                                background: 'none',
                                border: 'none',
                                fontSize: '24px',
                                cursor: 'pointer',
                                color: '#6b7280'
                            }}
                        >
                            ✕
                        </button>
                    </div>
                </div>

                {/* Tabs */}
                <div style={{
                    display: 'flex',
                    borderBottom: '1px solid #e5e7eb',
                    background: '#f9fafb'
                }}>
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            style={{
                                flex: 1,
                                padding: '12px 16px',
                                border: 'none',
                                background: activeTab === tab.id ? 'white' : 'transparent',
                                color: activeTab === tab.id ? '#3b82f6' : '#6b7280',
                                borderBottom: activeTab === tab.id ? '2px solid #3b82f6' : '2px solid transparent',
                                cursor: 'pointer',
                                fontSize: '14px',
                                fontWeight: '500'
                            }}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Content */}
                <div style={{
                    flex: 1,
                    overflow: 'auto',
                    padding: '20px'
                }}>
                    {activeTab === 'general' && (
                        <GeneralTab 
                            formData={formData} 
                            setFormData={setFormData} 
                        />
                    )}
                    
                    {activeTab === 'plantillas' && (
                        <PlantillasTab 
                            plantillas={plantillas}
                            aplicarPlantilla={aplicarPlantilla}
                            formData={formData}
                        />
                    )}
                    
                    {activeTab === 'permisos' && (
                        <PermisosTab 
                            categorias={categorias}
                            permisos={permisos}
                            formData={formData}
                            handlePermisoChange={handlePermisoChange}
                        />
                    )}
                    
                    {activeTab === 'preview' && (
                        <PreviewTab 
                            formData={formData}
                            getModulosAccesibles={getModulosAccesibles}
                        />
                    )}
                </div>

                {/* Footer */}
                <div style={{
                    padding: '20px',
                    borderTop: '1px solid #e5e7eb',
                    background: '#f9fafb',
                    display: 'flex',
                    justifyContent: 'flex-end',
                    gap: '12px'
                }}>
                    <button
                        onClick={onClose}
                        style={{
                            padding: '10px 20px',
                            background: '#6b7280',
                            color: 'white',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer'
                        }}
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={onSubmit}
                        disabled={!formData.nombre.trim()}
                        style={{
                            padding: '10px 20px',
                            background: formData.nombre.trim() ? '#3b82f6' : '#9ca3af',
                            color: 'white',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: formData.nombre.trim() ? 'pointer' : 'not-allowed'
                        }}
                    >
                        {isEdit ? 'Actualizar' : 'Crear'} Rol
                    </button>
                </div>
            </div>
        </div>
    );
};

// Tab Components
const GeneralTab = ({ formData, setFormData }) => (
    <div style={{display: 'flex', flexDirection: 'column', gap: '20px'}}>
        <div>
            <label style={{
                display: 'block',
                marginBottom: '8px',
                fontSize: '14px',
                fontWeight: '500',
                color: '#374151'
            }}>
                Nombre del Rol *
            </label>
            <input
                type="text"
                value={formData.nombre}
                onChange={(e) => setFormData({...formData, nombre: e.target.value})}
                placeholder="Ej: Médico Especialista"
                style={{
                    width: '100%',
                    padding: '12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '14px'
                }}
            />
        </div>

        <div>
            <label style={{
                display: 'block',
                marginBottom: '8px',
                fontSize: '14px',
                fontWeight: '500',
                color: '#374151'
            }}>
                Descripción
            </label>
            <textarea
                value={formData.descripcion}
                onChange={(e) => setFormData({...formData, descripcion: e.target.value})}
                placeholder="Describe las responsabilidades y alcance de este rol..."
                rows={4}
                style={{
                    width: '100%',
                    padding: '12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '14px',
                    resize: 'vertical'
                }}
            />
        </div>
    </div>
);

const PlantillasTab = ({ plantillas, aplicarPlantilla, formData }) => (
    <div>
        <h4 style={{marginBottom: '16px', color: '#1f2937'}}>
            🎨 Plantillas Predefinidas
        </h4>
        <p style={{marginBottom: '20px', color: '#6b7280', fontSize: '14px'}}>
            Selecciona una plantilla para configurar automáticamente los permisos más comunes:
        </p>
        
        <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '16px'
        }}>
            {Object.entries(plantillas).map(([key, plantilla]) => (
                <div
                    key={key}
                    onClick={() => aplicarPlantilla(key)}
                    style={{
                        padding: '16px',
                        border: formData.plantilla === key ? '2px solid #3b82f6' : '1px solid #e5e7eb',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        background: formData.plantilla === key ? '#eff6ff' : 'white',
                        transition: 'all 0.2s'
                    }}
                >
                    <h5 style={{
                        margin: '0 0 8px 0',
                        color: '#1f2937',
                        fontSize: '16px'
                    }}>
                        {plantilla.nombre}
                    </h5>
                    <p style={{
                        margin: '0 0 12px 0',
                        color: '#6b7280',
                        fontSize: '14px'
                    }}>
                        {plantilla.descripcion}
                    </p>
                    <div style={{
                        fontSize: '12px',
                        color: '#3b82f6',
                        fontWeight: '500'
                    }}>
                        {plantilla.permisos.length} permisos incluidos
                    </div>
                </div>
            ))}
        </div>
    </div>
);

const PermisosTab = ({ categorias, permisos, formData, handlePermisoChange }) => (
    <div>
        <h4 style={{marginBottom: '16px', color: '#1f2937'}}>
            🔑 Configuración de Permisos
        </h4>
        
        {Object.entries(categorias).map(([catKey, categoria]) => (
            <div key={catKey} style={{
                marginBottom: '24px',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                overflow: 'hidden'
            }}>
                <div style={{
                    padding: '12px 16px',
                    background: '#f9fafb',
                    borderBottom: '1px solid #e5e7eb',
                    fontWeight: '500',
                    color: '#1f2937'
                }}>
                    {categoria.icono} {categoria.nombre}
                </div>
                
                <div style={{padding: '16px'}}>
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                        gap: '12px'
                    }}>
                        {categoria.permisos.map(modulo => {
                            const permisosModulo = permisos.filter(p => p.startsWith(modulo + '.'));
                            return permisosModulo.map(permiso => (
                                <label key={permiso} style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    cursor: 'pointer',
                                    padding: '8px',
                                    borderRadius: '4px',
                                    background: formData.permisos.includes(permiso) ? '#eff6ff' : 'transparent'
                                }}>
                                    <input
                                        type="checkbox"
                                        checked={formData.permisos.includes(permiso)}
                                        onChange={(e) => handlePermisoChange(permiso, e.target.checked)}
                                        style={{
                                            width: '16px',
                                            height: '16px',
                                            accentColor: '#3b82f6'
                                        }}
                                    />
                                    <span style={{fontSize: '14px', color: '#374151'}}>
                                        {permiso.split('.')[1]?.replace('_', ' ') || permiso}
                                    </span>
                                </label>
                            ));
                        })}
                    </div>
                </div>
            </div>
        ))}
    </div>
);

const PreviewTab = ({ formData, getModulosAccesibles }) => {
    const modulos = getModulosAccesibles();
    
    return (
        <div>
            <h4 style={{marginBottom: '16px', color: '#1f2937'}}>
                👁️ Vista Previa de Accesos
            </h4>
            
            <div style={{
                background: '#f9fafb',
                padding: '16px',
                borderRadius: '8px',
                marginBottom: '20px'
            }}>
                <h5 style={{margin: '0 0 8px 0', color: '#1f2937'}}>
                    Información del Rol
                </h5>
                <p><strong>Nombre:</strong> {formData.nombre || 'Sin nombre'}</p>
                <p><strong>Descripción:</strong> {formData.descripcion || 'Sin descripción'}</p>
                <p><strong>Total Permisos:</strong> {formData.permisos.length}</p>
            </div>

            <div>
                <h5 style={{marginBottom: '12px', color: '#1f2937'}}>
                    Módulos Accesibles ({modulos.length})
                </h5>
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '12px'
                }}>
                    {modulos.map(modulo => (
                        <div key={modulo} style={{
                            padding: '12px',
                            background: '#dcfce7',
                            border: '1px solid #bbf7d0',
                            borderRadius: '6px',
                            color: '#166534',
                            fontSize: '14px',
                            textAlign: 'center'
                        }}>
                            ✅ {modulo.replace('_', ' ')}
                        </div>
                    ))}
                </div>
                
                {modulos.length === 0 && (
                    <p style={{
                        color: '#ef4444',
                        textAlign: 'center',
                        padding: '20px',
                        background: '#fef2f2',
                        borderRadius: '6px'
                    }}>
                        ⚠️ No hay módulos accesibles. Asigna al menos un permiso.
                    </p>
                )}
            </div>
        </div>
    );
};

export default GestionRoles;