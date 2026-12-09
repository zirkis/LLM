# Surveillance Pathé — séance 59574

**Statut : non opérationnelle. Aucun contrôle périodique ni alerte de changement n’est activé.**

Objectif : signaler un nombre de places libres différent de **5**, sans utiliser un ordinateur personnel.

## Résultat des tests hébergés

Tests réalisés le 9 décembre 2026 sur les machines GitHub Actions :

- [Premier essai Chromium](https://github.com/zirkis/LLM/actions/runs/48373211521) : compteur absent après 90 secondes.
- [Diagnostic réseau](https://github.com/zirkis/LLM/actions/runs/48373922448) : la page de réservation renvoie HTTP 403 et affiche « Erreur d’accès ».
- [Chromium graphique sous écran virtuel](https://github.com/zirkis/LLM/actions/runs/48374292778) : la navigation commence en HTTP 200, puis Pathé refuse l’accès avec un HTTP 403. Aucun compteur lisible.

Ces erreurs ne prouvent aucun changement du nombre de places. Les exécutions restent manuelles (`workflow_dispatch`) pour éviter les contrôles inutiles et les notifications d’échec répétées.

## Code fourni

`monitor.mjs` ouvre la page de réservation avec Chromium, attend un compteur visible du type « 5 places libres », et distingue :

- valeur 5 : contrôle réussi ;
- autre valeur confirmée : alerte de changement, code de sortie 1 ;
- lecture impossible : erreur de surveillance, code de sortie 2.

Il ne réutilise aucun cookie personnel ni identifiant Pathé. Il cesse toute lecture après le début de la séance, le **16 décembre 2026 à 20 h, Europe/Paris**.

## Exécution manuelle

Dans l’onglet Actions, choisir « Places Pathé — séance 59574 », puis « Run workflow ». Un dépôt public et le runner standard `ubuntu-latest` permettent l’exécution sans facturation des minutes. Aucune archive d’exécution n’est stockée.

Ne pas activer un contrôle toutes les cinq minutes tant qu’une exécution hébergée n’a pas confirmé le vrai compteur. Les tâches planifiées GitHub peuvent être retardées ou omises.

Les alertes e-mail GitHub dépendent des réglages personnels de notifications Actions. Leur réception n’a pas été vérifiée. Aucune notification ChatGPT n’est configurée.

## Condition nécessaire pour poursuivre

Il faut un accès hébergé que Pathé accepte. Le fonctionnement dans un navigateur personnel ne démontre pas qu’un navigateur dans un centre de données sera accepté. Les essais ci-dessus ne permettent pas de promettre une surveillance fiable depuis GitHub.
