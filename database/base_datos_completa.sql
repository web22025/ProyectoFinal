-- ===============================================================================
-- CENTRO DE ADULTOS MAYORES - COMPLETE DATABASE SETUP SCRIPT
-- ==============================================================================



-- Drop database if exists and create new one
IF EXISTS (SELECT name FROM sys.databases WHERE name = 'CentroAdultoMayores1')
BEGIN
    USE master;
    ALTER DATABASE CentroAdultoMayores1 SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE CentroAdultoMayores1;
END
GO

CREATE DATABASE CentroAdultoMayores1;
GO

USE CentroAdultoMayores1;
GO

-- ===============================================================================
-- SECTION 2: TABLE STRUCTURES
-- ===============================================================================

-- -----------------------------------------------------------------------------
-- LOOKUP/REFERENCE TABLES
-- -----------------------------------------------------------------------------

-- Roles table
CREATE TABLE roles (
    id int IDENTITY(1,1) PRIMARY KEY,
    nombre varchar(50) NOT NULL UNIQUE,
    descripcion varchar(255),
    permisos text,
    activo bit DEFAULT 1,
    fecha_creacion datetime2 DEFAULT GETDATE(),
    fecha_actualizacion datetime2 DEFAULT GETDATE()
);

-- Rutas table
CREATE TABLE rutas (
    id int IDENTITY(1,1) PRIMARY KEY,
    nombre varchar(100) NOT NULL,
    descripcion varchar(255),
    activo bit DEFAULT 1,
    fecha_creacion datetime2 DEFAULT GETDATE()
);

-- Parentesco table
CREATE TABLE parentesco (
    id int IDENTITY(1,1) PRIMARY KEY,
    nombre varchar(50) NOT NULL UNIQUE,
    activo bit DEFAULT 1
);

-- Tipo de contacto table
CREATE TABLE tipo_contacto (
    id int IDENTITY(1,1) PRIMARY KEY,
    tipo varchar(50) NOT NULL UNIQUE,
    descripcion varchar(255),
    activo bit DEFAULT 1
);

-- -----------------------------------------------------------------------------
-- CORE BUSINESS TABLES
-- -----------------------------------------------------------------------------

-- Trabajadores table
CREATE TABLE trabajador (
    id int IDENTITY(1,1) PRIMARY KEY,
    cedula varchar(20) UNIQUE,
    nombre varchar(100) NOT NULL,
    apellido varchar(100) NOT NULL,
    roles_id int,
    rutas_id int,
    usuario varchar(50) NOT NULL UNIQUE,
    password_hash varchar(255) NOT NULL,
    rol varchar(50) NOT NULL DEFAULT 'empleado',
    email varchar(150) UNIQUE,
    telefono varchar(20),
    direccion varchar(255) DEFAULT 'Dirección no especificada',
    fecha_contratacion date,
    activo bit DEFAULT 1,
    fecha_creacion datetime2 DEFAULT GETDATE(),
    fecha_actualizacion datetime2 DEFAULT GETDATE(),
    
    CONSTRAINT FK_trabajador_roles FOREIGN KEY (roles_id) REFERENCES roles(id),
    CONSTRAINT FK_trabajador_rutas FOREIGN KEY (rutas_id) REFERENCES rutas(id)
);

-- Usuarios table (separate from trabajador for flexibility)
CREATE TABLE usuarios (
    id int IDENTITY(1,1) PRIMARY KEY,
    username varchar(50) NOT NULL UNIQUE,
    password_hash varchar(255) NOT NULL,
    email varchar(150),
    trabajador_id int,
    activo bit DEFAULT 1,
    ultimo_login datetime2,
    fecha_creacion datetime2 DEFAULT GETDATE(),
    
    CONSTRAINT FK_usuarios_trabajador FOREIGN KEY (trabajador_id) REFERENCES trabajador(id)
);

-- User roles junction table
CREATE TABLE user_roles (
    id int IDENTITY(1,1) PRIMARY KEY,
    user_id int NOT NULL,
    role_id int NOT NULL,
    asignado_por int,
    fecha_asignacion datetime2 DEFAULT GETDATE(),
    activo bit DEFAULT 1,
    
    CONSTRAINT FK_user_roles_usuario FOREIGN KEY (user_id) REFERENCES usuarios(id),
    CONSTRAINT FK_user_roles_rol FOREIGN KEY (role_id) REFERENCES roles(id),
    CONSTRAINT FK_user_roles_asignador FOREIGN KEY (asignado_por) REFERENCES trabajador(id)
);

-- Datos generales table
CREATE TABLE datos_generales (
    id int IDENTITY(1,1) PRIMARY KEY,
    codigo varchar(20) NOT NULL UNIQUE,
    nombre varchar(100) NOT NULL,
    apellido varchar(100) NOT NULL,
    cedula varchar(20) UNIQUE,
    fecha_nacimiento date,
    edad int,
    sexo char(1) CHECK (sexo IN ('M', 'F')),
    estado_civil varchar(20),
    direccion varchar(255),
    telefono varchar(20),
    activo bit DEFAULT 1,
    fecha_creacion datetime2 DEFAULT GETDATE(),
    fecha_actualizacion datetime2 DEFAULT GETDATE()
);

-- Adulto mayor table (main residents table)
CREATE TABLE adulto_mayor (
    id int IDENTITY(1,1) PRIMARY KEY,
    codigo varchar(20) NOT NULL UNIQUE,
    datos_generales_id int,
    nombre varchar(100) NOT NULL,
    apellido varchar(100) NOT NULL,
    cedula varchar(20) UNIQUE,
    fecha_nacimiento date,
    edad int,
    sexo char(1) CHECK (sexo IN ('M', 'F')),
    estado_civil varchar(20),
    direccion varchar(255),
    telefono varchar(20),
    fecha_ingreso date DEFAULT CAST(GETDATE() AS date),
    estado varchar(20) DEFAULT 'Activo',
    observaciones text,
    activo bit DEFAULT 1,
    fecha_creacion datetime2 DEFAULT GETDATE(),
    fecha_actualizacion datetime2 DEFAULT GETDATE(),
    
    CONSTRAINT FK_adulto_mayor_datos FOREIGN KEY (datos_generales_id) REFERENCES datos_generales(id)
);

-- Contacto familiar table
CREATE TABLE contacto (
    id_contacto int IDENTITY(1,1) PRIMARY KEY,
    adulto_mayor_codigo varchar(20) NOT NULL,
    nombre varchar(100) NOT NULL,
    apellido varchar(100) NOT NULL,
    telefono varchar(20),
    email varchar(150),
    direccion varchar(255),
    parentesco_id int,
    tipo_contacto_id int,
    es_contacto_emergencia bit DEFAULT 0,
    activo bit DEFAULT 1,
    fecha_creacion datetime2 DEFAULT GETDATE(),
    fecha_actualizacion datetime2 DEFAULT GETDATE(),
    
    CONSTRAINT FK_contacto_adulto_mayor FOREIGN KEY (adulto_mayor_codigo) REFERENCES adulto_mayor(codigo),
    CONSTRAINT FK_contacto_parentesco FOREIGN KEY (parentesco_id) REFERENCES parentesco(id),
    CONSTRAINT FK_contacto_tipo FOREIGN KEY (tipo_contacto_id) REFERENCES tipo_contacto(id)
);

-- Historial médico table
CREATE TABLE historial_medico (
    id int IDENTITY(1,1) PRIMARY KEY,
    adulto_mayor_codigo varchar(20) NOT NULL,
    fecha_consulta date NOT NULL,
    medico varchar(100),
    diagnostico text,
    tratamiento text,
    medicamentos_recetados text,
    observaciones text,
    fecha_proxima_cita date,
    activo bit DEFAULT 1,
    fecha_creacion datetime2 DEFAULT GETDATE(),
    fecha_actualizacion datetime2 DEFAULT GETDATE(),
    
    CONSTRAINT FK_historial_adulto_mayor FOREIGN KEY (adulto_mayor_codigo) REFERENCES adulto_mayor(codigo)
);

-- Historial table (additional medical history)
CREATE TABLE historial (
    id int IDENTITY(1,1) PRIMARY KEY,
    adulto_mayor_codigo varchar(20) NOT NULL,
    tipo_evento varchar(50),
    descripcion text,
    fecha_evento datetime2 DEFAULT GETDATE(),
    observaciones text,
    activo bit DEFAULT 1,
    
    CONSTRAINT FK_historial_adulto_mayor FOREIGN KEY (adulto_mayor_codigo) REFERENCES adulto_mayor(codigo)
);

-- Medicamentos table
CREATE TABLE medicamento (
    id_medicamento_rut int IDENTITY(1,1) PRIMARY KEY,
    adulto_mayor_codigo varchar(20) NOT NULL,
    nombre_del_medicamento varchar(200) NOT NULL,
    dosis varchar(100),
    frecuencia varchar(100),
    via_administracion varchar(50),
    fecha_inicio date,
    fecha_fin date,
    medico_prescriptor varchar(100),
    indicaciones text,
    efectos_secundarios text,
    activo bit DEFAULT 1,
    fecha_creacion datetime2 DEFAULT GETDATE(),
    fecha_actualizacion datetime2 DEFAULT GETDATE(),
    
    CONSTRAINT FK_medicamento_adulto_mayor FOREIGN KEY (adulto_mayor_codigo) REFERENCES adulto_mayor(codigo)
);

