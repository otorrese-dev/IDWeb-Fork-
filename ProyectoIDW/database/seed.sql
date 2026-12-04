INSERT INTO categoria (id_categoria, nombre, descripcion) VALUES
    (1, 'Academias',            'Academias deportivas y de defensa personal'),
    (2, 'Aerobicos',            'Clases grupales de aeróbicos y acondicionamiento físico'),
    (3, 'Armas de Fuego',       'Cursos y artículos de uso autorizado (licencia SUCAMEC vigente)'),
    (4, 'Articulos deportivos', 'Indumentaria y equipamiento deportivo'),
    (5, 'Basquet',              'Formación y artículos de básquet')
ON CONFLICT (id_categoria) DO NOTHING;

INSERT INTO profesor (id_profesor, nombre, apellido, especialidad, email, telefono) VALUES
    (1, 'Carlos',  'Mamani',   'Básquet',                       'carlos.mamani@academia.pe',   '954000001'),
    (2, 'Lucía',   'Quispe',   'Aeróbicos y acondicionamiento', 'lucia.quispe@academia.pe',    '954000002'),
    (3, 'Ricardo', 'Valdivia', 'Defensa personal',              'ricardo.valdivia@academia.pe', '954000003'),
    (4, 'Andrea',  'Cáceres',  'Seguridad y tiro deportivo',    'andrea.caceres@academia.pe',  '954000004')
ON CONFLICT (id_profesor) DO NOTHING;

INSERT INTO catalogo (id_catalogo, nombre, descripcion, precio, stock, estado, imagen, id_categoria, id_profesor) VALUES
    (1,  'Academia de Básquet Juvenil y Adultos',
         'Entrenamiento técnico y táctico en cancha reglamentaria. Horarios flexibles.',
         120.00, 20, 'activo',   'assets/academia-basquet.jpg', 1, 1),
    (2,  'Clases de Aeróbicos y Acondicionamiento',
         'Sesiones grupales de cardio, resistencia y movilidad con instructores certificados.',
         65.00,  25, 'activo',   'assets/aerobicos.jpg',        2, 2),
    (3,  'Pistola Semiautomática 9mm (Uso Autorizado)',
         'Venta exclusiva con licencia SUCAMEC vigente. Incluye maletín y 2 cacerinas.',
         2450.00, 5, 'activo',   'assets/defensa.jpg',          3, NULL),
    (4,  'Kit de Guantes y Vendas de Entrenamiento',
         'Material sintético reforzado de alta absorción para sparring y saco.',
         89.90,  15, 'activo',   'assets/guantes.jpg',          4, NULL),
    (5,  'Balón de Básquet Oficial N° 7',
         'Cubierta de cuero compuesto de alto agarre para interiores y exteriores.',
         95.00,  30, 'activo',   'assets/balon.jpg',            5, NULL),
    (6,  'Academia de Defensa Personal',
         'Técnicas de defensa personal y condición física para principiantes e intermedios.',
         90.00,  20, 'activo',   'assets/defensa-personal.jpg', 1, 3),
    (7,  'Curso de Seguridad y Manejo Responsable de Armas de Fuego',
         'Curso teórico-práctico sobre normativa, seguridad y manejo responsable en polígono autorizado. Solo mayores de edad.',
         180.00, 15, 'activo',   NULL,                          3, 4),
    (8,  'Zapatillas de Básquet Profesionales',
         'Amortiguación reforzada y suela de alto agarre. Stock temporalmente agotado.',
         249.90,  0, 'inactivo', NULL,                          5, NULL),
    (9,  'Aeróbicos Funcionales Nocturnos',
         'Rutinas de alta intensidad en horario nocturno, grupos reducidos.',
         55.00,  15, 'activo',   NULL,                          2, 2),
    (10, 'Escuela de Minibásquet (6 a 12 años)',
         'Iniciación deportiva para niños con enfoque lúdico y trabajo en equipo.',
         70.00,  20, 'activo',   NULL,                          5, 1)
ON CONFLICT (id_catalogo) DO NOTHING;

INSERT INTO usuario (id_usuario, nombre, apellido, email, password_hash, rol) VALUES
    (1, 'Juan',  'Pérez', 'juan@unsa.edu.pe',  '$2b$10$h/aa9DeWta4QkG43yNmDz.RBvTzVfVHY0Fg3WhRSZA6d4SMRvWtte', 'admin'),
    (2, 'María', 'López', 'maria@unsa.edu.pe', '$2b$10$r0waBM9IedRfzd7DqRzldem9Ieq8x.929IK/szc3rO2W6ikdxWryu', 'user')
ON CONFLICT (id_usuario) DO NOTHING;

INSERT INTO pedido (id_pedido, id_usuario, total, estado) VALUES
    (1, 2, 185.00, 'confirmado'),
    (2, 1,  90.00, 'pendiente')
ON CONFLICT (id_pedido) DO NOTHING;

INSERT INTO detalle_pedido (id_detalle, id_pedido, id_catalogo, cantidad, precio_unitario) VALUES
    (1, 1, 1, 1, 120.00),
    (2, 1, 2, 1,  65.00),
    (3, 2, 6, 1,  90.00)
ON CONFLICT (id_detalle) DO NOTHING;

-- ==========================================
-- 3. SINCRONIZAR SECUENCIAS DE AUTOINCREMENTO
-- ==========================================
SELECT setval('categoria_id_categoria_seq', (SELECT MAX(id_categoria) FROM categoria));
SELECT setval('profesor_id_profesor_seq',   (SELECT MAX(id_profesor)  FROM profesor));
SELECT setval('catalogo_id_catalogo_seq',   (SELECT MAX(id_catalogo)  FROM catalogo));
SELECT setval('usuario_id_usuario_seq',     (SELECT MAX(id_usuario)   FROM usuario));
SELECT setval('pedido_id_pedido_seq',       (SELECT MAX(id_pedido)    FROM pedido));
SELECT setval('detalle_pedido_id_detalle_seq', (SELECT MAX(id_detalle) FROM detalle_pedido));