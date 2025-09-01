import React, { useState, useEffect } from 'react';
import contactosService from '../services/contactos.service';

const ContactSelector = ({ id_adulto_mayor, onContactSelect, disabled = false }) => {
    const [contactos, setContactos] = useState([]);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(false);
    const [showDropdown, setShowDropdown] = useState(false);

    useEffect(() => {
        if (id_adulto_mayor && search.length >= 2) {
            searchContactos();
        } else {
            setContactos([]);
            setShowDropdown(false);
        }
    }, [id_adulto_mayor, search]);

    const searchContactos = async () => {
        try {
            setLoading(true);
            const resultados = await contactosService.searchContactosForAutocomplete(id_adulto_mayor, search);
            setContactos(resultados);
            setShowDropdown(resultados.length > 0);
        } catch (error) {
            console.error('Error buscando contactos:', error);
            setContactos([]);
            setShowDropdown(false);
        } finally {
            setLoading(false);
        }
    };

    const handleContactClick = (contacto) => {
        // Llamar al callback con los datos del contacto
        onContactSelect({
            nombre_completo: contacto.nombre_completo,
            parentesco: contacto.parentesco,
            telefono1: contacto.telefono1,
            telefono2: contacto.telefono2,
            correo: contacto.correo
        });
        
        // Limpiar la búsqueda
        setSearch('');
        setShowDropdown(false);
    };

    const handleSearchChange = (e) => {
        setSearch(e.target.value);
    };

    const formatPhones = (telefono1, telefono2) => {
        const phones = [telefono1, telefono2].filter(Boolean);
        return phones.join(' / ') || 'Sin teléfono';
    };

    if (!id_adulto_mayor) {
        return (
            <div className="alert alert-info">
                <i className="bi bi-info-circle me-2"></i>
                Primero selecciona un adulto mayor para buscar sus contactos
            </div>
        );
    }

    return (
        <div className="contact-selector position-relative">
            <label className="form-label">
                <i className="bi bi-search me-2"></i>
                Buscar contacto familiar
            </label>
            <div className="input-group">
                <span className="input-group-text">
                    <i className="bi bi-people"></i>
                </span>
                <input
                    type="text"
                    className="form-control"
                    placeholder="Escribe el nombre del contacto familiar..."
                    value={search}
                    onChange={handleSearchChange}
                    disabled={disabled}
                />
                {loading && (
                    <span className="input-group-text">
                        <div className="spinner-border spinner-border-sm" role="status">
                            <span className="visually-hidden">Buscando...</span>
                        </div>
                    </span>
                )}
            </div>
            
            <small className="text-muted">
                Busca por nombre para autocompletar los datos del visitante
            </small>

            {/* Dropdown con resultados */}
            {showDropdown && (
                <div className="dropdown-menu show w-100 mt-1" style={{ 
                    position: 'absolute', 
                    zIndex: 1050,
                    maxHeight: '200px',
                    overflowY: 'auto'
                }}>
                    {contactos.map(contacto => (
                        <button
                            key={contacto.id_contacto}
                            type="button"
                            className="dropdown-item d-flex justify-content-between align-items-start"
                            onClick={() => handleContactClick(contacto)}
                        >
                            <div className="flex-grow-1">
                                <div className="d-flex align-items-center">
                                    <strong>{contacto.nombre_completo}</strong>
                                    {contacto.es_emergencia && (
                                        <span className="badge bg-warning text-dark ms-2">
                                            <i className="bi bi-exclamation-triangle"></i>
                                        </span>
                                    )}
                                </div>
                                <small className="text-muted">
                                    {contacto.parentesco && (
                                        <><i className="bi bi-person me-1"></i>{contacto.parentesco} • </>
                                    )}
                                    <i className="bi bi-telephone me-1"></i>
                                    {formatPhones(contacto.telefono1, contacto.telefono2)}
                                    {contacto.correo && (
                                        <><br/><i className="bi bi-envelope me-1"></i>{contacto.correo}</>
                                    )}
                                </small>
                            </div>
                            <i className="bi bi-arrow-right-circle text-primary"></i>
                        </button>
                    ))}
                </div>
            )}

            {/* Mensaje cuando no hay resultados */}
            {search.length >= 2 && !loading && contactos.length === 0 && (
                <div className="alert alert-info mt-2">
                    <i className="bi bi-info-circle me-2"></i>
                    No se encontraron contactos con ese nombre
                </div>
            )}
        </div>
    );
};

export default ContactSelector;