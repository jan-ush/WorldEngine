#version 300 es
precision highp float;

in vec3 aPosition;
in vec3 aNormal;
in vec2 aTexCoord;

uniform mat4 uModelViewMatrix;
uniform mat4 uProjectionMatrix;
uniform mat3 uNormalMatrix;

out vec2 vTexCoord;
out vec3 vNormal;
out vec3 vPosition;
out float vHeight;

void main() {
  // Pass texture coordinates to the fragment shader
  vTexCoord = aTexCoord;
  
  // Transform the normal to view space
  vNormal = normalize(uNormalMatrix * aNormal);
  
  // If aNormal is not being properly set, compute a basic normal from position
  if (length(vNormal) < 0.1) {
    
    // Create a basic normal that points up with some variation based on height
    vNormal = normalize(vec3(0.0, 0.0, 1.0 + 0.1 * aPosition.z));
  }
  
  // Calculate the vertex position in world space
  vec4 worldPosition = uModelViewMatrix * vec4(aPosition, 1.0);
  vPosition = worldPosition.xyz;
  
  // Pass the height (z-coordinate) to the fragment shader
  vHeight = aPosition.z;
  
  // Final vertex position
  gl_Position = uProjectionMatrix * worldPosition;
}