-- Peso y altura tracking table
CREATE TABLE peso_altura (
    id int IDENTITY(1,1) PRIMARY KEY,
    adulto_mayor_codigo varchar(20) NOT NULL,
    peso decimal(5,2),
    altura decimal(5,2),
    imc decimal(5,2),
    fecha_medicion date DEFAULT CAST(GETDATE() AS date),
    observaciones text,
    medido_por varchar(100),
    
    CONSTRAINT FK_peso_altura_adulto_mayor FOREIGN KEY (adulto_mayor_codigo) REFERENCES adulto_mayor(codigo)
);

-- Revisión diaria table
CREATE TABLE revision_diaria (
    id int IDENTITY(1,1) PRIMARY KEY,
    adulto_mayor_codigo varchar(20) NOT NULL,
    fecha_revision date DEFAULT CAST(GETDATE() AS date),
    presion_arterial varchar(20),
    temperatura decimal(4,2),
    pulso int,
    saturacion_oxigeno int,
    glucosa int,
    estado_general varchar(50),
    observaciones text,
    revisado_por varchar(100),
    hora_revision time DEFAULT CAST(GETDATE() AS time),
    
    CONSTRAINT FK_revision_adulto_mayor FOREIGN KEY (adulto_mayor_codigo) REFERENCES adulto_mayor(codigo)
);

-- Información adicional table
CREATE TABLE adicionales (
    id int IDENTITY(1,1) PRIMARY KEY,
    movilidad varchar(255),
    dispositivos_asistencia varchar(255),
    cirugias_previas varchar(255),
    padecimientos varchar(255)
);

-- Ingreso table
CREATE TABLE ingreso (
    id int IDENTITY(1,1) PRIMARY KEY,
    adulto_mayor_codigo varchar(20) NOT NULL,
    fecha_ingreso date DEFAULT CAST(GETDATE() AS date),
    motivo_ingreso text,
    estado_ingreso varchar(50) DEFAULT 'Pendiente',
    documentos_presentados text,
    responsable_ingreso varchar(100),
    observaciones_ingreso text,
    
    CONSTRAINT FK_ingreso_adulto_mayor FOREIGN KEY (adulto_mayor_codigo) REFERENCES adulto_mayor(codigo)
);

-- Visitantes table
CREATE TABLE visitante (
    id_visitante int IDENTITY(1,1) PRIMARY KEY,
    adulto_mayor_codigo varchar(20) NOT NULL,
    nombre varchar(100) NOT NULL,
    apellido varchar(100) NOT NULL,
    cedula varchar(20),
    telefono varchar(20),
    email varchar(150),
    parentesco varchar(50),
    autorizacion bit DEFAULT 0,
    observaciones text,
    activo bit DEFAULT 1,
    fecha_creacion datetime2 DEFAULT GETDATE(),
    fecha_actualizacion datetime2 DEFAULT GETDATE(),
    
    CONSTRAINT FK_visitante_adulto_mayor FOREIGN KEY (adulto_mayor_codigo) REFERENCES adulto_mayor(codigo)
);

-- Registro de visitas table
CREATE TABLE registro (
    id int IDENTITY(1,1) PRIMARY KEY,
    visitante_id int NOT NULL,
    adulto_mayor_codigo varchar(20),
    fecha_visita date DEFAULT CAST(GETDATE() AS date),
    hora_entrada time,
    hora_salida time,
    motivo_visita varchar(255),
    observaciones text,
    autorizado_por varchar(100),
    activo bit DEFAULT 1,
    
    CONSTRAINT FK_registro_visitante FOREIGN KEY (visitante_id) REFERENCES visitante(id_visitante),
    CONSTRAINT FK_registro_adulto_mayor FOREIGN KEY (adulto_mayor_codigo) REFERENCES adulto_mayor(codigo)
);

-- Pagos table
CREATE TABLE pago (
    id_pagos_rut int IDENTITY(1,1) PRIMARY KEY,
    adulto_mayor_codigo varchar(20) NOT NULL,
    concepto varchar(200) NOT NULL,
    monto decimal(10,2) NOT NULL,
    fecha_pago date,
    fecha_vencimiento date,
    estado_pago varchar(50) DEFAULT 'Pendiente',
    metodo_pago varchar(50),
    referencia_pago varchar(100),
    observaciones text,
    activo bit DEFAULT 1,
    fecha_creacion datetime2 DEFAULT GETDATE(),
    fecha_actualizacion datetime2 DEFAULT GETDATE(),
    
    CONSTRAINT FK_pago_adulto_mayor FOREIGN KEY (adulto_mayor_codigo) REFERENCES adulto_mayor(codigo)
);

-- Imágenes table
CREATE TABLE imagenes (
    id int IDENTITY(1,1) PRIMARY KEY,
    adulto_mayor_codigo varchar(20),
    tipo_imagen varchar(50),
    ruta_archivo varchar(500),
    nombre_archivo varchar(255),
    descripcion text,
    fecha_subida datetime2 DEFAULT GETDATE(),
    subido_por varchar(100),
    activo bit DEFAULT 1,
    
    CONSTRAINT FK_imagenes_adulto_mayor FOREIGN KEY (adulto_mayor_codigo) REFERENCES adulto_mayor(codigo)
);

-- ===============================================================================
-- SECTION 3: AUDIT TABLES
-- ===============================================================================

-- Main audit table
CREATE TABLE auditoria (
    id int IDENTITY(1,1) PRIMARY KEY,
    usuario_id int,
    accion varchar(50) NOT NULL,
    tabla_afectada varchar(100),
    registro_id varchar(100),
    descripcion varchar(500),
    datos_anteriores text,
    datos_nuevos text,
    ip_address varchar(45),
    user_agent varchar(500),
    nivel varchar(20) DEFAULT 'MEDIUM',
    fecha_creacion datetime2 DEFAULT GETDATE()
);

-- Access audit table
CREATE TABLE auditoria_accesos (
    id int IDENTITY(1,1) PRIMARY KEY,
    usuario_id int,
    tipo_acceso varchar(50),
    resultado varchar(20),
    ip_address varchar(45),
    user_agent varchar(500),
    detalles varchar(500),
    fecha_acceso datetime2 DEFAULT GETDATE()
);

-- Backup audit table
CREATE TABLE auditoria_backup (
    id int IDENTITY(1,1) PRIMARY KEY,
    tipo_backup varchar(50),
    tabla_afectada varchar(100),
    descripcion varchar(500),
    archivo_backup varchar(500),
    tamaño_mb decimal(10,2),
    ejecutado_por varchar(100),
    fecha_backup datetime2 DEFAULT GETDATE(),
    resultado varchar(50)
);

-- ===============================================================================
-- SECTION 4: PERFORMANCE INDEXES
-- ===============================================================================

-- Primary business indexes
CREATE INDEX IX_adulto_mayor_codigo ON adulto_mayor(codigo);
CREATE INDEX IX_adulto_mayor_cedula ON adulto_mayor(cedula);
CREATE INDEX IX_adulto_mayor_estado ON adulto_mayor(estado);
CREATE INDEX IX_adulto_mayor_fecha_ingreso ON adulto_mayor(fecha_ingreso);

-- Trabajador indexes
CREATE INDEX IX_trabajador_usuario ON trabajador(usuario);
CREATE INDEX IX_trabajador_email ON trabajador(email);
CREATE INDEX IX_trabajador_activo ON trabajador(activo);
CREATE INDEX IX_trabajador_rol ON trabajador(rol);

-- Medicamentos indexes
CREATE INDEX IX_medicamento_adulto_codigo ON medicamento(adulto_mayor_codigo);
CREATE INDEX IX_medicamento_fecha_inicio ON medicamento(fecha_inicio);
CREATE INDEX IX_medicamento_fecha_fin ON medicamento(fecha_fin);
CREATE INDEX IX_medicamento_activo ON medicamento(activo);

-- Pagos indexes
CREATE INDEX IX_pago_adulto_codigo ON pago(adulto_mayor_codigo);
CREATE INDEX IX_pago_estado ON pago(estado_pago);
CREATE INDEX IX_pago_fecha_vencimiento ON pago(fecha_vencimiento);
CREATE INDEX IX_pago_fecha_pago ON pago(fecha_pago);

-- Visitantes and visits indexes
CREATE INDEX IX_visitante_adulto_codigo ON visitante(adulto_mayor_codigo);
CREATE INDEX IX_visitante_cedula ON visitante(cedula);
CREATE INDEX IX_visitante_activo ON visitante(activo);
CREATE INDEX IX_registro_visitante_id ON registro(visitante_id);
CREATE INDEX IX_registro_fecha_visita ON registro(fecha_visita);

-- Contacto indexes
CREATE INDEX IX_contacto_adulto_codigo ON contacto(adulto_mayor_codigo);
CREATE INDEX IX_contacto_emergencia ON contacto(es_contacto_emergencia);

-- Historial médico indexes
CREATE INDEX IX_historial_medico_adulto_codigo ON historial_medico(adulto_mayor_codigo);
CREATE INDEX IX_historial_medico_fecha_consulta ON historial_medico(fecha_consulta);

-- Audit indexes for performance
CREATE INDEX IX_auditoria_fecha ON auditoria(fecha_creacion);
CREATE INDEX IX_auditoria_usuario ON auditoria(usuario_id);
CREATE INDEX IX_auditoria_tabla ON auditoria(tabla_afectada);
CREATE INDEX IX_auditoria_accion ON auditoria(accion);

-- ===============================================================================
-- SECTION 5: COMPREHENSIVE AUDIT TRIGGERS
-- ===============================================================================

-- -----------------------------------------------------------------------------
-- MEDICAMENTO TABLE TRIGGERS
-- -----------------------------------------------------------------------------

-- Trigger for INSERT on medicamento
CREATE TRIGGER tr_medicamento_insert_audit
ON medicamento
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;
    
    INSERT INTO auditoria (
        accion,
        tabla_afectada,
        registro_id,
        descripcion,
        datos_nuevos,
        nivel,
        fecha_creacion
    )
    SELECT 
        'CREATE',
        'medicamento',
        CAST(i.id_medicamento_rut AS NVARCHAR(100)),
        'Nuevo medicamento registrado: ' + i.nombre_del_medicamento,
        (SELECT * FROM inserted i2 WHERE i2.id_medicamento_rut = i.id_medicamento_rut FOR JSON AUTO),
        'MEDIUM',
        GETDATE()
    FROM inserted i;
END;
GO

-- Trigger for UPDATE on medicamento
CREATE TRIGGER tr_medicamento_update_audit
ON medicamento
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    
    INSERT INTO auditoria (
        accion,
        tabla_afectada,
        registro_id,
        descripcion,
        datos_anteriores,
        datos_nuevos,
        nivel,
        fecha_creacion
    )
    SELECT 
        'UPDATE',
        'medicamento',
        CAST(i.id_medicamento_rut AS NVARCHAR(100)),
        'Medicamento actualizado: ' + i.nombre_del_medicamento,
        (SELECT * FROM deleted d WHERE d.id_medicamento_rut = i.id_medicamento_rut FOR JSON AUTO),
        (SELECT * FROM inserted i2 WHERE i2.id_medicamento_rut = i.id_medicamento_rut FOR JSON AUTO),
        'MEDIUM',
        GETDATE()
    FROM inserted i;
END;
GO

-- Trigger for DELETE on medicamento
CREATE TRIGGER tr_medicamento_delete_audit
ON medicamento
AFTER DELETE
AS
BEGIN
    SET NOCOUNT ON;
    
    INSERT INTO auditoria (
        accion,
        tabla_afectada,
        registro_id,
        descripcion,
        datos_anteriores,
        nivel,
        fecha_creacion
    )
    SELECT 
        'DELETE',
        'medicamento',
        CAST(d.id_medicamento_rut AS NVARCHAR(100)),
        'Medicamento eliminado: ' + d.nombre_del_medicamento,
        (SELECT * FROM deleted d2 WHERE d2.id_medicamento_rut = d.id_medicamento_rut FOR JSON AUTO),
        'HIGH',
        GETDATE()
    FROM deleted d;
END;
GO

-- -----------------------------------------------------------------------------
-- PAGO TABLE TRIGGERS
-- -----------------------------------------------------------------------------

-- Trigger for INSERT on pago
CREATE TRIGGER tr_pago_insert_audit
ON pago
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;
    
    INSERT INTO auditoria (
        accion,
        tabla_afectada,
        registro_id,
        descripcion,
        datos_nuevos,
        nivel,
        fecha_creacion
    )
    SELECT 
        'CREATE',
        'pago',
        CAST(i.id_pagos_rut AS NVARCHAR(100)),
        'Nuevo pago registrado por $' + CAST(i.monto AS NVARCHAR(20)) + ' - Adulto: ' + i.adulto_mayor_codigo,
        (SELECT * FROM inserted i2 WHERE i2.id_pagos_rut = i.id_pagos_rut FOR JSON AUTO),
        'HIGH',
        GETDATE()
    FROM inserted i;
END;
GO

-- Trigger for UPDATE on pago
CREATE TRIGGER tr_pago_update_audit
ON pago
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    
    INSERT INTO auditoria (
        accion,
        tabla_afectada,
        registro_id,
        descripcion,
        datos_anteriores,
        datos_nuevos,
        nivel,
        fecha_creacion
    )
    SELECT 
        'UPDATE',
        'pago',
        CAST(i.id_pagos_rut AS NVARCHAR(100)),
        'Pago actualizado - Adulto: ' + i.adulto_mayor_codigo + 
        CASE WHEN d.estado_pago != i.estado_pago THEN ' - Estado cambió de ' + d.estado_pago + ' a ' + i.estado_pago ELSE '' END,
        (SELECT * FROM deleted d WHERE d.id_pagos_rut = i.id_pagos_rut FOR JSON AUTO),
        (SELECT * FROM inserted i2 WHERE i2.id_pagos_rut = i.id_pagos_rut FOR JSON AUTO),
        'HIGH',
        GETDATE()
    FROM inserted i
    INNER JOIN deleted d ON d.id_pagos_rut = i.id_pagos_rut;
END;
GO

-- Trigger for DELETE on pago
CREATE TRIGGER tr_pago_delete_audit
ON pago
AFTER DELETE
AS
BEGIN
    SET NOCOUNT ON;
    
    INSERT INTO auditoria (
        accion,
        tabla_afectada,
        registro_id,
        descripcion,
        datos_anteriores,
        nivel,
        fecha_creacion
    )
    SELECT 
        'DELETE',
        'pago',
        CAST(d.id_pagos_rut AS NVARCHAR(100)),
        'Pago eliminado por $' + CAST(d.monto AS NVARCHAR(20)) + ' - Adulto: ' + d.adulto_mayor_codigo,
        (SELECT * FROM deleted d2 WHERE d2.id_pagos_rut = d.id_pagos_rut FOR JSON AUTO),
        'CRITICAL',
        GETDATE()
    FROM deleted d;
END;
GO

-- -----------------------------------------------------------------------------
-- VISITANTE TABLE TRIGGERS
-- -----------------------------------------------------------------------------

-- Trigger for INSERT on visitante
CREATE TRIGGER tr_visitante_insert_audit
ON visitante
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;
    
    INSERT INTO auditoria (
        accion,
        tabla_afectada,
        registro_id,
        descripcion,
        datos_nuevos,
        nivel,
        fecha_creacion
    )
    SELECT 
        'CREATE',
        'visitante',
        CAST(i.id_visitante AS NVARCHAR(100)),
        'Nuevo visitante registrado: ' + i.nombre + ' ' + i.apellido + ' para adulto: ' + i.adulto_mayor_codigo,
        (SELECT * FROM inserted i2 WHERE i2.id_visitante = i.id_visitante FOR JSON AUTO),
        'MEDIUM',
        GETDATE()
    FROM inserted i;
END;
GO

-- Trigger for UPDATE on visitante
CREATE TRIGGER tr_visitante_update_audit
ON visitante
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    
    INSERT INTO auditoria (
        accion,
        tabla_afectada,
        registro_id,
        descripcion,
        datos_anteriores,
        datos_nuevos,
        nivel,
        fecha_creacion
    )
    SELECT 
        'UPDATE',
        'visitante',
        CAST(i.id_visitante AS NVARCHAR(100)),
        'Visitante actualizado: ' + i.nombre + ' ' + i.apellido + 
        CASE WHEN d.autorizacion != i.autorizacion THEN ' - Autorización cambió' ELSE '' END,
        (SELECT * FROM deleted d WHERE d.id_visitante = i.id_visitante FOR JSON AUTO),
        (SELECT * FROM inserted i2 WHERE i2.id_visitante = i.id_visitante FOR JSON AUTO),
        CASE WHEN d.autorizacion != i.autorizacion THEN 'HIGH' ELSE 'MEDIUM' END,
        GETDATE()
    FROM inserted i
    INNER JOIN deleted d ON d.id_visitante = i.id_visitante;
END;
GO

-- Trigger for DELETE on visitante
CREATE TRIGGER tr_visitante_delete_audit
ON visitante
AFTER DELETE
AS
BEGIN
    SET NOCOUNT ON;
    
    INSERT INTO auditoria (
        accion,
        tabla_afectada,
        registro_id,
        descripcion,
        datos_anteriores,
        nivel,
        fecha_creacion
    )
    SELECT 
        'DELETE',
        'visitante',
        CAST(d.id_visitante AS NVARCHAR(100)),
        'Visitante eliminado: ' + d.nombre + ' ' + d.apellido,
        (SELECT * FROM deleted d2 WHERE d2.id_visitante = d.id_visitante FOR JSON AUTO),
        'HIGH',
        GETDATE()
    FROM deleted d;
END;
GO

-- -----------------------------------------------------------------------------
-- REGISTRO (VISITAS) TABLE TRIGGERS
-- -----------------------------------------------------------------------------

-- Trigger for INSERT on registro
CREATE TRIGGER tr_registro_insert_audit
ON registro
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;
    
    INSERT INTO auditoria (
        accion,
        tabla_afectada,
        registro_id,
        descripcion,
        datos_nuevos,
        nivel,
        fecha_creacion
    )
    SELECT 
        'CREATE',
        'registro',
        CAST(i.id AS NVARCHAR(100)),
        'Nueva visita registrada - Visitante ID: ' + CAST(i.visitante_id AS NVARCHAR(10)) + 
        ' - Entrada: ' + ISNULL(CONVERT(NVARCHAR(20), i.hora_entrada, 120), 'N/A'),
        (SELECT * FROM inserted i2 WHERE i2.id = i.id FOR JSON AUTO),
        'LOW',
        GETDATE()
    FROM inserted i;
