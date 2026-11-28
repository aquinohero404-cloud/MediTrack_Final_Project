
# MediTrack — Medicine Inventory Management System

MediTrack is an ITEC 116 final project designed to help pharmacy administrators and staff manage medicine records, inventory, stock transactions, notifications, and reports.

The system includes a NestJS REST API with 24 API routes, JWT authentication, a Postman collection, and a web-based inventory management dashboard.

## System Features

- Administrator and staff authentication
- User account management
- Medicine management (CRUD)
- Inventory monitoring
- Stock-in and stock-out transactions
- Low-stock notifications
- Inventory reports and analytics
- Historical stock transaction records
- Manual profit calculator

## Technology Stack

- Backend: NestJS and TypeScript
- Database: MySQL-compatible MariaDB using XAMPP
- ORM: TypeORM
- Authentication: JWT and bcrypt
- Frontend: HTML, CSS, and JavaScript
- API Testing: Postman
- Version Control: Git and GitHub

## Installation and Setup

### 1. Install the required software

- Node.js LTS
- Visual Studio Code
- XAMPP
- Postman
- Git

### 2. Start the database

Start MySQL or MariaDB using XAMPP.

Start Apache to access phpMyAdmin:

http://localhost/phpmyadmin

The project uses database port 3307 in the current local setup. Adjust the port according to your database configuration.

Create the database using the SQL script:

database/create_database.sql

### 3. Install project dependencies

Open the project folder in Visual Studio Code and run:

    npm.cmd install

### 4. Configure environment variables

Create a local environment configuration:

    Copy-Item .env.example .env

Configure the following variables in the .env file:

    DB_HOST=127.0.0.1
    DB_PORT=3307
    DB_USER=root
    DB_PASSWORD=
    DB_NAME=meditrack
    JWT_SECRET=
    PORT=3000
    ADMIN_EMAIL=
    ADMIN_PASSWORD=

Set the database credentials according to your local installation.

Generate a strong random JWT secret using:

    node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

Copy the generated secret into JWT_SECRET.

Configure ADMIN_EMAIL and ADMIN_PASSWORD before starting the application with a new database.

Never commit the actual .env file or credentials to GitHub.

### 5. Start the backend

Run:

    npm.cmd run start:dev

The API is available at:

http://localhost:3000/api/v1

TypeORM automatically creates the required database tables for this local prototype.

### 6. Open the web application

Open the following file using a web browser:

    MediTrack_Analytics_v4.html

Log in using your configured administrator or staff account.

Keep the backend and database running while using the application.

### 7. Test the API using Postman

Import:

    postman/MediTrack.postman_collection.json

Configure the following variables locally in Postman:

- baseUrl
- adminEmail
- adminPassword
- staffPassword

Run POST /auth/login first.

The login test script automatically saves the JWT token for authenticated requests.

Do not export or share collections containing actual passwords or active tokens.

Use valid record IDs when testing individual API requests.

## System Architecture

Client (Web Dashboard or Postman)
    |
NestJS Controller
    |
Service Layer
    |
TypeORM Repository
    |
MySQL / MariaDB Database

JWT guards validate authenticated requests, while administrator guards restrict selected management operations.

## Database Tables

- users
- medicines
- inventories
- stock_transactions
- notifications

## API Documentation

The system contains 24 REST API routes covering authentication, users, medicines, inventory, stock transactions, notifications, and reports.

Refer to:

    docs/API_ENDPOINTS.md

The Postman collection contains sample requests for API testing.

## Security Features

- JWT-based authentication
- bcrypt password hashing
- Administrator access restrictions
- Input validation
- Environment-based configuration
- Protected API endpoints
- Exclusion of sensitive configuration files from Git

## Inventory Management

Stock transactions update inventory quantities through database transactions.

Stock-out operations cannot reduce inventory below zero.

Low-stock notifications are generated when inventory reaches its configured reorder level.

Historical stock transactions are retained when medicines are removed from active inventory.

## System Limitations

- The system is intended for local classroom demonstration.
- TypeORM synchronize is enabled for development purposes.
- Email notifications are not implemented.
- The profit calculator performs manual calculations and does not store financial records.
- The system requires a running backend and database.
- Production deployment requires additional security configuration and database migrations.

## Testing

The project supports testing through the web dashboard and Postman.

Recommended testing includes:

- Administrator login
- JWT authentication
- Protected endpoint access
- Medicine CRUD operations
- Stock-in and stock-out operations
- Inventory quantity validation
- Low-stock notifications
- Report generation

Use dedicated sample records when testing update and delete operations.

## Academic Purpose

This project was developed as a final requirement for ITEC 116 and demonstrates REST API development, relational database management, authentication, inventory management, and backend integration with a web-based interface.
