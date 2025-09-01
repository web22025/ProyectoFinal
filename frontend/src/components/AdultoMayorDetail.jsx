import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { adultoMayorService } from '../api';
import ContactsTab from './ContactsTab';
import Swal from 'sweetalert2';

const AdultoMayorDetail = () => {
    const { codigo } = useParams();
    const navigate = useNavigate();
    const [adulto, setAdulto] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('info');

    useEffect(() => {
        if (codigo) {
            loadAdultoDetail();
        }
    }, [codigo]);

    const loadAdultoDetail = async () => {
        try {
            setLoading(true);
            const response = await adultoMayorService.getByCode(codigo);
            if (response.success) {
                setAdulto(response.data);
            } else {
                Swal.fire({
                    icon: 'error',
                    title: 'Error',
                    text: 'No se pudo cargar la información del adulto mayor'
                });
                navigate('/adultos-mayores');
            }
        } catch (error) {
            console.error('Error cargando detalle:', error);
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: 'No se pudo cargar la información del adulto mayor'
            });
            navigate('/adultos-mayores');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
                <div className="text-center">
                    <div className="spinner-border text-primary" role="status">
                        <span className="visually-hidden">Cargando...</span>
                    </div>
                    <p className="mt-3">Cargando información...</p>
                </div>
            </div>
        );
    }

    if (!adulto) {
        return (
            <div className="alert alert-warning">
                <h4>Adulto mayor no encontrado</h4>
                <p>No se pudo encontrar la información del adulto mayor solicitado.</p>
                <button 
                    className="btn-standard-primary btn-view"
                    onClick={() => navigate('/adultos-mayores')}
                >
                    Volver a la lista
                </button>
            </div>
        );
    }

    return (
        <div className="adulto-mayor-detail" style={{maxWidth: '100%', overflowX: 'hidden'}}>
            {/* Header con información básica */}
            <div className="card mb-4">
                <div className="card-header bg-primary text-white">
                    <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
                        <div className="d-flex align-items-center">
                            <button 
                                className="btn-standard-secondary btn-sm me-3"
                                onClick={() => navigate('/adultos-mayores')}
                            >
                                <i className="bi bi-arrow-left"></i>
                            </button>
                            <div>
                                <h4 className="mb-1">{adulto.nombre} {adulto.apellido}</h4>
                                <small className="opacity-75">Código: {adulto.codigo} | Cédula: {adulto.cedula_dni}</small>
                            </div>
                        </div>
                        <div className="text-end text-md-end text-start">
                            <div><small>Habitación: {adulto.habitacion_asignada || 'No asignada'}</small></div>
                            <div><small>Cama: {adulto.cama_asignada || 'No asignada'}</small></div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Pestañas de navegación */}
            <ul className="nav nav-tabs mb-4 flex-nowrap" style={{overflowX: 'auto'}}>
                <li className="nav-item">
                    <button 
                        className={`nav-link ${activeTab === 'info' ? 'active' : ''}`}
                        onClick={() => setActiveTab('info')}
                    >
                        <i className="bi bi-person-lines-fill me-2"></i>
                        <span className="d-none d-md-inline">Información General</span>
                        <span className="d-md-none">Info</span>
                    </button>
                </li>
                <li className="nav-item">
                    <button 
                        className={`nav-link ${activeTab === 'contactos' ? 'active' : ''}`}
                        onClick={() => setActiveTab('contactos')}
                    >
                        <i className="bi bi-people me-2"></i>
                        <span className="d-none d-md-inline">Contactos Familiares</span>
                        <span className="d-md-none">Contactos</span>
                    </button>
                </li>
                <li className="nav-item">
                    <button 
                        className={`nav-link ${activeTab === 'medical' ? 'active' : ''}`}
                        onClick={() => setActiveTab('medical')}
                    >
                        <i className="bi bi-heart-pulse me-2"></i>
                        <span className="d-none d-md-inline">Información Médica</span>
                        <span className="d-md-none">Médica</span>
                    </button>
                </li>
            </ul>

            {/* Contenido de las pestañas */}
            <div className="tab-content">
                {/* Pestaña de información general */}
                {activeTab === 'info' && (
                    <div className="tab-pane active">
                        <div className="card">
                            <div className="card-header">
                                <h5><i className="bi bi-person-lines-fill me-2"></i>Información Personal</h5>
                            </div>
                            <div className="card-body">
                                <div className="row g-4">
                                    <div className="col-12 col-lg-6">
                                        <div className="table-responsive">
                                            <table className="table table-borderless">
                                                <tbody>
                                                    <tr>
                                                        <td style={{minWidth: '140px'}}><strong>Nombre completo:</strong></td>
                                                        <td>{adulto.nombre} {adulto.apellido}</td>
                                                    </tr>
                                                    <tr>
                                                        <td><strong>Cédula/DNI:</strong></td>
                                                        <td>{adulto.cedula_dni}</td>
                                                    </tr>
                                                    <tr>
                                                        <td><strong>Fecha de nacimiento:</strong></td>
                                                        <td>{adulto.fecha_de_nacimiento ? new Date(adulto.fecha_de_nacimiento).toLocaleDateString() : 'No registrada'}</td>
                                                    </tr>
                                                    <tr>
                                                        <td><strong>Sexo:</strong></td>
                                                        <td>
                                                            {adulto.sexo === 'M' ? 'Masculino' : 
                                                             adulto.sexo === 'F' ? 'Femenino' : 'No especificado'}
                                                        </td>
                                                    </tr>
                                                    <tr>
                                                        <td><strong>Nacionalidad:</strong></td>
                                                        <td>{adulto.nacionalidad || 'No registrada'}</td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                    <div className="col-12 col-lg-6">
                                        <div className="table-responsive">
                                            <table className="table table-borderless">
                                                <tbody>
                                                    <tr>
                                                        <td style={{minWidth: '140px'}}><strong>Fecha de ingreso:</strong></td>
                                                        <td>{adulto.fecha_de_ingreso ? new Date(adulto.fecha_de_ingreso).toLocaleDateString() : 'No registrada'}</td>
                                                    </tr>
                                                    <tr>
                                                        <td><strong>Habitación:</strong></td>
                                                        <td>{adulto.habitacion_asignada || 'No asignada'}</td>
                                                    </tr>
                                                    <tr>
                                                        <td><strong>Cama:</strong></td>
                                                        <td>{adulto.cama_asignada || 'No asignada'}</td>
                                                    </tr>
                                                    <tr>
                                                        <td><strong>Contacto de emergencia:</strong></td>
                                                        <td>{adulto.contacto_emergencia || 'No registrado'}</td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Pestaña de contactos familiares */}
                {activeTab === 'contactos' && (
                    <div className="tab-pane active">
                        <div className="card">
                            <div className="card-body">
                                <ContactsTab 
                                    id_adulto_mayor={adulto.codigo} 
                                    nombreAdulto={`${adulto.nombre} ${adulto.apellido}`}
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* Pestaña de información médica */}
                {activeTab === 'medical' && (
                    <div className="tab-pane active">
                        <div className="card">
                            <div className="card-header">
                                <h5><i className="bi bi-heart-pulse me-2"></i>Información Médica</h5>
                            </div>
                            <div className="card-body">
                                <div className="alert alert-info">
                                    <i className="bi bi-info-circle me-2"></i>
                                    Esta sección mostrará el historial médico, medicamentos y otros datos de salud.
                                    <br />
                                    <small>Funcionalidad pendiente de implementar.</small>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdultoMayorDetail;