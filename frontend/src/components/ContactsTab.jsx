import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import contactosService from '../services/contactos.service';
import ContactForm from './ContactForm';
import Swal from 'sweetalert2';

const ContactsTab = ({ id_adulto_mayor, nombreAdulto }) => {
    const [contactos, setContactos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [totalContactos, setTotalContactos] = useState(0);
    const [showForm, setShowForm] = useState(false);
    const [editingContacto, setEditingContacto] = useState(null);
    const pageSize = 10;

    const { hasAnyRole } = useAuth();
    const canWrite = hasAnyRole(['admin', 'enfermeria']);
    const canDelete = hasAnyRole(['admin']);

    useEffect(() => {
        if (id_adulto_mayor) {
            loadContactos();
        }
    }, [id_adulto_mayor, search, currentPage]);

    const loadContactos = async () => {
        try {
            setLoading(true);
            const response = await contactosService.getContactosByAdulto(id_adulto_mayor, {
                search,
                page: currentPage,
                pageSize
            });
            // Manejar la respuesta de la API correctamente
            const contactosData = response.data || [];
            const totalData = response.total || contactosData.length;
            setContactos(contactosData);
            setTotalContactos(totalData);
        } catch (error) {
            console.error('Error cargando contactos:', error);
            
            // Manejar diferentes tipos de errores
            let errorMessage = 'No se pudieron cargar los contactos';
            if (error.response?.status === 404) {
                errorMessage = 'No se encontró el adulto mayor especificado';
            } else if (error.response?.status === 400) {
                errorMessage = 'Parámetros de consulta inválidos';
            } else if (error.response?.status === 403) {
                errorMessage = 'No tienes permisos para ver los contactos';
            }
            
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: errorMessage
            });
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        setSearch(e.target.value);
        setCurrentPage(1); // Reset a primera página
    };

    const handleCreate = () => {
        // Prevenir múltiples clics
        if (showForm) return;
        
        setEditingContacto(null);
        setShowForm(true);
    };

    const handleEdit = (contacto) => {
        // Prevenir múltiples clics
        if (showForm) return;
        
        setEditingContacto(contacto);
        setShowForm(true);
    };

    const handleDelete = async (contacto) => {
        const result = await Swal.fire({
            title: '¿Estás seguro?',
            text: `¿Eliminar el contacto de ${contacto.nombre_completo}?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#3085d6',
            confirmButtonText: 'Sí, eliminar',
            cancelButtonText: 'Cancelar'
        });

        if (result.isConfirmed) {
            try {
                await contactosService.deleteContacto(contacto.id_contacto);
                await loadContactos();
                Swal.fire({
                    icon: 'success',
                    title: 'Eliminado',
                    text: 'Contacto eliminado correctamente',
                    timer: 2000,
                    showConfirmButton: false
                });
            } catch (error) {
                console.error('Error eliminando contacto:', error);
                Swal.fire({
                    icon: 'error',
                    title: 'Error',
                    text: 'No se pudo eliminar el contacto'
                });
            }
        }
    };

    const handleFormSuccess = useCallback(() => {
        setShowForm(false);
        setEditingContacto(null);
        loadContactos();
    }, []);

    const handleFormCancel = useCallback(() => {
        setShowForm(false);
        setEditingContacto(null);
    }, []);

    const totalPages = Math.ceil(totalContactos / pageSize);

    const formatPhones = (telefono1, telefono2) => {
        const phones = [telefono1, telefono2].filter(Boolean);
        return phones.join(' / ') || '-';
    };

    if (!id_adulto_mayor) {
        return (
            <div className="alert alert-info">
                <i className="bi bi-info-circle me-2"></i>
                Selecciona un adulto mayor para ver sus contactos
            </div>
        );
    }

    return (
        <div className="contacts-tab">
            {/* Header */}
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-3 gap-2">
                <div className="flex-grow-1">
                    <h5 className="mb-1">Contactos de {nombreAdulto}</h5>
                    <small className="text-muted">
                        {totalContactos} contacto{totalContactos !== 1 ? 's' : ''} registrado{totalContactos !== 1 ? 's' : ''}
                    </small>
                </div>
                {canWrite && (
                    <button 
                        className="btn-standard-success btn-add flex-shrink-0"
                        onClick={handleCreate}
                        disabled={showForm}
                        style={{pointerEvents: showForm ? 'none' : 'auto'}}
                    >
                        <i className="bi bi-plus-lg me-2"></i>
                        <span className="d-none d-sm-inline">Agregar Contacto</span>
                        <span className="d-sm-none">Agregar</span>
                    </button>
                )}
            </div>

            {/* Búsqueda */}
            <div className="row mb-3">
                <div className="col-12 col-md-8 col-lg-6">
                    <div className="input-group">
                        <span className="input-group-text">
                            <i className="bi bi-search"></i>
                        </span>
                        <input
                            type="text"
                            className="form-control"
                            placeholder="Buscar contactos..."
                            value={search}
                            onChange={handleSearch}
                        />
                    </div>
                </div>
            </div>

            {/* Tabla de contactos */}
            {loading ? (
                <div className="text-center py-5">
                    <div className="spinner-border" role="status">
                        <span className="visually-hidden">Cargando...</span>
                    </div>
                </div>
            ) : contactos.length === 0 ? (
                <div className="text-center py-5">
                    <i className="bi bi-person-x display-1 text-muted"></i>
                    <h5 className="text-muted mt-3">No hay contactos registrados</h5>
                    <p className="text-muted">
                        {search ? 'No se encontraron contactos con ese criterio de búsqueda' : 'Agrega el primer contacto familiar'}
                    </p>
                </div>
            ) : (
                <>
                    <div className="table-responsive" style={{maxWidth: '100%', overflowX: 'auto'}}>
                        <table className="table table-hover" style={{minWidth: '800px'}}>
                            <thead className="table-light">
                                <tr>
                                    <th style={{minWidth: '180px'}}>Nombre</th>
                                    <th style={{minWidth: '120px'}}>Parentesco</th>
                                    <th style={{minWidth: '140px'}}>Teléfono(s)</th>
                                    <th style={{minWidth: '180px'}} className="d-none d-md-table-cell">Correo</th>
                                    <th className="text-center" style={{minWidth: '100px'}}>Emergencia</th>
                                    <th className="text-center" style={{minWidth: '120px'}}>Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {contactos.map(contacto => (
                                    <tr key={contacto.id_contacto}>
                                        <td>
                                            <div className="d-flex align-items-center">
                                                {contacto.es_emergencia && (
                                                    <i className="bi bi-exclamation-triangle-fill text-warning me-2" 
                                                       title="Contacto de emergencia"></i>
                                                )}
                                                <strong>{contacto.nombre_completo || `${contacto.nombre} ${contacto.apellido}`}</strong>
                                            </div>
                                        </td>
                                        <td>{contacto.parentesco || '-'}</td>
                                        <td>
                                            <small>{contacto.telefono || formatPhones(contacto.telefono1, contacto.telefono2)}</small>
                                        </td>
                                        <td className="d-none d-md-table-cell">
                                            {contacto.correo ? (
                                                <a href={`mailto:${contacto.correo}`} 
                                                   className="text-decoration-none">
                                                    <small>{contacto.correo}</small>
                                                </a>
                                            ) : '-'}
                                        </td>
                                        <td className="text-center">
                                            {contacto.es_emergencia ? (
                                                <span className="badge bg-warning text-dark">
                                                    <i className="bi bi-exclamation-triangle me-1"></i>
                                                    Emergencia
                                                </span>
                                            ) : (
                                                <span className="badge bg-secondary">Normal</span>
                                            )}
                                        </td>
                                        <td className="text-center">
                                            <div className="btn-group btn-group-sm" role="group">
                                                {canWrite && (
                                                    <button
                                                        className="btn-standard-primary btn-edit"
                                                        onClick={() => handleEdit(contacto)}
                                                        title="Editar"
                                                        disabled={showForm}
                                                        style={{pointerEvents: showForm ? 'none' : 'auto'}}
                                                    >
                                                        <i className="bi bi-pencil"></i>
                                                        <span className="d-none d-lg-inline ms-1">Editar</span>
                                                    </button>
                                                )}
                                                {canDelete && (
                                                    <button
                                                        className="btn-standard-danger btn-delete"
                                                        onClick={() => handleDelete(contacto)}
                                                        title="Eliminar"
                                                    >
                                                        <i className="bi bi-trash"></i>
                                                        <span className="d-none d-lg-inline ms-1">Eliminar</span>
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Paginación */}
                    {totalPages > 1 && (
                        <nav className="d-flex justify-content-center mt-3">
                            <ul className="pagination">
                                <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                                    <button 
                                        className="page-link"
                                        onClick={() => setCurrentPage(currentPage - 1)}
                                        disabled={currentPage === 1}
                                    >
                                        Anterior
                                    </button>
                                </li>
                                
                                {[...Array(totalPages)].map((_, index) => {
                                    const page = index + 1;
                                    return (
                                        <li key={page} className={`page-item ${currentPage === page ? 'active' : ''}`}>
                                            <button 
                                                className="page-link"
                                                onClick={() => setCurrentPage(page)}
                                            >
                                                {page}
                                            </button>
                                        </li>
                                    );
                                })}
                                
                                <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                                    <button 
                                        className="page-link"
                                        onClick={() => setCurrentPage(currentPage + 1)}
                                        disabled={currentPage === totalPages}
                                    >
                                        Siguiente
                                    </button>
                                </li>
                            </ul>
                        </nav>
                    )}
                </>
            )}

            {/* Modal del formulario */}
            {showForm && (
                <ContactForm
                    key={editingContacto ? `edit-${editingContacto.id_contacto}` : 'create'}
                    id_adulto_mayor={id_adulto_mayor}
                    contacto={editingContacto}
                    onSuccess={handleFormSuccess}
                    onCancel={handleFormCancel}
                />
            )}
        </div>
    );
};

export default ContactsTab;