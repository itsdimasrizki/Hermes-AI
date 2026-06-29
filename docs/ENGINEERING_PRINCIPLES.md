# ENGINEERING_PRINCIPLES.md

# Philosophy

Build simple systems first.
Optimize later.

---

# Principles

## EP-001

Simplicity over complexity.

Selalu pilih solusi paling sederhana yang memenuhi kebutuhan.

---

## EP-002

Single-user optimization.

Sistem dioptimalkan untuk satu pengguna.

Jangan mendesain untuk ribuan pengguna.

---

## EP-003

Self-hosted first.

Prioritaskan solusi yang dapat dijalankan sendiri.

---

## EP-004

Documentation first.

Keputusan penting harus terdokumentasi.

---

## EP-005

Avoid overengineering.

Jangan menambahkan teknologi tanpa kebutuhan nyata.

---

## EP-006

Monolith first.

Gunakan arsitektur sederhana sebelum mempertimbangkan microservices.

---

## EP-007

Docker first.

Semua service harus dapat dijalankan menggunakan Docker.

---

## EP-008

Prefer open source.

Gunakan solusi open source jika memungkinkan.

---

## EP-009

Human approval required.

Aksi penting memerlukan persetujuan pengguna.

---

## EP-010

Local first.

Data pribadi sebaiknya tetap berada di perangkat sendiri.

---

## EP-011

Reproducibility.

Setup dapat dipindahkan ke mesin lain dengan mudah.

---

## EP-012

Observability.

Setiap service harus memiliki logging yang jelas.

---

# Anti-Patterns

Do not introduce:

* Kubernetes
* Microservices
* Distributed systems
* Event streaming
* Multiple databases
* Enterprise architecture

unless there is a real requirement.