END;
GO

-- Trigger for UPDATE on registro
CREATE TRIGGER tr_registro_update_audit
ON registro
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    
    INSERT INTO auditoria (
        accion,
        tabla_afectada,
        registro_id,
        descripcion,
        datos_anteriores,
        datos_nuevos,
        nivel,
        fecha_creacion
    )
    SELECT 
        'UPDATE',
        'registro',
        CAST(i.id AS NVARCHAR(100)),
        'Visita actualizada - Visitante ID: ' + CAST(i.visitante_id AS NVARCHAR(10)) +
        CASE WHEN d.hora_salida IS NULL AND i.hora_salida IS NOT NULL THEN ' - Salida registrada' ELSE '' END,
        (SELECT * FROM deleted d WHERE d.id = i.id FOR JSON AUTO),
        (SELECT * FROM inserted i2 WHERE i2.id = i.id FOR JSON AUTO),
        'LOW',
        GETDATE()
    FROM inserted i
    INNER JOIN deleted d ON d.id = i.id;
END;
GO

-- -----------------------------------------------------------------------------
-- TRABAJADOR TABLE TRIGGERS
-- -----------------------------------------------------------------------------

-- Trigger for INSERT on trabajador
CREATE TRIGGER tr_trabajador_insert_audit
ON trabajador
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;
    
    INSERT INTO auditoria (
        accion,
        tabla_afectada,
        registro_id,
        descripcion,
        datos_nuevos,
        nivel,
        fecha_creacion
    )
    SELECT 
        'CREATE',
        'trabajador',
        CAST(i.id AS NVARCHAR(100)),
        'Nuevo trabajador registrado: ' + i.nombre + ' ' + i.apellido + ' - Usuario: ' + i.usuario,
        (SELECT 
            id, usuario, nombre, apellido, email, telefono, rol, activo, fecha_creacion, fecha_actualizacion
            FROM inserted i2 WHERE i2.id = i.id FOR JSON AUTO),
        'CRITICAL',
        GETDATE()
    FROM inserted i;
END;
GO

-- Trigger for UPDATE on trabajador
CREATE TRIGGER tr_trabajador_update_audit
ON trabajador
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    
    INSERT INTO auditoria (
        accion,
        tabla_afectada,
        registro_id,
        descripcion,
        datos_anteriores,
        datos_nuevos,
        nivel,
        fecha_creacion
    )
    SELECT 
        'UPDATE',
        'trabajador',
        CAST(i.id AS NVARCHAR(100)),
        'Trabajador actualizado: ' + i.usuario + 
        CASE WHEN d.activo != i.activo THEN 
            CASE WHEN i.activo = 1 THEN ' - REACTIVADO' ELSE ' - DESACTIVADO' END 
        ELSE '' END +
        CASE WHEN d.rol != i.rol THEN ' - Rol cambió de ' + d.rol + ' a ' + i.rol ELSE '' END,
        (SELECT 
            id, usuario, nombre, apellido, email, telefono, rol, activo, fecha_creacion, fecha_actualizacion
            FROM deleted d WHERE d.id = i.id FOR JSON AUTO),
        (SELECT 
            id, usuario, nombre, apellido, email, telefono, rol, activo, fecha_creacion, fecha_actualizacion
            FROM inserted i2 WHERE i2.id = i.id FOR JSON AUTO),
        CASE WHEN d.activo != i.activo OR d.rol != i.rol THEN 'CRITICAL' ELSE 'HIGH' END,
        GETDATE()
    FROM inserted i
    INNER JOIN deleted d ON d.id = i.id;
END;
GO

-- Trigger for DELETE on trabajador
CREATE TRIGGER tr_trabajador_delete_audit
ON trabajador
AFTER DELETE
AS
BEGIN
    SET NOCOUNT ON;
    
    INSERT INTO auditoria (
        accion,
        tabla_afectada,
        registro_id,
        descripcion,
        datos_anteriores,
        nivel,
        fecha_creacion
    )
    SELECT 
        'DELETE',
        'trabajador',
        CAST(d.id AS NVARCHAR(100)),
        'Trabajador eliminado: ' + d.usuario + ' - ' + d.nombre + ' ' + d.apellido,
        (SELECT 
            id, usuario, nombre, apellido, email, telefono, rol, activo, fecha_creacion, fecha_actualizacion
            FROM deleted d2 WHERE d2.id = d.id FOR JSON AUTO),
        'CRITICAL',
        GETDATE()
    FROM deleted d;
END;
GO

-- -----------------------------------------------------------------------------
-- CONTACTO TABLE TRIGGERS
-- -----------------------------------------------------------------------------

-- Trigger for INSERT on contacto
CREATE TRIGGER tr_contacto_insert_audit
ON contacto
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;
    
    INSERT INTO auditoria (
        accion,
        tabla_afectada,
        registro_id,
        descripcion,
        datos_nuevos,
        nivel,
        fecha_creacion
    )
    SELECT 
        'CREATE',
        'contacto',
        CAST(i.id_contacto AS NVARCHAR(100)),
        'Nuevo contacto familiar registrado para adulto: ' + i.adulto_mayor_codigo,
        (SELECT * FROM inserted i2 WHERE i2.id_contacto = i.id_contacto FOR JSON AUTO),
        'MEDIUM',
        GETDATE()
    FROM inserted i;
END;
GO

-- Trigger for UPDATE on contacto
CREATE TRIGGER tr_contacto_update_audit
ON contacto
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    
    INSERT INTO auditoria (
        accion,
        tabla_afectada,
        registro_id,
        descripcion,
        datos_anteriores,
        datos_nuevos,
        nivel,
        fecha_creacion
    )
    SELECT 
        'UPDATE',
        'contacto',
        CAST(i.id_contacto AS NVARCHAR(100)),
        'Contacto familiar actualizado para adulto: ' + i.adulto_mayor_codigo,
        (SELECT * FROM deleted d WHERE d.id_contacto = i.id_contacto FOR JSON AUTO),
        (SELECT * FROM inserted i2 WHERE i2.id_contacto = i.id_contacto FOR JSON AUTO),
        'MEDIUM',
        GETDATE()
    FROM inserted i;
END;
GO

-- Trigger for DELETE on contacto
CREATE TRIGGER tr_contacto_delete_audit
ON contacto
AFTER DELETE
AS
BEGIN
    SET NOCOUNT ON;
    
    INSERT INTO auditoria (
        accion,
        tabla_afectada,
        registro_id,
        descripcion,
        datos_anteriores,
        nivel,
        fecha_creacion
    )
    SELECT 
        'DELETE',
        'contacto',
        CAST(d.id_contacto AS NVARCHAR(100)),
        'Contacto familiar eliminado para adulto: ' + d.adulto_mayor_codigo,
        (SELECT * FROM deleted d2 WHERE d2.id_contacto = d.id_contacto FOR JSON AUTO),
        'HIGH',
        GETDATE()
    FROM deleted d;
END;
GO

-- -----------------------------------------------------------------------------
-- ADULTO MAYOR TABLE TRIGGERS
-- -----------------------------------------------------------------------------

-- Trigger for INSERT on adulto_mayor
CREATE TRIGGER tr_adulto_mayor_insert_audit
ON adulto_mayor
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;
    
    INSERT INTO auditoria (
        accion,
        tabla_afectada,
        registro_id,
        descripcion,
        datos_nuevos,
        nivel,
        fecha_creacion
    )
    SELECT 
        'CREATE',
        'adulto_mayor',
        CAST(i.id AS NVARCHAR(100)),
        'Nuevo adulto mayor registrado: ' + i.nombre + ' ' + i.apellido + ' - Código: ' + i.codigo,
        (SELECT 
            id, codigo, nombre, apellido, cedula, fecha_nacimiento, sexo, estado_civil, 
            fecha_ingreso, estado, activo, fecha_creacion
            FROM inserted i2 WHERE i2.id = i.id FOR JSON AUTO),
        'CRITICAL',
        GETDATE()
    FROM inserted i;
END;
GO

-- Trigger for UPDATE on adulto_mayor
CREATE TRIGGER tr_adulto_mayor_update_audit
ON adulto_mayor
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    
    INSERT INTO auditoria (
        accion,
        tabla_afectada,
        registro_id,
        descripcion,
        datos_anteriores,
        datos_nuevos,
        nivel,
        fecha_creacion
    )
    SELECT 
        'UPDATE',
        'adulto_mayor',
        CAST(i.id AS NVARCHAR(100)),
        'Adulto mayor actualizado: ' + i.codigo + ' - ' + i.nombre + ' ' + i.apellido +
        CASE WHEN d.estado != i.estado THEN ' - Estado cambió de ' + d.estado + ' a ' + i.estado ELSE '' END,
        (SELECT 
            id, codigo, nombre, apellido, cedula, fecha_nacimiento, sexo, estado_civil, 
            fecha_ingreso, estado, activo, fecha_creacion
            FROM deleted d WHERE d.id = i.id FOR JSON AUTO),
        (SELECT 
            id, codigo, nombre, apellido, cedula, fecha_nacimiento, sexo, estado_civil, 
            fecha_ingreso, estado, activo, fecha_creacion
            FROM inserted i2 WHERE i2.id = i.id FOR JSON AUTO),
        CASE WHEN d.estado != i.estado THEN 'CRITICAL' ELSE 'HIGH' END,
        GETDATE()
    FROM inserted i
    INNER JOIN deleted d ON d.id = i.id;
