# Portfolio 3D — Timéo Steeg

Portfolio de développeur web immersif : scène WebGL temps réel, animations au scroll et micro-interactions.

## Ce qu'il y a dedans

- **Scène 3D (Three.js)** : un blob iridescent déformé par du bruit simplex dans un shader maison, qui réagit à la souris (bosse sous le curseur) et à la vitesse de scroll, entouré d'anneaux en orbite et d'une galaxie de ~9 000 particules.
- **Post-processing** : bloom, aberration chromatique liée à la vitesse de scroll, vignette.
- **Chorégraphie au scroll** : l'objet 3D change de place, de taille et de couleur selon la section.
- **GSAP + ScrollTrigger + Lenis** : smooth scroll, titres lettre par lettre, texte qui s'allume mot par mot, projets en scroll horizontal épinglé, timeline qui se dessine.
- **Interactions** : curseur personnalisé, boutons magnétiques, cartes en tilt 3D avec reflet, nuage de compétences 3D qu'on peut faire tourner, liens qui « brouillent » leur texte au survol.
- **Responsive & accessible** : version mobile allégée, prise en compte de `prefers-reduced-motion`, fond de secours si WebGL est indisponible.

## Lancer en local

```bash
npm install
npm run dev
```

## Build de production

```bash
npm run build     # génère dist/
npm run preview   # sert dist/ en local
```

## Mettre en ligne

Le build est un site statique (`dist/`) avec des chemins relatifs, il fonctionne partout :

- **Vercel / Netlify** (gratuit, marche avec un dépôt privé) : importer le dépôt, commande `npm run build`, dossier `dist`.
- **GitHub Pages** : Settings → Pages → Source : *GitHub Actions*. Le workflow *Deploy to GitHub Pages* publie ensuite le site à chaque push sur `main`, à l'adresse https://timeo46464.github.io/portfolio-3d/.

## Structure

```
index.html        contenu du site
src/main.js       smooth scroll, animations GSAP, curseur, interactions
src/scene.js      scène Three.js, shaders, post-processing
src/sphere.js     nuage de compétences 3D
src/style.css     styles
img/              images des projets
```
