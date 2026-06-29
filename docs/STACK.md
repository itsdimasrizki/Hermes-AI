# STACK.md

# Hermes AI Model Technology Stack

Last Updated: 2026-06-30

---

# Project Philosophy

* Self-hosted first.
* Single user system.
* Simple architecture.
* Avoid overengineering.
* Prefer open source.

---

# Infrastructure

Host Machine:
Local Laptop Server.

Operating System:
Ubuntu Server 24.04 LTS.

Containerization:
Docker.

Container Orchestration:
Docker Compose.

Reverse Proxy:
Nginx.

Remote Access:
Tailscale.

---

# AI Layer

AI Framework:
Hermes Agent.

Model Router:
9Router.

Supported Models:

* GPT
* Gemini
* Claude
* Qwen
* DeepSeek

---

# Backend

Primary Backend:
Python.

Framework:
FastAPI.

Package Manager:
uv or pip.

Task Runner:
Makefile.

---

# Databases

Relational Database:
PostgreSQL.

Vector Database:
ChromaDB.

File Storage:
Local Filesystem.

---

# Frontend

Primary Interface:
Web UI.

Secondary Interface:
Telegram.

Future Interface:
Voice Assistant.

---

# Development Tools

Version Control:
Git.

Repository Hosting:
GitHub.

IDE:
VSCode.

Documentation:
Markdown.

API Testing:
Postman.

---

# Monitoring

Logs:
Docker Logs.

Future:
Grafana.

Future:
Prometheus.

---

# Deployment Strategy

Development:
Local Machine.

Production:
Local Server.

Future:
VPS.