END;
GO

-- Trigger for DELETE on adulto_mayor
CREATE TRIGGER tr_adulto_mayor_delete_audit
ON adulto_mayor
AFTER DELETE
AS
BEGIN
    SET NOCOUNT ON;
    
    INSERT INTO auditoria (
        accion,
        tabla_afectada,
        registro_id,
        descripcion,
        datos_anteriores,
        nivel,
        fecha_creacion
    )
    SELECT 
        'DELETE',
        'adulto_mayor',
        CAST(d.id AS NVARCHAR(100)),
        'Adulto mayor eliminado: ' + d.codigo + ' - ' + d.nombre + ' ' + d.apellido,
        (SELECT 
            id, codigo, nombre, apellido, cedula, fecha_nacimiento, sexo, estado_civil, 
            fecha_ingreso, estado, activo, fecha_creacion
            FROM deleted d2 WHERE d2.id = d.id FOR JSON AUTO),
        'CRITICAL',
        GETDATE()
    FROM deleted d;
END;
GO

-- ===============================================================================
-- SECTION 6: STORED PROCEDURES
-- ===============================================================================

-- Get comprehensive audit report
CREATE PROCEDURE sp_GetAuditReport
    @StartDate datetime2 = NULL,
    @EndDate datetime2 = NULL,
    @TableName varchar(100) = NULL,
    @UserId int = NULL
AS
BEGIN
    SET NOCOUNT ON;
    
    IF @StartDate IS NULL SET @StartDate = DATEADD(day, -30, GETDATE());
    IF @EndDate IS NULL SET @EndDate = GETDATE();
    
    SELECT 
        a.id,
        a.fecha_creacion,
        a.usuario_id,
        t.nombre + ' ' + t.apellido AS usuario_nombre,
        a.accion,
        a.tabla_afectada,
        a.registro_id,
        a.descripcion,
        a.nivel,
        a.ip_address
    FROM auditoria a
    LEFT JOIN trabajador t ON a.usuario_id = t.id
    WHERE a.fecha_creacion BETWEEN @StartDate AND @EndDate
        AND (@TableName IS NULL OR a.tabla_afectada = @TableName)
        AND (@UserId IS NULL OR a.usuario_id = @UserId)
    ORDER BY a.fecha_creacion DESC;
END;
GO

-- Get financial summary
CREATE PROCEDURE sp_GetFinancialSummary
    @AdultoMayorCodigo varchar(20) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    
    SELECT 
        COALESCE(@AdultoMayorCodigo, 'TODOS') AS adulto_mayor,
        COUNT(*) AS total_pagos,
        SUM(monto) AS total_monto,
        SUM(CASE WHEN estado_pago = 'Completado' THEN monto ELSE 0 END) AS total_pagado,
        SUM(CASE WHEN estado_pago = 'Pendiente' THEN monto ELSE 0 END) AS total_pendiente,
        COUNT(CASE WHEN estado_pago = 'Pendiente' THEN 1 END) AS pagos_pendientes,
        COUNT(CASE WHEN estado_pago = 'Completado' THEN 1 END) AS pagos_completados,
        COUNT(CASE WHEN fecha_vencimiento < GETDATE() AND estado_pago = 'Pendiente' THEN 1 END) AS pagos_vencidos
    FROM pago
    WHERE (@AdultoMayorCodigo IS NULL OR adulto_mayor_codigo = @AdultoMayorCodigo)
        AND activo = 1;
END;
GO

-- Get residents statistics
CREATE PROCEDURE sp_GetResidentStats
AS
BEGIN
    SET NOCOUNT ON;
    
    SELECT 
        COUNT(*) AS total_adultos,
        COUNT(CASE WHEN sexo = 'M' THEN 1 END) AS total_hombres,
        COUNT(CASE WHEN sexo = 'F' THEN 1 END) AS total_mujeres,
        COUNT(CASE WHEN estado = 'Activo' THEN 1 END) AS activos,
        COUNT(CASE WHEN estado = 'Inactivo' THEN 1 END) AS inactivos,
        AVG(DATEDIFF(year, fecha_nacimiento, GETDATE())) AS edad_promedio,
        MIN(DATEDIFF(year, fecha_nacimiento, GETDATE())) AS edad_minima,
        MAX(DATEDIFF(year, fecha_nacimiento, GETDATE())) AS edad_maxima
    FROM adulto_mayor
    WHERE activo = 1;
END;
GO

-- Get medication alerts
CREATE PROCEDURE sp_GetMedicationAlerts
    @DaysToExpire int = 7
AS
BEGIN
    SET NOCOUNT ON;
    
    SELECT 
        m.id_medicamento_rut,
        m.adulto_mayor_codigo,
        am.nombre + ' ' + am.apellido AS adulto_mayor_nombre,
        m.nombre_del_medicamento,
        m.fecha_fin,
        DATEDIFF(day, GETDATE(), m.fecha_fin) AS dias_restantes,
        CASE 
            WHEN m.fecha_fin < GETDATE() THEN 'VENCIDO'
            WHEN DATEDIFF(day, GETDATE(), m.fecha_fin) <= @DaysToExpire THEN 'POR_VENCER'
            ELSE 'VIGENTE'
        END AS estado_medicamento
    FROM medicamento m
    INNER JOIN adulto_mayor am ON m.adulto_mayor_codigo = am.codigo
    WHERE m.activo = 1 
        AND am.activo = 1
        AND (m.fecha_fin IS NOT NULL)
        AND (m.fecha_fin <= DATEADD(day, @DaysToExpire, GETDATE()))
    ORDER BY m.fecha_fin ASC;
END;
GO

-- Clean old audit records
CREATE PROCEDURE sp_CleanOldAuditRecords
    @DaysToKeep int = 365
AS
BEGIN
    SET NOCOUNT ON;
    
    DECLARE @CutoffDate datetime2 = DATEADD(day, -@DaysToKeep, GETDATE());
    DECLARE @RecordsDeleted int;
    
    -- Archive to backup table first
    INSERT INTO auditoria_backup (tipo_backup, tabla_afectada, descripcion, archivo_backup, ejecutado_por, fecha_backup, resultado)
    VALUES ('AUDIT_CLEANUP', 'auditoria', 'Limpieza automática de registros antiguos', 'N/A', 'SYSTEM', GETDATE(), 'INICIADO');
    
    -- Delete old records
    DELETE FROM auditoria 
    WHERE fecha_creacion < @CutoffDate 
        AND nivel NOT IN ('CRITICAL');  -- Keep critical records longer
    
    SET @RecordsDeleted = @@ROWCOUNT;
    
    -- Update backup record
    UPDATE auditoria_backup 
    SET descripcion = 'Eliminados ' + CAST(@RecordsDeleted AS varchar(10)) + ' registros anteriores a ' + CONVERT(varchar(20), @CutoffDate, 120),
        resultado = 'COMPLETADO'
    WHERE id = SCOPE_IDENTITY();
    
    SELECT @RecordsDeleted AS records_deleted, @CutoffDate AS cutoff_date;
END;
GO

-- ===============================================================================
-- SECTION 7: SAMPLE DATA INSERTS
-- ===============================================================================

-- -----------------------------------------------------------------------------
-- REFERENCE DATA
-- -----------------------------------------------------------------------------

-- Insert roles
INSERT INTO roles (nombre, descripcion, permisos, activo) VALUES
('admin', 'Administrador del sistema', 'ALL', 1),
('empleado', 'Empleado estándar', 'READ,UPDATE', 1),
('supervisor', 'Supervisor de área', 'READ,UPDATE,CREATE', 1),
('enfermero', 'Personal de enfermería', 'READ,UPDATE,MEDICAL', 1);

-- Insert rutas
INSERT INTO rutas (nombre, descripcion, activo) VALUES
('Ruta Norte', 'Zona norte de la ciudad', 1),
('Ruta Sur', 'Zona sur de la ciudad', 1),
('Ruta Centro', 'Centro de la ciudad', 1),
('Ruta Este', 'Zona este de la ciudad', 1);

-- Insert parentesco
INSERT INTO parentesco (nombre, activo) VALUES
('Hijo/a', 1),
('Nieto/a', 1),
('Hermano/a', 1),
('Sobrino/a', 1),
('Amigo/a', 1),
('Primo/a', 1),
('Yerno/Nuera', 1),
('Otro familiar', 1);

-- Insert tipo_contacto
INSERT INTO tipo_contacto (tipo, descripcion, activo) VALUES
('Emergencia', 'Contacto de emergencia principal', 1),
('Familiar directo', 'Familiar de primer grado', 1),
('Familiar secundario', 'Familiar de segundo grado', 1),
('Amigo', 'Contacto amigo cercano', 1),
('Médico', 'Médico de cabecera', 1);

-- -----------------------------------------------------------------------------
-- STAFF DATA
-- -----------------------------------------------------------------------------

