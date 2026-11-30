-- =====================================================================
--  SkyVoyage - FILE 3 of 4 : DUMMY / SEED DATA
--  Run after 02_views_procedures_triggers.sql
--
--  Demo login  ->  email: demo@skyvoyage.com   password: password123
-- =====================================================================
USE skyvoyage;

-- MySQL Workbench blocks UPDATE/DELETE without a key column in WHERE ("safe updates").
-- The seed procedures below need those, so switch it off for this session.
SET SQL_SAFE_UPDATES = 0;

-- ---------------------------------------------------------------------
-- AIRPORTS (24 cities on 6 continents)
-- ---------------------------------------------------------------------
INSERT INTO airports (iata_code, airport_name, city, country, continent, latitude, longitude, timezone, image_url) VALUES
('KHI','Jinnah International Airport','Karachi','Pakistan','Asia',24.906500,67.160800,'Asia/Karachi','img/cities/karachi.jpg'),
('LHE','Allama Iqbal International Airport','Lahore','Pakistan','Asia',31.521600,74.403600,'Asia/Karachi','https://images.unsplash.com/photo-1567604130959-7ea7ab2a7807?w=800'),
('ISB','Islamabad International Airport','Islamabad','Pakistan','Asia',33.549100,72.825700,'Asia/Karachi','img/cities/islamabad.jpg'),
('DXB','Dubai International Airport','Dubai','United Arab Emirates','Asia',25.253200,55.365700,'Asia/Dubai','https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=800'),
('AUH','Zayed International Airport','Abu Dhabi','United Arab Emirates','Asia',24.433000,54.651100,'Asia/Dubai','https://images.unsplash.com/photo-1512632578888-169bbbc64f33?w=800'),
('DOH','Hamad International Airport','Doha','Qatar','Asia',25.273100,51.608100,'Asia/Qatar','https://images.unsplash.com/photo-1559564484-e48b3e040ff4?w=800'),
('JED','King Abdulaziz International Airport','Jeddah','Saudi Arabia','Asia',21.679600,39.156500,'Asia/Riyadh','https://images.unsplash.com/photo-1586724237569-f3d0c1dee8c6?w=800'),
('IST','Istanbul Airport','Istanbul','Turkey','Europe',41.275300,28.751900,'Europe/Istanbul','https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?w=800'),
('LHR','Heathrow Airport','London','United Kingdom','Europe',51.470000,-0.454300,'Europe/London','https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=800'),
('CDG','Charles de Gaulle Airport','Paris','France','Europe',49.009700,2.547900,'Europe/Paris','https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=800'),
('FRA','Frankfurt Airport','Frankfurt','Germany','Europe',50.037900,8.562200,'Europe/Berlin','https://images.unsplash.com/photo-1564221710304-0b37c8b9d729?w=800'),
('FCO','Leonardo da Vinci-Fiumicino Airport','Rome','Italy','Europe',41.800300,12.238900,'Europe/Rome','https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=800'),
('JFK','John F. Kennedy International Airport','New York','United States','North America',40.641300,-73.778100,'America/New_York','https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=800'),
('LAX','Los Angeles International Airport','Los Angeles','United States','North America',33.941600,-118.408500,'America/Los_Angeles','https://images.unsplash.com/photo-1534190760961-74e8c1c5c3da?w=800'),
('YYZ','Toronto Pearson International Airport','Toronto','Canada','North America',43.677700,-79.624800,'America/Toronto','https://images.unsplash.com/photo-1517090504586-fde19ea6066f?w=800'),
('GRU','Sao Paulo-Guarulhos International Airport','Sao Paulo','Brazil','South America',-23.435600,-46.473100,'America/Sao_Paulo','https://images.unsplash.com/photo-1543059080-f9b1272213d5?w=800'),
('CPT','Cape Town International Airport','Cape Town','South Africa','Africa',-33.971500,18.602100,'Africa/Johannesburg','https://images.unsplash.com/photo-1580060839134-75a5edca2e99?w=800'),
('SIN','Singapore Changi Airport','Singapore','Singapore','Asia',1.364400,103.991500,'Asia/Singapore','https://images.unsplash.com/photo-1525625293386-3f8f99389edd?w=800'),
('BKK','Suvarnabhumi Airport','Bangkok','Thailand','Asia',13.690000,100.750100,'Asia/Bangkok','https://images.unsplash.com/photo-1508009603885-50cf7c579365?w=800'),
('HKG','Hong Kong International Airport','Hong Kong','Hong Kong','Asia',22.308000,113.918500,'Asia/Hong_Kong','https://images.unsplash.com/photo-1536599018102-9f803c140fc1?w=800'),
('HND','Haneda Airport','Tokyo','Japan','Asia',35.549400,139.779800,'Asia/Tokyo','https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=800'),
('MLE','Velana International Airport','Male','Maldives','Asia',4.191800,73.529000,'Indian/Maldives','https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=800'),
('DPS','Ngurah Rai International Airport','Bali','Indonesia','Asia',-8.748200,115.167200,'Asia/Makassar','https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800'),
('SYD','Sydney Kingsford Smith Airport','Sydney','Australia','Oceania',-33.939900,151.175300,'Australia/Sydney','https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?w=800');

