// Generic mesh vertex shader: world position / normal + object-space position.
varying vec3 vWorldPos;
varying vec3 vNormal;
varying vec3 vObjPos;
varying vec2 vUv;

void main() {
  vUv = uv;
  vObjPos = position;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
