# Development Workflow

Version: 0.1.0

---

# Philosophy

* Simplicity over complexity.
* Documentation first.
* Monolith first.
* Single user optimization.

---

# Branch Strategy

## Main

Production-ready code.

## Develop

Integration branch.

## Feature Branch

Format:

```text
feature/<name>
```

Example:

```text
feature/authentication
feature/chat-system
feature/memory-system
```

---

# Bugfix Branch

```text
fix/<name>
```

Example:

```text
fix/docker-volume
fix/login-error
```

---

# Documentation Branch

```text
docs/<name>
```

Example:

```text
docs/sdd
docs/database-design
```

---

# Commit Convention

## Feature

```text
feat: add authentication module
```

## Fix

```text
fix: repair docker configuration
```

## Refactor

```text
refactor: simplify database service
```

## Documentation

```text
docs: update architecture document
```

## test

```text
test: test model RAG
```

## Chore

```text
chore: update dependencies
```

---

# Versioning

Semantic Versioning:

```text
MAJOR.MINOR.PATCH
```

Example:

```text
0.1.0
0.2.0
1.0.0
```

---

# Pull Request Rules

1. Build passes.
2. Documentation updated.
3. No secrets committed.
4. Database migration reviewed.
5. No breaking changes without ADR.

---

# Repository Rules

Never commit:

```text
.env
*.db
__pycache__
node_modules
```

---

# Documentation Rules

Major decisions require:

* ADR update
* Architecture update
* Documentation update

---

# Release Flow

```text
feature
↓
develop
↓
main
↓
tag release
```

# Development Flow
```
1. Create feature branch
2. Implement feature
3. Test locally
4. Update documentation
5. Commit
6. Merge into main 
```

# Definition of Done
```
- Code berjalan
- Tidak ada error
- Dokumentasi diperbarui
- Environment reproducible
- Commit sudah dibuat
```
# Environment Rules
```
- Semua service dijalankan lewat Docker Compose
- Jangan install dependency langsung di host kecuali development tools
- Semua konfigurasi melalui .env
```

# Documentation Rules
```
PRD.md
SYSTEM_DESIGN.md
DECISIONS.md
README.md
```

# ADR Rules
```
Buat ADR baru jika:

- menambah teknologi baru;
- mengubah arsitektur;
- mengganti database;
- mengubah deployment.
```

# Folder Ownership
```
apps/        -> application entrypoints
packages/    -> business logic
docker/      -> container config
docs/        -> documentation
tests/       -> automated tests
data/        -> local development data
```