-- ---------------------------------------------------------------------
-- AIRLINES
-- ---------------------------------------------------------------------
INSERT INTO airlines (iata_code, airline_name, country, alliance, brand_color, rating, founded_year) VALUES
('EK','Emirates','United Arab Emirates','None','#d71921',4.7,1985),
('QR','Qatar Airways','Qatar','oneworld','#5c0632',4.8,1993),
('PK','Pakistan International Airlines','Pakistan','None','#006a4e',3.6,1955),
('TK','Turkish Airlines','Turkey','Star Alliance','#c8102e',4.5,1933),
('BA','British Airways','United Kingdom','oneworld','#075aaa',4.2,1974),
('LH','Lufthansa','Germany','Star Alliance','#05164d',4.3,1953),
('SQ','Singapore Airlines','Singapore','Star Alliance','#f99f1c',4.8,1947),
('DL','Delta Air Lines','United States','SkyTeam','#c01933',4.2,1925),
('EY','Etihad Airways','United Arab Emirates','None','#bd8b13',4.5,2003),
('CX','Cathay Pacific','Hong Kong','oneworld','#006564',4.5,1946),
('AF','Air France','France','SkyTeam','#002157',4.2,1933),
('QF','Qantas','Australia','oneworld','#e0001b',4.4,1920);

-- ---------------------------------------------------------------------
-- AIRCRAFT MODELS (cabin layouts drive the seat map)
-- ---------------------------------------------------------------------
-- every airline logo is stored in frontend/img/airlines/<IATA code>.png
UPDATE airlines SET logo_url = CONCAT('img/airlines/', iata_code, '.png');

-- ---------------------------------------------------------------------
INSERT INTO aircraft_models (manufacturer, model_name, body_type, engine_count, range_km, cruise_speed_kmh, length_m, wingspan_m,
                             first_rows, first_layout, business_rows, business_layout, economy_rows, economy_layout) VALUES
('Airbus', 'A320neo',   'Narrow-body', 2,  6300, 833, 37.57, 35.80, 0, NULL,    3, '2-2',   24, '3-3'),
('Boeing', '737-800',   'Narrow-body', 2,  5436, 842, 39.50, 35.79, 0, NULL,    4, '2-2',   25, '3-3'),
('Boeing', '777-300ER', 'Wide-body',   2, 13650, 905, 73.86, 64.80, 2, '1-2-1', 7, '2-2-2', 28, '3-4-3'),
('Airbus', 'A380-800',  'Wide-body',   4, 15200, 903, 72.72, 79.75, 3, '1-2-1', 8, '2-2-2', 30, '3-4-3'),
('Boeing', '787-9',     'Wide-body',   2, 14140, 903, 62.81, 60.12, 0, NULL,    7, '1-2-1', 26, '3-3-3'),
('Airbus', 'A350-900',  'Wide-body',   2, 15000, 903, 66.80, 64.75, 0, NULL,    8, '1-2-1', 27, '3-3-3'),
('Airbus', 'A321neo',   'Narrow-body', 2,  7400, 833, 44.51, 35.80, 0, NULL,    4, '2-2',   28, '3-3');