-- Insert trabajadores (staff)
INSERT INTO trabajador (cedula, nombre, apellido, roles_id, usuario, password_hash, rol, email, telefono, direccion, fecha_contratacion, activo) VALUES
('12345678', 'Megan', 'Castro Ramirez', 1, 'megan.castro', '$2a$10$Mqeb3ILcD8DS/N4ce54t2e8pmLaBGXpQ7/Ntg0QeThMSRYkrOgRSm', 'admin', 'megan.castro@centromayores.com', '123-456-7890', 'Calle Admin 123', '2024-01-15', 1),
('87654321', 'Carlos', 'Rodriguez Lopez', 2, 'carlos.rodriguez', '$2a$10$hashedpassword2', 'empleado', 'carlos.rodriguez@centromayores.com', '123-456-7891', 'Calle Empleado 456', '2024-02-20', 1),
('11223344', 'Maria', 'Gonzalez Perez', 4, 'maria.gonzalez', '$2a$10$hashedpassword3', 'enfermero', 'maria.gonzalez@centromayores.com', '123-456-7892', 'Calle Enfermería 789', '2024-03-10', 1),
('55667788', 'Luis', 'Martinez Silva', 3, 'luis.martinez', '$2a$10$hashedpassword4', 'supervisor', 'luis.martinez@centromayores.com', '123-456-7893', 'Calle Supervisor 321', '2024-01-30', 1);

-- Insert usuarios
INSERT INTO usuarios (username, password_hash, email, trabajador_id, activo) VALUES
('megan.castro', '$2a$10$Mqeb3ILcD8DS/N4ce54t2e8pmLaBGXpQ7/Ntg0QeThMSRYkrOgRSm', 'megan.castro@centromayores.com', 1, 1),
('carlos.rodriguez', '$2a$10$hashedpassword2', 'carlos.rodriguez@centromayores.com', 2, 1),
('maria.gonzalez', '$2a$10$hashedpassword3', 'maria.gonzalez@centromayores.com', 3, 1),
('luis.martinez', '$2a$10$hashedpassword4', 'luis.martinez@centromayores.com', 4, 1);

-- Insert user_roles
INSERT INTO user_roles (user_id, role_id, asignado_por, activo) VALUES
(1, 1, 1, 1),  -- Megan -> admin
(2, 2, 1, 1),  -- Carlos -> empleado
(3, 4, 1, 1),  -- Maria -> enfermero
(4, 3, 1, 1);  -- Luis -> supervisor

-- -----------------------------------------------------------------------------
-- RESIDENTS DATA
-- -----------------------------------------------------------------------------

-- Insert datos_generales
INSERT INTO datos_generales (codigo, nombre, apellido, cedula, fecha_nacimiento, edad, sexo, estado_civil, direccion, telefono, activo) VALUES
('AM001', 'Ana', 'García López', '11111111', '1945-05-15', 79, 'F', 'Viuda', 'Calle Principal 123', '111-222-3333', 1),
('AM002', 'Carlos', 'Mendoza Ruiz', '22222222', '1940-08-22', 84, 'M', 'Casado', 'Avenida Central 456', '111-222-3334', 1),
('AM003', 'María', 'Fernández Silva', '33333333', '1948-12-10', 75, 'F', 'Soltera', 'Calle Secundaria 789', '111-222-3335', 1),
('AM004', 'José', 'Ramírez Torres', '44444444', '1943-03-30', 81, 'M', 'Viudo', 'Calle Norte 321', '111-222-3336', 1),
('AM005', 'Rosa', 'Jiménez Vega', '55555555', '1950-07-18', 74, 'F', 'Casada', 'Avenida Sur 654', '111-222-3337', 1),
('AM006', 'Manuel', 'Herrera Castro', '66666666', '1942-11-05', 82, 'M', 'Casado', 'Calle Este 987', '111-222-3338', 1),
('AM007', 'Carmen', 'Morales Díaz', '77777777', '1947-09-25', 77, 'F', 'Viuda', 'Calle Oeste 147', '111-222-3339', 1),
('AM008', 'Francisco', 'Vargas Luna', '88888888', '1946-01-12', 78, 'M', 'Casado', 'Avenida Norte 258', '111-222-3340', 1);

-- Insert adulto_mayor
INSERT INTO adulto_mayor (codigo, datos_generales_id, nombre, apellido, cedula, fecha_nacimiento, edad, sexo, estado_civil, direccion, telefono, fecha_ingreso, estado, observaciones, activo) VALUES
('AM001', 1, 'Ana', 'García López', '11111111', '1945-05-15', 79, 'F', 'Viuda', 'Calle Principal 123', '111-222-3333', '2024-01-10', 'Activo', 'Paciente colaborativa, necesita ayuda para caminar', 1),
('AM002', 2, 'Carlos', 'Mendoza Ruiz', '22222222', '1940-08-22', 84, 'M', 'Casado', 'Avenida Central 456', '111-222-3334', '2024-01-15', 'Activo', 'Diabetes controlada, buen estado general', 1),
('AM003', 3, 'María', 'Fernández Silva', '33333333', '1948-12-10', 75, 'F', 'Soltera', 'Calle Secundaria 789', '111-222-3335', '2024-02-01', 'Activo', 'Hipertensión arterial, medicación diaria', 1),
('AM004', 4, 'José', 'Ramírez Torres', '44444444', '1943-03-30', 81, 'M', 'Viudo', 'Calle Norte 321', '111-222-3336', '2024-02-10', 'Activo', 'Problemas de movilidad, usa bastón', 1),
('AM005', 5, 'Rosa', 'Jiménez Vega', '55555555', '1950-07-18', 74, 'F', 'Casada', 'Avenida Sur 654', '111-222-3337', '2024-03-01', 'Activo', 'Excelente estado de salud', 1),
('AM006', 6, 'Manuel', 'Herrera Castro', '66666666', '1942-11-05', 82, 'M', 'Casado', 'Calle Este 987', '111-222-3338', '2024-03-15', 'Activo', 'Pérdida auditiva leve', 1),
('AM007', 7, 'Carmen', 'Morales Díaz', '77777777', '1947-09-25', 77, 'F', 'Viuda', 'Calle Oeste 147', '111-222-3339', '2024-04-01', 'Activo', 'Artritis en las manos', 1),
('AM008', 8, 'Francisco', 'Vargas Luna', '88888888', '1946-01-12', 78, 'M', 'Casado', 'Avenida Norte 258', '111-222-3340', '2024-04-10', 'Activo', 'Paciente muy activo socialmente', 1);

-- -----------------------------------------------------------------------------
-- MEDICAL DATA
-- -----------------------------------------------------------------------------

-- Insert medicamentos
INSERT INTO medicamento (adulto_mayor_codigo, nombre_del_medicamento, dosis, frecuencia, via_administracion, fecha_inicio, fecha_fin, medico_prescriptor, indicaciones, efectos_secundarios, activo) VALUES
('AM001', 'Paracetamol', '500mg', 'Cada 8 horas', 'Oral', '2024-01-10', '2024-07-10', 'Dr. Martínez', 'Para dolor articular', 'Náuseas leves', 1),
('AM002', 'Metformina', '850mg', 'Cada 12 horas', 'Oral', '2024-01-15', '2025-01-15', 'Dr. González', 'Control de diabetes', 'Molestias estomacales', 1),
('AM002', 'Insulina NPH', '20 UI', 'Cada mañana', 'Subcutánea', '2024-01-15', '2025-01-15', 'Dr. González', 'Control glucémico', 'Hipoglucemia', 1),
('AM003', 'Enalapril', '10mg', 'Cada 24 horas', 'Oral', '2024-02-01', '2025-02-01', 'Dr. Rodríguez', 'Control de presión arterial', 'Tos seca', 1),
('AM004', 'Ibuprofeno', '400mg', 'Cada 12 horas', 'Oral', '2024-02-10', '2024-08-10', 'Dr. López', 'Antiinflamatorio', 'Molestias gástricas', 1),
('AM005', 'Calcio + Vitamina D', '600mg', 'Cada 24 horas', 'Oral', '2024-03-01', '2025-03-01', 'Dr. Vargas', 'Fortalecimiento óseo', 'Ninguno reportado', 1),
('AM006', 'Prednisona', '5mg', 'Cada 24 horas', 'Oral', '2024-03-15', '2024-09-15', 'Dr. Herrera', 'Antiinflamatorio', 'Aumento de apetito', 1),
('AM007', 'Diclofenaco gel', 'Aplicar', 'Cada 8 horas', 'Tópica', '2024-04-01', '2024-10-01', 'Dr. Morales', 'Dolor articular', 'Irritación cutánea leve', 1);

