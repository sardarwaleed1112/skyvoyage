-- =====================================================================
--  SkyVoyage - FILE 2 of 4 : VIEWS, FUNCTIONS, STORED PROCEDURES, TRIGGERS
--  Run after 01_schema.sql
-- =====================================================================
USE skyvoyage;

-- =====================================================================
--  VIEWS
-- =====================================================================

-- Every flight with its airline, airports, aircraft and live seat counts.
-- The API's flight search reads from this view.
CREATE OR REPLACE VIEW v_flight_details AS
SELECT
    f.flight_id,
    r.flight_number,
    al.airline_id,
    al.airline_name,
    al.iata_code            AS airline_code,
    al.brand_color          AS airline_color,
    al.rating               AS airline_rating,
    o.iata_code             AS origin_code,
    o.city                  AS origin_city,
    o.country               AS origin_country,
    o.airport_name          AS origin_airport,
    d.airport_id            AS destination_airport_id,
    d.iata_code             AS destination_code,
    d.city                  AS destination_city,
    d.country               AS destination_country,
    d.airport_name          AS destination_airport,
    d.image_url             AS destination_image,
    f.departure_datetime,
    f.arrival_datetime,
    r.duration_minutes,
    r.distance_km,
    f.terminal,
    f.gate,
    f.status,
    f.price_economy,
    f.price_business,
    f.price_first,
    ac.aircraft_id,
    ac.registration_no,
    ac.has_wifi,
    ac.has_entertainment,
    CONCAT(m.manufacturer, ' ', m.model_name) AS aircraft_model,
    (SELECT COUNT(*) FROM seats s WHERE s.aircraft_id = ac.aircraft_id)                 AS total_seats,
    (SELECT COUNT(*) FROM tickets t WHERE t.flight_id = f.flight_id
                                      AND t.status <> 'Cancelled')                      AS booked_seats
FROM flights f
JOIN routes          r  ON r.route_id   = f.route_id
JOIN airlines        al ON al.airline_id = r.airline_id
JOIN airports        o  ON o.airport_id = r.origin_airport_id
JOIN airports        d  ON d.airport_id = r.destination_airport_id
JOIN aircraft        ac ON ac.aircraft_id = f.aircraft_id
JOIN aircraft_models m  ON m.model_id   = ac.model_id;

-- One row per booking with a human readable title, used by "My Bookings".
CREATE OR REPLACE VIEW v_booking_summary AS
SELECT
    b.booking_id,
    b.booking_reference,
    b.user_id,
    b.booking_type,
    b.status,
    b.total_amount,
    b.currency,
    b.created_at,
    -- flight bookings
    (SELECT COUNT(*) FROM tickets t WHERE t.booking_id = b.booking_id)  AS passenger_count,
    (SELECT MIN(t.flight_id) FROM tickets t WHERE t.booking_id = b.booking_id) AS flight_id,
    -- hotel bookings
    (SELECT MIN(hr.reservation_id) FROM hotel_reservations hr WHERE hr.booking_id = b.booking_id) AS reservation_id
FROM bookings b;

-- Most booked destinations (for the "Popular destinations" section).
CREATE OR REPLACE VIEW v_popular_destinations AS
SELECT
    d.airport_id,
    d.iata_code,
    d.city,
    d.country,
    d.continent,
    d.image_url,
    COUNT(t.ticket_id)               AS tickets_sold,
    MIN(f.price_economy)             AS cheapest_fare
FROM airports d
JOIN routes  r ON r.destination_airport_id = d.airport_id
JOIN flights f ON f.route_id = r.route_id AND f.departure_datetime > NOW()
LEFT JOIN tickets t ON t.flight_id = f.flight_id AND t.status <> 'Cancelled'
GROUP BY d.airport_id, d.iata_code, d.city, d.country, d.continent, d.image_url;

-- Revenue per airline (an example of an admin / report view).
CREATE OR REPLACE VIEW v_airline_revenue AS
SELECT
    al.airline_name,
    COUNT(t.ticket_id)  AS tickets_sold,
    SUM(t.price)        AS revenue
FROM airlines al
JOIN routes  r ON r.airline_id = al.airline_id
JOIN flights f ON f.route_id   = r.route_id
JOIN tickets t ON t.flight_id  = f.flight_id AND t.status <> 'Cancelled'
GROUP BY al.airline_name;


DELIMITER $$

-- =====================================================================
--  FUNCTIONS
-- =====================================================================

