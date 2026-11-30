-- =====================================================================
--  SkyVoyage - Flight & Hotel Reservation System
--  FILE 1 of 4 : SCHEMA (tables, keys, constraints, indexes)
--  Target      : MySQL 8.0+  (also runs on MariaDB 10.6+)
--
--  Entity overview
--  ---------------
--   airports ─┐                       users ─┬─ favorites
--   airlines ─┼─ routes ─ flights ─┐        ├─ bookings ─┬─ tickets ── seats
--   aircraft_models ─ aircraft ────┘        │            ├─ hotel_reservations ── room_types ── hotels
--                         └─ seats          │            └─ payments
--                                           └─ (loyalty_points updated by trigger)
--
--  Naming rules: table names are plural snake_case, every primary key is
--  <singular>_id, every foreign key has the same name as the key it points to.
-- =====================================================================

DROP DATABASE IF EXISTS skyvoyage;
CREATE DATABASE skyvoyage CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE skyvoyage;

-- ---------------------------------------------------------------------
-- 1. AIRPORTS : every airport a flight can depart from or arrive at
-- ---------------------------------------------------------------------
CREATE TABLE airports (
    airport_id      INT UNSIGNED  AUTO_INCREMENT PRIMARY KEY,
    iata_code       CHAR(3)       NOT NULL UNIQUE,          -- e.g. 'LHR'
    airport_name    VARCHAR(120)  NOT NULL,
    city            VARCHAR(80)   NOT NULL,
    country         VARCHAR(80)   NOT NULL,
    continent       ENUM('Asia','Europe','North America','South America','Africa','Oceania') NOT NULL,
    latitude        DECIMAL(9,6)  NOT NULL,
    longitude       DECIMAL(9,6)  NOT NULL,
    timezone        VARCHAR(40)   NOT NULL,                 -- IANA name, e.g. 'Europe/London'
    image_url       VARCHAR(255)  NULL,                     -- picture of the city (for UI cards)
    INDEX idx_airports_city (city)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 2. AIRLINES : the companies that operate flights
-- ---------------------------------------------------------------------
CREATE TABLE airlines (
    airline_id      INT UNSIGNED  AUTO_INCREMENT PRIMARY KEY,
    iata_code       CHAR(2)       NOT NULL UNIQUE,          -- e.g. 'EK'
    airline_name    VARCHAR(100)  NOT NULL,
    country         VARCHAR(80)   NOT NULL,
    alliance        ENUM('Star Alliance','oneworld','SkyTeam','None') NOT NULL DEFAULT 'None',
    brand_color     CHAR(7)       NOT NULL DEFAULT '#1a2a8c', -- hex colour used behind the logo
    logo_url        VARCHAR(255)  NULL,                     -- e.g. 'img/airlines/EK.png'
    rating          DECIMAL(2,1)  NOT NULL DEFAULT 4.0 CHECK (rating BETWEEN 0 AND 5),
    founded_year    SMALLINT      NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 3. AIRCRAFT_MODELS : a type of plane (Boeing 777-300ER, A320neo ...)
--    The cabin layout is stored here so seats can be generated from it.
--    Layout strings: '3-3' = 3 seats, aisle, 3 seats.  '1-2-1' etc.
-- ---------------------------------------------------------------------
CREATE TABLE aircraft_models (
    model_id            INT UNSIGNED  AUTO_INCREMENT PRIMARY KEY,
    manufacturer        VARCHAR(50)   NOT NULL,             -- Boeing / Airbus / Embraer
    model_name          VARCHAR(50)   NOT NULL,             -- 777-300ER
    body_type           ENUM('Narrow-body','Wide-body') NOT NULL,
    engine_count        TINYINT       NOT NULL DEFAULT 2,
    range_km            INT           NOT NULL,
    cruise_speed_kmh    INT           NOT NULL,
    length_m            DECIMAL(5,2)  NOT NULL,
    wingspan_m          DECIMAL(5,2)  NOT NULL,
    first_rows          TINYINT       NOT NULL DEFAULT 0,
    first_layout        VARCHAR(10)   NULL,
    business_rows       TINYINT       NOT NULL DEFAULT 0,
    business_layout     VARCHAR(10)   NULL,
    economy_rows        TINYINT       NOT NULL,
    economy_layout      VARCHAR(10)   NOT NULL,
    UNIQUE KEY uq_model (manufacturer, model_name)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 4. AIRCRAFT : a physical plane owned by an airline (has a tail number)
-- ---------------------------------------------------------------------
CREATE TABLE aircraft (
    aircraft_id         INT UNSIGNED  AUTO_INCREMENT PRIMARY KEY,
    airline_id          INT UNSIGNED  NOT NULL,
    model_id            INT UNSIGNED  NOT NULL,
    registration_no     VARCHAR(10)   NOT NULL UNIQUE,      -- e.g. 'A6-EGO'
    manufactured_year   SMALLINT      NOT NULL,
    has_wifi            BOOLEAN       NOT NULL DEFAULT TRUE,
    has_entertainment   BOOLEAN       NOT NULL DEFAULT TRUE,
    CONSTRAINT fk_aircraft_airline FOREIGN KEY (airline_id) REFERENCES airlines(airline_id),
    CONSTRAINT fk_aircraft_model   FOREIGN KEY (model_id)   REFERENCES aircraft_models(model_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 5. SEATS : every physical seat inside one aircraft
--    (filled automatically by the procedure sp_generate_seats)
-- ---------------------------------------------------------------------
CREATE TABLE seats (
    seat_id             INT UNSIGNED  AUTO_INCREMENT PRIMARY KEY,
    aircraft_id         INT UNSIGNED  NOT NULL,
    seat_number         VARCHAR(4)    NOT NULL,             -- '12A'
    seat_row            TINYINT UNSIGNED NOT NULL,          -- 12
    seat_letter         CHAR(1)       NOT NULL,             -- 'A'
    seat_class          ENUM('First','Business','Economy') NOT NULL,
    is_window           BOOLEAN       NOT NULL DEFAULT FALSE,
    is_aisle            BOOLEAN       NOT NULL DEFAULT FALSE,
    is_exit_row         BOOLEAN       NOT NULL DEFAULT FALSE, -- extra legroom
    CONSTRAINT fk_seats_aircraft FOREIGN KEY (aircraft_id) REFERENCES aircraft(aircraft_id) ON DELETE CASCADE,
    UNIQUE KEY uq_seat_per_aircraft (aircraft_id, seat_number)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 6. ROUTES : a scheduled connection "airline X flies A -> B daily at HH:MM"
-- ---------------------------------------------------------------------
CREATE TABLE routes (
    route_id                INT UNSIGNED  AUTO_INCREMENT PRIMARY KEY,
    airline_id              INT UNSIGNED  NOT NULL,
    flight_number           VARCHAR(7)    NOT NULL UNIQUE,  -- 'EK202'
    origin_airport_id       INT UNSIGNED  NOT NULL,
    destination_airport_id  INT UNSIGNED  NOT NULL,
    departure_time_local    TIME          NOT NULL,
    duration_minutes        SMALLINT UNSIGNED NOT NULL,
    distance_km             INT UNSIGNED  NOT NULL,
    CONSTRAINT fk_routes_airline     FOREIGN KEY (airline_id)             REFERENCES airlines(airline_id),
    CONSTRAINT fk_routes_origin      FOREIGN KEY (origin_airport_id)      REFERENCES airports(airport_id),
    CONSTRAINT fk_routes_destination FOREIGN KEY (destination_airport_id) REFERENCES airports(airport_id),
    CONSTRAINT chk_routes_different_airports CHECK (origin_airport_id <> destination_airport_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 7. FLIGHTS : one actual departure of a route on a specific date
-- ---------------------------------------------------------------------
CREATE TABLE flights (
    flight_id           INT UNSIGNED  AUTO_INCREMENT PRIMARY KEY,
    route_id            INT UNSIGNED  NOT NULL,
    aircraft_id         INT UNSIGNED  NOT NULL,
    departure_datetime  DATETIME      NOT NULL,
    arrival_datetime    DATETIME      NOT NULL,
    gate                VARCHAR(4)    NULL,
    terminal            VARCHAR(3)    NULL,
    price_economy       DECIMAL(10,2) NOT NULL,
    price_business      DECIMAL(10,2) NULL,
    price_first         DECIMAL(10,2) NULL,
    status              ENUM('Scheduled','Boarding','Departed','Arrived','Delayed','Cancelled') NOT NULL DEFAULT 'Scheduled',
    CONSTRAINT fk_flights_route    FOREIGN KEY (route_id)    REFERENCES routes(route_id),
    CONSTRAINT fk_flights_aircraft FOREIGN KEY (aircraft_id) REFERENCES aircraft(aircraft_id),
    CONSTRAINT chk_flights_times   CHECK (arrival_datetime > departure_datetime),
    UNIQUE KEY uq_route_departure (route_id, departure_datetime),
    INDEX idx_flights_departure (departure_datetime)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 8. USERS : registered customers (password stored as a bcrypt hash)
-- ---------------------------------------------------------------------
CREATE TABLE users (
    user_id             INT UNSIGNED  AUTO_INCREMENT PRIMARY KEY,
    first_name          VARCHAR(50)   NOT NULL,
    last_name           VARCHAR(50)   NOT NULL,
    email               VARCHAR(120)  NOT NULL UNIQUE,
    password_hash       VARCHAR(255)  NOT NULL,
    phone               VARCHAR(25)   NULL,
    date_of_birth       DATE          NULL,
    gender              ENUM('Male','Female','Other') NULL,
    nationality         VARCHAR(60)   NULL,
    passport_number     VARCHAR(20)   NULL,
    passport_expiry     DATE          NULL,
    address             VARCHAR(200)  NULL,
    city                VARCHAR(80)   NULL,
    country             VARCHAR(80)   NULL,
    loyalty_points      INT UNSIGNED  NOT NULL DEFAULT 0,  -- increased by trigger on payments
    role                ENUM('customer','admin') NOT NULL DEFAULT 'customer',
    created_at          TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 9. BOOKINGS : one checkout/order made by a user.
--    A booking contains EITHER tickets (flight) OR a hotel reservation.
-- ---------------------------------------------------------------------
CREATE TABLE bookings (
    booking_id          INT UNSIGNED  AUTO_INCREMENT PRIMARY KEY,
    booking_reference   CHAR(6)       NOT NULL UNIQUE,      -- PNR shown to the customer, e.g. 'K7Q2ZX'
    user_id             INT UNSIGNED  NOT NULL,
    booking_type        ENUM('Flight','Hotel') NOT NULL,
    total_amount        DECIMAL(10,2) NOT NULL DEFAULT 0,
    currency            CHAR(3)       NOT NULL DEFAULT 'USD',
    status              ENUM('Pending','Confirmed','Cancelled','Completed') NOT NULL DEFAULT 'Pending',
    contact_email       VARCHAR(120)  NOT NULL,
    contact_phone       VARCHAR(25)   NULL,
    created_at          TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    cancelled_at        DATETIME      NULL,
    CONSTRAINT fk_bookings_user FOREIGN KEY (user_id) REFERENCES users(user_id),
    INDEX idx_bookings_user (user_id, created_at)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 10. TICKETS : one passenger in one seat on one flight.
--     "active_seat_id" is a GENERATED column that equals seat_id while the
--     ticket is Confirmed and NULL once Cancelled. The UNIQUE key on
--     (flight_id, active_seat_id) makes double-booking a seat impossible,
--     yet still lets a cancelled seat be sold again (NULLs are not unique).
-- ---------------------------------------------------------------------
CREATE TABLE tickets (
    ticket_id               INT UNSIGNED  AUTO_INCREMENT PRIMARY KEY,
    ticket_number           CHAR(13)      NOT NULL UNIQUE,  -- 13-digit e-ticket number
    booking_id              INT UNSIGNED  NOT NULL,
    flight_id               INT UNSIGNED  NOT NULL,
    seat_id                 INT UNSIGNED  NOT NULL,
    passenger_first_name    VARCHAR(50)   NOT NULL,
    passenger_last_name     VARCHAR(50)   NOT NULL,
    passenger_dob           DATE          NULL,
    passenger_type          ENUM('Adult','Child','Infant') NOT NULL DEFAULT 'Adult',
    passport_number         VARCHAR(20)   NULL,
    meal_preference         ENUM('Standard','Vegetarian','Vegan','Halal','Kosher','Gluten-free') NOT NULL DEFAULT 'Standard',
    price                   DECIMAL(10,2) NOT NULL,
    status                  ENUM('Confirmed','Cancelled','CheckedIn') NOT NULL DEFAULT 'Confirmed',
    active_seat_id          INT UNSIGNED  AS (IF(status = 'Cancelled', NULL, seat_id)) STORED,
    CONSTRAINT fk_tickets_booking FOREIGN KEY (booking_id) REFERENCES bookings(booking_id) ON DELETE CASCADE,
    CONSTRAINT fk_tickets_flight  FOREIGN KEY (flight_id)  REFERENCES flights(flight_id),
    CONSTRAINT fk_tickets_seat    FOREIGN KEY (seat_id)    REFERENCES seats(seat_id),
    UNIQUE KEY uq_one_passenger_per_seat (flight_id, active_seat_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 11. HOTELS
-- ---------------------------------------------------------------------
CREATE TABLE hotels (
    hotel_id            INT UNSIGNED  AUTO_INCREMENT PRIMARY KEY,
    hotel_name          VARCHAR(120)  NOT NULL,
    airport_id          INT UNSIGNED  NOT NULL,             -- nearest airport = the city it is in
    address             VARCHAR(200)  NOT NULL,
    star_rating         TINYINT       NOT NULL CHECK (star_rating BETWEEN 1 AND 5),
    guest_rating        DECIMAL(2,1)  NOT NULL DEFAULT 8.0, -- out of 10
    description         TEXT          NULL,
    amenities           VARCHAR(255)  NULL,                 -- comma separated: 'Pool,Spa,WiFi'
    image_url           VARCHAR(255)  NULL,
    check_in_time       TIME          NOT NULL DEFAULT '14:00:00',
    check_out_time      TIME          NOT NULL DEFAULT '12:00:00',
    CONSTRAINT fk_hotels_airport FOREIGN KEY (airport_id) REFERENCES airports(airport_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 12. ROOM_TYPES : the kinds of rooms a hotel sells and how many exist
-- ---------------------------------------------------------------------
CREATE TABLE room_types (
    room_type_id        INT UNSIGNED  AUTO_INCREMENT PRIMARY KEY,
    hotel_id            INT UNSIGNED  NOT NULL,
    type_name           VARCHAR(60)   NOT NULL,             -- 'Deluxe King'
    max_guests          TINYINT       NOT NULL,
    bed_type            VARCHAR(40)   NOT NULL,
    price_per_night     DECIMAL(10,2) NOT NULL,
    total_rooms         SMALLINT      NOT NULL,             -- inventory used for availability
    CONSTRAINT fk_room_types_hotel FOREIGN KEY (hotel_id) REFERENCES hotels(hotel_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 13. HOTEL_RESERVATIONS : rooms booked inside a Hotel booking
-- ---------------------------------------------------------------------
CREATE TABLE hotel_reservations (
    reservation_id      INT UNSIGNED  AUTO_INCREMENT PRIMARY KEY,
    booking_id          INT UNSIGNED  NOT NULL,
    room_type_id        INT UNSIGNED  NOT NULL,
    check_in_date       DATE          NOT NULL,
    check_out_date      DATE          NOT NULL,
    rooms_booked        TINYINT       NOT NULL DEFAULT 1,
    guests              TINYINT       NOT NULL DEFAULT 1,
    nights              SMALLINT      AS (DATEDIFF(check_out_date, check_in_date)) STORED,
    price               DECIMAL(10,2) NOT NULL,
    status              ENUM('Confirmed','Cancelled') NOT NULL DEFAULT 'Confirmed',
    CONSTRAINT fk_hres_booking   FOREIGN KEY (booking_id)   REFERENCES bookings(booking_id) ON DELETE CASCADE,
    CONSTRAINT fk_hres_room_type FOREIGN KEY (room_type_id) REFERENCES room_types(room_type_id),
    CONSTRAINT chk_hres_dates    CHECK (check_out_date > check_in_date)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 14. PAYMENTS : money received (or refunded) for a booking
-- ---------------------------------------------------------------------
CREATE TABLE payments (
    payment_id          INT UNSIGNED  AUTO_INCREMENT PRIMARY KEY,
    booking_id          INT UNSIGNED  NOT NULL,
    amount              DECIMAL(10,2) NOT NULL,
    payment_method      ENUM('Credit Card','Debit Card','PayPal','Bank Transfer') NOT NULL,
    card_last_four      CHAR(4)       NULL,                 -- never store the full card number
    transaction_ref     VARCHAR(20)   NOT NULL UNIQUE,
    status              ENUM('Paid','Refunded','Failed') NOT NULL DEFAULT 'Paid',
    paid_at             TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_payments_booking FOREIGN KEY (booking_id) REFERENCES bookings(booking_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 15. FAVORITES : destinations a user has saved (heart icon)
-- ---------------------------------------------------------------------
CREATE TABLE favorites (
    favorite_id         INT UNSIGNED  AUTO_INCREMENT PRIMARY KEY,
    user_id             INT UNSIGNED  NOT NULL,
    airport_id          INT UNSIGNED  NOT NULL,
    created_at          TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_fav_user    FOREIGN KEY (user_id)    REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_fav_airport FOREIGN KEY (airport_id) REFERENCES airports(airport_id),
    UNIQUE KEY uq_user_favorite (user_id, airport_id)
) ENGINE=InnoDB;
