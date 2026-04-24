# Spec API — Gestion Utilisateurs (Admin Backoffice)

**Contexte :** Le microservice `dev-user.devysia.eu` (JAIDO AAA) gère déjà l'auth, les profils, les rôles/permissions, les sessions du user courant et les invitations. Il **manque toute la partie admin** : un admin doit pouvoir lister, créer, modifier, suspendre, bannir… d'autres utilisateurs.

Ce document liste les endpoints à implémenter pour rendre l'onglet **admin-users** du backoffice fonctionnel. 3 sections ordonnées par priorité.

**Base URL :** `https://dev-user.devysia.eu/api/v1`
**Auth :** Bearer token JWT dans le header `Authorization` (comme les endpoints `/roles` existants). L'admin doit avoir la permission `users:read` / `users:create` / `users:update` / `users:delete` selon l'action.
**Format de réponse standard :** `{ code: 200, message: "...", data: ... }` (cohérent avec les endpoints existants).

---

## 🔥 Priorité 1 — Listing & Search

Ces 3 endpoints suffisent à afficher la page liste des utilisateurs avec ses filtres et ses KPIs.

### `GET /users`
Lister les utilisateurs avec pagination et filtres.

**Query params :**
| Param | Type | Description |
|---|---|---|
| `page` | int | Numéro de page (défaut: 1) |
| `limit` | int | Items par page (défaut: 20, max: 100) |
| `search` | string | Recherche libre (nom, email, ID) |
| `status` | string | `active` · `suspended` · `banned` · `muted` · `all` |
| `role_id` | int | Filtrer par rôle |
| `plan` | string | `free` · `premium` · `enterprise` |
| `sort` | string | `created_at` · `last_login_at` · `first_name` · `email` |
| `order` | string | `asc` · `desc` (défaut: `desc`) |
| `include_deleted` | bool | Inclure les soft-deleted (défaut: `false`) |

**Réponse 200 :**
```json
{
  "code": 200,
  "message": "Find users with success",
  "data": {
    "items": [ /* User[] — voir modèle en bas */ ],
    "total": 1284,
    "page": 1,
    "limit": 20
  }
}
```

---

### `GET /users/search?q=`
Recherche rapide type autocomplete (retourne max 20 résultats).

**Query :** `q` (string, requis)

**Réponse 200 :**
```json
{ "code": 200, "data": [ /* User[] */ ] }
```

---

### `GET /users/stats`
KPIs affichés en haut de la page admin-users.

**Réponse 200 :**
```json
{
  "code": 200,
  "data": {
    "total": 1284,
    "total_delta_percent": 12.5,
    "active": 950,
    "active_delta_percent": 8.3,
    "banned_or_suspended": 42,
    "banned_delta_count": -2,
    "new_this_month": 84,
    "new_delta_percent": 23.1,
    "retention_rate_percent": 94.2,
    "retention_delta_percent": 1.8
  }
}
```

---

## 🔥 Priorité 2 — CRUD Users

Permet de créer, voir, modifier et supprimer un utilisateur depuis l'admin.

### `GET /users/{id}`
Détail complet d'un utilisateur.

**Réponse 200 :**
```json
{ "code": 200, "data": /* User complet, voir modèle */ }
```

**Réponse 404 :** user introuvable (incluant soft-deleted si `include_deleted=false`).

---

### `POST /users`
Création d'un utilisateur **par l'admin** (sans email de vérification, compte actif immédiatement).

**Body :**
```json
{
  "first_name": "Marie",
  "last_name": "Dupont",
  "email": "marie.dupont@company.com",
  "role_id": 9,
  "plan": "free",
  "password": "TempP@ss2026!",
  "send_welcome_email": true
}
```

- `password` optionnel : si absent, génère un mot de passe temporaire et l'envoie par email.
- `send_welcome_email` par défaut `true`.
- Retourne 409 si email déjà utilisé.

**Réponse 201 :**
```json
{ "code": 201, "message": "User created", "data": /* User créé */ }
```

---

### `PUT /users/{id}`
Mise à jour partielle.

**Body (tous les champs optionnels) :**
```json
{
  "first_name": "Marie",
  "last_name": "Martin",
  "email": "marie.martin@company.com",
  "role_id": 10,
  "plan": "premium",
  "verified": true
}
```

**Règles :**
- Si `email` change → doit repasser en `verified=false` ? (à discuter)
- Renvoie 409 si email déjà pris par un autre user.

**Réponse 200 :** user mis à jour.

---

### `DELETE /users/{id}`
**Soft delete** (set `deleted_at = now`, garde la donnée).

**Réponse 200 :**
```json
{ "code": 200, "message": "User soft-deleted" }
```

---

### `DELETE /users/{id}/hard-delete`
Suppression définitive. Action irréversible.

**Réponse 200.**

---

### `POST /users/{id}/restore`
Restaure un user soft-deleted.

**Réponse 200 :** user restauré.

---

### `GET /users/deleted`
Liste les users soft-deleted (corbeille). Mêmes query params que `GET /users`.

**Réponse 200 :** paginée comme `GET /users`.

---

## 🟡 Priorité 3 — Actions sur statut
![alt text](image.png)
Permet de suspendre / bannir / mute / réactiver un utilisateur.

### `POST /users/{id}/suspend`
Suspend temporaire (compte inaccessible mais pas banni).