-- ---------------------------------------------------------------------
-- AIRCRAFT (2 per airline: one wide-body, one narrow-body or long-range)
-- ---------------------------------------------------------------------
INSERT INTO aircraft (airline_id, model_id, registration_no, manufactured_year, has_wifi, has_entertainment) VALUES
(1, 4, 'A6-EOA', 2016, TRUE,  TRUE),  (1, 3, 'A6-EGO', 2013, TRUE,  TRUE),
(2, 3, 'A7-BEA', 2015, TRUE,  TRUE),  (2, 6, 'A7-ALA', 2018, TRUE,  TRUE),
(3, 3, 'AP-BMG', 2008, FALSE, TRUE),  (3, 1, 'AP-BLW', 2019, FALSE, FALSE),
(4, 3, 'TC-JJU', 2014, TRUE,  TRUE),  (4, 7, 'TC-LTA', 2021, TRUE,  FALSE),
(5, 3, 'G-STBA', 2016, TRUE,  TRUE),  (5, 5, 'G-ZBKA', 2017, TRUE,  TRUE),
(6, 6, 'D-AIXA', 2017, TRUE,  TRUE),  (6, 1, 'D-AINA', 2018, TRUE,  FALSE),
(7, 4, '9V-SKA', 2011, TRUE,  TRUE),  (7, 6, '9V-SMA', 2016, TRUE,  TRUE),
(8, 6, 'N501DN', 2017, TRUE,  TRUE),  (8, 2, 'N3730B', 2012, TRUE,  TRUE),
(9, 5, 'A6-BLA', 2016, TRUE,  TRUE),  (9, 1, 'A6-EIA', 2020, TRUE,  FALSE),
(10, 3, 'B-KPA', 2010, TRUE,  TRUE),  (10, 6, 'B-LRA', 2016, TRUE,  TRUE),
(11, 3, 'F-GSQA', 2012, TRUE, TRUE),  (11, 1, 'F-HBNA', 2019, TRUE, FALSE),
(12, 4, 'VH-OQA', 2008, TRUE, TRUE),  (12, 5, 'VH-ZNA', 2018, TRUE, TRUE);

-- Generate every seat of every aircraft from its model layout
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_seed_all_seats $$
CREATE PROCEDURE sp_seed_all_seats()
BEGIN
    DECLARE v_id INT DEFAULT 1;
    DECLARE v_max INT;
    SELECT MAX(aircraft_id) INTO v_max FROM aircraft;
    WHILE v_id <= v_max DO
        CALL sp_generate_seats(v_id);
        SET v_id = v_id + 1;
    END WHILE;
END $$
DELIMITER ;
CALL sp_seed_all_seats();
DROP PROCEDURE sp_seed_all_seats;

