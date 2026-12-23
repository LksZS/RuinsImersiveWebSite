# SOVRAN — The Ashen Crown

Site‑cinema one‑page, imersivo, em WebGL: seis mundos, cinco transições em shader, uma vontade.

> **Nota de direção.** Este projeto é um **conceito original**. O personagem (o Soberano de coroa de
> obsidiana, máscara sem olhos com uma única fenda de luz e halo partido), o nome, o logotipo, a paleta
> (brasa → ametista → osso) e todas as artes foram criados para esta demo. A estrutura narrativa
> (mundos + transições físicas/mágicas), a stack e as interações seguem o briefing; marcas, personagens
> e artes de terceiros não foram reproduzidos. Para usar outra identidade, troque as artes pelas suas
> (com os devidos direitos) no pipeline descrito abaixo — nenhum código precisa mudar.

---

## Stack

| Camada | Tecnologia |
| --- | --- |
| Build | Vite 7 + React 19 + TypeScript (strict) + Tailwind v4 |
| 3D | three.js via **React Three Fiber** + **drei** (`PerformanceMonitor`) |
| Pós | **pmndrs/postprocessing** (Bloom HDR mip‑blur + `FilmEffect` próprio) |
| Shaders | GLSL próprio, modular (`#include "noise"` / `"common"` — blocos no estilo lygia, sem plugin) |
| Movimento | **GSAP** (ScrollTrigger, SplitText, ScrambleText, DrawSVG, Flip, CustomEase) + **Lenis** |
| Estado | **Zustand** (reativo) + objeto `runtime` (não reativo, lido por frame) |
| Áudio | **Howler.js** sobre um sintetizador em runtime (mudo por padrão) |
| Dev | **Leva** (apenas em `npm run dev`) para os dials de `config.TUNE` |

## Rodando

```bash
npm install
npm run dev        # painel Leva disponível (canto superior direito)
npm run build      # gera dist/index.html (build single-file do template)
npm run preview
```

Flags de QA na URL: `?skip` (pula a coreografia do preloader) · `?q=high|low` (força o tier) ·
`?nogl` (força o fallback 2D) · `?reduce` (força reduced‑motion).

## Arquitetura

```
scroll (Lenis ⇄ gsap.ticker ⇄ ScrollTrigger)
   │
   ├─ hooks/useScrollProgress → runtime.chapter / runtime.progress[]      (fonte única de verdade)
   │
   ├─ webgl/timeline.ts  updateFrame()  → frame { a, b, mode, t, parâmetros por mundo, fx }
   │        │
   │        ▼
   │   mundo A ─▶ FBO A ┐
   │                    ├─▶ compositor.frag (transição) ─▶ Bloom ─▶ FilmEffect ─▶ tela
   │   mundo B ─▶ FBO B ┘        (webgl/Director.tsx)
   │
   └─ DOM overlay (camadas fixed, texto real): hooks/useBeat → ScrollTrigger + SplitText
```

- **Um único `<Canvas>`** fixo. Cada mundo é uma `THREE.Scene` própria (`webgl/World.tsx`, portal R3F)
  renderizada para um FBO half‑float **apenas enquanto está em cena** (no máximo dois por frame).
- A página são **espaçadores vazios** (`.track`, um por capítulo). O scroll não move conteúdo: ele é a
  linha do tempo. Todo o texto vive em camadas `position: fixed` (SEO/leitores de tela veem texto real).
- "Pin" = camadas fixas + scrub do ScrollTrigger (equivalente ao `pin`, sem pin‑spacers; mais estável
  com Lenis). A Regalia usa `containerAnimation` para revelar os cartões durante o scroll horizontal.

## Estrutura

```
assets-src/raw/            artes‑fonte (PNG) – entrada do pipeline
scripts/process-assets.mjs chroma key → WebP premultiplicado + pseudo‑depth
src/
  config.ts                copy, paleta, capítulos (vh), âncoras das artes, dials (TUNE), budgets
  store/useStore.ts        Zustand + runtime (scroll, ponteiro, intro, hold, selo)
  hooks/                   useLenis · useScrollProgress · useMouse · useAudio · useBeat
  lib/                     assets (loader + textura do título) · audio (synth + Howler) · gsap · math
  components/              Preloader · Cursor · Nav · Menu · Overlay · Arsenal · Seal · Final ·
                           Countdown · HoldButton · Fallback2D · Sigil
  webgl/
    Experience.tsx         <Canvas> + DPR adaptativo
    Director.tsx           FBOs, compositor, pós, cues de áudio/flash
    timeline.ts            scroll → direção (qual mundo, qual transição, quais parâmetros)
    World.tsx              cena + câmera próprias por mundo
    scenes/                Hero · Monolith · Presence · Legion
    geometry/              letters (glifos extrudados) · shards (título pré‑fraturado)
    materials/ particles/ effects/
  shaders/                 *.glsl comentados (sky, shatter, cape, displacement, letters, crystal,
                           presence, legion, compositor, film…) + lib/noise · lib/common
  styles/                  theme.css (tokens/@theme, tipografia) · ui.css (componentes)
  dev/DevPanel.tsx         Leva (somente dev)
```