-- Returns a random, unused 6-character booking reference (PNR) like 'K7Q2ZX'.
DROP FUNCTION IF EXISTS fn_generate_reference $$
CREATE FUNCTION fn_generate_reference() RETURNS CHAR(6)
NOT DETERMINISTIC READS SQL DATA
BEGIN
    DECLARE v_chars CHAR(32) DEFAULT 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- no I, O, 0, 1
    DECLARE v_ref   CHAR(6);
    DECLARE v_i     INT;
    REPEAT
        SET v_ref = '';
        SET v_i = 0;
        WHILE v_i < 6 DO
            SET v_ref = CONCAT(v_ref, SUBSTRING(v_chars, FLOOR(1 + RAND() * 32), 1));
            SET v_i = v_i + 1;
        END WHILE;
    UNTIL NOT EXISTS (SELECT 1 FROM bookings WHERE booking_reference = v_ref) END REPEAT;
    RETURN v_ref;
END $$

-- Number of free seats of a given class on a flight.
DROP FUNCTION IF EXISTS fn_available_seats $$
CREATE FUNCTION fn_available_seats(p_flight_id INT UNSIGNED, p_class VARCHAR(10)) RETURNS INT
READS SQL DATA
BEGIN
    DECLARE v_free INT;
    SELECT COUNT(*) INTO v_free
    FROM flights f
    JOIN seats s ON s.aircraft_id = f.aircraft_id AND s.seat_class = p_class
    WHERE f.flight_id = p_flight_id
      AND NOT EXISTS (SELECT 1 FROM tickets t
                      WHERE t.flight_id = f.flight_id
                        AND t.seat_id   = s.seat_id
                        AND t.status   <> 'Cancelled');
    RETURN v_free;
END $$


-- =====================================================================
--  STORED PROCEDURES
-- =====================================================================

-- Creates every seat of one aircraft from its model's cabin layout.
-- Example: economy_layout '3-4-3' with 30 rows -> 300 seats A..K (no I).
DROP PROCEDURE IF EXISTS sp_generate_seats $$
CREATE PROCEDURE sp_generate_seats(IN p_aircraft_id INT UNSIGNED)
BEGIN
    DECLARE v_letters  CHAR(10) DEFAULT 'ABCDEFGHJK';
    DECLARE v_section  INT DEFAULT 1;      -- 1 = First, 2 = Business, 3 = Economy
    DECLARE v_row      INT DEFAULT 1;      -- running row number across the whole cabin
    DECLARE v_r        INT;
    DECLARE v_rows     INT;
    DECLARE v_layout   VARCHAR(10);
    DECLARE v_class    VARCHAR(10);
    DECLARE v_groups   INT;
    DECLARE v_g        INT;
    DECLARE v_gsize    INT;
    DECLARE v_j        INT;
    DECLARE v_pos      INT;
    DECLARE v_total    INT;
    DECLARE v_exit_row INT;
    DECLARE f_rows, b_rows, e_rows INT;
    DECLARE f_layout, b_layout, e_layout VARCHAR(10);

    SELECT m.first_rows, m.first_layout, m.business_rows, m.business_layout, m.economy_rows, m.economy_layout
      INTO f_rows, f_layout, b_rows, b_layout, e_rows, e_layout
    FROM aircraft a JOIN aircraft_models m ON m.model_id = a.model_id
    WHERE a.aircraft_id = p_aircraft_id;

    DELETE FROM seats WHERE aircraft_id = p_aircraft_id;

    WHILE v_section <= 3 DO
        IF v_section = 1 THEN
            SET v_rows = f_rows, v_layout = f_layout, v_class = 'First';
        ELSEIF v_section = 2 THEN
            SET v_rows = b_rows, v_layout = b_layout, v_class = 'Business';
        ELSE
            SET v_rows = e_rows, v_layout = e_layout, v_class = 'Economy';
        END IF;

        IF v_rows > 0 THEN
            -- how many seat groups ("3-4-3" -> 3) and seats per row ("3-4-3" -> 10)
            SET v_groups = LENGTH(v_layout) - LENGTH(REPLACE(v_layout, '-', '')) + 1;
            SET v_total = 0, v_g = 1;
            WHILE v_g <= v_groups DO
                SET v_total = v_total + CAST(SUBSTRING_INDEX(SUBSTRING_INDEX(v_layout, '-', v_g), '-', -1) AS UNSIGNED);
                SET v_g = v_g + 1;
            END WHILE;

            -- the first economy row and the middle economy row are exit rows
            SET v_exit_row = IF(v_section = 3, v_row + FLOOR(v_rows / 2), -1);

            SET v_r = 1;
            WHILE v_r <= v_rows DO
                SET v_g = 1, v_pos = 0;
                WHILE v_g <= v_groups DO
                    SET v_gsize = CAST(SUBSTRING_INDEX(SUBSTRING_INDEX(v_layout, '-', v_g), '-', -1) AS UNSIGNED);
                    SET v_j = 1;
                    WHILE v_j <= v_gsize DO
                        SET v_pos = v_pos + 1;
                        INSERT INTO seats (aircraft_id, seat_number, seat_row, seat_letter, seat_class,
                                           is_window, is_aisle, is_exit_row)
                        VALUES (p_aircraft_id,
                                CONCAT(v_row, SUBSTRING(v_letters, v_pos, 1)),
                                v_row,
                                SUBSTRING(v_letters, v_pos, 1),
                                v_class,
                                (v_pos = 1 OR v_pos = v_total),
                                ((v_j = 1 AND v_g > 1) OR (v_j = v_gsize AND v_g < v_groups)),
                                (v_row = v_exit_row OR (v_section = 3 AND v_r = 1)));
                        SET v_j = v_j + 1;
                    END WHILE;
                    SET v_g = v_g + 1;
                END WHILE;
                SET v_r = v_r + 1, v_row = v_row + 1;
            END WHILE;
        END IF;
        SET v_section = v_section + 1;
    END WHILE;
