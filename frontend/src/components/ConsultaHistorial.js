import React, { useState } from 'react';
import { historialMedicoService } from '../services/historialMedicoService';
import { apiUtils } from '../services/api';

const ConsultaHistorial = () => {
    const [cedula, setCedula] = useState('');
    const [historial, setHistorial] = useState([]);
    const [adultoMayorInfo, setAdultoMayorInfo] = useState(null);
    const [loading, setLoading] = useState(false);
    const [consultaRealizada, setConsultaRealizada] = useState(false);

    const handleInputChange = (e) => {
        setCedula(e.target.value);
    };

    const handleConsulta = async (e) => {
        e.preventDefault();
        
        if (!cedula.trim()) {
            apiUtils.showErrorAlert('Por favor, ingrese su número de cédula');
            return;
        }

        // Validación básica de cédula
        if (cedula.length < 6 || cedula.length > 15) {
            apiUtils.showErrorAlert('La cédula debe tener entre 6 y 15 caracteres');
            return;
        }

        setLoading(true);
        try {
            const response = await historialMedicoService.getByCedula(cedula);
            if (response.success && response.data) {
                setHistorial(response.data.historial || []);
                setAdultoMayorInfo(response.data.adultoMayor || null);
                setConsultaRealizada(true);
                
                if (!response.data.historial || response.data.historial.length === 0) {
                    apiUtils.showInfoAlert('No se encontraron registros médicos para la cédula proporcionada');
                }
            } else {
                apiUtils.showErrorAlert('No se encontró información para la cédula proporcionada');
                setHistorial([]);
                setAdultoMayorInfo(null);
                setConsultaRealizada(false);
            }
        } catch (error) {
            console.error('Error consultando historial:', error);
            apiUtils.showErrorAlert('Error al consultar el historial médico');
            setHistorial([]);
            setAdultoMayorInfo(null);
            setConsultaRealizada(false);
        } finally {
            setLoading(false);
        }
    };

    const handleNuevaConsulta = () => {
        setCedula('');
        setHistorial([]);
        setAdultoMayorInfo(null);
        setConsultaRealizada(false);
    };

    return (
        <div className="container mt-4">
            <div className="row justify-content-center">
                <div className="col-md-10">
                    <div className="card">
                        <div className="card-header bg-primary text-white">
                            <h3 className="card-title mb-0">
                                <i className="bi bi-person-check me-2"></i>
                                Consulta de Historial Médico
                            </h3>
                            <small>Ingrese su número de cédula para consultar su historial médico</small>
                        </div>
                        <div className="card-body">
                            {!consultaRealizada ? (
                                <>
                                    <div className="alert alert-info" role="alert">
                                        <i className="bi bi-info-circle me-2"></i>
                                        <strong>Información importante:</strong>
                                        <ul className="mb-0 mt-2">
                                            <li>Esta consulta es exclusivamente para uso del paciente</li>
                                            <li>Solo se mostrará información médica asociada a la cédula ingresada</li>
                                            <li>La información está protegida y es confidencial</li>
                                        </ul>
                                    </div>

                                    <form onSubmit={handleConsulta}>
                                        <div className="mb-4">
                                            <label className="form-label fw-bold">
                                                Número de Cédula:
                                            </label>
                                            <input
                                                type="text"
                                                className="form-control form-control-lg"
                                                value={cedula}
                                                onChange={handleInputChange}
                                                placeholder="Ej: 123456789"
                                                required
                                                disabled={loading}
                                            />
                                        </div>
                                        <div className="d-grid">
                                            <button
                                                type="submit"
                                                className="btn-standard-primary btn-view btn-lg"
                                                disabled={loading}
                                            >
                                                {loading ? (
                                                    <>
                                                        <span className="spinner-border spinner-border-sm me-2" />
                                                        Consultando...
                                                    </>
                                                ) : (
                                                    <>
                                                        <i className="bi bi-search me-2"></i>
                                                        Consultar Historial
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    </form>
                                </>
                            ) : (
                                <>
                                    {adultoMayorInfo && (
                                        <div className="alert alert-success" role="alert">
                                            <h5>
                                                <i className="bi bi-person-check me-2"></i>
                                                Información del Paciente
                                            </h5>
                                            <div className="row">
                                                <div className="col-md-6">
                                                    <strong>Nombre:</strong> {adultoMayorInfo.nombre_completo}
                                                </div>
                                                <div className="col-md-6">
                                                    <strong>Cédula:</strong> {adultoMayorInfo.cedula_dni}
                                                </div>
                                                <div className="col-md-6">
                                                    <strong>Fecha de Nacimiento:</strong> {apiUtils.formatDate(adultoMayorInfo.fecha_de_nacimiento)}
                                                </div>
                                                <div className="col-md-6">
                                                    <strong>Sexo:</strong> {adultoMayorInfo.sexo === 'M' ? 'Masculino' : 'Femenino'}
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    <div className="d-flex justify-content-between align-items-center mb-3">
                                        <h5>
                                            <i className="bi bi-file-medical me-2"></i>
                                            Historial Médico ({historial.length} registros)
                                        </h5>
                                        <button
                                            className="btn-standard-primary btn-view btn-sm"
                                            onClick={handleNuevaConsulta}
                                        >
                                            <i className="bi bi-arrow-left me-1"></i>
                                            Nueva Consulta
                                        </button>
                                    </div>

                                    {historial.length > 0 ? (
                                        <div className="table-responsive">
                                            <table className="table table-striped table-hover">
                                                <thead className="table-dark">
                                                    <tr>
                                                        <th>Fecha</th>
                                                        <th>Tipo</th>
                                                        <th>Descripción</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {historial.map((registro, index) => (
                                                        <tr key={index}>
                                                            <td>
                                                                <i className="bi bi-calendar3 me-1"></i>
                                                                {apiUtils.formatDate(registro.fecha)}
                                                            </td>
                                                            <td>
                                                                <span className={`badge ${
                                                                    registro.tipo === 'Consulta' ? 'bg-primary' :
                                                                    registro.tipo === 'Medicamento' ? 'bg-success' :
                                                                    registro.tipo === 'Examen' ? 'bg-info' :
                                                                    'bg-secondary'
                                                                }`}>
                                                                    {registro.tipo}
                                                                </span>
                                                            </td>
                                                            <td>{registro.descripcion}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    ) : (
                                        <div className="alert alert-warning" role="alert">
                                            <i className="bi bi-exclamation-triangle me-2"></i>
                                            No se encontraron registros médicos para esta cédula.
                                        </div>
                                    )}

                                    <div className="alert alert-light mt-4" role="alert">
                                        <small className="text-muted">
                                            <i className="bi bi-shield-check me-1"></i>
                                            Esta información es confidencial y está protegida por las leyes de privacidad médica.
                                            Solo debe ser consultada por el paciente o personas autorizadas.
                                        </small>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ConsultaHistorial;
