/**
 * Turn a raw API error (HTTP status in the message, backend envelope, thrown
 * Error, whatever) into something a non-technical user can actually read.
 *
 * The goal is ONE place to translate tech-speak into human French so toasts
 * across the app stay consistent: no more "HTTP 409: duplicate key" shown
 * to the person using the back office.
 *
 * Usage:
 *   try { ... } catch (e) {
 *     const { title, description } = humanizeError("créer l'utilisateur", e);
 *     toast.error(title, { description });
 *   }
 */

export interface HumanizedError {
  title: string;
  description?: string;
}

/**
 * @param action  Short French verb phrase describing the user intent
 *                ("créer l'utilisateur", "modifier le rôle", etc.). Used in
 *                the fallback title, so write it as if completing the
 *                sentence "Impossible de {action}".
 */
export function humanizeError(action: string, err: unknown): HumanizedError {
  const raw = err instanceof Error ? err.message : String(err ?? "");
  const lower = raw.toLowerCase();

  // ─── Auth / session ─────────────────────────────────────────────
  if (/http 401/i.test(raw) || /unauthorized|token.*(expir|invalid)/i.test(lower)) {
    return {
      title: "Session expirée",
      description: "Reconnecte-toi pour continuer.",
    };
  }
  if (/http 403/i.test(raw) || /forbidden|permission/i.test(lower)) {
    return {
      title: "Accès refusé",
      description: "Tu n'as pas les droits nécessaires pour cette action.",
    };
  }

  // ─── Not found ─────────────────────────────────────────────────
  if (/http 404/i.test(raw) || /not found/i.test(lower)) {
    return {
      title: "Élément introuvable",
      description: "Il a peut-être été supprimé ou déplacé entre-temps. Rafraîchis la page.",
    };
  }

  // ─── Conflicts / duplicates ────────────────────────────────────
  if (/http 409/i.test(raw) || /already exists|duplicate|unique/i.test(lower)) {
    if (/email/i.test(lower)) {
      return {
        title: "Email déjà utilisé",
        description: "Un compte existe déjà avec cette adresse email.",
      };
    }
    if (/(name|nom)/i.test(lower)) {
      return {
        title: "Nom déjà pris",
        description: "Choisis un autre nom, celui-ci existe déjà.",
      };
    }
    return {
      title: "Déjà existant",
      description: "Un élément avec ces mêmes informations existe déjà.",
    };
  }

  // ─── Validation / bad input ────────────────────────────────────
  if (/http 400/i.test(raw) || /bad request|validation|invalid/i.test(lower)) {
    // Password strength is super common, call it out specifically
    if (/password.*strength|mot de passe.*faible|password.*requirements/i.test(lower)) {
      return {
        title: "Mot de passe trop faible",
        description: "Utilise au moins 8 caractères avec majuscule, chiffre et caractère spécial.",
      };
    }
    if (/email/i.test(lower)) {
      return {
        title: "Email invalide",
        description: "Vérifie le format de l'adresse email (ex. nom@domaine.fr).",
      };
    }
    if (/foreign key|fk_/i.test(lower)) {
      return {
        title: "Référence invalide",
        description: "Un des éléments sélectionnés n'existe plus. Rafraîchis la page et réessaie.",
      };
    }
    if (/required|missing/i.test(lower)) {
      return {
        title: "Informations manquantes",
        description: "Remplis tous les champs obligatoires.",
      };
    }
    return {
      title: "Informations incorrectes",
      description: "Vérifie les champs saisis et réessaie.",
    };
  }

  // ─── Rate limiting ─────────────────────────────────────────────
  if (/http 429/i.test(raw) || /too many/i.test(lower)) {
    return {
      title: "Trop de tentatives",
      description: "Attends quelques minutes avant de réessayer.",
    };
  }

  // ─── Server / network failure ──────────────────────────────────
  if (/http 5\d\d/i.test(raw) || /internal server/i.test(lower)) {
    return {
      title: "Le serveur a rencontré un problème",
      description: "Réessaie dans un instant. Si ça persiste, contacte le support.",
    };
  }
  if (/failed to fetch|networkerror|network error|offline/i.test(lower)) {
    return {
      title: "Problème de connexion",
      description: "Vérifie ta connexion internet et réessaie.",
    };
  }

  // ─── Fallback ─────────────────────────────────────────────────
  return {
    title: `Impossible de ${action}`,
    // Don't show the raw backend message if it's too long or cryptic
    description: raw && raw.length > 0 && raw.length < 150
      ? "Détails : " + raw
      : "Une erreur inattendue est survenue. Réessaie dans un instant.",
  };
}