END $$

-- Creates one flight per route per day for p_days days starting at p_start.
-- Picks an aircraft of the route's airline with enough range, sets prices
-- from distance, and marks flights in the past as 'Arrived'.
DROP PROCEDURE IF EXISTS sp_generate_flights $$
CREATE PROCEDURE sp_generate_flights(IN p_start DATE, IN p_days INT)
BEGIN
    DECLARE v_d INT DEFAULT 0;
    WHILE v_d < p_days DO
        INSERT IGNORE INTO flights (route_id, aircraft_id, departure_datetime, arrival_datetime,
                                    gate, terminal, price_economy, price_business, price_first)
        SELECT
            r.route_id,
            (SELECT a.aircraft_id
               FROM aircraft a JOIN aircraft_models m ON m.model_id = a.model_id
              WHERE a.airline_id = r.airline_id
              ORDER BY (m.range_km >= r.distance_km) DESC, (a.aircraft_id + r.route_id + v_d) % 3
              LIMIT 1),
            TIMESTAMP(DATE_ADD(p_start, INTERVAL v_d DAY), r.departure_time_local),
            TIMESTAMP(DATE_ADD(p_start, INTERVAL v_d DAY), r.departure_time_local) + INTERVAL r.duration_minutes MINUTE,
            CONCAT(CHAR(65 + (r.route_id + v_d) % 6), 1 + (r.route_id * 7 + v_d) % 30),
            CAST(1 + r.route_id % 3 AS CHAR),
            ROUND(55 + r.distance_km * 0.07 * (0.85 + RAND() * 0.4)) - 0.01,
            NULL,
            NULL
        FROM routes r;
        SET v_d = v_d + 1;
    END WHILE;

    -- business / first prices only where the aircraft actually has that cabin
    UPDATE flights f
    JOIN aircraft a        ON a.aircraft_id = f.aircraft_id
    JOIN aircraft_models m ON m.model_id   = a.model_id
    SET f.price_business = IF(m.business_rows > 0, ROUND(f.price_economy * 3.1) - 0.01, NULL),
        f.price_first    = IF(m.first_rows    > 0, ROUND(f.price_economy * 5.4) - 0.01, NULL)
    WHERE f.price_business IS NULL AND f.price_first IS NULL;

    UPDATE flights SET status = 'Arrived' WHERE arrival_datetime < NOW() AND status = 'Scheduled';
END $$

-- Returns every seat on a flight with its status ('Booked' / 'Available')
-- and price. The seat picker in the frontend is drawn from this result.
DROP PROCEDURE IF EXISTS sp_flight_seat_map $$
CREATE PROCEDURE sp_flight_seat_map(IN p_flight_id INT UNSIGNED)
BEGIN
    SELECT
        s.seat_id,
        s.seat_number,
        s.seat_row,
        s.seat_letter,
        s.seat_class,
        s.is_window,
        s.is_aisle,
        s.is_exit_row,
        CASE s.seat_class
            WHEN 'First'    THEN f.price_first
            WHEN 'Business' THEN f.price_business
            ELSE f.price_economy + IF(s.is_exit_row, 35, 0)
        END AS price,
        IF(t.ticket_id IS NULL, 'Available', 'Booked') AS seat_status
    FROM flights f
    JOIN seats s ON s.aircraft_id = f.aircraft_id
    LEFT JOIN tickets t ON t.flight_id = f.flight_id
                       AND t.seat_id   = s.seat_id
                       AND t.status   <> 'Cancelled'
    WHERE f.flight_id = p_flight_id
    ORDER BY s.seat_row, s.seat_letter;
