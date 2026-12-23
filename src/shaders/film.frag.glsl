// ---------------------------------------------------------------------------
// FILM — final post-processing effect (pmndrs/postprocessing Effect, runs
// after the bloom pass). Chromatic aberration → halation → exposure → flash →
// ACES tone map → split tone → vignette → animated grain → letterbox → fade.
// NOTE: postprocessing injects three's <common> chunk, so helper names here
// are prefixed with fx to avoid collisions.
// ---------------------------------------------------------------------------
uniform float uTime;
uniform float uCA;         // chromatic aberration amount
uniform float uVignette;
uniform float uGrain;
uniform float uLetterbox;  // bar height (fraction of the viewport)
uniform vec3 uFlash;       // additive HDR flash
uniform float uFade;       // 1 = black
uniform float uExposure;
uniform vec2 uShake;       // camera shake (uv offset)
uniform vec3 uTint;        // shadow / mid tint
uniform float uHalation;

float fxHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 fxAces(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec2 st = uv + uShake;
  vec2 d = st - 0.5;
  float r2 = dot(d, d);

  // chromatic aberration grows towards the corners
  vec2 off = d * (0.25 + r2 * 3.0) * uCA;
  vec3 col;
  col.r = texture2D(inputBuffer, st - off).r;
  col.g = texture2D(inputBuffer, st).g;
  col.b = texture2D(inputBuffer, st + off).b;

  // halation: highlights bleed warm into their surroundings (4 wide taps)
  vec2 px = texelSize * 6.0;
  vec3 hal = texture2D(inputBuffer, st + vec2(px.x, 0.0)).rgb
           + texture2D(inputBuffer, st - vec2(px.x, 0.0)).rgb
           + texture2D(inputBuffer, st + vec2(0.0, px.y)).rgb
           + texture2D(inputBuffer, st - vec2(0.0, px.y)).rgb;
  hal = max(hal * 0.25 - 1.0, 0.0);
  col += hal * vec3(1.0, 0.32, 0.16) * uHalation;

  col *= uExposure;
  col += uFlash;

  col = fxAces(col);

  // split tone: tint the shadows / mids, leave the highlights clean
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(col * uTint, col, smoothstep(0.35, 0.95, l));

  // vignette
  float vig = smoothstep(0.92, 0.18, length(d * vec2(1.0, 0.9)) * 1.18);
  col *= mix(1.0, vig, clamp(uVignette, 0.0, 1.0));

  // animated film grain, stronger in the shadows
  float g = fxHash(uv * resolution + fract(uTime * 7.31) * 613.0) - 0.5;
  col += g * uGrain * (0.02 + 0.032 * (1.0 - l));

  // 2.39:1-ish letterbox for the cinematic beats
  float bar = step(uLetterbox, uv.y) * step(uv.y, 1.0 - uLetterbox);
  col *= bar;

  col *= 1.0 - uFade;
  outputColor = vec4(max(col, 0.0), 1.0);
}
