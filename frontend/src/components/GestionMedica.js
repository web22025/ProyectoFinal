import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { revisionDiariaService } from '../services/revisionDiariaService';
import { datosGeneralesService } from '../services/datosGeneralesService';
import { pesoAlturaService } from '../services/pesoAlturaService';
import { historialMedicoService } from '../services/historialMedicoService';
import { adultoMayorService, apiUtils } from '../services/api';

const GestionMedica = () => {
    const [activeTab, setActiveTab] = useState('dashboard');
    const [loading, setLoading] = useState(false);
    const [stats, setStats] = useState(null);
    const [pendientes, setPendientes] = useState([]);
    const [adultosMayores, setAdultosMayores] = useState([]);
    const [historial, setHistorial] = useState([]);

    const { hasAnyRole } = useAuth();
    const canWrite = hasAnyRole(['admin', 'enfermeria']);
    const canRead = hasAnyRole(['admin', 'enfermeria', 'consulta']);

    useEffect(() => {
        if (canRead) {
            loadDashboardData();
        }
    }, [canRead]);

    const loadDashboardData = async () => {
        setLoading(true);
        try {
            const [statsRes, adultosRes, historialRes] = await Promise.all([
                revisionDiariaService.getStats(),
                adultoMayorService.getAll(),
                historialMedicoService.getAll()
            ]);

            if (statsRes.success) setStats(statsRes.data);
            if (adultosRes.success) {
                setAdultosMayores(adultosRes.data);
                // Revisar quién necesita su chequeo médico de hoy
                const pendientesReales = await determinarPendientesRevision(adultosRes.data);
                setPendientes(pendientesReales);
            }
            if (historialRes.success) setHistorial(historialRes.data);
        } catch (error) {
            console.error('Error cargando datos del dashboard:', error);
        } finally {
            setLoading(false);
        }
    };

    const determinarPendientesRevision = async (adultosMayores) => {
        try {
            const hoy = new Date().toISOString().split('T')[0];
            const pendientes = [];

            for (const adulto of adultosMayores) {
                try {
                    // Ver si ya lo revisamos hoy
                    const revisionesHoy = await revisionDiariaService.getByAdulto(adulto.codigo, 1);
                    
                    const tieneRevisionHoy = revisionesHoy.success && 
                        revisionesHoy.data.some(rev => rev.fecha && rev.fecha.includes(hoy));

                    if (!tieneRevisionHoy) {
                        // Agregar a la lista de quienes necesitan revisión
                        pendientes.push({
                            codigo: adulto.codigo,
                            nombre_completo: `${adulto.nombre} ${adulto.apellido}`,
                            cedula_dni: adulto.cedula_dni,
                            habitacion_asignada: adulto.habitacion_asignada || 'N/A',
                            cama_asignada: adulto.cama_asignada || 'N/A'
                        });
                    }
                } catch (error) {
                    // Si no se puede verificar, mejor incluirlo por seguridad
                    pendientes.push({
                        codigo: adulto.codigo,
                        nombre_completo: `${adulto.nombre} ${adulto.apellido}`,
                        cedula_dni: adulto.cedula_dni,
                        habitacion_asignada: adulto.habitacion_asignada || 'N/A',
                        cama_asignada: adulto.cama_asignada || 'N/A'
                    });
                }
            }

            return pendientes;
        } catch (error) {
            console.error('Error determinando pendientes:', error);
            // Si todo falla, mejor poner a todos como pendientes
            return adultosMayores.map(adulto => ({
                codigo: adulto.codigo,
                nombre_completo: `${adulto.nombre} ${adulto.apellido}`,
                cedula_dni: adulto.cedula_dni,
                habitacion_asignada: adulto.habitacion_asignada || 'N/A',
                cama_asignada: adulto.cama_asignada || 'N/A'
            }));
        }
    };

    if (!canRead) {
        return (
            <div style={{padding: '20px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', margin: '20px'}}>
                <h3 style={{color: '#dc2626', marginBottom: '8px'}}>Acceso Restringido</h3>
                <p style={{color: '#7f1d1d'}}>No tienes permisos para acceder a la gestión médica.</p>
            </div>
        );
    }

    return (
        <div style={{padding: '20px', maxWidth: '100%'}}>
            {/* Header */}
            <div style={{
                background: '#3B82F6',
                color: 'white',
                padding: '30px',
                borderRadius: '12px',
                marginBottom: '20px'
            }}>
                <h1 style={{margin: '0 0 10px 0', fontSize: '28px', fontWeight: 'bold'}}>
                    Gestión Médica Integral
                </h1>
                <p style={{margin: '0', opacity: 0.9}}>
                    Sistema de monitoreo y seguimiento médico para adultos mayores
                </p>
            </div>

            {/* Navigation Tabs */}
            <div style={{
                background: 'white',
                borderRadius: '8px',
                padding: '8px',
                marginBottom: '20px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
            }}>
                <div style={{display: 'flex', gap: '4px'}}>
                    <button
                        onClick={() => setActiveTab('dashboard')}
                        style={{
                            flex: 1,
                            padding: '12px 16px',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontWeight: '500',
                            background: activeTab === 'dashboard' ? '#3B82F6' : 'transparent',
                            color: activeTab === 'dashboard' ? 'white' : '#64748b'
                        }}
                    >
                        Dashboard
                    </button>
                    <button
                        onClick={() => setActiveTab('historial')}
                        style={{
                            flex: 1,
                            padding: '12px 16px',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontWeight: '500',
                            background: activeTab === 'historial' ? '#3B82F6' : 'transparent',
                            color: activeTab === 'historial' ? 'white' : '#64748b'
                        }}
                    >
                        Historial Completo
                    </button>
                    <button
                        onClick={() => setActiveTab('revisiones')}
                        style={{
                            flex: 1,
                            padding: '12px 16px',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontWeight: '500',
                            background: activeTab === 'revisiones' ? '#3B82F6' : 'transparent',
                            color: activeTab === 'revisiones' ? 'white' : '#64748b'
                        }}
                    >
                        Revisiones Diarias
                    </button>
                </div>
            </div>

            {/* Content */}
            <div>
                {loading && (
                    <div style={{
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        padding: '60px',
                        color: '#64748b'
                    }}>
                        <div style={{marginRight: '12px'}}>Cargando datos médicos...</div>
                        <div style={{
                            border: '3px solid #f3f4f6',
                            borderTop: '3px solid #3B82F6',
                            borderRadius: '50%',
                            width: '20px',
                            height: '20px',
                            animation: 'spin 1s linear infinite'
                        }}></div>
                    </div>
                )}

                {activeTab === 'dashboard' && !loading && (
                    <DashboardMedico
                        stats={stats}
                        pendientes={pendientes}
                        historial={historial}
                        adultosMayores={adultosMayores}
                        onRefresh={loadDashboardData}
                    />
                )}

                {activeTab === 'historial' && !loading && (
                    <HistorialCompleto historial={historial} />
                )}

                {activeTab === 'revisiones' && !loading && (
                    <RevisionesDiarias 
                        pendientes={pendientes} 
                        canWrite={canWrite}
                        onRefresh={loadDashboardData}
                    />
                )}

            </div>
        </div>
    );
};