## Capítulos e transições

| Capítulo (`config.CHAPTERS`) | Mundo / técnica | Onde ajustar |
| --- | --- | --- |
| `hero` — I · RUIN | plate de céu com flow‑field + **eclipse procedural**; título em pedra (máscara em canvas, voronoi, bevel por gradiente); figura/sentinelas 2.5D; brasas com repulsão do ponteiro; **god rays** em screen‑space | `scenes/Hero.tsx`, `sky.frag`, `shatter.*` |
| `t1` — Eclipse | o disco do eclipse abre um **furo radial com borda fbm** e anel HDR; o mundo de brasa é sugado e **drenado para ametista**; o título **estilhaça** (corpos rígidos analíticos no vertex shader) | `compositor.frag` (modo 1), `timeline.ts` |
| `monolith` — II | letras **CROWN extrudadas** com paredes internas emissivas (bloom seletivo por HDR), capa com vento em vertex shader, cristais com *bursts* no hover, dolly‑in | `scenes/Monolith.tsx`, `letters.frag`, `cape.vert` |
| `t2` — Portal | ele entra na luz; a câmera **atravessa o vão do "O"** (FOV 40→84, roll, zoom‑blur, streaks, white‑out) e acorda na ruína, revelada por uma **lanterna** que acende os entalhes | modo 2 + `presence.frag` (`uReveal`) |
| `presence` — III | **lente gravitacional** (deflexão 1/r + anel de Einstein + split cromático) no orbe do ponteiro, feixes que se curvam e "cedem", fenda da máscara reage à proximidade, stream com curl‑noise | `presence.frag`, `stream.vert` |
| `t3` — A mão fecha | zoom + blur para dentro da palma e **cinco garras** que entram pelas bordas até fechar | modo 3 |
| `arsenal` — IV · Regalia | DOM: scroll horizontal, cartões que abrem como **rachadura** (`clip-path` + `--r`), lupa, hotspots, zoom com **Flip** | `components/Arsenal.tsx` |
| `t4` — Despertar | fendas acendem unidade por unidade no escuro; depois a contraluz revela as silhuetas | `legion.frag` (`uAwaken`) |
| `legion` — V | **instancing** em esteira contínua (ordem far→near estável), órbita limitada pelo ponteiro, névoa em cards, contador cinético → ∞ | `scenes/Legion.tsx`, `legion.vert` |
| `t5` — Selo | selo de runas desenha‑se (DrawSVG), gira e **carimba**: o raio é compartilhado entre SVG, `clip-path` do DOM e shader | `components/Seal.tsx`, modo 5, `sealRing()` |
| `final` — VI · Kneel | pôster, countdown com dígitos rolantes, **Hold to Kneel** (anel, shake, flash, `navigator.vibrate`) → formulário | `components/Final.tsx` |

### Ajustando as transições

1. **Duração**: mude `vh` do capítulo em `config.CHAPTERS` (ex.: `t1: 180` → mais lento).
2. **Coreografia**: `webgl/timeline.ts` — cada `case` mapeia o progresso `p` (0..1) em parâmetros
   (`shatter`, `flight`, `reveal`, `grasp`, `awaken`…). Os números ali são os "keyframes".
3. **Aparência**: o ramo correspondente em `shaders/compositor.frag.glsl` (comentado) e os dials de
   `config.TUNE` (ao vivo pelo painel Leva em dev).
4. **Texto**: os *beats* em `components/Overlay.tsx` usam posições `[capítulo, fração]`.

## Assets — como substituir

1. Coloque um PNG com **o mesmo nome** em `assets-src/raw/` (recortes sobre fundo verde chroma; plates
   em tela cheia).