-- ---------------------------------------------------------------------
-- ROUTES (daily schedules). Airport ids follow the insert order above:
--  1 KHI  2 LHE  3 ISB  4 DXB  5 AUH  6 DOH  7 JED  8 IST  9 LHR 10 CDG 11 FRA 12 FCO
-- 13 JFK 14 LAX 15 YYZ 16 GRU 17 CPT 18 SIN 19 BKK 20 HKG 21 HND 22 MLE 23 DPS 24 SYD
-- ---------------------------------------------------------------------
INSERT INTO routes (airline_id, flight_number, origin_airport_id, destination_airport_id, departure_time_local, duration_minutes, distance_km) VALUES
-- Emirates
(1,'EK601', 1, 4,'04:30',125, 1205), (1,'EK600', 4, 1,'21:45',120, 1205),
(1,'EK623', 2, 4,'09:20',200, 1980), (1,'EK001', 4, 9,'07:45',460, 5500),
(1,'EK002', 9, 4,'14:15',420, 5500), (1,'EK201', 4,13,'08:30',840,11020),
(1,'EK414', 4,24,'10:15',830,12040), (1,'EK652', 4,22,'15:30',270, 3110),
-- Qatar Airways
(2,'QR633', 3, 6,'03:40',230, 2360), (2,'QR632', 6, 3,'20:10',210, 2360),
(2,'QR39',  6,10,'07:50',420, 4970), (2,'QR830', 6,19,'19:55',390, 4880),
(2,'QR773', 6,16,'08:10',900,11920), (2,'QR1369',6,17,'09:10',600, 8000),
(2,'QR611', 1, 6,'05:15',160, 1590),
-- PIA
(3,'PK300', 1, 3,'07:00',115, 1140), (3,'PK301', 3, 1,'11:30',115, 1140),
(3,'PK303', 2, 1,'09:00',105, 1020), (3,'PK304', 1, 2,'18:30',105, 1020),
(3,'PK785', 3, 9,'10:30',500, 6060), (3,'PK786', 9, 3,'18:00',470, 6060),
(3,'PK741', 1, 7,'03:00',270, 3130),
-- Turkish Airlines
(4,'TK1',   8,13,'13:55',660, 8070), (4,'TK709', 1, 8,'06:35',390, 4070),
(4,'TK708', 8, 1,'20:45',330, 4070), (4,'TK1861',8,12,'08:10',155, 1380),
(4,'TK715', 2, 8,'07:15',360, 3680),
-- British Airways
(5,'BA117', 9,13,'08:20',470, 5540), (5,'BA112',13, 9,'18:30',410, 5540),
(5,'BA304', 9,10,'09:20', 75,  345), (5,'BA59',  9,17,'17:05',690, 9680),
-- Lufthansa
(6,'LH900',11, 9,'07:30', 95,  655), (6,'LH400',11,13,'10:15',530, 6200),
(6,'LH778',11,18,'21:55',735,10260), (6,'LH230',11,12,'12:40',120,  960),
-- Singapore Airlines
(7,'SQ634',18,21,'09:40',410, 5330), (7,'SQ221',18,24,'20:40',470, 6300),
(7,'SQ322',18, 9,'23:35',830,10880), (7,'SQ938',18,23,'07:35',165, 1670),
-- Delta
(8,'DL423',13,14,'08:00',380, 3980), (8,'DL424',14,13,'13:00',330, 3980),
(8,'DL5810',13,15,'16:30',100, 590), (8,'DL264',13,10,'22:00',430, 5840),
-- Etihad
(9,'EY202', 5, 1,'22:15',125, 1240), (9,'EY234', 3, 5,'04:10',200, 2060),
(9,'EY402', 5,19,'08:55',380, 4880), (9,'EY276', 5,22,'10:05',250, 2900),
-- Cathay Pacific
(10,'CX548',20,21,'08:25',250, 2900), (10,'CX101',20,24,'20:15',540, 7380),
(10,'CX701',20,19,'10:45',170, 1690), (10,'CX616',19,20,'15:20',160, 1690),
-- Air France
(11,'AF006',10,13,'10:30',495, 5840), (11,'AF1004',10,12,'07:15',125, 1100),
(11,'AF454',10,16,'23:20',690, 9400), (11,'AF1680',10,8,'11:45',210, 2250),
-- Qantas
(12,'QF11', 24,14,'11:40',805,12050), (12,'QF1',  24,18,'15:55',495, 6300),
(12,'QF25', 24,21,'10:10',585, 7820), (12,'QF43', 24,23,'12:30',375, 4600);

-- One flight per route per day: 2 days in the past + 21 days ahead
CALL sp_generate_flights(CURDATE() - INTERVAL 2 DAY, 23);

