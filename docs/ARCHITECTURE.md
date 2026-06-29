# ARCHITECTURE.md

# Hermes AI Model Architecture

Last Updated: 2026-06-30

---

# High Level Architecture

User
↓
Web UI / Telegram
↓
Hermes Agent
↓
Memory + Knowledge + Tools
↓
Model Router
↓
LLM Providers

---

# Infrastructure

Host:
Local Laptop Server.

Operating System:
Ubuntu Server.

Container Runtime:
Docker.

---

# Core Components

1. Hermes Agent
2. PostgreSQL
3. ChromaDB
4. 9Router
5. Nginx
6. Optional Web UI

---

# Data Flow

User Request
↓
Hermes
↓
Memory Retrieval
↓
Knowledge Retrieval
↓
Model Selection
↓
Response Generation
↓
User

---

# Storage

Structured Data:
PostgreSQL.

Embeddings:
ChromaDB.

Documents:
Filesystem.

Configurations:
Git Repository.

---

# Deployment Strategy

Single Machine Deployment.

No Kubernetes.

No Microservices.

No Distributed System.

---

# Security Assumptions

Single User System.

Private Network.

No Public Registration.

No Anonymous Access.

---

# Future Architecture Extensions

* Voice Interface
* Calendar Integration
* GitHub Integration
* Plugin System
* MCP Support
