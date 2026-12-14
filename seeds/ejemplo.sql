-- Datos de ejemplo SOLO para probar en local (npm run db:seed:local)
DELETE FROM reservations; DELETE FROM gifts; DELETE FROM songs; DELETE FROM playlist; DELETE FROM sqlite_sequence;

INSERT INTO gifts (id, title, description, url, image_url, price_cents, store, quantity, category, sort) VALUES
(1, 'Cafetera espresso', 'Para los cafés de cada mañana.', 'https://www.elcorteingles.es/', 'https://images.unsplash.com/photo-1570222094114-d054a817e56b?w=800&q=70', 24990, 'El Corte Inglés', 1, 'Cocina', 1),
(2, 'Batería de cocina', 'Ollas y sartenes de acero inoxidable.', 'https://www.ikea.com/es/es/', 'https://images.unsplash.com/photo-1556911220-bff31c812dba?w=800&q=70', 18900, 'IKEA', 1, 'Cocina', 2),
(3, 'Juego de copas de cristal', 'Copas de vino. Se pueden regalar por unidades.', 'https://www.zarahome.com/', NULL, 1290, 'Zara Home', 6, 'Mesa', 3),
(4, 'Set de tazas de café', 'Cuatro tazas de cerámica artesanal.', 'https://www.zarahome.com/', 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800&q=70', 3990, 'Zara Home', 1, 'Mesa', 4),
(5, 'Juego de sábanas de lino', 'Para cama de 150.', 'https://www.zarahome.com/', 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=800&q=70', 8995, 'Zara Home', 1, 'Dormitorio', 5),
(6, 'Lámpara de pie', 'Para el rincón de lectura del salón.', 'https://www.ikea.com/es/es/', 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&q=70', 7900, 'IKEA', 1, 'Hogar', 6),
(7, 'Batidora de vaso', NULL, 'https://www.amazon.es/', 'https://images.unsplash.com/photo-1585515320310-259814833e62?w=800&q=70', 6999, 'Amazon', 1, 'Cocina', 7),
(8, 'Excursión en la luna de miel', 'Aportaciones de 50 € para una excursión durante el viaje.', NULL, 'https://images.unsplash.com/photo-1503220317375-aaad61436b1b?w=800&q=70', 5000, NULL, 10, 'Luna de miel', 8),
(9, 'Cena romántica en el viaje', 'Una cena especial durante la luna de miel.', NULL, 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&q=70', 12000, NULL, 1, 'Luna de miel', 9),
(10, 'Sofá para el salón', 'Aportaciones de 100 € para nuestro primer sofá.', 'https://www.maisonsdumonde.com/', 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&q=70', 10000, 'Maisons du Monde', 8, 'Hogar', 10);

INSERT INTO reservations (gift_id, name, message, quantity) VALUES
(5, 'Tía Carmen', '¡Que seáis muy felices!', 1),
(3, 'Familia García', NULL, 4),
(7, 'Pablo y Lucía', 'Para los smoothies de después del gimnasio 😄', 1),
(8, 'Compañeros de trabajo', 'Disfrutad del viaje', 3),
(8, 'Abuela Rosa', NULL, 1),
(10, 'Primos de Lima', 'Con mucho cariño desde Perú', 2);

-- Música de ejemplo
INSERT INTO songs (title, artist, artwork_url, link_url, source, dedupe_key, requested_by, votes, status, created_at) VALUES
('Vivir Mi Vida', 'Marc Anthony', 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/f7/24/ce/f724ce48-4d0d-0cbc-3493-3d935142e5e6/886443947238.jpg/200x200bb.jpg', NULL, 'itunes', 'vivir mi vida|marc anthony', 'Tía Carmen', 14, 'pending', datetime('now', '-40 minutes')),
('Dancing Queen', 'ABBA', 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/c5/3d/97/c53d978b-4433-743e-7a4b-e01942cd33ee/00602517784154.rgb.jpg/200x200bb.jpg', NULL, 'itunes', 'dancing queen|abba', 'Pablo', 9, 'pending', datetime('now', '-25 minutes')),
('Tusa', 'KAROL G & Nicki Minaj', NULL, NULL, 'itunes', 'tusa|karol g nicki minaj', 'Lucía', 7, 'played', datetime('now', '-2 hours')),
('Mi Gente', 'J Balvin & Willy William', 'https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/64/c1/30/64c1308e-c891-6492-12d2-292c73257047/17UM1IM08035.rgb.jpg/200x200bb.jpg', NULL, 'itunes', 'mi gente|j balvin willy william', 'Primos de Lima', 5, 'pending', datetime('now', '-10 minutes')),
('Cumbia de la boda (versión del pueblo)', 'Grupo local', NULL, 'https://www.youtube.com/watch?v=kJQP7kiw5Fk', 'youtube', 'cumbia de la boda|grupo local', 'Abuela Rosa', 3, 'pending', datetime('now', '-5 minutes'));

INSERT INTO playlist (kind, moment, title, artist) VALUES
('must', 'Entrada a la ceremonia', 'Canon in D', 'Johann Pachelbel'),
('must', 'Primer baile', 'Perfect', 'Ed Sheeran'),
('must', 'Tarta', 'Sugar', 'Maroon 5'),
('must', 'Fiesta', 'Suavemente', 'Elvis Crespo'),
('avoid', NULL, 'La Macarena', 'Los del Río');
