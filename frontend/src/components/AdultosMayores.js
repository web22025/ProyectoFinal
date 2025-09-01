import React, { useState, useEffect } from 'react';
import { adultoMayorService, apiUtils } from '../api';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const AdultosMayores = () => {
    const navigate = useNavigate();
    const [adultos, setAdultos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingAdulto, setEditingAdulto] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [formData, setFormData] = useState({
        codigo: '',
        cedula_dni: '',
        nombre: '',
        apellido: '',
        fecha_de_nacimiento: '',
        sexo: '',
        nacionalidad: '',
        habitacion_asignada: '',
        contacto_emergencia: '',
        cama_asignada: ''
    });

    const { hasRole, hasAnyRole, user } = useAuth();
    // Solo admins pueden registrar nuevos residentes
    const canWrite = hasRole('admin');
    // Eliminar residentes es algo muy serio, solo admin
    const canDelete = hasRole('admin');

    // Debug para verificar permisos y usuario
    console.log('AdultosMayores - Usuario:', user);
    console.log('AdultosMayores - Rol del usuario:', user?.role);
    console.log('AdultosMayores - canWrite (solo admin):', canWrite);
    console.log('AdultosMayores - canDelete (solo admin):', canDelete);

    useEffect(() => {
        loadAdultos();
    }, []);

    const loadAdultos = async () => {
        try {
            setLoading(true);
            const response = await adultoMayorService.getAll();
            if (response.success) {
                setAdultos(response.data);
            }
        } catch (error) {
            console.error('Error cargando adultos mayores:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        // Validación de duplicados locales antes de enviar
        if (!editingAdulto) {
            const existingCodigo = adultos.find(a => a.codigo === formData.codigo);
            const existingCedula = adultos.find(a => a.cedula_dni === formData.cedula_dni);
            
            if (existingCodigo) {
                apiUtils.showErrorAlert(`Ya existe un adulto mayor con el código "${formData.codigo}"`);
                return;
            }
            
            if (existingCedula) {
                apiUtils.showErrorAlert(`Ya existe un adulto mayor con la cédula "${formData.cedula_dni}"`);
                return;
            }
        }
        
        try {
            if (editingAdulto) {
                await adultoMayorService.update(editingAdulto.codigo, formData);
                apiUtils.showSuccessAlert('Adulto mayor actualizado exitosamente');
            } else {
                await adultoMayorService.create(formData);
                apiUtils.showSuccessAlert('Adulto mayor registrado exitosamente');
            }
            
            setShowModal(false);
            resetForm();
            loadAdultos();
        } catch (error) {
            console.error('Error guardando adulto mayor:', error);
            // El error ya se maneja en el interceptor de API con SweetAlert
        }
    };

    const handleEdit = (adulto) => {
        setEditingAdulto(adulto);
        setFormData({
            codigo: adulto.codigo,
            cedula_dni: adulto.cedula_dni,
            nombre: adulto.nombre,
            apellido: adulto.apellido,
            fecha_de_nacimiento: adulto.fecha_de_nacimiento ? adulto.fecha_de_nacimiento.split('T')[0] : '',
            sexo: adulto.sexo,
            nacionalidad: adulto.nacionalidad,
            habitacion_asignada: adulto.habitacion_asignada,
            contacto_emergencia: adulto.contacto_emergencia,
            cama_asignada: adulto.cama_asignada
        });
        setShowModal(true);
    };

    const handleDelete = async (codigo, nombre) => {
        const confirmed = await apiUtils.showConfirmDialog(
            `¿Estás seguro de eliminar a ${nombre}? Esta acción eliminará todos los registros relacionados.`,
            'Sí, eliminar'
        );

        if (confirmed) {
            try {
                await adultoMayorService.delete(codigo);
                apiUtils.showSuccessAlert('Adulto mayor eliminado exitosamente');
                loadAdultos();
            } catch (error) {
                console.error('Error eliminando adulto mayor:', error);
            }
        }
    };

    const resetForm = () => {
        setFormData({
            codigo: '',
            cedula_dni: '',
            nombre: '',
            apellido: '',
            fecha_de_nacimiento: '',
            sexo: '',
            nacionalidad: '',
            habitacion_asignada: '',
            contacto_emergencia: '',
            cama_asignada: ''
        });
        setEditingAdulto(null);
    };

    const openModal = () => {
        resetForm();
        setShowModal(true);
    };

    const filteredAdultos = adultos.filter(adulto =>
        adulto.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
        adulto.apellido.toLowerCase().includes(searchTerm.toLowerCase()) ||
        adulto.cedula_dni.includes(searchTerm) ||
        adulto.codigo.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (loading) {
        return (
            <div className="d-flex flex-column justify-content-center align-items-center" style={{ 
                minHeight: '400px',
                background: 'var(--background-color)'
            }}>
                <div className="modern-spinner mb-3"></div>
                <h5 className="text-gradient">Cargando adultos mayores...</h5>
                <p className="text-muted">Obteniendo información del sistema</p>
            </div>
        );
    }

    return (
        <div className="fade-in" style={{ background: 'var(--background-color)', minHeight: '100vh', padding: 'var(--spacing-lg)' }}>
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h2 className="text-gradient mb-1">
                        <i className="bi bi-people me-2"></i>
                        Gestión de Adultos Mayores
                    </h2>
                    <p className="text-muted mb-0">Administra la información de los residentes</p>
                </div>
                {canWrite && (
                    <button 
                        className="btn-standard-success btn-add" 
                        onClick={openModal}
                    >
                        Nuevo Adulto Mayor
                    </button>
                )}
            </div>

            {/* Modern Search Card */}
            <div className="modern-card mb-4">
                <div className="modern-card-body">
                    <div className="row align-items-center">
                        <div className="col-md-6">
                            <label className="modern-form-label">Buscar residentes</label>
                            <div className="position-relative">
                                <i className="bi bi-search position-absolute" style={{
                                    left: '1rem',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    color: 'var(--text-muted)',
                                    zIndex: 5
                                }}></i>
                                <input
                                    type="text"
                                    className="modern-form-control"
                                    style={{ paddingLeft: '3rem' }}
                                    placeholder="Buscar por nombre, apellido, cédula o código..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="col-md-6">
                            <div className="text-muted">
                                <i className="bi bi-info-circle me-1"></i>
                                Total: {filteredAdultos.length} adultos mayores
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Modern Table */}
            <div className="modern-card">
                <div className="modern-card-header" style={{ 
                    background: 'var(--primary-gradient)',
                    color: 'white',
                    margin: 0
                }}>
                    <h5 className="mb-0">
                        <i className="bi bi-table me-2"></i>
                        Lista de Adultos Mayores
                    </h5>
                </div>
                <div className="modern-card-body" style={{ padding: '0' }}>
                    {filteredAdultos.length === 0 ? (
                        <div className="text-center py-5">
                            <div style={{
                                width: '4rem',
                                height: '4rem',
                                background: 'var(--background-color)',
                                borderRadius: '50%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                margin: '0 auto var(--spacing-md)',
                                color: 'var(--text-muted)',
                                fontSize: '2rem'
                            }}>
                                <i className="bi bi-person-x"></i>
                            </div>
                            <h4 className="text-gradient">No hay adultos mayores registrados</h4>
                            <p className="text-muted">
                                {searchTerm ? 'No se encontraron resultados para la búsqueda' : 'Comienza agregando un nuevo registro'}
                            </p>
                        </div>
                    ) : (
                        <div className="table-responsive">
                            <table className="modern-table table table-hover">
                                <thead>
                                    <tr>
                                        <th>Código</th>
                                        <th>Cédula</th>
                                        <th>Nombre Completo</th>
                                        <th>Sexo</th>
                                        <th>Fecha Nacimiento</th>
                                        <th>Habitación</th>
                                        <th>Cama</th>
                                        <th>Fecha Ingreso</th>
                                        <th>Acciones</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredAdultos.map((adulto) => (
                                        <tr key={adulto.codigo}>
                                            <td>
                                                <span className="modern-badge badge-primary-modern">{adulto.codigo}</span>
                                            </td>
                                            <td>
                                                <code style={{ 
                                                    background: 'var(--background-color)', 
                                                    padding: '0.25rem 0.5rem',
                                                    borderRadius: 'var(--radius-sm)',
                                                    fontSize: '0.875rem'
                                                }}>
                                                    {adulto.cedula_dni}
                                                </code>
                                            </td>
                                            <td>
                                                <div>
                                                    <strong style={{ color: 'var(--text-primary)' }}>
                                                        {adulto.nombre} {adulto.apellido}
                                                    </strong>
                                                    <br />
                                                    <small className="text-muted">{adulto.nacionalidad}</small>
                                                </div>
                                            </td>
                                            <td>
                                                <span className={`modern-badge ${adulto.sexo === 'M' ? 'badge-primary-modern' : 'badge-success-modern'}`}>
                                                    {adulto.sexo === 'M' ? 'Masculino' : 'Femenino'}
                                                </span>
                                            </td>
                                            <td>{apiUtils.formatDate(adulto.fecha_de_nacimiento)}</td>
                                            <td>
                                                <i className="bi bi-house me-1"></i>
                                                {adulto.habitacion_asignada || 'N/A'}
                                            </td>
                                            <td>
                                                <i className="bi bi-bed me-1"></i>
                                                {adulto.cama_asignada || 'N/A'}
                                            </td>
                                            <td>{apiUtils.formatDate(adulto.fecha_ingreso)}</td>
                                            <td>
                                                <div className="d-flex gap-1">
                                                    <button
                                                        className="btn-standard-primary btn-sm btn-view"
                                                        onClick={() => navigate(`/adultos-mayores/${adulto.codigo}`)}
                                                        title="Ver detalle y contactos"
                                                    >
                                                        <i className="bi bi-eye"></i>
                                                    </button>
                                                    {canWrite && (
                                                        <button
                                                            className="btn-standard-primary btn-sm btn-edit"
                                                            onClick={() => handleEdit(adulto)}
                                                            title="Editar"
                                                        >
                                                            <i className="bi bi-pencil"></i>
                                                        </button>
                                                    )}
                                                    {canDelete && (
                                                        <button
                                                            className="btn-standard-danger btn-sm btn-delete"
                                                            onClick={() => handleDelete(adulto.codigo, `${adulto.nombre} ${adulto.apellido}`)}
                                                            title="Eliminar"
                                                        >
                                                            <i className="bi bi-trash"></i>
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* Modal para crear/editar */}
            {showModal && (
                <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-lg">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">
                                    <i className="bi bi-person me-2"></i>
                                    {editingAdulto ? 'Editar Adulto Mayor' : 'Nuevo Adulto Mayor'}
                                </h5>
                                <button
                                    type="button"
                                    className="btn-close"
                                    onClick={() => setShowModal(false)}
                                ></button>
                            </div>
                            <form onSubmit={handleSubmit}>
                                <div className="modal-body">
                                    <div className="row">
                                        <div className="col-md-6">
                                            <div className="mb-3">
                                                <label className="form-label">Código *</label>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    name="codigo"
                                                    value={formData.codigo}
                                                    onChange={handleInputChange}
                                                    required
                                                    disabled={editingAdulto}
                                                />
                                            </div>
                                        </div>
                                        <div className="col-md-6">
                                            <div className="mb-3">
                                                <label className="form-label">Cédula *</label>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    name="cedula_dni"
                                                    value={formData.cedula_dni}
                                                    onChange={handleInputChange}
                                                    required
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="row">
                                        <div className="col-md-6">
                                            <div className="mb-3">
                                                <label className="form-label">Nombre *</label>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    name="nombre"
                                                    value={formData.nombre}
                                                    onChange={handleInputChange}
                                                    required
                                                />
                                            </div>
                                        </div>
                                        <div className="col-md-6">
                                            <div className="mb-3">
                                                <label className="form-label">Apellido *</label>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    name="apellido"
                                                    value={formData.apellido}
                                                    onChange={handleInputChange}
                                                    required
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="row">
                                        <div className="col-md-6">
                                            <div className="mb-3">
                                                <label className="form-label">Fecha de Nacimiento *</label>
                                                <input
                                                    type="date"
                                                    className="form-control"
                                                    name="fecha_de_nacimiento"
                                                    value={formData.fecha_de_nacimiento}
                                                    onChange={handleInputChange}
                                                    required
                                                />
                                            </div>
                                        </div>
                                        <div className="col-md-6">
                                            <div className="mb-3">
                                                <label className="form-label">Sexo *</label>
                                                <select
                                                    className="form-select"
                                                    name="sexo"
                                                    value={formData.sexo}
                                                    onChange={handleInputChange}
                                                    required
                                                >
                                                    <option value="">Seleccionar...</option>
                                                    <option value="M">Masculino</option>
                                                    <option value="F">Femenino</option>
                                                </select>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="row">
                                        <div className="col-md-6">
                                            <div className="mb-3">
                                                <label className="form-label">Nacionalidad</label>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    name="nacionalidad"
                                                    value={formData.nacionalidad}
                                                    onChange={handleInputChange}
                                                    placeholder="Ej: Costarricense"
                                                />
                                            </div>
                                        </div>
                                        <div className="col-md-6">
                                            <div className="mb-3">
                                                <label className="form-label">Habitación Asignada</label>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    name="habitacion_asignada"
                                                    value={formData.habitacion_asignada}
                                                    onChange={handleInputChange}
                                                    placeholder="Ej: A-101"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="row">
                                        <div className="col-md-6">
                                            <div className="mb-3">
                                                <label className="form-label">Cama Asignada</label>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    name="cama_asignada"
                                                    value={formData.cama_asignada}
                                                    onChange={handleInputChange}
                                                    placeholder="Ej: Cama 1"
                                                />
                                            </div>
                                        </div>
                                        <div className="col-md-6">
                                            <div className="mb-3">
                                                <label className="form-label">Contacto de Emergencia</label>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    name="contacto_emergencia"
                                                    value={formData.contacto_emergencia}
                                                    onChange={handleInputChange}
                                                    placeholder="Nombre y teléfono"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button
                                        type="button"
                                        className="btn-standard-secondary"
                                        onClick={() => setShowModal(false)}
                                    >
                                        Cancelar
                                    </button>
                                    <button type="submit" className="btn-standard-success">
                                        <i className="bi bi-check-circle me-2"></i>
                                        {editingAdulto ? 'Actualizar' : 'Registrar'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdultosMayores;
