import React from 'react';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement
);

const OccupancyChart = ({ stats, visitasActivas }) => {
    // Datos para el gráfico de ocupación por género
    const genderData = {
        labels: ['Hombres', 'Mujeres'],
        datasets: [
            {
                label: 'Residentes',
                data: [stats.totalHombres || 0, stats.totalMujeres || 0],
                backgroundColor: [
                    'rgba(54, 162, 235, 0.8)',
                    'rgba(255, 99, 132, 0.8)'
                ],
                borderColor: [
                    'rgba(54, 162, 235, 1)',
                    'rgba(255, 99, 132, 1)'
                ],
                borderWidth: 2
            }
        ]
    };

    // Datos para el gráfico de ocupación general
    const occupancyData = {
        labels: ['Ocupados', 'Disponibles'],
        datasets: [
            {
                data: [stats.totalAdultos || 0, Math.max(0, 100 - (stats.totalAdultos || 0))],
                backgroundColor: [
                    'rgba(75, 192, 192, 0.8)',
                    'rgba(201, 203, 207, 0.8)'
                ],
                borderColor: [
                    'rgba(75, 192, 192, 1)',
                    'rgba(201, 203, 207, 1)'
                ],
                borderWidth: 2
            }
        ]
    };

    // Datos para actividad diaria (simulado basado en visitas)
    const activityData = {
        labels: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
        datasets: [
            {
                label: 'Visitas Diarias',
                data: [12, 15, 8, 20, 18, 25, 22], // Datos simulados
                backgroundColor: 'rgba(153, 102, 255, 0.8)',
                borderColor: 'rgba(153, 102, 255, 1)',
                borderWidth: 2
            }
        ]
    };

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'top',
            },
            title: {
                display: false,
            },
        },
        scales: {
            y: {
                beginAtZero: true,
            },
        },
    };

    const doughnutOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'bottom',
            },
            title: {
                display: false,
            },
        },
    };

    return (
        <div className="row">
            {/* Distribución por Género */}
            <div className="col-md-6 mb-4">
                <div className="card">
                    <div className="card-header">
                        <h6 className="mb-0">
                            <i className="bi bi-pie-chart me-2"></i>
                            Distribución por Género
                        </h6>
                    </div>
                    <div className="card-body">
                        <div style={{ height: '250px' }}>
                            <Doughnut data={genderData} options={doughnutOptions} />
                        </div>
                    </div>
                </div>
            </div>

            {/* Ocupación General */}
            <div className="col-md-6 mb-4">
                <div className="card">
                    <div className="card-header">
                        <h6 className="mb-0">
                            <i className="bi bi-building me-2"></i>
                            Ocupación General
                        </h6>
                    </div>
                    <div className="card-body">
                        <div style={{ height: '250px' }}>
                            <Doughnut data={occupancyData} options={doughnutOptions} />
                        </div>
                        <div className="text-center mt-3">
                            <span className="badge bg-info">
                                {stats.totalAdultos || 0}/100 cupos ocupados
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Actividad Semanal */}
            <div className="col-12 mb-4">
                <div className="card">
                    <div className="card-header">
                        <h6 className="mb-0">
                            <i className="bi bi-graph-up me-2"></i>
                            Actividad Semanal - Visitas
                        </h6>
                    </div>
                    <div className="card-body">
                        <div style={{ height: '300px' }}>
                            <Bar data={activityData} options={chartOptions} />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default OccupancyChart;