-- ---------------------------------------------------------------------
-- USERS  (all passwords = password123, stored as bcrypt hashes)
-- ---------------------------------------------------------------------
INSERT INTO users (first_name, last_name, email, password_hash, phone, date_of_birth, gender, nationality,
                   passport_number, passport_expiry, address, city, country, role) VALUES
('Alex',  'Morgan', 'demo@skyvoyage.com',  '$2a$10$2C62mDfIjTNeZoAzKffzrOtGA9tVVNxjftiPClfTx0VqxhGmDs8.6', '+92 300 1234567', '2001-04-12', 'Male',   'Pakistani', 'AB1234567', '2030-06-30', '12 Clifton Block 5', 'Karachi',  'Pakistan', 'customer'),
('Admin', 'User',   'admin@skyvoyage.com', '$2a$10$2C62mDfIjTNeZoAzKffzrOtGA9tVVNxjftiPClfTx0VqxhGmDs8.6', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'admin'),
('Sara',  'Ahmed',  'sara@example.com',    '$2a$10$2C62mDfIjTNeZoAzKffzrOtGA9tVVNxjftiPClfTx0VqxhGmDs8.6', '+92 321 5550101', '1995-09-03', 'Female', 'Pakistani', 'CD7654321', '2029-01-15', NULL, 'Lahore',   'Pakistan', 'customer'),
('John',  'Carter', 'john@example.com',    '$2a$10$2C62mDfIjTNeZoAzKffzrOtGA9tVVNxjftiPClfTx0VqxhGmDs8.6', '+1 212 555 0199',  '1988-02-21', 'Male',   'American',  'US9988776', '2031-11-02', NULL, 'New York', 'United States', 'customer'),
('Mei',   'Lin',    'mei@example.com',     '$2a$10$2C62mDfIjTNeZoAzKffzrOtGA9tVVNxjftiPClfTx0VqxhGmDs8.6', '+65 8123 4567',    '1992-07-30', 'Female', 'Singaporean','SG4455667','2028-08-19', NULL, 'Singapore','Singapore', 'customer');