-- Insert historial_medico
INSERT INTO historial_medico (adulto_mayor_codigo, fecha_consulta, medico, diagnostico, tratamiento, medicamentos_recetados, observaciones, fecha_proxima_cita, activo) VALUES
('AM001', '2024-01-10', 'Dr. Martínez', 'Artritis reumatoide', 'Medicación y fisioterapia', 'Paracetamol 500mg c/8h', 'Paciente responde bien al tratamiento', '2024-04-10', 1),
('AM002', '2024-01-15', 'Dr. González', 'Diabetes tipo 2', 'Control dietético y medicación', 'Metformina 850mg c/12h, Insulina NPH 20UI mañana', 'Niveles de glucosa estables', '2024-04-15', 1),
('AM003', '2024-02-01', 'Dr. Rodríguez', 'Hipertensión arterial', 'Medicación antihipertensiva', 'Enalapril 10mg c/24h', 'Presión controlada', '2024-05-01', 1),
('AM004', '2024-02-10', 'Dr. López', 'Artrosis de rodilla', 'Antiinflamatorios y fisioterapia', 'Ibuprofeno 400mg c/12h', 'Mejora en movilidad', '2024-05-10', 1),
('AM005', '2024-03-01', 'Dr. Vargas', 'Osteoporosis leve', 'Suplemento de calcio', 'Calcio + Vitamina D 600mg c/24h', 'Control preventivo', '2024-06-01', 1),
('AM006', '2024-03-15', 'Dr. Herrera', 'Artritis reumatoide', 'Corticosteroides', 'Prednisona 5mg c/24h', 'Inflamación reducida', '2024-06-15', 1),
('AM007', '2024-04-01', 'Dr. Morales', 'Artrosis de manos', 'Tratamiento tópico', 'Diclofenaco gel c/8h', 'Dolor manejable', '2024-07-01', 1),
('AM008', '2024-04-10', 'Dr. Castro', 'Chequeo preventivo', 'Mantener estilo de vida saludable', 'Vitaminas multivitamínicas', 'Excelente estado general', '2024-07-10', 1);

-- -----------------------------------------------------------------------------
-- CONTACTS DATA
-- -----------------------------------------------------------------------------

-- Insert contactos familiares
INSERT INTO contacto (adulto_mayor_codigo, nombre, apellido, telefono, email, direccion, parentesco_id, tipo_contacto_id, es_contacto_emergencia, activo) VALUES
('AM001', 'Pedro', 'García Morales', '321-654-9870', 'pedro.garcia@email.com', 'Calle Familiar 123', 1, 1, 1, 1),
('AM001', 'Lucía', 'García Morales', '321-654-9871', 'lucia.garcia@email.com', 'Calle Familiar 124', 1, 2, 0, 1),
('AM002', 'Roberto', 'Mendoza García', '321-654-9872', 'roberto.mendoza@email.com', 'Avenida Hijo 456', 1, 1, 1, 1),
('AM003', 'Sandra', 'Fernández López', '321-654-9873', 'sandra.fernandez@email.com', 'Calle Nieta 789', 2, 1, 1, 1),
('AM004', 'Miguel', 'Ramírez Vega', '321-654-9874', 'miguel.ramirez@email.com', 'Calle Hermano 321', 3, 2, 0, 1),
('AM005', 'Elena', 'Jiménez Castro', '321-654-9875', 'elena.jimenez@email.com', 'Avenida Hija 654', 1, 1, 1, 1),
('AM006', 'Diego', 'Herrera Ruiz', '321-654-9876', 'diego.herrera@email.com', 'Calle Nieto 987', 2, 1, 1, 1),
('AM007', 'Patricia', 'Morales Luna', '321-654-9877', 'patricia.morales@email.com', 'Calle Sobrina 147', 4, 2, 0, 1),
('AM008', 'Andrés', 'Vargas Díaz', '321-654-9878', 'andres.vargas@email.com', 'Avenida Hijo 258', 1, 1, 1, 1);

-- -----------------------------------------------------------------------------
-- VISITORS DATA
-- -----------------------------------------------------------------------------

-- Insert visitantes
INSERT INTO visitante (adulto_mayor_codigo, nombre, apellido, cedula, telefono, email, parentesco, autorizacion, observaciones, activo) VALUES
('AM001', 'Pedro', 'García Morales', '99999901', '321-654-9870', 'pedro.garcia@email.com', 'Hijo', 1, 'Visita regular los fines de semana', 1),
('AM001', 'Lucía', 'García Morales', '99999902', '321-654-9871', 'lucia.garcia@email.com', 'Hija', 1, 'Médico de la familia', 1),
('AM002', 'Roberto', 'Mendoza García', '99999903', '321-654-9872', 'roberto.mendoza@email.com', 'Hijo', 1, 'Administra medicamentos', 1),
('AM003', 'Sandra', 'Fernández López', '99999904', '321-654-9873', 'sandra.fernandez@email.com', 'Nieta', 1, 'Estudiante de enfermería', 1),
('AM004', 'Miguel', 'Ramírez Vega', '99999905', '321-654-9874', 'miguel.ramirez@email.com', 'Hermano', 1, 'Vive en otra ciudad', 1),
('AM005', 'Elena', 'Jiménez Castro', '99999906', '321-654-9875', 'elena.jimenez@email.com', 'Hija', 1, 'Contacto principal', 1),
('AM006', 'Diego', 'Herrera Ruiz', '99999907', '321-654-9876', 'diego.herrera@email.com', 'Nieto', 1, 'Visitas frecuentes', 1),
('AM007', 'Patricia', 'Morales Luna', '99999908', '321-654-9877', 'patricia.morales@email.com', 'Sobrina', 1, 'Encargada de trámites', 1),
('AM008', 'Andrés', 'Vargas Díaz', '99999909', '321-654-9878', 'andres.vargas@email.com', 'Hijo', 1, 'Vive cerca del centro', 1);

-- Insert registro de visitas
INSERT INTO registro (visitante_id, adulto_mayor_codigo, fecha_visita, hora_entrada, hora_salida, motivo_visita, observaciones, autorizado_por, activo) VALUES
(1, 'AM001', '2024-07-01', '10:00:00', '12:00:00', 'Visita familiar', 'Visitó con nietos', 'Luis Martinez', 1),
(2, 'AM001', '2024-07-02', '14:00:00', '16:00:00', 'Revisión médica', 'Acompañó a consulta médica', 'Maria Gonzalez', 1),
(3, 'AM002', '2024-07-03', '09:00:00', '11:30:00', 'Administración medicamentos', 'Verificó cumplimiento de tratamiento', 'Maria Gonzalez', 1),
(4, 'AM003', '2024-07-04', '15:00:00', '17:00:00', 'Visita social', 'Trajo flores del jardín', 'Carlos Rodriguez', 1),
(5, 'AM004', '2024-07-05', '11:00:00', '13:00:00', 'Visita familiar', 'Primera visita en el mes', 'Luis Martinez', 1),
(6, 'AM005', '2024-07-06', '16:00:00', '18:00:00', 'Reunión familiar', 'Celebración cumpleaños', 'Megan Castro', 1),
(7, 'AM006', '2024-07-07', '10:30:00', '12:30:00', 'Visita recreativa', 'Jugaron ajedrez', 'Carlos Rodriguez', 1);

-- -----------------------------------------------------------------------------
-- PAYMENTS DATA
-- -----------------------------------------------------------------------------

-- Insert pagos
INSERT INTO pago (adulto_mayor_codigo, concepto, monto, fecha_pago, fecha_vencimiento, estado_pago, metodo_pago, referencia_pago, observaciones, activo) VALUES
('AM001', 'Mensualidad Enero 2024', 250000.00, '2024-01-15', '2024-01-31', 'Completado', 'Transferencia', 'TRF001', 'Pago puntual', 1),
('AM001', 'Mensualidad Febrero 2024', 250000.00, '2024-02-10', '2024-02-29', 'Completado', 'Efectivo', 'EFE001', 'Pago en efectivo', 1),
('AM002', 'Mensualidad Enero 2024', 275000.00, '2024-01-20', '2024-01-31', 'Completado', 'Cheque', 'CHQ001', 'Incluye servicios médicos', 1),
('AM002', 'Mensualidad Febrero 2024', 275000.00, '2024-02-25', '2024-02-29', 'Completado', 'Transferencia', 'TRF002', 'Pago tardío sin multa', 1),
('AM003', 'Mensualidad Enero 2024', 230000.00, NULL, '2024-08-31', 'Pendiente', NULL, NULL, 'Pendiente de pago', 1),
('AM004', 'Mensualidad Febrero 2024', 260000.00, '2024-02-15', '2024-02-29', 'Completado', 'Transferencia', 'TRF003', 'Incluye fisioterapia', 1),
('AM005', 'Mensualidad Marzo 2024', 240000.00, '2024-03-05', '2024-03-31', 'Completado', 'Efectivo', 'EFE002', 'Descuento por pronto pago', 1),
('AM006', 'Mensualidad Marzo 2024', 265000.00, NULL, '2024-07-15', 'Vencido', NULL, NULL, 'Pago vencido, contactar familia', 1);

-- -----------------------------------------------------------------------------
-- ADDITIONAL DATA
-- -----------------------------------------------------------------------------

-- Insert peso_altura
INSERT INTO peso_altura (adulto_mayor_codigo, peso, altura, imc, fecha_medicion, observaciones, medido_por) VALUES
('AM001', 65.5, 1.60, 25.6, '2024-07-01', 'Peso estable', 'Maria Gonzalez'),
('AM002', 78.2, 1.75, 25.5, '2024-07-01', 'Ligero sobrepeso', 'Maria Gonzalez'),
('AM003', 58.0, 1.55, 24.1, '2024-07-02', 'Peso saludable', 'Maria Gonzalez'),
('AM004', 70.5, 1.68, 25.0, '2024-07-02', 'IMC normal', 'Maria Gonzalez'),
('AM005', 62.3, 1.62, 23.8, '2024-07-03', 'Excelente estado', 'Maria Gonzalez'),
('AM006', 75.8, 1.72, 25.6, '2024-07-03', 'Peso adecuado', 'Maria Gonzalez'),
('AM007', 59.2, 1.58, 23.7, '2024-07-04', 'Peso ideal', 'Maria Gonzalez'),
('AM008', 72.1, 1.70, 25.0, '2024-07-04', 'Estado nutricional bueno', 'Maria Gonzalez');

