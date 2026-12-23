# Camadas (geradas)

Estes arquivos são **saída** de `node scripts/process-assets.mjs` — não edite à mão.

| Arquivo | Uso |
| --- | --- |
| `hero-figure.webp` (+ `_depth`) | o Soberano de frente (recorte, alpha premultiplicado) |
| `hero-sky.webp` | céu de brasa do mundo I |
| `sentinel.webp` (+ `_depth`) | sentinela — flancos do hero e a Hoste instanciada |
| `back-figure.webp` (+ `_depth`) | o Soberano de costas (capa com vento) |
| `monolith-land.webp` (+ `_depth`) | planície de obsidiana do mundo II |
| `presence.webp` (+ `_depth`) | plate da ruína (mundo III, pôster final, hotspots) |
| `stone.webp` | pedra com glifos (título, letras 3D, menu) |
| `detail-*.webp` | closes da Regalia |

Para trocar uma arte: substitua o PNG de mesmo nome em `/assets-src/raw`, rode o script e ajuste as
âncoras em `src/config.ts` (`ANCHORS`, `RELICS`). `*_depth.webp` = mapa de profundidade
(branco = perto); sobrescreva com um mapa real (Depth‑Anything / MiDaS) quando tiver.

Os arquivos ficam em `src/` (e não em `/public`) porque o build é single‑file e precisa embuti‑los.
