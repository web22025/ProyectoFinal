import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import contactosService from '../services/contactos.service';
import Swal from 'sweetalert2';

const ContactForm = ({ id_adulto_mayor, contacto, onSuccess, onCancel }) => {
    const [formData, setFormData] = useState({
        nombre_completo: '',
        parentesco: '',
        telefono1: '',
        telefono2: '',
        correo: '',
        es_emergencia: false
    });
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [mounted, setMounted] = useState(false);
    const submittedRef = useRef(false);
    const modalRef = useRef(null);

    const isEditing = Boolean(contacto);

    // Montar el modal con animación suave
    useEffect(() => {
        const timer = setTimeout(() => setMounted(true), 10);
        return () => clearTimeout(timer);
    }, []);

    useEffect(() => {
        if (contacto) {
            setFormData({
                nombre_completo: contacto.nombre_completo || '',
                parentesco: contacto.parentesco || '',
                telefono1: contacto.telefono1 || '',
                telefono2: contacto.telefono2 || '',
                correo: contacto.correo || '',
                es_emergencia: Boolean(contacto.es_emergencia)
            });
        }
    }, [contacto]);

    // Callbacks estables para evitar re-renderizados
    const handleCancel = useCallback(() => {
        setMounted(false);
        setTimeout(onCancel, 150); // Pequeño delay para animación
    }, [onCancel]);

    const handleBackdropClick = useCallback((e) => {
        if (e.target === e.currentTarget) {
            handleCancel();
        }
    }, [handleCancel]);

    // Prevenir scroll del fondo y eventos duplicados
    useEffect(() => {
        document.body.style.overflow = 'hidden';
        
        const handleEsc = (e) => {
            if (e.key === 'Escape') {
                handleCancel();
            }
        };
        
        document.addEventListener('keydown', handleEsc);
        
        return () => {
            document.body.style.overflow = 'unset';
            document.removeEventListener('keydown', handleEsc);
        };
    }, [handleCancel]);

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
        
        // Limpiar error del campo modificado
        if (errors[name]) {
            setErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    const validateForm = () => {
        const validation = contactosService.validateContacto(formData);
        setErrors(validation.errors);
        return validation.isValid;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        // Prevenir envío múltiple
        if (submittedRef.current || loading) {
            return;
        }
        
        if (!validateForm()) {
            return;
        }

        try {
            submittedRef.current = true;
            setLoading(true);
            
            if (isEditing) {
                await contactosService.updateContacto(contacto.id_contacto, formData);
                Swal.fire({
                    icon: 'success',
                    title: 'Actualizado',
                    text: 'Contacto actualizado correctamente',
                    timer: 2000,
                    showConfirmButton: false
                });
            } else {
                await contactosService.createContacto(id_adulto_mayor, formData);
                Swal.fire({
                    icon: 'success',
                    title: 'Creado',
                    text: 'Contacto creado correctamente',
                    timer: 2000,
                    showConfirmButton: false
                });
            }
            
            handleCancel();
            onSuccess();
        } catch (error) {
            console.error('Error guardando contacto:', error);
            
            // Manejar error de duplicado específicamente
            if (error.response?.status === 409) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Contacto duplicado',
                    text: 'Ya existe un contacto con este nombre para este adulto mayor'
                });
            } else {
                Swal.fire({
                    icon: 'error',
                    title: 'Error',
                    text: error.response?.data?.error || 'No se pudo guardar el contacto'
                });
            }
        } finally {
            setLoading(false);
            submittedRef.current = false;
        }
    };

    const parentescoOptions = [
        'Hija',
        'Hijo',
        'Nieta',
        'Nieto',
        'Hermana',
        'Hermano',
        'Sobrina',
        'Sobrino',
        'Madre',
        'Padre',
        'Tía',
        'Tío',
        'Prima',
        'Primo',
        'Esposa',
        'Esposo',
        'Amiga',
        'Amigo',
        'Vecina',
        'Vecino',
        'Cuidadora',
        'Cuidador',
        'Otro'
    ];

    const modalContent = (
        <div 
            className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
            style={{
                backgroundColor: mounted ? 'rgba(0,0,0,0.5)' : 'rgba(0,0,0,0)',
                zIndex: 1050,
                backdropFilter: mounted ? 'blur(2px)' : 'none',
                transition: 'all 0.15s ease-out'
            }}
            onClick={handleBackdropClick}
        >
            <div 
                ref={modalRef}
                className="bg-white rounded shadow-lg"
                style={{
                    maxWidth: '90vw',
                    width: '100%',
                    maxWidth: '800px',
                    maxHeight: '90vh',
                    margin: '1rem',
                    transform: mounted ? 'scale(1)' : 'scale(0.95)',
                    opacity: mounted ? 1 : 0,
                    transition: 'all 0.15s ease-out'
                }}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="modal-header">
                    <h5 className="modal-title">
                        {isEditing ? 'Editar Contacto' : 'Agregar Contacto'}
                    </h5>
                    <button 
                        type="button" 
                        className="btn-close" 
                        onClick={handleCancel}
                        disabled={loading}
                    ></button>
                </div>
                
                <form onSubmit={handleSubmit}>
                    <div className="modal-body" style={{maxHeight: '70vh', overflowY: 'auto', padding: '1.5rem'}}>
                        <div className="row g-3">
                            {/* Nombre completo */}
                            <div className="col-12 col-md-6 mb-3">
                                <label htmlFor="nombre_completo" className="form-label">
                                    Nombre Completo <span className="text-danger">*</span>
                                </label>
                                <input
                                    type="text"
                                    className={`form-control ${errors.nombre_completo ? 'is-invalid' : ''}`}
                                    id="nombre_completo"
                                    name="nombre_completo"
                                    value={formData.nombre_completo}
                                    onChange={handleInputChange}
                                    placeholder="Ej: María García López"
                                    required
                                />
                                {errors.nombre_completo && (
                                    <div className="invalid-feedback">
                                        {errors.nombre_completo}
                                    </div>
                                )}
                            </div>

                            {/* Parentesco */}
                            <div className="col-12 col-md-6 mb-3">
                                <label htmlFor="parentesco" className="form-label">
                                    Parentesco
                                </label>
                                <select
                                    className="form-select"
                                    id="parentesco"
                                    name="parentesco"
                                    value={formData.parentesco}
                                    onChange={handleInputChange}
                                >
                                    <option value="">Seleccionar...</option>
                                    {parentescoOptions.map(option => (
                                        <option key={option} value={option}>
                                            {option}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Teléfono 1 */}
                            <div className="col-12 col-md-6 mb-3">
                                <label htmlFor="telefono1" className="form-label">
                                    Teléfono Principal
                                </label>
                                <input
                                    type="tel"
                                    className={`form-control ${errors.telefono1 ? 'is-invalid' : ''}`}
                                    id="telefono1"
                                    name="telefono1"
                                    value={formData.telefono1}
                                    onChange={handleInputChange}
                                    placeholder="Ej: 8888-8888"
                                />
                                {errors.telefono1 && (
                                    <div className="invalid-feedback">
                                        {errors.telefono1}
                                    </div>
                                )}
                            </div>

                            {/* Teléfono 2 */}
                            <div className="col-12 col-md-6 mb-3">
                                <label htmlFor="telefono2" className="form-label">
                                    Teléfono Secundario
                                </label>
                                <input
                                    type="tel"
                                    className={`form-control ${errors.telefono2 ? 'is-invalid' : ''}`}
                                    id="telefono2"
                                    name="telefono2"
                                    value={formData.telefono2}
                                    onChange={handleInputChange}
                                    placeholder="Ej: 2222-3333"
                                />
                                {errors.telefono2 && (
                                    <div className="invalid-feedback">
                                        {errors.telefono2}
                                    </div>
                                )}
                            </div>

                            {/* Correo */}
                            <div className="col-12 col-md-8 mb-3">
                                <label htmlFor="correo" className="form-label">
                                    Correo Electrónico
                                </label>
                                <input
                                    type="email"
                                    className={`form-control ${errors.correo ? 'is-invalid' : ''}`}
                                    id="correo"
                                    name="correo"
                                    value={formData.correo}
                                    onChange={handleInputChange}
                                    placeholder="Ej: maria@email.com"
                                />
                                {errors.correo && (
                                    <div className="invalid-feedback">
                                        {errors.correo}
                                    </div>
                                )}
                            </div>

                            {/* Contacto de emergencia */}
                            <div className="col-12 col-md-4 mb-3">
                                <label className="form-label">&nbsp;</label>
                                <div className="form-check">
                                    <input
                                        className="form-check-input"
                                        type="checkbox"
                                        id="es_emergencia"
                                        name="es_emergencia"
                                        checked={formData.es_emergencia}
                                        onChange={handleInputChange}
                                    />
                                    <label className="form-check-label" htmlFor="es_emergencia">
                                        <i className="bi bi-exclamation-triangle-fill text-warning me-2"></i>
                                        Contacto de emergencia
                                    </label>
                                </div>
                            </div>

                            {/* Información adicional */}
                            <div className="col-12">
                                <div className="alert alert-info">
                                    <i className="bi bi-info-circle me-2"></i>
                                    <small>
                                        <strong>Tip:</strong> Los campos marcados con * son obligatorios. 
                                        Los contactos de emergencia se muestran prioritariamente en las listas.
                                    </small>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div className="modal-footer">
                        <button 
                            type="button" 
                            className="btn-standard-secondary"
                            onClick={handleCancel}
                            disabled={loading}
                        >
                            Cancelar
                        </button>
                        <button 
                            type="submit" 
                            className="btn-standard-success"
                            disabled={loading}
                        >
                            {loading ? (
                                <>
                                    <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                                    Guardando...
                                </>
                            ) : (
                                <>
                                    <i className="bi bi-check-lg me-2"></i>
                                    {isEditing ? 'Actualizar' : 'Crear'} Contacto
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );

    return createPortal(modalContent, document.body);
};

export default ContactForm;