**Body :**
```json
{ "reason": "Non-paiement facture #1234" }
```

**Effet :** `status = "suspended"`, `suspend_reason` stocké, `suspended_at = now`.

**Réponse 200 :** user mis à jour.

---

### `POST /users/{id}/ban`
Bannissement permanent.

**Body :**
```json
{ "reason": "Violation CGU — harcèlement" }
```

**Effet :** `status = "banned"`, `ban_reason` stocké, `banned_at = now`.

**Réponse 200 :** user mis à jour.

---

### `POST /users/{id}/mute`
Silence temporaire (l'utilisateur peut se connecter mais ne peut plus poster/interagir).

**Body :**
```json
{ "reason": "Comportement déplacé sur la communauté", "duration_days": 30 }
```

- `duration_days` par défaut : `30`

**Effet :** `status = "muted"`, `mute_until = now + duration_days`, `mute_reason` stocké.

**Réponse 200 :** user mis à jour.

---

### `POST /users/{id}/reactivate`
Annule toute sanction (suspend / ban / mute). Remet `status = "active"`.

**Body :** `{}` ou optionnel `{ "note": "Résolution du litige #1234" }`

**Effet :** clear `suspend_reason`, `ban_reason`, `mute_until`, `mute_reason` → `status = "active"`.

**Réponse 200 :** user mis à jour.

---

### `PATCH /users/{id}/verify`
Toggle le badge "vérifié".

**Body :**
```json
{ "verified": true }
```

**Réponse 200 :** user mis à jour.

---

### `POST /users/{id}/reset-password`
Déclenche un email "réinitialisez votre mot de passe" (initié par l'admin, différent du `/auth/forgot-password` qui est self-service).

**Body :** `{}`

**Réponse 200 :**
```json
{ "code": 200, "message": "Reset email sent to user@example.com" }
```

---

## 📦 Modèle `User` (réponse)

```json
{
  "id": 1,
  "email": "user@jaido.ai",
  "first_name": "Marie",
  "last_name": "Dupont",
  "role_id": 9,
  "role": {
    "id": 9,
    "name": "admin",
    "description": "System administrator"
  },
  "plan": "premium",
  "status": "active",
  "verified": true,
  "avatar_url": "https://...",
  "phone_number": "+33612345678",
  "country_code": "FR",
  "location": "Paris, France",
  "timezone": "Europe/Paris",
  "company": "JAIDO",
  "job_title": "Software Engineer",
  "mute_until": null,
  "mute_reason": null,
  "suspend_reason": null,
  "banned_at": null,
  "ban_reason": null,
  "last_login_at": "2026-04-20T14:32:00Z",
  "created_at": "2025-12-30T10:00:00Z",
  "updated_at": "2026-04-20T14:32:00Z",
  "deleted_at": null
}
```

### Valeurs possibles pour `status`
- `active` — normal
- `suspended` — suspendu temporairement (non-paiement, etc.)
- `banned` — banni définitivement
- `muted` — silence temporaire (jusqu'à `mute_until`)
- `pending` — inscription pas encore vérifiée

---

## 🔐 Permissions requises

Réutilise le système existant de permissions (déjà en place via `/permissions`).

| Endpoint | Permission requise |
|---|---|
| `GET /users` · `/users/{id}` · `/users/search` · `/users/stats` · `/users/deleted` | `users:read` |
| `POST /users` | `users:create` |
| `PUT /users/{id}` · `PATCH /users/{id}/verify` | `users:update` |
| `DELETE /users/{id}` · `/users/{id}/hard-delete` · `/users/{id}/restore` | `users:delete` |
| `POST /users/{id}/suspend` · `/ban` · `/mute` · `/reactivate` · `/reset-password` | `users:update` |

Les permissions `users:create`, `users:read`, `users:update`, `users:delete` sont déjà présentes dans la DB (permission IDs 1, 2, 3, 4).

---

## ✅ Checklist pour le dev backend


- [ ] Endpoint `POST /users` (admin-create)
- [ ] Endpoint `POST /users/{id}/suspend`
- [ ] Endpoint `POST /users/{id}/ban`
- [ ] Endpoint `POST /users/{id}/mute`
- [ ] Endpoint `POST /users/{id}/reactivate`
- [ ] Endpoint `PATCH /users/{id}/verify`
- [ ] Endpoint `POST /users/{id}/reset-password`
- [ ] Mise à jour du Swagger (doc.json) avec tous ces endpoints
- [ ] Ajout des permissions dans la table si besoin (déjà OK pour `users:*`)

---

## 📧 Notes pour l'implémentation

- **CORS** : autoriser l'origine `http://localhost:3000` (et les URLs de staging/prod) pour permettre au backoffice d'appeler l'API directement.
- **Certificat SSL** : actuellement `dev-user.devysia.eu` a un cert invalide (`ERR_CERT_AUTHORITY_INVALID`). À corriger en parallèle (Let's Encrypt) pour que les devs n'aient pas à bypass le cert manuellement.
- **Audit log** : chaque action admin (ban, suspend, delete, impersonate…) doit générer une entrée dans `/audit-logs` avec l'admin qui a effectué l'action.
- **Rate limiting** : recommandé sur les actions sensibles (bulk delete, reset-password) pour éviter abus.
