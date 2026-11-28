# Live presentation and video script (5–10 minutes)

**Before recording:** Start MySQL, confirm the database exists, run `npm run start:dev`, import the Postman collection, and reset any sample data as needed. Do not show the `.env` secret.


**0:00–1:00 — Introduction.** “My project is MediTrack, a medicine inventory management backend. It replaces manual medicine stock monitoring and supports pharmacy staff and administrators.” Explain the laboratory progression: requirements/architecture, ERD/data dictionary, REST API design, and JWT security.

**1:00–2:00 — Startup.** Show VS Code terminal with `npm run start:dev` running without errors. Show `GET /api/v1/health` with a valid token.

**2:00–3:00 — Authentication.** In Postman, send `POST /api/v1/auth/login` and point out `access_token`. Explain bcrypt hashing and JWT route guards. Show `GET /api/v1/auth/me`.

**3:00–5:30 — CRUD.** Create a new medicine with `POST /medicines`; list it with `GET /medicines`; change reorder level with `PATCH /medicines/{id}`; delete it with `DELETE /medicines/{id}`. Use the ID returned by your own create response. Do not delete a medicine with transaction history.

**5:30–6:30 — Data flow.** Open `src/resources.ts`: show `ResourceController.addMedicine` -> TypeORM transaction/service -> Medicine/Inventory entities -> MySQL. Explain that the controller accepts JSON, the service validates stock operations, TypeORM maps entities to tables, and MySQL persists data. Then the response travels back to Postman.

**6:30–7:15 — Security test.** Remove Authorization from `GET /medicines`; demonstrate `401 Unauthorized`. Log in again if needed.

**7:15–8:15 — Database.** Open phpMyAdmin, select `meditrack`, show tables `users`, `medicines`, `inventories`, `stock_transactions`, `notifications`. Show matching data for a created medicine.

**8:15–9:00 — Wrap-up.** Show `GET /reports/low-stock`, explain automatic alerts and stock transaction logging. Conclude with what was built and the prototype limitations.

## Submission checklist
- [ ] Run locally and verify the API
- [ ] Export **populated** MySQL database as SQL
- [ ] Export Postman collection JSON (provided)
- [ ] Replace placeholder repository and video links on documentation cover
- [ ] Push source to your own GitHub repository with **at least five meaningful commits** (do not fabricate history)
- [ ] Record your own narrated 5–10 minute demonstration and upload it
- [ ] Submit the final documentation PDF, source repository link, SQL, Postman JSON, and video link
