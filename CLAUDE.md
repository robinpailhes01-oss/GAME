# Arkipel — jeu mobile (Harmonie Group)

Jeu de stratégie mobile : on bâtit son île, on récolte, on améliore (temps de travaux), on forme des troupes, on attaque.
Fait avec Expo (React Native + TypeScript). Les consignes techniques Expo sont dans `AGENTS.md`.

## Où est quoi
- `src/game/data.ts` — **toutes les règles** : coûts, durées, puissance, packs de gemmes. C'est ici qu'on équilibre.
- `src/game/store.ts` — sauvegarde et logique du village (ressources, chantiers, entraînement, objectifs).
- `src/game/battle.ts` — moteur de combat + générateur d'îles ennemies.
- `src/ui/` — écrans (Home, Battle, Modals), carte isométrique (IsoMap), dessins vectoriels (Sprites).
- `docs/etat.md` — où on en est. `docs/decisions.md` — ce que Robin a tranché.

## Règles
- Paiement : **mode démo uniquement** tant que Robin n'a pas validé prix et comptes Apple/Google. Jamais de vraie clé dans le dépôt.
- Univers 100 % original (noms, dessins) : on reprend un genre, jamais un jeu existant.
- Avant de finir : `npx tsc --noEmit` puis `npx expo export --platform web` pour tester.
