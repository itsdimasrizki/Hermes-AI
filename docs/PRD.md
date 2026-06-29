# Product Requirements Document (PRD)

# Hermes AI Model

Version: 0.1.0
Status: Draft
Owner: Dimas Rizki Ardiansyah
Last Updated: 2026-06-30

---

# 1. Product Overview

Hermes AI Model adalah Personal AI Operating System (Personal AI OS) untuk satu pengguna (single user).

Tujuan utama Hermes adalah menjadi:

* Personal Assistant
* Coding Assistant
* Second Brain
* Knowledge Management System
* Productivity Assistant

Hermes bukan chatbot umum dan bukan pengganti manusia.

---

# 2. Target User

Primary User:

* Dimas Rizki Ardiansyah

System Type:

* Single User System

Jumlah pengguna:

* 1 pengguna.

---

# 3. Product Goals

Goal 1:
Menyediakan AI assistant yang memahami konteks pribadi pengguna.

Goal 2:
Menyimpan informasi dan memori jangka panjang.

Goal 3:
Membantu aktivitas programming dan debugging.

Goal 4:
Membantu pencarian informasi pribadi dan dokumentasi.

Goal 5:
Meningkatkan produktivitas sehari-hari.

---

# 4. Problems To Solve

P1.
Informasi dan catatan tersebar di banyak tempat.

P2.
Sulit mengingat detail proyek lama.

P3.
Sulit mencari dokumentasi yang pernah dibuat.

P4.
Membutuhkan AI yang memahami konteks pribadi.

P5.
Membutuhkan AI yang membantu pekerjaan teknis dan belajar.

---

# 5. Product Scope

## In Scope (V1)

* Chat Interface
* Web Interface
* Telegram Interface
* Persistent Memory
* Conversation History
* Document Search
* Source Code Search
* Knowledge Base
* Coding Assistant
* Summarization
* Multi Model Support

---

## Out Of Scope (V1)

* Voice Assistant
* Mobile Native Application
* Multi User System
* Home Automation
* IoT Integration
* Autonomous Agent
* Training LLM dari nol
* Social Platform
* Marketplace
* AGI

---

# 6. User Capabilities

Pengguna dapat:

* bertanya kepada Hermes;
* menyimpan informasi;
* mencari dokumen;
* mengunggah file;
* meminta bantuan coding;
* meminta ringkasan.

---

# 7. System Capabilities

Hermes dapat:

* menjawab pertanyaan;
* membaca dokumen;
* membaca source code;
* menyimpan memori;
* mencari informasi dari knowledge base;
* menggunakan beberapa model AI;
* memanggil tools yang diizinkan.

Hermes tidak dapat:

* mengakses data tanpa izin;
* menjalankan aksi berbahaya otomatis;
* mengambil keputusan penting tanpa persetujuan pengguna;
* bertindak sebagai manusia.

---

# 8. Functional Requirements

FR-001
Sistem dapat melakukan percakapan.

FR-002
Sistem dapat menyimpan histori percakapan.

FR-003
Sistem dapat menyimpan memori pengguna.

FR-004
Sistem dapat membaca file PDF.

FR-005
Sistem dapat membaca file Markdown.

FR-006
Sistem dapat membaca source code.

FR-007
Sistem dapat melakukan pencarian dokumen.

FR-008
Sistem dapat menjawab berdasarkan knowledge base.

FR-009
Sistem dapat membantu debugging.

FR-010
Sistem dapat menggunakan lebih dari satu model AI.

FR-011
Sistem dapat diakses melalui Telegram.

FR-012
Sistem dapat diakses melalui browser.

---

# 9. Non Functional Requirements

NFR-001
Sistem harus dapat berjalan pada laptop lokal.

NFR-002
Sistem tidak memerlukan GPU dedicated.

NFR-003
Sistem harus mendukung Linux.

NFR-004
Sistem harus menggunakan Docker.

NFR-005
Memory harus persisten setelah restart.

NFR-006
Response time target:
kurang dari 10 detik.

NFR-007
Konfigurasi sistem harus dapat dipindahkan ke server lain.

NFR-008
Data pengguna harus tetap lokal apabila memungkinkan.

---

# 10. Success Metrics

Sistem dianggap berhasil apabila:

* dapat digunakan setiap hari;
* dapat mengingat informasi lintas sesi;
* dapat menjawab pertanyaan tentang dokumen pribadi;
* dapat membantu aktivitas coding;
* dapat diakses dari laptop dan HP.

---

# 11. Assumptions

* pengguna memiliki koneksi internet;
* pengguna memiliki API key model AI;
* pengguna memiliki laptop yang dapat dijadikan server lokal.

---

# 12. Constraints

* budget mahasiswa;
* single user only;
* self-hosted first;
* infrastruktur sederhana;
* mengutamakan open source.

---

# 13. Technology Preferences

Operating System:
Ubuntu Server.

Container:
Docker.

Database:
PostgreSQL.

Vector Database:
ChromaDB.

AI Framework:
Hermes Agent.

Model Router:
9Router.

Reverse Proxy:
Nginx.

Programming Languages:
Python, TypeScript.

---

# 14. Future Features (Not V1)

* Voice Interface
* Calendar Integration
* Email Integration
* GitHub Integration
* Task Automation
* Plugin System
* MCP Integration
* Multi Device Synchronization

---

# 15. Definitions

Memory:
Informasi yang disimpan untuk penggunaan di masa depan.

Knowledge Base:
Kumpulan dokumen yang dapat dicari oleh AI.

Tool:
Fungsi eksternal yang dapat dipanggil AI.

Model:
LLM seperti GPT, Gemini, Claude, atau Qwen.

Session:
Satu percakapan aktif.

Second Brain:
Sistem untuk menyimpan dan mengambil kembali pengetahuan pribadi.

---

# 16. Engineering Principles

1. Simplicity over complexity.
2. Documentation first.
3. Self-hosted first.
4. Modular architecture.
5. Avoid overengineering.
6. Human approval before important actions.
7. Prefer explicit behavior over implicit behavior.
8. Prefer deterministic workflows over autonomous workflows.
