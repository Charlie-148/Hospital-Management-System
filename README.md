# AI Powered Smart Healthcare Platform (Hospital Management System)

A full-stack, microservices-based Hospital Management System (HMS) with React Frontend, API Gateway, JWT Authentication, and an integrated AI Assistant.

---

## Quick Start (Single Command)

### 1. Prerequisites
Ensure you have the following installed and running:
* **Node.js**: v18+ (tested with v23+)
* **MongoDB**: Running locally at `mongodb://localhost:27017` (or configured via environment files)
* **Redis**: Running locally at `localhost:6379` (or configured via environment files)

### 2. Install Dependencies
From the project root:
```bash
npm install
```

### 3. Start the Entire System
Start API Gateway, all 8 microservices, and the React Frontend concurrently in separate processes:
```bash
npm run dev
```

---

## Application URLs & Endpoints

| Service / Interface | URL / Endpoint | Description |
| :--- | :--- | :--- |
| **Frontend Application** | [http://localhost:5173](http://localhost:5173) | React/Vite UI with Role Dashboards & AI Chatbot |
| **API Gateway** | [http://localhost:5000](http://localhost:5000) | Central reverse proxy & auth verification |
| **Gateway Health Check** | [http://localhost:5000/health](http://localhost:5000/health) | Health status of Gateway and all downstream services |
| **Swagger API Docs** | [http://localhost:5000/api-docs](http://localhost:5000/api-docs) | Interactive API documentation |

---

## Individual Service Commands

You can also run individual services independently if needed:

```bash
# Core & Gateway
npm run dev:gateway          # API Gateway (Port 5000)
npm run dev:frontend         # React Frontend (Port 5173)

# Microservices
npm run dev:auth             # Auth Service (Port 5001)
npm run dev:patients         # Patient Service (Port 5002)
npm run dev:doctors          # Doctor Service (Port 5003)
npm run dev:appointments     # Appointment Service (Port 5004)
npm run dev:medical-records  # Medical Record Service (Port 5006)
npm run dev:notifications    # Notification Service (Port 5007)
npm run dev:billing          # Billing Service (Port 5008)
npm run dev:ai               # AI Service (Port 5010)

# Build
npm run build                # Builds the React Frontend production bundle
```

---

## Architecture Overview

```text
               ┌───────────────────────────────┐
               │    React Frontend (:5173)     │
               └───────────────┬───────────────┘
                               │ (REST / JWT)
                               ▼
               ┌───────────────────────────────┐
               │      API Gateway (:5000)      │
               └───────┬───────────────┬───────┘
                       │               │
      ┌────────────────┼───────────────┼────────────────┐
      ▼                ▼               ▼                ▼
┌───────────┐    ┌───────────┐   ┌───────────┐    ┌───────────┐
│   Auth    │    │  Patient  │   │  Doctor   │    │Appointment│
│  (:5001)  │    │  (:5002)  │   │  (:5003)  │    │  (:5004)  │
└─────┬─────┘    └─────┬─────┘   └─────┬─────┘    └─────┬─────┘
      │                │               │                │
      └────────────────┼───────────────┼────────────────┘
                       │               │
      ┌────────────────┼───────────────┼────────────────┐
      ▼                ▼               ▼                ▼
┌───────────┐    ┌───────────┐   ┌───────────┐    ┌───────────┐
│Medical Rec│    │Notificati-│   │  Billing  │    │    AI     │
│  (:5006)  │    │on (:5007) │   │  (:5008)  │    │  (:5010)  │
└───────────┘    └───────────┘   └───────────┘    └───────────┘
```