# Script para iniciar Centro de Adultos Mayores
Write-Host "========================================" -ForegroundColor Green
Write-Host "    CENTRO DE ADULTOS MAYORES" -ForegroundColor Green  
Write-Host "========================================" -ForegroundColor Green
Write-Host ""

# Cambiar al directorio del script
Set-Location $PSScriptRoot

Write-Host "Iniciando Backend..." -ForegroundColor Yellow
Start-Process cmd -ArgumentList "/k", "cd backend && npm start"

Write-Host "Esperando 5 segundos..." -ForegroundColor Yellow
Start-Sleep -Seconds 5

Write-Host "Iniciando Frontend..." -ForegroundColor Yellow  
Start-Process cmd -ArgumentList "/k", "cd frontend && npm start"

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "APLICACION INICIADA" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host "Backend: http://localhost:5001" -ForegroundColor Cyan
Write-Host "Frontend: http://localhost:3000" -ForegroundColor Cyan
Write-Host ""
Write-Host "Ve a tu navegador: http://localhost:3000" -ForegroundColor Magenta
Write-Host ""
Write-Host "Presiona Enter para cerrar..."
Read-Host
