# ✈ SkyVoyage — Flight & Hotel Reservation System

A Database Systems course project: a **MySQL** database with a **JavaScript** frontend.
Users search flights between 24 cities worldwide, see the airline and aircraft, choose their exact seat on a live plane map (blue = free, red = booked), pay, and manage everything from a personal dashboard. Hotels can be booked too.

| Layer    | Technology                                                    |
|----------|---------------------------------------------------------------|
| Database | MySQL 8 (tables, views, functions, stored procedures, triggers) |
| Backend  | Node.js + Express (REST API, `mysql2`, JWT login, bcrypt)     |
| Frontend | Plain HTML, CSS and JavaScript (no framework)                 |

---

## Project brief

**What it is:** SkyVoyage is a full-stack flight ticket (and hotel) reservation system built for a university **Database Systems** course. The goal was to design a properly normalised relational database and prove it works end-to-end inside a real, usable website: searching flights, picking a seat, paying, and managing bookings.

**What I built**

- **A 15-table MySQL schema in 3NF** — airports, airlines, aircraft models, physical aircraft, seats, routes, flights, users, bookings, tickets, payments, hotels, room types, hotel reservations and favourites — with primary/foreign keys, `UNIQUE` and `CHECK` constraints and generated columns.
- **Business rules enforced by the database itself:** a generated-column + unique-key trick that makes double-booking a seat impossible, triggers that validate seats and hotel-room availability and award/refund loyalty points, and a transactional stored procedure for cancellations with refunds.
- **Views, functions and stored procedures** that power the app (flight search, seat maps, booking summaries, PNR generation, seat and flight generators).
- **Realistic dummy data:** 24 cities, 12 real airlines with logos, 24 aircraft (6,500+ seats), ~1,350 flights and ~110,000 pre-sold tickets so every flight has a believable seat map.
- **A REST API** in Node.js/Express with JWT login, bcrypt-hashed passwords and transaction-safe booking (`SELECT … FOR UPDATE`).
- **A complete frontend** in plain HTML/CSS/JS: animated landing page, flight search with filters and one-stop connections (SQL self-join), interactive seat map, multi-passenger checkout with e-tickets, hotel booking, and a user dashboard (bookings, payments, favourites, rewards, settings).
- **14 sample SQL queries** (`database/04_sample_queries.sql`) demonstrating joins, `GROUP BY/HAVING`, sub-queries, window functions, views, procedures and constraint/trigger demos for the report and viva.

**Tools & technologies used:** MySQL 8.4 (MySQL Workbench compatible) · SQL (DDL, DML, views, functions, procedures, triggers, transactions) · Node.js 18+ · Express · `mysql2` · JSON Web Tokens · bcryptjs · dotenv · HTML5 · CSS3 · vanilla JavaScript · Google Fonts (Unbounded, Onest).

A full setup and presentation walkthrough is in [`docs/SkyVoyage - Setup & Presentation Guide.pdf`](docs/).

---

## 1. Setup (about 5 minutes)