-- ---------------------------------------------------------------------
-- HOTELS (+ 3 room types each, generated from a template)
-- ---------------------------------------------------------------------
INSERT INTO hotels (hotel_name, airport_id, address, star_rating, guest_rating, description, amenities, image_url) VALUES
('Marina Pearl Resort',        4, 'Dubai Marina, Dubai',               5, 9.1, 'Beachfront towers with skyline views, infinity pool and private beach.', 'Pool,Spa,Beach,WiFi,Gym,Restaurant', 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800'),
('Desert Rose Downtown',       4, 'Sheikh Zayed Road, Dubai',          4, 8.6, 'Modern city hotel five minutes from Burj Khalifa.',                       'Pool,WiFi,Gym,Restaurant',            'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=800'),
('The Thames Crown',           9, 'Westminster Bridge Rd, London',     5, 9.0, 'Classic British luxury beside the river and the London Eye.',             'Spa,WiFi,Bar,Restaurant,Gym',         'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=800'),
('Covent Garden Loft',         9, 'Long Acre, London',                 3, 8.2, 'Stylish budget rooms in the heart of the West End.',                       'WiFi,Bar',                            'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800'),
('Le Petit Montmartre',       10, 'Rue Lepic, Paris',                  4, 8.8, 'Boutique hotel with Eiffel Tower views from the rooftop terrace.',         'WiFi,Bar,Breakfast',                  'https://images.unsplash.com/photo-1445019980597-93fa8acb246c?w=800'),
('Bosphorus Palace',           8, 'Ciragan Cd., Istanbul',             5, 9.2, 'Ottoman palace on the Bosphorus with a hammam spa.',                       'Pool,Spa,WiFi,Restaurant,Gym',        'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?w=800'),
('Manhattan Skyline Suites',  13, '5th Avenue, New York',              4, 8.5, 'Suites above Midtown, walking distance to Central Park.',                  'WiFi,Gym,Bar',                        'https://images.unsplash.com/photo-1564501049412-61c2a3083791?w=800'),
('Marina Bay Lights',         18, 'Bayfront Ave, Singapore',           5, 9.3, 'Iconic hotel with a rooftop infinity pool over the bay.',                  'Pool,Spa,WiFi,Gym,Restaurant,Bar',    'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=800'),
('Chao Phraya Riverside',     19, 'Charoen Krung Rd, Bangkok',         4, 8.7, 'Riverside rooms, Thai spa and free boat shuttle.',                         'Pool,Spa,WiFi,Restaurant',            'https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?w=800'),
('Shibuya Garden Hotel',      21, 'Dogenzaka, Tokyo',                  4, 8.9, 'Calm Japanese design in the middle of Shibuya.',                           'WiFi,Restaurant,Onsen',               'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=800'),
('Coral Lagoon Villas',       22, 'North Male Atoll, Maldives',        5, 9.6, 'Overwater villas with glass floors and private decks.',                    'Pool,Spa,Beach,WiFi,Diving,Restaurant','https://images.unsplash.com/photo-1573843981267-be1999ff37cd?w=800'),
('Ubud Jungle Retreat',       23, 'Jl. Raya Ubud, Bali',               4, 9.0, 'Villas with private pools surrounded by rice terraces.',                   'Pool,Spa,WiFi,Yoga,Breakfast',        'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800'),
('Harbour View Sydney',       24, 'Circular Quay, Sydney',             5, 9.1, 'Rooms facing the Opera House and Harbour Bridge.',                         'Pool,WiFi,Gym,Bar,Restaurant',        'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800'),
('Clifton Seaside Hotel',      1, 'Clifton Block 4, Karachi',          4, 8.1, 'Sea-facing rooms close to Do Darya and Sea View.',                         'Pool,WiFi,Restaurant,Gym',            'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=800'),
('Lahore Heritage Inn',        2, 'Mall Road, Lahore',                 4, 8.4, 'Mughal-inspired hotel near the Walled City and food street.',              'WiFi,Restaurant,Breakfast',           'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=800'),
('Margalla Hills Lodge',       3, 'F-7 Markaz, Islamabad',             5, 8.8, 'Quiet luxury at the foot of the Margalla Hills.',                          'Pool,Spa,WiFi,Gym,Restaurant',        'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?w=800');

-- every hotel gets Standard, Deluxe and Suite rooms; price scales with stars
INSERT INTO room_types (hotel_id, type_name, max_guests, bed_type, price_per_night, total_rooms)
SELECT h.hotel_id, t.type_name, t.max_guests, t.bed_type,
       ROUND(t.base_price * (0.6 + h.star_rating * 0.25)) - 0.01,
       t.total_rooms
FROM hotels h
CROSS JOIN (
    SELECT 'Standard Room' AS type_name, 2 AS max_guests, 'Queen bed'        AS bed_type,  70 AS base_price, 20 AS total_rooms
    UNION ALL SELECT 'Deluxe King',   2, 'King bed',         110, 12
    UNION ALL SELECT 'Family Suite',  4, 'King + 2 singles', 190,  5
) t;

-- ---------------------------------------------------------------------
-- RANDOM BOOKINGS by other travellers, so every flight already has some
-- red (booked) seats in the seat map. Each flight gets 15%-45% occupancy.
-- ---------------------------------------------------------------------
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_seed_random_bookings $$
CREATE PROCEDURE sp_seed_random_bookings()
BEGIN
    DECLARE v_done      INT DEFAULT 0;
    DECLARE v_flight_id INT UNSIGNED;
    DECLARE v_user_id   INT UNSIGNED;
    DECLARE v_booking   INT UNSIGNED;
    DECLARE v_ratio     DOUBLE;
    DECLARE v_ticket_no BIGINT DEFAULT 1760000000000;
    DECLARE cur CURSOR FOR
        SELECT f.flight_id, u.user_id
        FROM flights f
        CROSS JOIN users u
        WHERE u.email IN ('sara@example.com','john@example.com','mei@example.com');
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = 1;

    OPEN cur;
    read_loop: LOOP
        FETCH cur INTO v_flight_id, v_user_id;
        IF v_done THEN LEAVE read_loop; END IF;

        INSERT INTO bookings (booking_reference, user_id, booking_type, status, contact_email, created_at)
        SELECT fn_generate_reference(), v_user_id, 'Flight', 'Confirmed', email,
               NOW() - INTERVAL FLOOR(RAND() * 20 + 4) DAY
        FROM users WHERE user_id = v_user_id;
        SET v_booking = LAST_INSERT_ID();
        SET v_ratio = (0.15 + RAND() * 0.30) / 3;   -- 3 travellers share the occupancy

        INSERT IGNORE INTO tickets (ticket_number, booking_id, flight_id, seat_id,
                                    passenger_first_name, passenger_last_name, passenger_type, price)
        SELECT v_ticket_no + ROW_NUMBER() OVER (ORDER BY sm.seat_id),
               v_booking, v_flight_id, sm.seat_id,
               ELT(1 + FLOOR(RAND() * 10), 'Ali','Fatima','James','Aisha','Omar','Emma','Hamza','Zara','Liam','Noor'),
               ELT(1 + FLOOR(RAND() * 8),  'Khan','Smith','Hussain','Brown','Raza','Garcia','Malik','Chen'),
               'Adult',
               CASE sm.seat_class WHEN 'First' THEN f.price_first WHEN 'Business' THEN f.price_business ELSE f.price_economy END
        FROM flights f
        JOIN seats sm ON sm.aircraft_id = f.aircraft_id
        WHERE f.flight_id = v_flight_id
          AND RAND() < v_ratio;

        SET v_ticket_no = v_ticket_no + 500;
    END LOOP;
    CLOSE cur;

    -- booking totals = sum of their tickets; drop bookings that got no seat
    UPDATE bookings b
    JOIN (SELECT booking_id, SUM(price) AS total FROM tickets GROUP BY booking_id) t ON t.booking_id = b.booking_id
    SET b.total_amount = t.total;
    DELETE FROM bookings WHERE booking_type = 'Flight' AND total_amount = 0;

    -- mark bookings for flights that already landed as Completed
    UPDATE bookings b
    JOIN tickets t ON t.booking_id = b.booking_id
    JOIN flights f ON f.flight_id = t.flight_id
    SET b.status = 'Completed'
    WHERE f.status = 'Arrived';

    -- one payment per booking
    INSERT INTO payments (booking_id, amount, payment_method, card_last_four, transaction_ref, status, paid_at)
    SELECT b.booking_id, b.total_amount,
           ELT(1 + b.booking_id % 3, 'Credit Card', 'Debit Card', 'PayPal'),
           IF(b.booking_id % 3 = 2, NULL, LPAD(b.booking_id % 10000, 4, '0')),
           CONCAT('TXN', LPAD(b.booking_id, 10, '0')),
           'Paid', b.created_at
    FROM bookings b;
END $$
DELIMITER ;

CALL sp_seed_random_bookings();
DROP PROCEDURE sp_seed_random_bookings;

-- ---------------------------------------------------------------------
-- DEMO USER's own history: one finished trip, one upcoming trip,
-- one hotel stay and two favourite destinations.
-- ---------------------------------------------------------------------
-- (a) completed Karachi -> Dubai trip (first past EK601 flight)
INSERT INTO bookings (booking_reference, user_id, booking_type, total_amount, status, contact_email, contact_phone, created_at)
VALUES ('SKY7DX', 1, 'Flight', 0, 'Completed', 'demo@skyvoyage.com', '+92 300 1234567', NOW() - INTERVAL 20 DAY);
SET @b1 = LAST_INSERT_ID();
SET @f1 = (SELECT f.flight_id FROM flights f JOIN routes r ON r.route_id = f.route_id
           WHERE r.flight_number = 'EK601' AND f.departure_datetime < NOW() ORDER BY f.departure_datetime LIMIT 1);
INSERT INTO tickets (ticket_number, booking_id, flight_id, seat_id, passenger_first_name, passenger_last_name, passenger_dob, passport_number, price)
SELECT '1769000000001', @b1, @f1, s.seat_id, 'Alex', 'Morgan', '2001-04-12', 'AB1234567', f.price_economy
FROM flights f JOIN seats s ON s.aircraft_id = f.aircraft_id
WHERE f.flight_id = @f1 AND s.seat_class = 'Economy'
  AND s.seat_id NOT IN (SELECT seat_id FROM tickets WHERE flight_id = @f1 AND status <> 'Cancelled')
ORDER BY s.is_window DESC, s.seat_row LIMIT 1;

-- (b) upcoming Karachi -> Istanbul trip in 6 days, 2 passengers side by side
INSERT INTO bookings (booking_reference, user_id, booking_type, total_amount, status, contact_email, contact_phone)
VALUES ('SKY4TK', 1, 'Flight', 0, 'Confirmed', 'demo@skyvoyage.com', '+92 300 1234567');
SET @b2 = LAST_INSERT_ID();
SET @f2 = (SELECT f.flight_id FROM flights f JOIN routes r ON r.route_id = f.route_id
           WHERE r.flight_number = 'TK709' AND DATE(f.departure_datetime) = CURDATE() + INTERVAL 6 DAY);
-- free up two business seats for the demo user, then book them
UPDATE tickets t JOIN seats s ON s.seat_id = t.seat_id
SET t.status = 'Cancelled'
WHERE t.flight_id = @f2 AND s.seat_number IN ('4A','4B');
INSERT INTO tickets (ticket_number, booking_id, flight_id, seat_id, passenger_first_name, passenger_last_name, passenger_dob, passport_number, meal_preference, price)
SELECT IF(s.seat_letter = 'A', '1769000000002', '1769000000003'), @b2, @f2, s.seat_id,
       IF(s.seat_letter = 'A', 'Alex', 'Sam'), 'Morgan', IF(s.seat_letter = 'A', '2001-04-12', '2004-10-05'),
       IF(s.seat_letter = 'A', 'AB1234567', 'AB7654321'), 'Halal', f.price_business
FROM flights f JOIN seats s ON s.aircraft_id = f.aircraft_id
WHERE f.flight_id = @f2 AND s.seat_number IN ('4A','4B');

UPDATE bookings b JOIN (SELECT booking_id, SUM(price) total FROM tickets GROUP BY booking_id) t ON t.booking_id = b.booking_id
SET b.total_amount = t.total WHERE b.booking_id IN (@b1, @b2);

-- (c) hotel stay in Istanbul matching the trip
INSERT INTO bookings (booking_reference, user_id, booking_type, total_amount, status, contact_email)
VALUES ('SKYH01', 1, 'Hotel', 0, 'Confirmed', 'demo@skyvoyage.com');
SET @b3 = LAST_INSERT_ID();
INSERT INTO hotel_reservations (booking_id, room_type_id, check_in_date, check_out_date, rooms_booked, guests, price)
SELECT @b3, rt.room_type_id, CURDATE() + INTERVAL 6 DAY, CURDATE() + INTERVAL 10 DAY, 1, 2, rt.price_per_night * 4
FROM room_types rt JOIN hotels h ON h.hotel_id = rt.hotel_id
WHERE h.hotel_name = 'Bosphorus Palace' AND rt.type_name = 'Deluxe King';
UPDATE bookings SET total_amount = (SELECT price FROM hotel_reservations WHERE booking_id = @b3) WHERE booking_id = @b3;

INSERT INTO payments (booking_id, amount, payment_method, card_last_four, transaction_ref, status)
SELECT booking_id, total_amount, 'Credit Card', '4242', CONCAT('TXNDEMO', booking_id), 'Paid'
FROM bookings WHERE booking_id IN (@b1, @b2, @b3);

INSERT INTO favorites (user_id, airport_id) VALUES (1, 22), (1, 21), (1, 10);