END $$

-- Cancels a booking that belongs to p_user_id: frees seats / rooms and
-- refunds the payment. Everything happens in one transaction.
DROP PROCEDURE IF EXISTS sp_cancel_booking $$
CREATE PROCEDURE sp_cancel_booking(IN p_booking_id INT UNSIGNED, IN p_user_id INT UNSIGNED)
BEGIN
    DECLARE v_status VARCHAR(20);
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;
    SELECT status INTO v_status FROM bookings
     WHERE booking_id = p_booking_id AND user_id = p_user_id
     FOR UPDATE;

    IF v_status IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Booking not found';
    ELSEIF v_status = 'Cancelled' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Booking is already cancelled';
    END IF;

    UPDATE tickets            SET status = 'Cancelled' WHERE booking_id = p_booking_id;
    UPDATE hotel_reservations SET status = 'Cancelled' WHERE booking_id = p_booking_id;
    UPDATE payments           SET status = 'Refunded'  WHERE booking_id = p_booking_id AND status = 'Paid';
    UPDATE bookings SET status = 'Cancelled', cancelled_at = NOW() WHERE booking_id = p_booking_id;
    COMMIT;
END $$


-- =====================================================================
--  TRIGGERS
-- =====================================================================

-- A ticket's seat must belong to the aircraft that operates the flight.
DROP TRIGGER IF EXISTS trg_tickets_check_seat $$
CREATE TRIGGER trg_tickets_check_seat
BEFORE INSERT ON tickets
FOR EACH ROW
BEGIN
    IF NOT EXISTS (SELECT 1 FROM flights f
                   JOIN seats s ON s.aircraft_id = f.aircraft_id
                   WHERE f.flight_id = NEW.flight_id AND s.seat_id = NEW.seat_id) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Seat does not belong to the aircraft operating this flight';
    END IF;
END $$

-- A hotel room type cannot be over-booked for overlapping dates.
DROP TRIGGER IF EXISTS trg_hotel_reservations_check_availability $$
CREATE TRIGGER trg_hotel_reservations_check_availability
BEFORE INSERT ON hotel_reservations
FOR EACH ROW
BEGIN
    DECLARE v_total  INT;
    DECLARE v_booked INT;
    SELECT total_rooms INTO v_total FROM room_types WHERE room_type_id = NEW.room_type_id;
    SELECT COALESCE(SUM(rooms_booked), 0) INTO v_booked
      FROM hotel_reservations
     WHERE room_type_id   = NEW.room_type_id
       AND status         = 'Confirmed'
       AND check_in_date  < NEW.check_out_date
       AND check_out_date > NEW.check_in_date;
    IF v_booked + NEW.rooms_booked > v_total THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Not enough rooms available for the selected dates';
    END IF;
END $$

-- Every paid dollar earns 1 loyalty point (shown under "Rewards").
DROP TRIGGER IF EXISTS trg_payments_add_points $$
CREATE TRIGGER trg_payments_add_points
AFTER INSERT ON payments
FOR EACH ROW
BEGIN
    IF NEW.status = 'Paid' THEN
        UPDATE users u JOIN bookings b ON b.user_id = u.user_id
           SET u.loyalty_points = u.loyalty_points + FLOOR(NEW.amount)
         WHERE b.booking_id = NEW.booking_id;
    END IF;
END $$

-- A refund takes the points back again.
DROP TRIGGER IF EXISTS trg_payments_refund_points $$
CREATE TRIGGER trg_payments_refund_points
AFTER UPDATE ON payments
FOR EACH ROW
BEGIN
    IF OLD.status = 'Paid' AND NEW.status = 'Refunded' THEN
        UPDATE users u JOIN bookings b ON b.user_id = u.user_id
           SET u.loyalty_points = GREATEST(CAST(u.loyalty_points AS SIGNED) - FLOOR(NEW.amount), 0)
         WHERE b.booking_id = NEW.booking_id;
    END IF;
END $$

DELIMITER ;
