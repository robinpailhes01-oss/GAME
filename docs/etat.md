# État — Arkipel (21/12/2026)

## Fait (version 1 jouable)
- Île isométrique : déplacement au doigt, zoom à deux doigts, placement et déplacement des bâtiments.
- 11 bâtiments + 4 décors + obstacles ; Phare niveaux 1 à 8 qui débloque le reste.
- Or, bois, gemmes ; production même hors-ligne ; stocks plafonnés.
- Temps de travaux qui s'allongent (8 s → 16 h), ouvriers limités, accélération en gemmes.
- Caserne : 4 unités, file de formation. Combat en temps réel : 24 îles de campagne + chefs rivaux simulés, étoiles, butin, trophées.
- Objectifs à paliers, cadeau quotidien sur 7 jours, conseil du moment.
- Boutique de gemmes en **mode démo** (aucun paiement réel).
- Sauvegarde locale sur l'appareil.

## Images (21/12/2026)
- 9 bâtiments ont une vraie illustration peinte (`assets/art/`) : Phare, Mine, Scierie, Coffre-fort, Hangar, Caserne, Campement, Canon, Tour de guet. Planche d'origine : `docs/planche-batiments-1.png`.
- Encore en dessin simple : Bombarde, Cabane d'ouvrier, chantier, ruines, décors, obstacles, les 4 troupes, le sol de l'île.
- Bloqué par les crédits : Higgsfield 0,44 crédit, Kie 2,05 crédits (une planche en coûte 4), clé OpenRouter expirée.
- Méthode : une planche 3x3 sur fond magenta, puis découpe automatique (9 images pour le prix d'une).

## Interface (21/12/2026)
- 3 maquettes générées avec Higgsfield / Nano Banana 3 : `docs/maquettes/` (île, menu Construire, combat).
- Écran principal et style commun (boutons, compteurs, panneaux) refaits par GPT-6.3 Astra via OpenRouter d'après ces maquettes : 0,43 $ dépensés sur 1 $ autorisé.
- Pas encore au niveau des maquettes : fenêtres (onglets, cartes), écran de combat, île elle-même (sol plat à damier).

## Vérifié
- Typage OK, export web OK, parcours testé dans un navigateur : construire → former → attaquer → victoire.
- Pas encore testé sur un vrai téléphone (iPhone / Android).

## Pas encore fait
- Vrai paiement Apple / Google, vrais joueurs en ligne (serveur), sons et musique, clans, murailles, notifications « chantier terminé ».
- Icône et écran de lancement aux couleurs du jeu.