2. `node scripts/process-assets.mjs` → gera `src/assets/layers/*.webp` (recortes com alpha
   premultiplicado) e `*_depth.webp` (`--sheet` cria um contact sheet para conferir franjas).
3. Atualize as **âncoras** em `config.ANCHORS` (posição normalizada do rosto, mão, fenda, sol…) e os
   crops de `config.RELICS`.

- **Depth maps reais**: os `*_depth.webp` gerados são *pseudo‑depth* (matte/luma borrado). Para parallax
  mais fiel, gere mapas com Depth‑Anything ou MiDaS e sobrescreva os arquivos (branco = perto).
- **Segmentação**: sem fundo chroma, use rembg / Segment Anything para gerar o alpha e exporte PNG
  transparente; ajuste `mode` no manifesto do script (ou pule o keying).
- **Título**: não é imagem — é desenhado em canvas em `lib/assets.ts` a partir de `config.COPY`
  (R = glifo nítido, G = glifo borrado usado como campo de distância).
- **Letras 3D**: polígonos em `webgl/geometry/letters.ts`. A palavra precisa de um "O" (o portal).
- Os assets ficam em `src/assets` (e não em `/public`) porque o build do template é *single‑file*:
  tudo é embutido no `index.html`. Num build multi‑arquivo, os mesmos imports viram URLs com hash.

## Áudio

Mudo por padrão; o toggle fica no HUD, no menu e no rodapé. `lib/audio.ts` sintetiza uma vez (no
primeiro "Sound on") três *beds* em loop perfeito e os SFX (whoosh, impacto, selo, riser, sussurro),
e entrega WAVs em blob ao Howler, que faz loop, volume e cross‑fade por capítulo. Para usar gravações,
troque as fontes por imports dos seus arquivos.

## Performance e acessibilidade

- Dois tiers (`config.BUDGET`): partículas, taps de god rays, estilhaços e DPR. DPR adaptativo via
  `PerformanceMonitor`; renderizador por software cai no tier baixo.
- Só os mundos visíveis são renderizados; mundos ociosos são aquecidos durante o preloader.
- `prefers-reduced-motion`: sem Lenis, sem shake/estilhaço/warp — transições viram fades.
- Sem WebGL2: `Fallback2D` (mesmas camadas em CSS) com todo o DOM funcional.
- Texto real no DOM, foco visível, ARIA nos controles, menu com `inert` + ESC, botão hold operável
  por teclado (Espaço/Enter).

## Fases (o que foi feito / como testar)

1. **Base** — Vite+R3F, Lenis⇄GSAP, tipografia, store, preloader ("A Invocação": contador → brasas
   formam o sigilo → flash). *Teste:* recarregue sem `?skip`.
2. **Hero** — parallax 2.5D, eclipse, god rays, brasas, título com rachaduras. *Teste:* mova o ponteiro.
3. **T1 + Monolith** — furo do eclipse, dreno de cor, estilhaçamento; letras 3D, capa, cristais.
   *Teste:* role devagar entre 6% e 20%; passe o ponteiro nos cristais.
4. **T2 + Presence** — voo pelo "O", lanterna, lente gravitacional, stream. *Teste:* aproxime o orbe
   do rosto e da mão.
5. **Regalia + Host** — scroll horizontal, lupa, Flip; instancing e despertar. *Teste:* clique num
   cartão; use os hotspots.
6. **Final** — selo, countdown, hold‑to‑kneel, menu, áudio. *Teste:* segure o botão por 2 s.
7. **Polimento** — pós (bloom, CA, halation, grão, vinheta, letterbox, split‑tone), tiers, mobile,
   reduced‑motion, fallback.

Referências de técnica: máscara radial com ruído e *render‑to‑texture + mix* (Codrops / gl‑transitions),
light scattering em screen‑space (GPU Gems 3), hashes/fbm/voronoi (The Book of Shaders, lygia),
sincronização DOM⇄WebGL por scroll (r3f‑scroll‑rig), receita Lenis + ScrollTrigger (docs do Lenis).

## Limitações conhecidas / próximos passos

- Depth of field real e LUTs 3D não foram incluídos: a profundidade vem de camadas/bokeh de poeira e
  a cor de um *split‑tone* por capítulo no `FilmEffect`.
- Sem modelos glTF (logo, sem Draco/KTX2): tudo é 2.5D + geometria procedural.
- O build single‑file impede *lazy loading* real por seção; o código já está separado por mundo.
- Theatre.js (opcional no briefing) não foi usado: a câmera é dirigida por `timeline.ts`.
