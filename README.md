# 🚨 Incident Response System

A multi-container Docker application that demonstrates real-world DevOps concepts through a practical incident management workflow. Inspired by the Docker voting app example, this project showcases service orchestration, async message queuing, and loosely coupled architecture.

---

## 📸 Screenshots

### Submit App — User A
![Submit App](./screenshots/submit.png)

### Dashboard — User B
![Dashboard](./screenshots/dashboard.png)

---

## 🏗️ Architecture

![Architecture Diagram](./screenshots/incident_system_architecture.svg)

### How it works:

1. **User A** opens the Submit app and reports an incident (title + description)
2. The Submit app pushes the job to **Redis** (`incident_queue`) — it never touches PostgreSQL directly
3. The **Worker** picks the job from Redis, saves it to **PostgreSQL** as `pending`
4. **User B** opens the Dashboard and sees all pending incidents in real time
5. User B selects a severity (Low / Medium / High / Critical) and clicks Classify
6. The Dashboard pushes the classification to **Redis** (`classify_queue`)
7. The **Worker** picks it up and updates the incident in **PostgreSQL** (`classified`)
8. Both apps poll PostgreSQL every 5 seconds — User A sees their incident status change automatically

---

## 🧱 Services

| Service | Tech | Role | Port |
|---|---|---|---|
| `submit` | Node.js + EJS | User A submits incidents | 5010 |
| `dashboard` | Node.js + EJS | User B classifies incidents | 5011 |
| `worker` | Node.js | Consumes Redis queues, writes to PostgreSQL | — |
| `redis` | Redis 7 | Message queue (incident + classify queues) | — |
| `db` | PostgreSQL 15 | Persistent storage | — |

---

## 💡 What This Project Demonstrates

### ✅ Docker & Docker Compose
- Multi-container orchestration with 5 services
- Custom Dockerfiles using `node:18-alpine` for minimal image size
- Layer-optimized builds (`COPY package*.json` before `COPY . .`)
- Named volumes for database persistence
- Automatic schema initialization via `init.sql`

### ✅ Loose Coupling
- `submit` and `dashboard` never talk to each other directly
- **Worker is the only service that writes to PostgreSQL**
- Redis acts as the middleman — services drop messages and walk away
- If the worker crashes, jobs stay safely in Redis until it recovers

### ✅ Async Message Queue
- Two Redis queues: `incident_queue` and `classify_queue`
- Worker uses `brpop` (blocking pop) — waits silently, wakes instantly on new jobs
- No polling loops wasting CPU

### ✅ Security Best Practices
- No secrets hardcoded anywhere
- `.env` file for secrets, `.env.example` committed to repo
- `.dockerignore` prevents leaking `.env` or `node_modules` into images

### ✅ Reproducibility
- One command runs the entire system
- Database schema auto-initializes on first run
- No manual setup steps required

---

## 🛠️ Tech Stack

- **Runtime**: Node.js 18
- **Framework**: Express.js
- **Templating**: EJS
- **Queue**: Redis 7 (ioredis client)
- **Database**: PostgreSQL 15 (node-postgres client)
- **Containers**: Docker + Docker Compose
- **Base Image**: node:18-alpine