// Dashboard Component
const DashboardMedico = ({ stats, pendientes, historial, adultosMayores, onRefresh }) => (
    <div>
        {/* Header with Refresh Button */}
        <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '24px'
        }}>
            <div>
                <h2 style={{margin: '0 0 4px 0', fontSize: '20px', fontWeight: 'bold', color: '#1f2937'}}>
                    Dashboard Médico
                </h2>
                <p style={{margin: '0', color: '#6b7280'}}>Resumen general del estado de pacientes</p>
            </div>
            <button
                onClick={onRefresh}
                style={{
                    padding: '8px 16px',
                    background: '#3B82F6',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer'
                }}
            >
                Actualizar
            </button>
        </div>

        {/* Statistics Cards - Calculadas en tiempo real */}
        <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '16px',
            marginBottom: '24px'
        }}>
            <div style={{
                background: 'white',
                padding: '20px',
                borderRadius: '8px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
            }}>
                <h3 style={{margin: '0 0 8px 0', color: '#6b7280', fontSize: '14px'}}>👥 Total Pacientes</h3>
                <p style={{margin: '0', fontSize: '24px', fontWeight: 'bold', color: '#1f2937'}}>
                    {adultosMayores?.length || 0}
                </p>
            </div>
            
            <div style={{
                background: 'white',
                padding: '20px',
                borderRadius: '8px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
            }}>
                <h3 style={{margin: '0 0 8px 0', color: '#6b7280', fontSize: '14px'}}>✅ Revisiones Hoy</h3>
                <p style={{margin: '0', fontSize: '24px', fontWeight: 'bold', color: '#059669'}}>
                    {(adultosMayores?.length || 0) - (pendientes?.length || 0)}
                </p>
            </div>
            
            <div style={{
                background: 'white',
                padding: '20px',
                borderRadius: '8px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
            }}>
                <h3 style={{margin: '0 0 8px 0', color: '#6b7280', fontSize: '14px'}}>⏳ Pendientes</h3>
                <p style={{margin: '0', fontSize: '24px', fontWeight: 'bold', color: '#dc2626'}}>
                    {pendientes?.length || 0}
                </p>
            </div>
            
            <div style={{
                background: 'white',
                padding: '20px',
                borderRadius: '8px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
            }}>
                <h3 style={{margin: '0 0 8px 0', color: '#6b7280', fontSize: '14px'}}>📊 Progreso (%)</h3>
                <p style={{margin: '0', fontSize: '24px', fontWeight: 'bold', color: '#7c3aed'}}>
                    {adultosMayores?.length > 0 ? 
                        Math.round(((adultosMayores.length - (pendientes?.length || 0)) / adultosMayores.length) * 100) : 0
                    }%
                </p>
            </div>
        </div>

        {/* Recent Records */}
        <div style={{
            background: 'white',
            borderRadius: '8px',
            padding: '20px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            marginBottom: '20px'
        }}>
            <h3 style={{margin: '0 0 16px 0', fontSize: '16px', fontWeight: 'bold', color: '#1f2937'}}>
                Registros Médicos Recientes ({historial ? historial.length : 0} total)
            </h3>
            {historial && historial.length > 0 ? (
                <div style={{maxHeight: '300px', overflowY: 'auto'}}>
                    {historial.slice(0, 5).map((registro, index) => (
                        <div key={index} style={{
                            padding: '12px 0',
                            borderBottom: index < 4 ? '1px solid #f3f4f6' : 'none'
                        }}>
                            <div style={{fontWeight: '500', color: '#1f2937', marginBottom: '4px'}}>
                                {registro.descripcion}
                            </div>
                            <div style={{fontSize: '14px', color: '#6b7280'}}>
                                {registro.tipo} - {registro.fecha} - {registro.adulto_mayor_codigo}
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <p style={{color: '#6b7280', textAlign: 'center', padding: '20px'}}>
                    No hay registros médicos disponibles
                </p>
            )}
        </div>

        {/* Pending Reviews */}
        <div style={{
            background: 'white',
            borderRadius: '8px',
            padding: '20px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
            <h3 style={{margin: '0 0 16px 0', fontSize: '16px', fontWeight: 'bold', color: '#1f2937'}}>
                Revisiones Pendientes para Hoy ({pendientes.length})
            </h3>
            {pendientes.length === 0 ? (
                <p style={{color: '#059669', textAlign: 'center', padding: '20px'}}>
                    ¡Excelente! Todas las revisiones del día están completadas
                </p>
            ) : (
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '12px'
                }}>
                    {pendientes.slice(0, 6).map((pendiente, index) => (
                        <div key={pendiente.codigo} style={{
                            background: '#fef3c7',
                            padding: '16px',
                            borderRadius: '6px',
                            border: '1px solid #fbbf24'
                        }}>
                            <div style={{fontWeight: '500', color: '#92400e', marginBottom: '4px'}}>
                                {pendiente.nombre_completo}
                            </div>
                            <div style={{fontSize: '14px', color: '#78350f'}}>
                                Cédula: {pendiente.cedula_dni}
                            </div>
                            <div style={{fontSize: '14px', color: '#78350f'}}>
                                Hab. {pendiente.habitacion_asignada} - Cama {pendiente.cama_asignada}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    </div>
);

// Historial Completo Component - Implementación completa RF #3
const HistorialCompleto = ({ historial }) => {
    const [cedula, setCedula] = useState('');
    const [historialIntegral, setHistorialIntegral] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [activeSection, setActiveSection] = useState('resumen');
    const [searchTerm, setSearchTerm] = useState('');

    const buscarHistorial = async () => {
        if (!cedula.trim()) {
            setError('Por favor ingrese un número de cédula');
            return;
        }

        const validacion = historialMedicoService.validarCedula ? historialMedicoService.validarCedula(cedula) : { valida: true };
        if (!validacion.valida) {
            setError(validacion.mensaje);
            return;
        }

        setLoading(true);
        setError(null);
        setHistorialIntegral(null);

        try {
            // Usar función integrada que incluye medicamentos reales
            const response = await historialMedicoService.getByCedulaIntegrado(cedula.trim());
            
            if (response.success) {
                const datosProcessados = historialMedicoService.procesarHistorialIntegral ? 
                    historialMedicoService.procesarHistorialIntegral(response.data) : null;
                
                if (datosProcessados) {
                    setHistorialIntegral(datosProcessados);
                    setActiveSection('resumen');
                } else if (response.data.historialIntegral) {
                    // Formato integral RF #3
                    setHistorialIntegral({
                        paciente: response.data.historialIntegral.informacionPersonal,
                        secciones: {
                            historialMedico: response.data.historialIntegral.historialMedico || [],
                            medicamentos: response.data.historialIntegral.medicamentos || { activos: [], historicos: [], total: [] },
                            revisionesDiarias: response.data.historialIntegral.revisionesDiarias || [],
                            contactos: response.data.historialIntegral.contactos || [],
                            resumen: response.data.historialIntegral.resumen || {}
                        },
                        historialConsolidado: response.data.historialIntegral.informacionPersonal.historialConsolidado
                    });
                } else {
                    // Fallback para compatibilidad
                    setHistorialIntegral({
                        paciente: response.data.adultoMayor,
                        secciones: {
                            historialMedico: response.data.historial || []
                        }
                    });
                }
            } else {
                setError(response.message || 'No se encontró información para la cédula proporcionada');
            }
        } catch (err) {
            console.error('Error buscando historial:', err);
            setError('Error al consultar el historial médico. Intente nuevamente.');
        } finally {
            setLoading(false);
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter') {
            buscarHistorial();
        }
    };

    const exportarHistorial = async () => {
        if (!historialIntegral) return;
        
        try {
            if (historialMedicoService.exportarHistorial) {
                const response = await historialMedicoService.exportarHistorial(cedula);
                if (response.success) {
                    alert('Historial exportado exitosamente');
                }
            } else {
                // Fallback básico
                const dataStr = JSON.stringify(historialIntegral, null, 2);
                const dataBlob = new Blob([dataStr], {type: 'application/json'});
                const url = URL.createObjectURL(dataBlob);
                const link = document.createElement('a');
                link.href = url;
                link.download = `historial_${cedula}_${new Date().toISOString().split('T')[0]}.json`;
                link.click();
                URL.revokeObjectURL(url);
            }
        } catch (err) {
            console.error('Error exportando:', err);
            alert('Error al exportar el historial');
        }
    };

    const filteredHistorial = historial ? historial.filter(item => 
        item.descripcion.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.adulto_mayor_codigo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.tipo && item.tipo.toLowerCase().includes(searchTerm.toLowerCase()))
    ) : [];

    return (
        <div>
            <h2 style={{margin: '0 0 20px 0', fontSize: '20px', fontWeight: 'bold', color: '#1f2937'}}>
                📋 Historial Médico Completo - RF #3
            </h2>
            
            {/* Búsqueda por Cédula */}
            <div style={{
                background: 'white',
                borderRadius: '12px',
                padding: '24px',
                marginBottom: '20px',
                boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
            }}>
                <h3 style={{margin: '0 0 16px 0', color: '#1f2937', fontSize: '18px'}}>
                    🔍 Consulta por Cédula
                </h3>
                <div style={{display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '16px'}}>
                    <input
                        type="text"
                        placeholder="Ingrese número de cédula..."
                        value={cedula}
                        onChange={(e) => setCedula(e.target.value)}
                        onKeyPress={handleKeyPress}
                        style={{
                            flex: 1,
                            padding: '12px 16px',
                            border: '2px solid #e5e7eb',
                            borderRadius: '8px',
                            fontSize: '16px',
                            outline: 'none'
                        }}
                    />
                    <button
                        onClick={buscarHistorial}
                        disabled={loading}
                        style={{
                            padding: '12px 24px',
                            background: loading ? '#9ca3af' : '#3b82f6',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px',
                            cursor: loading ? 'not-allowed' : 'pointer',
                            fontSize: '16px',
                            fontWeight: '500'
                        }}
                    >
                        {loading ? '🔄 Buscando...' : '🔍 Buscar'}
                    </button>
                </div>
                
                {error && (
                    <div style={{
                        padding: '12px 16px',
                        background: '#fee2e2',
                        border: '1px solid #fecaca',
                        borderRadius: '6px',
                        color: '#dc2626',
                        fontSize: '14px'
                    }}>
                        ❌ {error}
                    </div>
                )}
            </div>

            {/* Resultados de Búsqueda Integral */}
            {historialIntegral && (
                <div style={{
                    background: 'white',
                    borderRadius: '12px',
                    padding: '24px',
                    marginBottom: '20px',
                    boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                }}>
                    {/* Header con información del paciente */}
                    <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        marginBottom: '24px',
                        padding: '20px',
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        borderRadius: '12px',
                        color: 'white'
                    }}>
                        <div>
                            <h3 style={{margin: '0 0 8px 0', fontSize: '24px', fontWeight: 'bold'}}>
                                👤 {historialIntegral.paciente?.nombre_completo || 'Paciente'}
                            </h3>
                            <div style={{fontSize: '16px', opacity: 0.9}}>
                                <span>📄 Cédula: {historialIntegral.paciente?.cedula_dni} | </span>
                                <span>🎂 Edad: {historialIntegral.paciente?.edad || 'N/A'} años | </span>
                                <span>🏠 Hab: {historialIntegral.paciente?.habitacion_asignada}-{historialIntegral.paciente?.cama_asignada}</span>
                            </div>
                        </div>
                        <button
                            onClick={exportarHistorial}
                            style={{
                                padding: '8px 16px',
                                background: 'rgba(255,255,255,0.2)',
                                color: 'white',
                                border: '1px solid rgba(255,255,255,0.3)',
                                borderRadius: '6px',
                                cursor: 'pointer'
                            }}
                        >
                            📄 Exportar
                        </button>
                    </div>

                    {/* Navegación por Secciones */}
                    <div style={{
                        display: 'flex',
                        gap: '8px',
                        marginBottom: '24px',
                        borderBottom: '2px solid #f3f4f6',
                        paddingBottom: '12px'
                    }}>
                        {[
                            {id: 'resumen', label: '📊 Resumen', icon: '📊'},
                            {id: 'historial', label: '🏥 Historial', icon: '🏥'},
                            {id: 'medicamentos', label: '💊 Medicamentos', icon: '💊'},
                            {id: 'revisiones', label: '📝 Revisiones', icon: '📝'},
                            {id: 'contactos', label: '👥 Contactos', icon: '👥'}
                        ].map(section => (
                            <button
                                key={section.id}
                                onClick={() => setActiveSection(section.id)}
                                style={{
                                    padding: '10px 16px',
                                    border: 'none',
                                    borderRadius: '8px',
                                    cursor: 'pointer',
                                    fontSize: '14px',
                                    fontWeight: '500',
                                    background: activeSection === section.id ? '#3b82f6' : '#f8fafc',
                                    color: activeSection === section.id ? 'white' : '#64748b'
                                }}
                            >
                                {section.label}
                            </button>
                        ))}
                    </div>

                    {/* Contenido de Secciones */}
                    <div style={{minHeight: '300px'}}>
                        {activeSection === 'resumen' && (
                            <ResumenMedicoSection historialIntegral={historialIntegral} />
                        )}
                        {activeSection === 'historial' && (
                            <HistorialMedicoSection historialIntegral={historialIntegral} />
                        )}
                        {activeSection === 'medicamentos' && (
                            <MedicamentosSection historialIntegral={historialIntegral} />
                        )}
                        {activeSection === 'revisiones' && (
                            <RevisionesSection historialIntegral={historialIntegral} />
                        )}
                        {activeSection === 'contactos' && (
                            <ContactosSection historialIntegral={historialIntegral} />
                        )}
                    </div>
                </div>
            )}

            {/* Vista de Historial General (cuando no hay búsqueda específica) */}
            {!historialIntegral && (
                <div>
                    <h3 style={{margin: '0 0 16px 0', color: '#6b7280', fontSize: '16px'}}>
                        📋 Registros Médicos Generales
                    </h3>
                    
                    <input
                        type="text"
                        placeholder="Buscar en historial general..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={{
                            width: '100%',
                            padding: '12px',
                            border: '1px solid #d1d5db',
                            borderRadius: '6px',
                            marginBottom: '20px',
                            fontSize: '14px'
                        }}
                    />

                    <div style={{
                        background: 'white',
                        borderRadius: '8px',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                    }}>
                        {filteredHistorial.length > 0 ? (
                            filteredHistorial.map((registro, index) => (
                                <div key={index} style={{
                                    padding: '16px',
                                    borderBottom: index < filteredHistorial.length - 1 ? '1px solid #f3f4f6' : 'none'
                                }}>
                                    <div style={{fontWeight: '500', color: '#1f2937', marginBottom: '4px'}}>
                                        {registro.descripcion}
                                    </div>
                                    <div style={{fontSize: '14px', color: '#6b7280'}}>
                                        <span style={{background: '#dbeafe', color: '#1d4ed8', padding: '2px 8px', borderRadius: '12px', marginRight: '8px'}}>
                                            {registro.tipo || 'General'}
                                        </span>
                                        {registro.adulto_mayor_codigo} - {new Date(registro.fecha).toLocaleDateString('es-ES')}
                                    </div>
                                    {registro.observaciones && (
                                        <div style={{marginTop: '8px', padding: '8px', background: '#f9fafb', borderRadius: '4px', fontSize: '14px'}}>
                                            {registro.observaciones}
                                        </div>
                                    )}
                                </div>
                            ))
                        ) : (
                            <p style={{padding: '40px', textAlign: 'center', color: '#6b7280'}}>
                                {searchTerm ? 'No se encontraron registros que coincidan con la búsqueda' : 'Use la búsqueda por cédula para acceder al historial completo RF #3'}
                            </p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

// Revisiones Diarias Component - CON FUNCIONALIDAD COMPLETA
const RevisionesDiarias = ({ pendientes, canWrite, onRefresh }) => {
    const [showModal, setShowModal] = useState(false);
    const [selectedPaciente, setSelectedPaciente] = useState(null);
    const [revisionData, setRevisionData] = useState({
        presion_arterial: '',
        temperatura: '',
        frecuencia_cardiaca: '',
        peso: '',
        observaciones: ''
    });
    const [saving, setSaving] = useState(false);

    const abrirModalRevision = (paciente) => {
        setSelectedPaciente(paciente);
        setRevisionData({
            presion_arterial: '',
            temperatura: '',
            frecuencia_cardiaca: '',
            peso: '',
            observaciones: ''
        });
        setShowModal(true);
    };

    const cerrarModal = () => {
        setShowModal(false);
        setSelectedPaciente(null);
    };

    const guardarRevision = async () => {
        if (!selectedPaciente) return;

        setSaving(true);
        try {
            // Obtener ID del usuario de forma segura desde localStorage
            let userId = 1; // ID por defecto
            try {
                const userData = localStorage.getItem('user');
                if (userData) {
                    const parsedUser = JSON.parse(userData);
                    userId = parsedUser.id || 1;
                }
            } catch (e) {
                console.warn('No se pudo obtener ID de usuario, usando ID por defecto');
            }
            
            const response = await revisionDiariaService.create({
                codigo_adulto: selectedPaciente.codigo,
                fecha_revision: new Date().toISOString().split('T')[0],
                presion_sistolica: revisionData.presion_arterial ? parseInt(revisionData.presion_arterial.split('/')[0]) || null : null,
                presion_diastolica: revisionData.presion_arterial ? parseInt(revisionData.presion_arterial.split('/')[1]) || null : null,
                temperatura: revisionData.temperatura || null,
                ritmo_cardiaco: revisionData.frecuencia_cardiaca || null,
                saturacion_oxigeno: revisionData.saturacion_oxigeno || null,
                estado_general: revisionData.estado_general || 'Normal',
                notas: revisionData.observaciones || null,
                registrado_por: userId
            });

            if (response.success) {
                alert(`✅ Revisión registrada exitosamente para ${selectedPaciente.nombre_completo}`);
                cerrarModal();
                if (onRefresh) onRefresh();
            } else {
                alert('❌ Error al registrar la revisión: ' + (response.message || 'Error desconocido'));
            }
        } catch (error) {
            console.error('Error guardando revisión:', error);
            alert('❌ Error al conectar con el servidor');
        } finally {
            setSaving(false);
        }
    };

    const handleInputChange = (field, value) => {
        setRevisionData(prev => ({
            ...prev,
            [field]: value
        }));
    };

    return (
        <div>
            <h2 style={{margin: '0 0 20px 0', fontSize: '20px', fontWeight: 'bold', color: '#1f2937'}}>
                📝 Revisiones Diarias
            </h2>
            
            {!canWrite ? (
                <div style={{
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    borderRadius: '8px',
                    padding: '20px',
                    textAlign: 'center'
                }}>
                    <p style={{color: '#dc2626'}}>No tienes permisos para registrar revisiones</p>
                </div>
            ) : (
                <div style={{
                    background: 'white',
                    borderRadius: '8px',
                    padding: '20px',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                }}>
                    <p style={{marginBottom: '16px', color: '#6b7280'}}>
                        {pendientes.length} pacientes pendientes de revisión hoy
                    </p>
                    
                    {pendientes.length === 0 ? (
                        <p style={{color: '#059669', textAlign: 'center', padding: '20px'}}>
                            ✅ ¡Excelente! Todas las revisiones del día están completadas
                        </p>
                    ) : (
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                            gap: '16px'
                        }}>
                            {pendientes.map((paciente, index) => (
                                <div key={paciente.codigo} style={{
                                    border: '1px solid #d1d5db',
                                    borderRadius: '6px',
                                    padding: '16px',
                                    background: '#fafbfc'
                                }}>
                                    <h4 style={{margin: '0 0 8px 0', color: '#1f2937'}}>
                                        👤 {paciente.nombre_completo}
                                    </h4>
                                    <p style={{margin: '4px 0', fontSize: '14px', color: '#6b7280'}}>
                                        📄 Cédula: {paciente.cedula_dni}
                                    </p>
                                    <p style={{margin: '4px 0', fontSize: '14px', color: '#6b7280'}}>
                                        🏠 Hab. {paciente.habitacion_asignada} - Cama {paciente.cama_asignada}
                                    </p>
                                    <button 
                                        onClick={() => abrirModalRevision(paciente)}
                                        style={{
                                            marginTop: '8px',
                                            padding: '8px 16px',
                                            background: '#059669',
                                            color: 'white',
                                            border: 'none',
                                            borderRadius: '6px',
                                            cursor: 'pointer',
                                            fontSize: '14px',
                                            fontWeight: '500',
                                            width: '100%'
                                        }}
                                    >
                                        📝 Registrar Revisión
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Modal de Registro de Revisión */}
            {showModal && selectedPaciente && (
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
                        padding: '24px',
                        width: '90%',
                        maxWidth: '500px',
                        maxHeight: '80vh',
                        overflowY: 'auto'
                    }}>
                        <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: '20px',
                            paddingBottom: '12px',
                            borderBottom: '2px solid #f3f4f6'
                        }}>
                            <h3 style={{margin: 0, color: '#1f2937', fontSize: '20px'}}>
                                📝 Registrar Revisión Médica
                            </h3>
                            <button
                                onClick={cerrarModal}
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

                        {/* Información del Paciente */}
                        <div style={{
                            background: '#f8fafc',
                            padding: '16px',
                            borderRadius: '8px',
                            marginBottom: '20px'
                        }}>
                            <h4 style={{margin: '0 0 8px 0', color: '#374151'}}>
                                👤 {selectedPaciente.nombre_completo}
                            </h4>
                            <p style={{margin: '4px 0', fontSize: '14px', color: '#6b7280'}}>
                                📄 Cédula: {selectedPaciente.cedula_dni}
                            </p>
                            <p style={{margin: '4px 0', fontSize: '14px', color: '#6b7280'}}>
                                🏠 Habitación: {selectedPaciente.habitacion_asignada} - Cama: {selectedPaciente.cama_asignada}
                            </p>
                            <p style={{margin: '4px 0', fontSize: '14px', color: '#6b7280'}}>
                                📅 Fecha: {new Date().toLocaleDateString('es-ES')}
                            </p>
                        </div>

                        {/* Formulario de Signos Vitales */}
                        <div style={{marginBottom: '20px'}}>
                            <h5 style={{margin: '0 0 16px 0', color: '#374151'}}>🩺 Signos Vitales</h5>
                            
                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                                gap: '16px',
                                marginBottom: '16px'
                            }}>
                                <div>
                                    <label style={{display: 'block', marginBottom: '4px', fontSize: '14px', fontWeight: '500', color: '#374151'}}>
                                        🫀 Presión Arterial
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="ej: 120/80"
                                        value={revisionData.presion_arterial}
                                        onChange={(e) => handleInputChange('presion_arterial', e.target.value)}
                                        style={{
                                            width: '100%',
                                            padding: '8px 12px',
                                            border: '1px solid #d1d5db',
                                            borderRadius: '6px',
                                            fontSize: '14px'
                                        }}
                                    />
                                </div>

                                <div>
                                    <label style={{display: 'block', marginBottom: '4px', fontSize: '14px', fontWeight: '500', color: '#374151'}}>
                                        🌡️ Temperatura (°C)
                                    </label>
                                    <input
                                        type="number"
                                        step="0.1"
                                        placeholder="ej: 36.5"
                                        value={revisionData.temperatura}
                                        onChange={(e) => handleInputChange('temperatura', e.target.value)}
                                        style={{
                                            width: '100%',
                                            padding: '8px 12px',
                                            border: '1px solid #d1d5db',
                                            borderRadius: '6px',
                                            fontSize: '14px'
                                        }}
                                    />
                                </div>

                                <div>
                                    <label style={{display: 'block', marginBottom: '4px', fontSize: '14px', fontWeight: '500', color: '#374151'}}>
                                        💓 Frecuencia Cardíaca (bpm)
                                    </label>
                                    <input
                                        type="number"
                                        placeholder="ej: 72"
                                        value={revisionData.frecuencia_cardiaca}
                                        onChange={(e) => handleInputChange('frecuencia_cardiaca', e.target.value)}
                                        style={{
                                            width: '100%',
                                            padding: '8px 12px',
                                            border: '1px solid #d1d5db',
                                            borderRadius: '6px',
                                            fontSize: '14px'
                                        }}
                                    />
                                </div>

                                <div>
                                    <label style={{display: 'block', marginBottom: '4px', fontSize: '14px', fontWeight: '500', color: '#374151'}}>
                                        ⚖️ Peso (kg)
                                    </label>
                                    <input
                                        type="number"
                                        step="0.1"
                                        placeholder="ej: 70.5"
                                        value={revisionData.peso}
                                        onChange={(e) => handleInputChange('peso', e.target.value)}
                                        style={{
                                            width: '100%',
                                            padding: '8px 12px',
                                            border: '1px solid #d1d5db',
                                            borderRadius: '6px',
                                            fontSize: '14px'
                                        }}
                                    />
                                </div>
                            </div>

                            <div>
                                <label style={{display: 'block', marginBottom: '4px', fontSize: '14px', fontWeight: '500', color: '#374151'}}>
                                    📋 Observaciones
                                </label>
                                <textarea
                                    placeholder="Notas adicionales sobre el estado del paciente..."
                                    value={revisionData.observaciones}
                                    onChange={(e) => handleInputChange('observaciones', e.target.value)}
                                    rows={3}
                                    style={{
                                        width: '100%',
                                        padding: '8px 12px',
                                        border: '1px solid #d1d5db',
                                        borderRadius: '6px',
                                        fontSize: '14px',
                                        resize: 'vertical'
                                    }}
                                />
                            </div>
                        </div>

                        {/* Botones de Acción */}
                        <div style={{
                            display: 'flex',
                            gap: '12px',
                            justifyContent: 'flex-end'
                        }}>
                            <button
                                onClick={cerrarModal}
                                disabled={saving}
                                style={{
                                    padding: '10px 20px',
                                    background: '#6b7280',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '6px',
                                    cursor: saving ? 'not-allowed' : 'pointer',
                                    fontSize: '14px'
                                }}
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={guardarRevision}
                                disabled={saving}
                                style={{
                                    padding: '10px 20px',
                                    background: saving ? '#9ca3af' : '#059669',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '6px',
                                    cursor: saving ? 'not-allowed' : 'pointer',
                                    fontSize: '14px',
                                    fontWeight: '500'
                                }}
                            >
                                {saving ? '💾 Guardando...' : '💾 Guardar Revisión'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

// Consulta por Cédula Component (RF #3 Compatible)
const ConsultaPorCedula = ({ adultosMayores, historial }) => {
    const [cedula, setCedula] = useState('');
    const [pacienteEncontrado, setPacienteEncontrado] = useState(null);
    const [historialIntegral, setHistorialIntegral] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const buscarPorCedula = async () => {
        if (!cedula.trim()) return;
        
        setLoading(true);
        setError(null);
        setPacienteEncontrado(null);
        setHistorialIntegral(null);

        try {
            // Usar el nuevo endpoint RF #3 si está disponible
            const response = await historialMedicoService.getByCedula(cedula.trim());
            
            if (response.success) {
                if (response.data.historialIntegral) {
                    // Formato integral RF #3
                    setHistorialIntegral(response.data.historialIntegral);
                    setPacienteEncontrado(response.data.historialIntegral.informacionPersonal);
                } else {
                    // Fallback a formato anterior
                    setPacienteEncontrado(response.data.adultoMayor);
                }
            } else {
                setError('No se encontró información para la cédula proporcionada');
            }
        } catch (err) {
            console.error('Error en consulta:', err);
            // Fallback: buscar localmente
            const paciente = adultosMayores.find(p => 
                p.cedula_dni && p.cedula_dni.toString().includes(cedula.trim())
            );
            if (paciente) {
                setPacienteEncontrado(paciente);
            } else {
                setError('No se encontró ningún paciente con la cédula especificada');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            <h2 style={{margin: '0 0 20px 0', fontSize: '20px', fontWeight: 'bold', color: '#1f2937'}}>
                Consulta por Cédula
            </h2>
            
            <div style={{marginBottom: '20px'}}>
                <div style={{display: 'flex', gap: '12px', alignItems: 'center'}}>
                    <input
                        type="text"
                        placeholder="Ingresa número de cédula..."
                        value={cedula}
                        onChange={(e) => setCedula(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && buscarPorCedula()}
                        style={{
                            width: '300px',
                            padding: '12px',
                            border: '1px solid #d1d5db',
                            borderRadius: '6px'
                        }}
                    />
                    <button
                        onClick={buscarPorCedula}
                        disabled={loading}
                        style={{
                            padding: '12px 20px',
                            background: loading ? '#9ca3af' : '#3B82F6',
                            color: 'white',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: loading ? 'not-allowed' : 'pointer',
                            minWidth: '100px'
                        }}
                    >
                        {loading ? 'Buscando...' : 'Buscar'}
                    </button>
                </div>
                
                {error && (
                    <div style={{
                        marginTop: '12px',
                        padding: '12px',
                        background: '#fee2e2',
                        border: '1px solid #fecaca',
                        borderRadius: '6px',
                        color: '#dc2626',
                        fontSize: '14px'
                    }}>
                        {error}
                    </div>
                )}
            </div>

            {pacienteEncontrado ? (
                <div>
                    {/* Información Básica */}
                    <div style={{
                        background: 'white',
                        borderRadius: '8px',
                        padding: '20px',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                        marginBottom: '16px'
                    }}>
                        <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            marginBottom: '16px'
                        }}>
                            <h3 style={{margin: '0', color: '#1f2937'}}>
                                Información del Paciente
                            </h3>
                            {historialIntegral && (
                                <div style={{fontSize: '12px', color: '#059669', fontWeight: '500'}}>
                                    ✅ RF #3 - Consulta Integral
                                </div>
                            )}
                        </div>
                        
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                            gap: '12px',
                            marginBottom: '16px',
                            fontSize: '14px'
                        }}>
                            <div><strong>Nombre:</strong> {pacienteEncontrado.nombre_completo}</div>
                            <div><strong>Cédula:</strong> {pacienteEncontrado.cedula_dni}</div>
                            <div><strong>Código:</strong> {pacienteEncontrado.codigo}</div>
                            <div><strong>Edad:</strong> {pacienteEncontrado.edad || 'N/A'} años</div>
                            <div><strong>Sexo:</strong> {pacienteEncontrado.sexo === 'M' ? 'Masculino' : 'Femenino'}</div>
                            <div><strong>Habitación:</strong> {pacienteEncontrado.habitacion_asignada} - Cama {pacienteEncontrado.cama_asignada}</div>
                        </div>

                        {pacienteEncontrado.contacto_emergencia && (
                            <div style={{
                                padding: '12px',
                                background: '#f3f4f6',
                                borderRadius: '6px',
                                fontSize: '14px'
                            }}>
                                <strong>Contacto de Emergencia:</strong> {pacienteEncontrado.contacto_emergencia}
                            </div>
                        )}
                    </div>

                    {/* Información Integral (si está disponible) */}
                    {historialIntegral && (
                        <div style={{
                            background: 'white',
                            borderRadius: '8px',
                            padding: '20px',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                            marginBottom: '16px'
                        }}>
                            <h4 style={{margin: '0 0 16px 0', color: '#1f2937'}}>
                                Resumen Médico Integral
                            </h4>
                            
                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                                gap: '16px'
                            }}>
                                <div style={{textAlign: 'center', padding: '12px', background: '#dbeafe', borderRadius: '6px'}}>
                                    <div style={{fontSize: '20px', fontWeight: 'bold', color: '#1d4ed8'}}>
                                        {historialIntegral.resumen?.totalEventosMedicos || 0}
                                    </div>
                                    <div style={{fontSize: '12px', color: '#1e40af'}}>Eventos Médicos</div>
                                </div>
                                
                                <div style={{textAlign: 'center', padding: '12px', background: '#dcfce7', borderRadius: '6px'}}>
                                    <div style={{fontSize: '20px', fontWeight: 'bold', color: '#16a34a'}}>
                                        {historialIntegral.resumen?.medicamentosActivos || 0}
                                    </div>
                                    <div style={{fontSize: '12px', color: '#15803d'}}>Medicamentos Activos</div>
                                </div>
                                
                                <div style={{textAlign: 'center', padding: '12px', background: '#fef3c7', borderRadius: '6px'}}>
                                    <div style={{fontSize: '20px', fontWeight: 'bold', color: '#d97706'}}>
                                        {historialIntegral.resumen?.diasDesdeUltimaRevision || 'N/A'}
                                    </div>
                                    <div style={{fontSize: '12px', color: '#b45309'}}>Días sin Revisión</div>
                                </div>
                            </div>

                            {/* Medicamentos Activos */}
                            {historialIntegral.medicamentos?.activos?.length > 0 && (
                                <div style={{marginTop: '16px'}}>
                                    <h5 style={{margin: '0 0 8px 0', color: '#16a34a', fontSize: '16px'}}>
                                        Medicamentos Activos ({historialIntegral.medicamentos.activos.length})
                                    </h5>
                                    <div style={{maxHeight: '150px', overflowY: 'auto'}}>
                                        {historialIntegral.medicamentos.activos.slice(0, 3).map((med, index) => (
                                            <div key={index} style={{
                                                padding: '8px',
                                                marginBottom: '4px',
                                                background: '#ecfdf5',
                                                borderRadius: '4px',
                                                fontSize: '13px'
                                            }}>
                                                <strong>{med.nombre_del_medicamento}</strong> - {med.dosis} - {med.frecuencia}
                                                {med.medico_prescriptor && (
                                                    <div style={{color: '#6b7280', fontSize: '12px'}}>
                                                        Prescrito por: {med.medico_prescriptor}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                        {historialIntegral.medicamentos.activos.length > 3 && (
                                            <div style={{fontSize: '12px', color: '#6b7280', textAlign: 'center', marginTop: '8px'}}>
                                                ... y {historialIntegral.medicamentos.activos.length - 3} más
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            ) : cedula && !loading && (
                <div style={{
                    background: '#fef3c7',
                    border: '1px solid #fbbf24',
                    borderRadius: '8px',
                    padding: '20px',
                    textAlign: 'center'
                }}>
                    <p style={{color: '#92400e', margin: '0'}}>
                        No se encontró ningún paciente con la cédula "{cedula}"
                    </p>
                </div>
            )}
        </div>
    );
};

// Componentes de Sección para RF #3
const ResumenMedicoSection = ({ historialIntegral }) => (
    <div>
        <h4 style={{margin: '0 0 20px 0', color: '#1f2937', fontSize: '18px'}}>
            📊 Resumen Médico Integral
        </h4>
        
        <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '16px',
            marginBottom: '24px'
        }}>
            <div style={{padding: '16px', background: '#dbeafe', borderRadius: '8px', textAlign: 'center'}}>
                <div style={{fontSize: '24px', fontWeight: 'bold', color: '#1d4ed8'}}>
                    {historialIntegral.secciones?.resumen?.totalEventosMedicos || 0}
                </div>
                <div style={{fontSize: '14px', color: '#1e40af'}}>Eventos Médicos</div>
            </div>
            
            <div style={{padding: '16px', background: '#dcfce7', borderRadius: '8px', textAlign: 'center'}}>
                <div style={{fontSize: '24px', fontWeight: 'bold', color: '#16a34a'}}>
                    {historialIntegral.secciones?.medicamentos?.activos?.length || 0}
                </div>
                <div style={{fontSize: '14px', color: '#15803d'}}>Medicamentos Activos</div>
            </div>
            
            <div style={{padding: '16px', background: '#fef3c7', borderRadius: '8px', textAlign: 'center'}}>
                <div style={{fontSize: '24px', fontWeight: 'bold', color: '#d97706'}}>
                    {historialIntegral.secciones?.resumen?.diasDesdeUltimaRevision || 'N/A'}
                </div>
                <div style={{fontSize: '14px', color: '#b45309'}}>Días sin Revisión</div>
            </div>
        </div>

        {/* Información Consolidada */}
        {historialIntegral.historialConsolidado && (
            <div style={{
                background: '#f8fafc',
                padding: '20px',
                borderRadius: '8px',
                marginBottom: '16px'
            }}>
                <h5 style={{margin: '0 0 12px 0', color: '#374151'}}>🏥 Información Médica Consolidada</h5>
                <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '12px', fontSize: '14px'}}>
                    {historialIntegral.historialConsolidado.alergias && (
                        <div><strong>🚨 Alergias:</strong> {historialIntegral.historialConsolidado.alergias}</div>
                    )}
                    {historialIntegral.historialConsolidado.padecimientos && (
                        <div><strong>🏥 Padecimientos:</strong> {historialIntegral.historialConsolidado.padecimientos}</div>
                    )}
                    {historialIntegral.historialConsolidado.tipo_de_sangre && (
                        <div><strong>🩸 Tipo de Sangre:</strong> {historialIntegral.historialConsolidado.tipo_de_sangre}</div>
                    )}
                    {historialIntegral.historialConsolidado.cirugias_previas && (
                        <div><strong>⚕️ Cirugías:</strong> {historialIntegral.historialConsolidado.cirugias_previas}</div>
                    )}
                </div>
            </div>
        )}
    </div>
);

const HistorialMedicoSection = ({ historialIntegral }) => (
    <div>
        <h4 style={{margin: '0 0 20px 0', color: '#1f2937', fontSize: '18px'}}>
            🏥 Historial Médico Detallado
        </h4>
        
        <div style={{maxHeight: '400px', overflowY: 'auto'}}>
            {historialIntegral.secciones?.historialMedico?.length > 0 ? (
                historialIntegral.secciones.historialMedico.map((evento, index) => (
                    <div key={index} style={{
                        padding: '16px',
                        marginBottom: '12px',
                        background: 'white',
                        border: '1px solid #e5e7eb',
                        borderRadius: '8px'
                    }}>
                        <div style={{fontWeight: '500', color: '#1f2937', marginBottom: '8px'}}>
                            {evento.descripcion}
                        </div>
                        <div style={{fontSize: '14px', color: '#6b7280', marginBottom: '4px'}}>
                            📅 {new Date(evento.fecha).toLocaleDateString('es-ES')}
                            {evento.tipo && (
                                <span style={{
                                    marginLeft: '12px',
                                    padding: '2px 8px',
                                    background: '#dbeafe',
                                    color: '#1d4ed8',
                                    borderRadius: '12px',
                                    fontSize: '12px'
                                }}>
                                    {evento.tipo}
                                </span>
                            )}
                        </div>
                        {evento.observaciones && (
                            <div style={{
                                marginTop: '8px',
                                padding: '8px',
                                background: '#f9fafb',
                                borderRadius: '4px',
                                fontSize: '14px',
                                color: '#374151'
                            }}>
                                {evento.observaciones}
                            </div>
                        )}
                    </div>
                ))
            ) : (
                <p style={{textAlign: 'center', color: '#6b7280', padding: '40px'}}>
                    No hay eventos médicos registrados
                </p>
            )}
        </div>
    </div>
);

const MedicamentosSection = ({ historialIntegral }) => {
    const [showPrescripcionModal, setShowPrescripcionModal] = useState(false);
    const [prescripcionData, setPrescripcionData] = useState({
        nombreMedicamento: '',
        dosis: '',
        frecuencia: '',
        fechaFin: '',
        observaciones: '',
        medicoPrescriptor: ''
    });

    const prescribirMedicamento = async () => {
        try {
            const response = await historialMedicoService.prescribirMedicamento({
                ...prescripcionData,
                codigoAdulto: historialIntegral.paciente?.codigo
            });

            if (response.success) {
                alert('✅ Medicamento prescrito exitosamente');
                setShowPrescripcionModal(false);
                // Recargar la página para mostrar cambios
                window.location.reload();
            } else {
                alert('❌ Error al prescribir medicamento');
            }
        } catch (error) {
            alert('❌ Error de conexión');
        }
    };

    const finalizarMedicamento = async (idMedicamento) => {
        if (confirm('¿Está seguro de finalizar este medicamento?')) {
            try {
                const response = await historialMedicoService.finalizarMedicamento(idMedicamento);
                if (response.success) {
                    alert('✅ Medicamento finalizado exitosamente');
                    window.location.reload();
                } else {
                    alert('❌ Error al finalizar medicamento');
                }
            } catch (error) {
                alert('❌ Error de conexión');
            }
        }
    };

    const editarMedicamento = (medicamento) => {
        alert(`Función de edición para: ${medicamento.nombre_del_medicamento}\n(En desarrollo)`);
    };

    return (
    <div>
        <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '20px'
        }}>
            <h4 style={{margin: '0', color: '#1f2937', fontSize: '18px'}}>
                💊 Medicamentos y Tratamientos
            </h4>
            <button
                onClick={() => setShowPrescripcionModal(true)}
                style={{
                    padding: '8px 16px',
                    background: '#059669',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '14px'
                }}
            >
                + Prescribir Medicamento
            </button>
        </div>
        
        {/* Medicamentos Activos */}
        <div style={{marginBottom: '24px'}}>
            <h5 style={{color: '#16a34a', fontSize: '16px', marginBottom: '12px'}}>
                ✅ Medicamentos Activos ({historialIntegral.secciones?.medicamentos?.activos?.length || 0})
            </h5>
            <div style={{maxHeight: '200px', overflowY: 'auto'}}>
                {historialIntegral.secciones?.medicamentos?.activos?.length > 0 ? (
                    historialIntegral.secciones.medicamentos.activos.map((med, index) => (
                        <div key={index} style={{
                            padding: '12px',
                            marginBottom: '8px',
                            background: '#ecfdf5',
                            borderRadius: '6px',
                            border: '1px solid #bbf7d0'
                        }}>
                            <div style={{fontWeight: '500', color: '#059669'}}>
                                {med.nombre_del_medicamento}
                            </div>
                            <div style={{fontSize: '14px', color: '#065f46', marginTop: '4px'}}>
                                💊 Dosis: {med.dosis} | ⏰ Frecuencia: {med.frecuencia}
                            </div>
                            {med.medico_prescriptor && (
                                <div style={{fontSize: '12px', color: '#047857', marginTop: '4px'}}>
                                    👨‍⚕️ Prescrito por: {med.medico_prescriptor}
                                </div>
                            )}
                            <div style={{marginTop: '8px', display: 'flex', gap: '8px'}}>
                                <button
                                    onClick={() => finalizarMedicamento(med.id)}
                                    style={{
                                        padding: '4px 8px',
                                        background: '#dc2626',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '4px',
                                        cursor: 'pointer',
                                        fontSize: '12px'
                                    }}
                                >
                                    Finalizar
                                </button>
                                <button
                                    onClick={() => editarMedicamento(med)}
                                    style={{
                                        padding: '4px 8px',
                                        background: '#2563eb',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '4px',
                                        cursor: 'pointer',
                                        fontSize: '12px'
                                    }}
                                >
                                    Editar
                                </button>
                            </div>
                        </div>
                    ))
                ) : (
                    <p style={{color: '#6b7280', textAlign: 'center', padding: '20px'}}>
                        No hay medicamentos activos registrados
                    </p>
                )}
            </div>
        </div>

        {/* Medicamentos Históricos */}
        <div>
            <h5 style={{color: '#6b7280', fontSize: '16px', marginBottom: '12px'}}>
                📋 Historial de Medicamentos ({historialIntegral.secciones?.medicamentos?.historicos?.length || 0})
            </h5>
            <div style={{maxHeight: '200px', overflowY: 'auto'}}>
                {historialIntegral.secciones?.medicamentos?.historicos?.length > 0 ? (
                    historialIntegral.secciones.medicamentos.historicos.slice(0, 5).map((med, index) => (
                        <div key={index} style={{
                            padding: '10px',
                            marginBottom: '6px',
                            background: '#f8fafc',
                            borderRadius: '4px',
                            border: '1px solid #e2e8f0'
                        }}>
                            <div style={{fontWeight: '500', color: '#475569', fontSize: '14px'}}>
                                {med.nombre_del_medicamento}
                            </div>
                            <div style={{fontSize: '12px', color: '#64748b', marginTop: '2px'}}>
                                {med.fecha_fin ? `Finalizado: ${new Date(med.fecha_fin).toLocaleDateString('es-ES')}` : 'Fecha fin no disponible'}
                            </div>
                        </div>
                    ))
                ) : (
                    <p style={{color: '#6b7280', textAlign: 'center', padding: '20px'}}>
                        No hay historial de medicamentos
                    </p>
                )}
            </div>
        </div>

        {/* Modal de Prescripción */}
        {showPrescripcionModal && (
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
                    padding: '24px',
                    width: '90%',
                    maxWidth: '500px'
                }}>
                    <h3 style={{margin: '0 0 20px 0'}}>💊 Prescribir Medicamento</h3>
                    
                    <div style={{marginBottom: '16px'}}>
                        <label style={{display: 'block', marginBottom: '4px', fontWeight: '500'}}>
                            Nombre del Medicamento
                        </label>
                        <input
                            type="text"
                            value={prescripcionData.nombreMedicamento}
                            onChange={(e) => setPrescripcionData({...prescripcionData, nombreMedicamento: e.target.value})}
                            style={{
                                width: '100%',
                                padding: '8px 12px',
                                border: '1px solid #d1d5db',
                                borderRadius: '6px'
                            }}
                        />
                    </div>

                    <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px'}}>
                        <div>
                            <label style={{display: 'block', marginBottom: '4px', fontWeight: '500'}}>
                                Dosis
                            </label>
                            <input
                                type="text"
                                value={prescripcionData.dosis}
                                onChange={(e) => setPrescripcionData({...prescripcionData, dosis: e.target.value})}
                                style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid #d1d5db',
                                    borderRadius: '6px'
                                }}
                            />
                        </div>
                        <div>
                            <label style={{display: 'block', marginBottom: '4px', fontWeight: '500'}}>
                                Frecuencia
                            </label>
                            <input
                                type="text"
                                value={prescripcionData.frecuencia}
                                onChange={(e) => setPrescripcionData({...prescripcionData, frecuencia: e.target.value})}
                                style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid #d1d5db',
                                    borderRadius: '6px'
                                }}
                            />
                        </div>
                    </div>

                    <div style={{marginBottom: '16px'}}>
                        <label style={{display: 'block', marginBottom: '4px', fontWeight: '500'}}>
                            Observaciones
                        </label>
                        <textarea
                            value={prescripcionData.observaciones}
                            onChange={(e) => setPrescripcionData({...prescripcionData, observaciones: e.target.value})}
                            rows={3}
                            style={{
                                width: '100%',
                                padding: '8px 12px',
                                border: '1px solid #d1d5db',
                                borderRadius: '6px'
                            }}
                        />
                    </div>

                    <div style={{display: 'flex', gap: '12px', justifyContent: 'flex-end'}}>
                        <button
                            onClick={() => setShowPrescripcionModal(false)}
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
                            onClick={prescribirMedicamento}
                            style={{
                                padding: '10px 20px',
                                background: '#059669',
                                color: 'white',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer'
                            }}
                        >
                            Prescribir
                        </button>
                    </div>
                </div>
            </div>
        )}
    </div>
    );
};

const RevisionesSection = ({ historialIntegral }) => (
    <div>
        <h4 style={{margin: '0 0 20px 0', color: '#1f2937', fontSize: '18px'}}>
            📝 Revisiones Médicas Recientes
        </h4>
        
        <div style={{maxHeight: '400px', overflowY: 'auto'}}>
            {historialIntegral.secciones?.revisionesDiarias?.length > 0 ? (
                historialIntegral.secciones.revisionesDiarias.map((revision, index) => (
                    <div key={index} style={{
                        padding: '16px',
                        marginBottom: '12px',
                        background: 'white',
                        border: '1px solid #e5e7eb',
                        borderRadius: '8px'
                    }}>
                        <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: '12px'
                        }}>
                            <div style={{fontWeight: '500', color: '#1f2937'}}>
                                📅 {new Date(revision.fecha).toLocaleDateString('es-ES')}
                            </div>
                            <div style={{fontSize: '12px', color: '#6b7280'}}>
                                {revision.hora || 'Hora no registrada'}
                            </div>
                        </div>
                        
                        {/* Signos Vitales */}
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                            gap: '8px',
                            marginBottom: '8px',
                            fontSize: '14px'
                        }}>
                            {revision.presion_arterial && (
                                <div><strong>🫀 PA:</strong> {revision.presion_arterial}</div>
                            )}
                            {revision.temperatura && (
                                <div><strong>🌡️ Temp:</strong> {revision.temperatura}°C</div>
                            )}
                            {revision.frecuencia_cardiaca && (
                                <div><strong>💓 FC:</strong> {revision.frecuencia_cardiaca} bpm</div>
                            )}
                            {revision.peso && (
                                <div><strong>⚖️ Peso:</strong> {revision.peso} kg</div>
                            )}
                        </div>
                        
                        {revision.observaciones && (
                            <div style={{
                                padding: '8px',
                                background: '#f8fafc',
                                borderRadius: '4px',
                                fontSize: '14px',
                                color: '#374151'
                            }}>
                                <strong>📋 Observaciones:</strong> {revision.observaciones}
                            </div>
                        )}
                    </div>
                ))
            ) : (
                <p style={{textAlign: 'center', color: '#6b7280', padding: '40px'}}>
                    No hay revisiones médicas registradas
                </p>
            )}
        </div>
    </div>
);

const ContactosSection = ({ historialIntegral }) => (
    <div>
        <h4 style={{margin: '0 0 20px 0', color: '#1f2937', fontSize: '18px'}}>
            👥 Contactos Familiares y de Emergencia
        </h4>
        
        <div style={{maxHeight: '400px', overflowY: 'auto'}}>
            {historialIntegral.secciones?.contactos?.length > 0 ? (
                historialIntegral.secciones.contactos.map((contacto, index) => (
                    <div key={index} style={{
                        padding: '16px',
                        marginBottom: '12px',
                        background: 'white',
                        border: '1px solid #e5e7eb',
                        borderRadius: '8px'
                    }}>
                        <div style={{fontWeight: '500', color: '#1f2937', marginBottom: '8px'}}>
                            👤 {contacto.nombre_completo}
                        </div>
                        <div style={{fontSize: '14px', color: '#6b7280', marginBottom: '4px'}}>
                            🔗 <strong>Parentesco:</strong> {contacto.parentesco}
                        </div>
                        {contacto.telefono && (
                            <div style={{fontSize: '14px', color: '#6b7280', marginBottom: '4px'}}>
                                📞 <strong>Teléfono:</strong> {contacto.telefono}
                            </div>
                        )}
                        {contacto.email && (
                            <div style={{fontSize: '14px', color: '#6b7280', marginBottom: '4px'}}>
                                📧 <strong>Email:</strong> {contacto.email}
                            </div>
                        )}
                        {contacto.direccion && (
                            <div style={{fontSize: '14px', color: '#6b7280'}}>
                                🏠 <strong>Dirección:</strong> {contacto.direccion}
                            </div>
                        )}
                        {contacto.es_responsable && (
                            <div style={{
                                marginTop: '8px',
                                padding: '4px 8px',
                                background: '#dbeafe',
                                color: '#1d4ed8',
                                borderRadius: '4px',
                                fontSize: '12px',
                                fontWeight: '500'
                            }}>
                                ⭐ Contacto Responsable
                            </div>
                        )}
                    </div>
                ))
            ) : (
                <p style={{textAlign: 'center', color: '#6b7280', padding: '40px'}}>
                    No hay contactos familiares registrados
                </p>
            )}
        </div>
    </div>
);

export default GestionMedica;