**You need:** [MySQL 8](https://dev.mysql.com/downloads/installer/) (MySQL Workbench is fine) and [Node.js 18+](https://nodejs.org).

```bash
cd backend
npm install
copy .env.example .env        # Mac/Linux: cp .env.example .env
```

Open `backend/.env` and put your MySQL root password in `DB_PASSWORD=`.

**Create the database**, using either of these options:

- **Option A (one command):** `npm run db:setup` (takes about 1 minute because it generates ~100k booked seats)
- **Option B (MySQL Workbench):** open and run, in order, `database/01_schema.sql`, `02_views_procedures_triggers.sql`, `03_seed_data.sql`

**Start the website:**

```bash
npm start
```

Open **http://localhost:5000**. Log in with **demo@skyvoyage.com / password123** (or create a new account).

> Dummy flights are generated relative to the day you run the seed (2 days back + 21 days ahead).
> If your demo is weeks later, re-run `npm run db:setup` that morning so there are future flights.

---

## 2. Features

- **Landing page:** a glass-style hero with a top-view plane. As you scroll, the navy contrail under the tail opens up and fills the screen while the plane flies off. Also: a full-width destination slider (drag, arrows, autoplay), tilt-on-hover cards, a flipping 3D boarding pass, and live deals and hotels from the database.
- **Flight search:** filter by route, date, cabin, airline and time of day, and sort by price, duration or departure. A date strip shows the cheapest fare on nearby days. If nothing matches, it still shows **related flights**: one-stop connections (found with a SQL self-join, 1–24 h layover), other flights from your origin, and other flights to your destination.
- **Flight details:** airline, aircraft model, registration, range, speed, length, wingspan, Wi-Fi and cabin layout.
- **Seat map:** every seat drawn inside an airplane outline. Blue = available, red = booked, green = your pick, dashed orange = extra legroom. Hover a seat for window/aisle info and its price.
- **Booking:** one form per passenger (with meal and passport), contact details, a demo payment, and a booking reference (PNR) plus 13-digit e-ticket numbers.
- **Hotels:** search by city and dates. Room availability is calculated from existing reservations.
- **Dashboard:** Overview (greeting, quick search, stats, next-trip countdown, Travelers Spot), My Booking (tabs, e-ticket, cancel), Favorite, Payment history, Personal details, Rewards (tiers), Help (FAQ) and Setting (change password).

---

## 3. Database design

### ER diagram

```mermaid
erDiagram
    AIRPORTS ||--o{ ROUTES : "origin / destination"
    AIRLINES ||--o{ ROUTES : operates
    AIRLINES ||--o{ AIRCRAFT : owns
    AIRCRAFT_MODELS ||--o{ AIRCRAFT : "is a"
    AIRCRAFT ||--o{ SEATS : contains
    ROUTES ||--o{ FLIGHTS : "scheduled as"
    AIRCRAFT ||--o{ FLIGHTS : "flies"
    USERS ||--o{ BOOKINGS : makes
    BOOKINGS ||--o{ TICKETS : contains
    FLIGHTS ||--o{ TICKETS : "sold on"
    SEATS ||--o{ TICKETS : "assigned to"
    BOOKINGS ||--o{ PAYMENTS : "paid by"
    BOOKINGS ||--o{ HOTEL_RESERVATIONS : contains
    AIRPORTS ||--o{ HOTELS : "city of"
    HOTELS ||--o{ ROOM_TYPES : offers
    ROOM_TYPES ||--o{ HOTEL_RESERVATIONS : "reserved as"
    USERS ||--o{ FAVORITES : saves
    AIRPORTS ||--o{ FAVORITES : "saved as"
```

### Tables (15)

| Table | What one row means | Key points |
|---|---|---|
| `airports` | An airport / city | `iata_code` unique (KHI, LHR…) |
| `airlines` | An airline company | `iata_code` unique (EK, PK…), real logo (`logo_url`), brand colour, rating |
| `aircraft_models` | A plane type (Boeing 777-300ER) | Holds the cabin layout (`'3-4-3'`, rows per class) |
| `aircraft` | One physical plane with a tail number | FK → airline, model |
| `seats` | One seat inside one aircraft | Generated from the layout by `sp_generate_seats`; window/aisle/exit flags |
| `routes` | "Airline X flies A→B daily at HH:MM" | `CHECK (origin <> destination)` |
| `flights` | One departure of a route on a date | Prices per cabin, gate, status; `CHECK (arrival > departure)` |
| `users` | A registered customer | Email unique, bcrypt password hash, passport, loyalty points |
| `bookings` | One checkout (a flight or a hotel) | 6-character `booking_reference` |
| `tickets` | One passenger in one seat on one flight | **No double booking** (see below) |
| `hotels` | A hotel in one of our cities | FK → airport (city) |
| `room_types` | Standard / Deluxe / Suite of a hotel | `total_rooms` = inventory |
| `hotel_reservations` | Rooms booked for dates | `nights` is a generated column |
| `payments` | Money paid or refunded | Only the last 4 card digits are stored |
| `favorites` | A destination a user saved | `UNIQUE (user_id, airport_id)` |

The design is in **3NF**: routes hold the schedule once, and flights only reference them. Seats belong to aircraft, not to flights, and a ticket links a flight to a seat.

### How double booking is prevented

`tickets.active_seat_id` is a **generated column**: `IF(status = 'Cancelled', NULL, seat_id)`.
A `UNIQUE (flight_id, active_seat_id)` key means the database itself refuses a second active ticket for the same seat. Because NULLs are not compared, a **cancelled** seat can be sold again. The API also uses a **transaction** with `SELECT … FOR UPDATE`.

### Views, functions, procedures, triggers

| Object | Type | Used for |
|---|---|---|
| `v_flight_details` | View | Flight search (joins 6 tables, adds seat counts) |
| `v_booking_summary` | View | "My Booking" list |
| `v_popular_destinations` | View | Landing page destination slider |
| `v_airline_revenue` | View | Example report |
| `fn_generate_reference()` | Function | Random unused PNR like `K7Q2ZX` |
| `fn_available_seats(flight, class)` | Function | Seats left in search results |
| `sp_generate_seats(aircraft)` | Procedure | Builds all seats from a layout string |
| `sp_generate_flights(start, days)` | Procedure | Creates the dummy flights |
| `sp_flight_seat_map(flight)` | Procedure | Seat map with Booked/Available + price |
| `sp_cancel_booking(booking, user)` | Procedure | Transaction: cancel tickets/rooms + refund |
| `trg_tickets_check_seat` | Trigger | Seat must be on the aircraft flying that flight |
| `trg_hotel_reservations_check_availability` | Trigger | Rejects overbooking a room type |
| `trg_payments_add_points` | Trigger | +1 loyalty point per $1 paid |
| `trg_payments_refund_points` | Trigger | Removes points on refund |

`database/04_sample_queries.sql` has 14 queries showing joins, GROUP BY/HAVING, sub-queries, window functions, views, procedures, and the constraint/trigger demos. They are handy for a report or viva.

### Dummy data

24 airports, 12 airlines, 7 aircraft models, 24 aircraft (6,525 seats), 59 routes, ~1,350 flights, 16 hotels (48 room types), 5 users, and ~110,000 tickets, so every flight already has red seats.

---

## 4. Project structure

```
skyvoyage/
├── database/
│   ├── 01_schema.sql                     tables, keys, constraints
│   ├── 02_views_procedures_triggers.sql  views, functions, procedures, triggers
│   ├── 03_seed_data.sql                  dummy data
│   └── 04_sample_queries.sql             example queries for the report
├── backend/
│   ├── server.js          Express app (serves API + frontend)
│   ├── db.js              MySQL connection pool
│   ├── setup-db.js        runs the SQL files (npm run db:setup)
│   ├── middleware/auth.js JWT check
│   └── routes/            auth, flights, hotels, bookings, users
└── frontend/
    ├── index.html         landing page
    ├── flights.html       search results
    ├── booking.html       flight details + seat map + checkout
    ├── hotels.html        hotel search + booking
    ├── login.html         log in / register
    ├── dashboard.html     user dashboard
    ├── css/  js/  img/
```

## 5. API summary

| Method | URL | Login needed |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | – |
| GET | `/api/flights/airports`, `/airlines`, `/stats`, `/popular`, `/deals` | – |
| GET | `/api/flights/search?from=&to=&date=&passengers=&cabin=&sort=` | – |
| GET | `/api/flights/:id` (flight + aircraft + seat map) | – |
| GET | `/api/hotels?city=&check_in=&check_out=`, `/api/hotels/:id` | – |
| POST | `/api/bookings/flight`, `/api/bookings/hotel` | ✔ |
| GET | `/api/bookings`, `/api/bookings/:reference` | ✔ |
| POST | `/api/bookings/:id/cancel` | ✔ |
| GET/PUT | `/api/users/profile`, PUT `/api/users/password` | ✔ |
| GET | `/api/users/overview`, `/api/users/payments` | ✔ |
| GET/POST/DELETE | `/api/users/favorites` | ✔ |

Fonts: **Unbounded** (headings) and **Onest** (text) from Google Fonts. Airline logos are stored in `frontend/img/airlines/`.

*Simplification:* all times are stored as the departure airport's local clock, and arrival = departure + duration, so time-zone differences are not applied. Payments are simulated.
