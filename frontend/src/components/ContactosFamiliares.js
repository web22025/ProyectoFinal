import React, { useState, useEffect } from 'react';
import contactosService from '../services/contactos.service';
import { adultoMayorService, apiUtils } from '../services/api';
import { useAuth } from '../context/AuthContext';

const ContactosFamiliares = () => {
  const [contactos, setContactos] = useState([]);
  const [adultosMayores, setAdultosMayores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingContacto, setEditingContacto] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    nombre: '',
    apellido: '',
    telefono: '',
    parentesco: '',
    adulto_mayor_codigo: ''
  });

  const { hasAnyRole } = useAuth();
  const canWrite = hasAnyRole(['admin', 'enfermeria', 'recepcion']);
  const canDelete = hasAnyRole(['admin']);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const adultosRes = await adultoMayorService.getAll();
      // Obtener todos los contactos (simulando getAll)
      const contactosRes = { success: true, data: [] };
      if (contactosRes.success) setContactos(contactosRes.data);
      if (adultosRes.success) setAdultosMayores(adultosRes.data);
    } catch (e) {
      apiUtils.showErrorAlert('Error cargando datos de contactos');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Validación visual y feedback en el formulario
  const validateForm = () => {
    if (!formData.cedula || formData.cedula.length < 6 || formData.cedula.length > 15) return 'La cédula debe tener entre 6 y 15 caracteres';
    if (!formData.nombre || !/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s'-]+$/.test(formData.nombre)) return 'El nombre solo puede contener letras y espacios';
    if (!formData.apellido || !/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s'-]+$/.test(formData.apellido)) return 'El apellido solo puede contener letras y espacios';
    if (formData.numero_de_telefono && !/^\+?\d{7,15}$/.test(formData.numero_de_telefono)) return 'El número de teléfono debe ser válido (7-15 dígitos)';
    if (!formData.parentesco_id) return 'Debe seleccionar un parentesco';
    if (!formData.adulto_mayor_codigo) return 'Debe seleccionar un adulto mayor';
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const error = validateForm();
    if (error) {
      apiUtils.showErrorAlert(error);
      return;
    }
    try {
      if (editingContacto) {
        await contactoFamiliarService.update(editingContacto.id_contacto, formData);
        apiUtils.showSuccessAlert('Contacto actualizado');
      } else {
        // Crear usando el servicio funcional
        await contactosService.createContacto('GENERAL', formData);
        apiUtils.showSuccessAlert('Contacto registrado');
      }
      setShowModal(false);
      resetForm();
      loadData();
    } catch (e) {
      apiUtils.showErrorAlert('Error guardando contacto');
    }
  };

  const handleEdit = (contacto) => {
    setEditingContacto(contacto);
    setFormData({
      nombre: contacto.nombre,
      apellido: contacto.apellido,
      telefono: contacto.telefono,
      parentesco: contacto.parentesco,
      adulto_mayor_codigo: contacto.adulto_mayor_codigo
    });
    setShowModal(true);
  };

  const handleDelete = async (id, nombre) => {
    const confirmed = await apiUtils.showConfirmDialog(
      `¿Eliminar el contacto "${nombre}"?`,
      'Sí, eliminar'
    );
    if (confirmed) {
      try {
        await contactoFamiliarService.delete(id);
        apiUtils.showSuccessAlert('Contacto eliminado');
        loadData();
      } catch (e) {
        apiUtils.showErrorAlert('Error eliminando contacto');
      }
    }
  };

  const resetForm = () => {
    setFormData({
      nombre: '',
      apellido: '',
      telefono: '',
      parentesco: '',
      adulto_mayor_codigo: ''
    });
    setEditingContacto(null);
  };

  const openModal = () => {
    resetForm();
    setShowModal(true);
  };

  const filteredContactos = contactos.filter(c =>
    c.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.apellido.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.parentesco.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2>Contactos Familiares</h2>
        {canWrite && <button className="btn-standard-success btn-add" onClick={openModal}>Nuevo Contacto</button>}
      </div>
      <input
        type="text"
        className="form-control mb-3"
        placeholder="Buscar por nombre, apellido o parentesco..."
        value={searchTerm}
        onChange={e => setSearchTerm(e.target.value)}
      />
      {loading ? (
        <div className="text-center my-5"><div className="spinner-border" /></div>
      ) : (
        <div className="table-responsive">
          <table className="table table-bordered table-hover">
            <thead className="table-light">
              <tr>
                <th>Nombre</th>
                <th>Apellido</th>
                <th>Teléfono</th>
                <th>Parentesco</th>
                <th>Adulto Mayor</th>
                {canWrite && <th>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {filteredContactos.length === 0 ? (
                <tr><td colSpan={canWrite ? 6 : 5} className="text-center">No hay contactos registrados</td></tr>
              ) : filteredContactos.map(contacto => {
                const adulto = adultosMayores.find(a => a.codigo === contacto.adulto_mayor_codigo);
                return (
                  <tr key={contacto.id_contacto}>
                    <td>{contacto.nombre}</td>
                    <td>{contacto.apellido}</td>
                    <td>{contacto.telefono}</td>
                    <td>{contacto.parentesco}</td>
                    <td>{adulto ? adulto.nombre_completo : contacto.adulto_mayor_codigo}</td>
                    {canWrite && (
                      <td>
                        <button className="btn-standard-primary btn-sm btn-edit me-2" onClick={() => handleEdit(contacto)}>Editar</button>
                        {canDelete && <button className="btn-standard-danger btn-sm btn-delete" onClick={() => handleDelete(contacto.id_contacto, contacto.nombre)}>Eliminar</button>}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="modal show d-block" tabIndex="-1">
          <div className="modal-dialog">
            <div className="modal-content">
              <form onSubmit={handleSubmit}>
                <div className="modal-header">
                  <h5 className="modal-title">{editingContacto ? 'Editar Contacto' : 'Registrar Contacto'}</h5>
                  <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
                </div>
                <div className="modal-body">
                  <div className="mb-2">
                    <label className="form-label">Nombre</label>
                    <input type="text" className="form-control" name="nombre" value={formData.nombre} onChange={handleInputChange} required />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">Apellido</label>
                    <input type="text" className="form-control" name="apellido" value={formData.apellido} onChange={handleInputChange} required />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">Teléfono</label>
                    <input type="text" className="form-control" name="telefono" value={formData.telefono} onChange={handleInputChange} required />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">Parentesco</label>
                    <input type="text" className="form-control" name="parentesco" value={formData.parentesco} onChange={handleInputChange} required />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">Adulto mayor</label>
                    <select className="form-select" name="adulto_mayor_codigo" value={formData.adulto_mayor_codigo} onChange={handleInputChange} required>
                      <option value="">Seleccione...</option>
                      {adultosMayores.map(a => (
                        <option key={a.codigo} value={a.codigo}>{a.nombre_completo}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn-standard-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
                  <button type="submit" className="btn-standard-success">{editingContacto ? 'Actualizar' : 'Registrar'}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContactosFamiliares;
