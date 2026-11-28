# REST API endpoints

Base URL: `http://localhost:3000/api/v1`. All routes except `POST /auth/login` require a Bearer JWT. User management and medicine writes require the `admin` role.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/auth/login` | Login |
| GET | `/api/v1/auth/me` | auth/me |
| GET | `/api/v1/health` | health |
| GET | `/api/v1/users` | users |
| GET | `/api/v1/users/1` | users/1 |
| POST | `/api/v1/users` | users |
| PATCH | `/api/v1/users/2` | users/2 |
| DELETE | `/api/v1/users/2` | users/2 |
| GET | `/api/v1/medicines` | medicines |
| GET | `/api/v1/medicines/1` | medicines/1 |
| POST | `/api/v1/medicines` | medicines |
| PATCH | `/api/v1/medicines/1` | medicines/1 |
| DELETE | `/api/v1/medicines/1` | medicines/1 |
| GET | `/api/v1/inventories` | inventories |
| GET | `/api/v1/inventories/1` | inventories/1 |
| PATCH | `/api/v1/inventories/1` | inventories/1 |
| GET | `/api/v1/stock-transactions` | stock transactions |
| GET | `/api/v1/stock-transactions/1` | stock transactions/1 |
| POST | `/api/v1/stock-transactions` | stock transactions |
| GET | `/api/v1/notifications` | notifications |
| GET | `/api/v1/notifications/1` | notifications/1 |
| PATCH | `/api/v1/notifications/1` | notifications/1 |
| GET | `/api/v1/reports/low-stock` | reports/low stock |
| GET | `/api/v1/reports/summary` | reports/summary |

**Typical codes:** 200 OK, 201 Created, 400 validation failure, 401 missing/invalid token, 403 insufficient role, 404 missing record, 409 conflict.

**Examples**

Login request: `{"email":"admin@example.com","password":"YOUR_ADMIN_PASSWORD"}`

Create medicine request: `{"medicineName":"Paracetamol","genericName":"Paracetamol","dosage":"500mg","unit":"tablet","reorderLevel":10,"expiryDate":"2028-12-31"}`

Stock IN request: `{"medicineId":1,"transactionType":"IN","quantity":25,"remarks":"Initial delivery"}`

The Postman collection contains ready-to-edit request bodies.
