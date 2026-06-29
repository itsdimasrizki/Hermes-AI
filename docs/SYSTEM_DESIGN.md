# System Design Document (SDD)

Project: Hermes AI Model
Version: 0.1.0
Status: Draft

---

# Purpose

Hermes AI Model adalah Personal AI Operating System untuk satu pengguna.

Tujuan utama:

* Personal Assistant
* Coding Assistant
* Second Brain
* Knowledge Management
* Productivity Assistant

---

# Scope V1 (Locked)

## Included

* Multi Session Chat
* Long-term Memory
* Knowledge Base (RAG)
* Coding Assistant
* Project Task Management
* File System Agent
* Multi Model Router
* GitHub Integration
* Notion Integration
* Web UI
* Telegram Interface

---

## Excluded

* Voice Assistant
* Calendar Integration
* Plugin System
* Autonomous Agent
* Multi User System
* Mobile Application
* Knowledge Graph
* Home Automation

---

# High Level Architecture

```text
Web UI
Telegram
     ↓
Hermes API
     ↓
────────────────────
Chat Service
Memory Service
Knowledge Service
Project Service
Task Service
Tool Service
Permission Service
Execution Service
Integration Service
Model Service
────────────────────
     ↓
PostgreSQL + pgvector
Filesystem
9Router
LLM Providers
```

---

# Deployment

Architecture:

```text
Single Machine Deployment
```

Host:

```text
Local Laptop Server
```

Container Runtime:

```text
Docker
Docker Compose
```

---

# Workspace Structure

```text
~/Hermes/
├── projects/
├── notes/
├── knowledge/
├── memory/
├── attachments/
├── logs/
├── backups/
└── config/
```

---

# Core Modules

## Chat Service

Responsibilities:

* conversations
* sessions
* message history

---

## Memory Service

Responsibilities:

* memory extraction
* memory retrieval
* project memory
* long-term memory

---

## Knowledge Service

Responsibilities:

* indexing
* chunking
* embeddings
* retrieval

---

## Project Service

Responsibilities:

* project metadata
* repository context
* project understanding

---

## Task Service

Responsibilities:

* project todo
* progress tracking
* milestones

---

## Tool Service

Responsibilities:

* filesystem tools
* github tools
* notion tools

---

## Permission Service

Responsibilities:

* permission policies
* execution approval
* resource access

---

## Execution Service

Responsibilities:

* command execution
* patch application
* diff preview

---

## Model Service

Responsibilities:

* provider abstraction
* model selection
* 9Router integration

---

# Database

Primary Database:

```text
PostgreSQL + pgvector
```

---

# Storage

Documents:

```text
Filesystem
```

Embeddings:

```text
PostgreSQL + pgvector
```

---

# Authentication

```text
Email
Password
JWT Session
```

---

# Security Principles

* Human approval required.
* Permission-based execution.
* Workspace isolation.
* Audit logging.

---

# Permission Modes

## Allow

Automatic execution.

## Ask

Require user approval.

## Deny

Execution blocked.

---

# Development Principles

* Simplicity over complexity.
* Monolith first.
* Documentation first.
* Self-hosted first.
* Avoid overengineering.

---

# Success Criteria

Hermes V1 dianggap berhasil apabila:

1. Digunakan setiap hari.
2. Mengingat informasi lintas sesi.
3. Memahami project aktif.
4. Membantu coding.
5. Menjawab berdasarkan knowledge base.
6. Berjalan stabil di laptop lokal.
