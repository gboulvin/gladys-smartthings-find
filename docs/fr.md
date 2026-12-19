# SmartThings Find

Balises Samsung SmartTag et Galaxy : position et batterie via SmartThings Find

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **SmartThings Find** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

1. Connectez-vous sur [smartthingsfind.samsung.com](https://smartthingsfind.samsung.com) avec votre compte Samsung.
2. Dans les outils de développement de votre navigateur, copiez la valeur du cookie `JSESSIONID` de ce site.
3. Collez-la dans **Cookie de session** dans l'onglet Configuration de l'intégration, puis cliquez sur **Tester la connexion**.

Facultatif : le seuil de batterie faible (20 % par défaut) et l'intervalle de rafraîchissement (5 minutes par défaut). La session expire de temps en temps : quand l'état devient rouge, collez un nouveau cookie. Le cookie est stocké comme un secret et jamais journalisé.

Samsung ne publie pas d'API officielle pour SmartThings Find : l'intégration lit le même service web que le site, elle peut donc cesser de fonctionner si Samsung le modifie.

## Utilisation

Lancez une découverte dans l'onglet Découverte : chaque balise devient un appareil avec deux fonctionnalités, sa **batterie** (%) et sa **position** (`latitude,longitude`). Ajoutez-les à vos tableaux de bord et à vos scènes. La connexion passe par le cloud de Samsung (il n'existe pas de mode local).

## Scènes et tableaux de bord

- Déclencheurs : **Balise déplacée** (nouvelle position à 50 m ou plus de la précédente ; variables : nom, latitude, longitude, distance) et **Batterie de la balise faible** (variables : nom, batterie). Les deux se filtrent sur une balise.
- Actions : **Actualiser les balises** (sortie : nombre) et **Localiser une balise** (sorties : trouvée, latitude, longitude, batterie). Ces actions ne déclenchent jamais les déclencheurs.
- Widget **Balises** : batterie de chaque balise, dernière position et bouton d'actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-smartthings-find/issues).
