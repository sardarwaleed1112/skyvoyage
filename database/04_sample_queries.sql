-- =====================================================================
--  SkyVoyage - FILE 4 of 4 : SAMPLE QUERIES (for the report / viva)
--  Each query shows one database concept. Run them one by one in
--  MySQL Workbench after files 1-3.
-- =====================================================================
USE skyvoyage;

-- 1. Simple SELECT + WHERE + ORDER BY: all Pakistani airports
SELECT iata_code, airport_name, city FROM airports WHERE country = 'Pakistan' ORDER BY city;

-- 2. INNER JOIN across 4 tables: tomorrow's departures from Karachi
SELECT r.flight_number, al.airline_name, d.city AS destination, f.departure_datetime, f.price_economy
FROM flights f
JOIN routes   r  ON r.route_id = f.route_id
JOIN airlines al ON al.airline_id = r.airline_id
JOIN airports d  ON d.airport_id = r.destination_airport_id
WHERE r.origin_airport_id = (SELECT airport_id FROM airports WHERE iata_code = 'KHI')
  AND DATE(f.departure_datetime) = CURDATE() + INTERVAL 1 DAY
ORDER BY f.departure_datetime;

-- 3. Using a VIEW: the same search the website runs
SELECT flight_number, airline_name, origin_code, destination_code, departure_datetime,
       total_seats, booked_seats, total_seats - booked_seats AS free_seats
FROM v_flight_details
WHERE origin_code = 'DXB' AND departure_datetime > NOW()
ORDER BY departure_datetime LIMIT 10;

-- 4. Calling a STORED PROCEDURE: seat map of one flight (red/blue in the UI)
CALL sp_flight_seat_map(1);

-- 5. Calling a FUNCTION: free business seats on flight 1
SELECT fn_available_seats(1, 'Business') AS free_business_seats;

-- 6. GROUP BY + aggregate + HAVING: airlines that sold more than 5,000 tickets
SELECT al.airline_name, COUNT(t.ticket_id) AS tickets, ROUND(SUM(t.price), 2) AS revenue
FROM airlines al
JOIN routes  r ON r.airline_id = al.airline_id
JOIN flights f ON f.route_id = r.route_id
JOIN tickets t ON t.flight_id = f.flight_id AND t.status <> 'Cancelled'
GROUP BY al.airline_name
HAVING tickets > 5000
ORDER BY revenue DESC;

-- 7. LEFT JOIN: hotels with how many confirmed reservations each has (0 included)
SELECT h.hotel_name, COUNT(hr.reservation_id) AS reservations
FROM hotels h
LEFT JOIN room_types rt ON rt.hotel_id = h.hotel_id
LEFT JOIN hotel_reservations hr ON hr.room_type_id = rt.room_type_id AND hr.status = 'Confirmed'
GROUP BY h.hotel_id, h.hotel_name
ORDER BY reservations DESC;

-- 8. Sub-query: users who have spent more than the average customer
SELECT u.first_name, u.last_name, SUM(p.amount) AS spent
FROM users u
JOIN bookings b ON b.user_id = u.user_id
JOIN payments p ON p.booking_id = b.booking_id AND p.status = 'Paid'
GROUP BY u.user_id, u.first_name, u.last_name
HAVING spent > (SELECT AVG(user_total) FROM (
    SELECT SUM(p2.amount) AS user_total
    FROM payments p2 JOIN bookings b2 ON b2.booking_id = p2.booking_id
    WHERE p2.status = 'Paid' GROUP BY b2.user_id) AS totals);

-- 9. Window function: the 3 cheapest flights of every route
SELECT * FROM (
    SELECT r.flight_number, f.departure_datetime, f.price_economy,
           ROW_NUMBER() OVER (PARTITION BY r.route_id ORDER BY f.price_economy) AS rank_in_route
    FROM flights f JOIN routes r ON r.route_id = f.route_id
    WHERE f.departure_datetime > NOW()
) ranked
WHERE rank_in_route <= 3 AND flight_number LIKE 'PK%';

-- 10. Load factor (% of seats sold) per flight, busiest first
SELECT flight_number, departure_datetime,
       ROUND(booked_seats / total_seats * 100, 1) AS load_factor_pct
FROM v_flight_details
WHERE departure_datetime > NOW()
ORDER BY load_factor_pct DESC LIMIT 10;

-- 11. CONSTRAINT demo: trying to book a seat that is already taken fails
--     (unique key uq_one_passenger_per_seat). Uncomment to see the error:
-- INSERT INTO tickets (ticket_number, booking_id, flight_id, seat_id, passenger_first_name, passenger_last_name, price)
-- SELECT '1999999999999', booking_id, flight_id, seat_id, 'Double', 'Booker', price FROM tickets WHERE status = 'Confirmed' LIMIT 1;

-- 12. TRIGGER demo: a seat from another aircraft is rejected by trg_tickets_check_seat
-- INSERT INTO tickets (ticket_number, booking_id, flight_id, seat_id, passenger_first_name, passenger_last_name, price)
-- VALUES ('1999999999998', 1, 1, (SELECT MAX(seat_id) FROM seats), 'Wrong', 'Plane', 100);

-- 13. TRANSACTION demo via procedure: cancel booking SKY4TK of the demo user
--     (frees the seats, refunds the payment, trigger removes loyalty points)
-- SET @b = (SELECT booking_id FROM bookings WHERE booking_reference = 'SKY4TK');
-- CALL sp_cancel_booking(@b, 1);

-- 14. Full itinerary of one booking (what the e-ticket shows)
SELECT b.booking_reference, t.ticket_number, CONCAT(t.passenger_first_name, ' ', t.passenger_last_name) AS passenger,
       s.seat_number, s.seat_class, v.flight_number, v.origin_city, v.destination_city, v.departure_datetime, v.gate
FROM bookings b
JOIN tickets t ON t.booking_id = b.booking_id
JOIN seats   s ON s.seat_id = t.seat_id
JOIN v_flight_details v ON v.flight_id = t.flight_id
WHERE b.booking_reference = 'SKY4TK';