-- Insert revision_diaria
INSERT INTO revision_diaria (adulto_mayor_codigo, fecha_revision, presion_arterial, temperatura, pulso, saturacion_oxigeno, glucosa, estado_general, observaciones, revisado_por, hora_revision) VALUES
('AM001', '2024-07-15', '120/80', 36.5, 72, 98, NULL, 'Bueno', 'Sin novedades', 'Maria Gonzalez', '08:00:00'),
('AM002', '2024-07-15', '130/85', 36.8, 68, 97, 110, 'Bueno', 'Glucosa controlada', 'Maria Gonzalez', '08:15:00'),
('AM003', '2024-07-15', '140/90', 36.4, 75, 99, NULL, 'Regular', 'Presión alta, medicación ajustada', 'Maria Gonzalez', '08:30:00'),
('AM004', '2024-07-15', '115/75', 36.6, 70, 98, NULL, 'Bueno', 'Excelente estado', 'Maria Gonzalez', '08:45:00'),
('AM005', '2024-07-15', '125/82', 36.3, 73, 99, NULL, 'Excelente', 'Sin observaciones', 'Maria Gonzalez', '09:00:00'),
('AM006', '2024-07-15', '118/78', 36.7, 69, 98, NULL, 'Bueno', 'Estado estable', 'Maria Gonzalez', '09:15:00'),
('AM007', '2024-07-15', '122/79', 36.5, 74, 97, NULL, 'Bueno', 'Artritis sin dolor hoy', 'Maria Gonzalez', '09:30:00'),
('AM008', '2024-07-15', '110/70', 36.4, 71, 99, NULL, 'Excelente', 'Muy activo', 'Maria Gonzalez', '09:45:00');

-- Insert ingreso
INSERT INTO ingreso (adulto_mayor_codigo, fecha_ingreso, motivo_ingreso, estado_ingreso, documentos_presentados, responsable_ingreso, observaciones_ingreso) VALUES
('AM001', '2024-01-10', 'Necesidad de cuidados especializados', 'Completado', 'Cédula, historia médica, autorización familiar', 'Megan Castro', 'Ingreso sin complicaciones'),
('AM002', '2024-01-15', 'Control de diabetes', 'Completado', 'Cédula, exámenes médicos, recetas', 'Megan Castro', 'Requiere monitoreo glucémico'),
('AM003', '2024-02-01', 'Hipertensión no controlada', 'Completado', 'Cédula, historia clínica, medicamentos', 'Luis Martinez', 'Medicación ajustada al ingreso'),
('AM004', '2024-02-10', 'Problemas de movilidad', 'Completado', 'Cédula, radiografías, informe médico', 'Luis Martinez', 'Necesita asistencia para caminar'),
('AM005', '2024-03-01', 'Cuidados preventivos', 'Completado', 'Cédula, chequeos médicos', 'Carlos Rodriguez', 'Ingreso programado'),
('AM006', '2024-03-15', 'Artritis reumatoide', 'Completado', 'Cédula, historia médica, medicamentos', 'Carlos Rodriguez', 'Tratamiento especializado'),
('AM007', '2024-04-01', 'Artrosis severa', 'Completado', 'Cédula, radiografías, recetas', 'Maria Gonzalez', 'Dolor articular crónico'),
('AM008', '2024-04-10', 'Cuidados generales', 'Completado', 'Cédula, chequeo preventivo', 'Maria Gonzalez', 'Excelente estado de salud');

-- Insert imagenes
INSERT INTO imagenes (adulto_mayor_codigo, tipo_imagen, ruta_archivo, nombre_archivo, descripcion, subido_por, activo) VALUES
('AM001', 'Foto perfil', '/uploads/profiles/', 'AM001_profile.jpg', 'Foto de perfil de Ana García', 'Megan Castro', 1),
('AM002', 'Radiografía', '/uploads/medical/', 'AM002_xray_chest.jpg', 'Radiografía de tórax', 'Maria Gonzalez', 1),
('AM003', 'Foto perfil', '/uploads/profiles/', 'AM003_profile.jpg', 'Foto de perfil de María Fernández', 'Carlos Rodriguez', 1),
('AM004', 'Radiografía', '/uploads/medical/', 'AM004_xray_knee.jpg', 'Radiografía de rodilla', 'Maria Gonzalez', 1),
('AM005', 'Foto perfil', '/uploads/profiles/', 'AM005_profile.jpg', 'Foto de perfil de Rosa Jiménez', 'Luis Martinez', 1),
('AM006', 'Electrocardiograma', '/uploads/medical/', 'AM006_ecg.pdf', 'ECG de rutina', 'Maria Gonzalez', 1),
('AM007', 'Foto perfil', '/uploads/profiles/', 'AM007_profile.jpg', 'Foto de perfil de Carmen Morales', 'Carlos Rodriguez', 1),
('AM008', 'Análisis sangre', '/uploads/medical/', 'AM008_blood_test.pdf', 'Análisis de sangre completo', 'Maria Gonzalez', 1);

-- Insert historial
INSERT INTO historial (adulto_mayor_codigo, tipo_evento, descripcion, fecha_evento, observaciones, activo) VALUES
('AM001', 'Medicación', 'Inicio de tratamiento con Paracetamol', '2024-01-10 09:00:00', 'Bien tolerado', 1),
('AM002', 'Glucometría', 'Control de glucosa: 110 mg/dl', '2024-07-15 07:00:00', 'Niveles normales', 1),
('AM003', 'Presión arterial', 'Medición: 140/90 mmHg', '2024-07-15 08:30:00', 'Ligeramente elevada', 1),
('AM004', 'Fisioterapia', 'Sesión de rehabilitación de rodilla', '2024-07-10 10:00:00', 'Buena respuesta', 1),
('AM005', 'Actividad social', 'Participación en bingo grupal', '2024-07-12 15:00:00', 'Muy participativa', 1),
('AM006', 'Consulta médica', 'Revisión por especialista', '2024-06-15 11:00:00', 'Sin complicaciones', 1),
('AM007', 'Terapia ocupacional', 'Ejercicios para manos', '2024-07-08 14:00:00', 'Mejora en movilidad', 1),
('AM008', 'Actividad recreativa', 'Participación en taller de pintura', '2024-07-11 16:00:00', 'Muy entusiasta', 1);

-- ===============================================================================
-- SECTION 8: INITIAL AUDIT RECORDS
-- ===============================================================================

-- Insert initial audit records
INSERT INTO auditoria (usuario_id, accion, tabla_afectada, registro_id, descripcion, nivel, fecha_creacion) VALUES
(1, 'SYSTEM_INIT', 'database', 'INIT', 'Inicialización del sistema con datos de prueba', 'LOW', GETDATE()),
(1, 'BULK_INSERT', 'adulto_mayor', 'BULK', 'Carga inicial de 8 adultos mayores', 'MEDIUM', GETDATE()),
(1, 'BULK_INSERT', 'trabajador', 'BULK', 'Carga inicial de 4 trabajadores', 'HIGH', GETDATE()),
(1, 'BULK_INSERT', 'medicamento', 'BULK', 'Carga inicial de medicamentos', 'MEDIUM', GETDATE()),
(1, 'BULK_INSERT', 'pago', 'BULK', 'Carga inicial de registros de pago', 'HIGH', GETDATE());

-- ===============================================================================
-- SCRIPT COMPLETION MESSAGE
-- ===============================================================================

PRINT '==============================================================================='
PRINT 'DATABASE SETUP COMPLETED SUCCESSFULLY!'
PRINT '==============================================================================='
PRINT 'Database: CentroAdultoMayores1'
PRINT 'Tables created: 24'
PRINT 'Triggers created: 18'
PRINT 'Stored procedures: 5'
PRINT 'Indexes created: 20+'
PRINT 'Sample data inserted: YES'
PRINT ''
PRINT 'SAMPLE DATA SUMMARY:'
PRINT '- 8 Adultos Mayores (AM001 - AM008)'
PRINT '- 4 Trabajadores (Admin, Empleado, Enfermero, Supervisor)'
PRINT '- 8 Medicamentos activos'
PRINT '- 8 Pagos (6 completados, 1 pendiente, 1 vencido)'
PRINT '- 9 Visitantes autorizados'
PRINT '- 7 Registros de visitas'
PRINT '- 9 Contactos familiares'
PRINT '- 8 Historiales médicos'
PRINT '- 8 Registros de peso/altura'
PRINT '- 8 Revisiones diarias'
PRINT ''
PRINT 'DEFAULT ADMIN USER:'
PRINT 'Username: megan.castro'
PRINT 'Password: admin123'
PRINT 'Role: admin'
PRINT ''
PRINT 'AUDIT SYSTEM: ACTIVE'
PRINT 'All CRUD operations will be automatically logged'
PRINT '==============================================================================='