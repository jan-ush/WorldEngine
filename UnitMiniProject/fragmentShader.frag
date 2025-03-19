#version 300 es
precision highp float;
in vec2 vTexCoord;
in vec3 vNormal;
in vec3 vPosition;
in float vHeight;
uniform float uMaxHeight;
uniform sampler2D uTexture;
// Camera position
uniform vec3 uViewPos;
out vec4 fragColour;
void main() {
  // Sample the texture
  vec4 texColour = texture(uTexture, vTexCoord);
  
  // Define colors for different height ranges
  vec3 colourDeepWater = vec3(0.0, 0.0, 0.9);    // Deep blue for deep water
  vec3 colourMidWater = vec3(0.0, 0.2, 1.0);     // Mid-depth water
  vec3 colourShallow = vec3(0.1, 0.5, 1.0);      // Light blue for shallow water
  vec3 colourSand = vec3(0.96, 0.74, 0.0);       // Sand/beach colour
  vec3 colourLowLand = vec3(0.5, 0.3, 0.0);      // Low land (brown)
  vec3 colourMidLand = vec3(0.0, 0.4, 0.0);      // Mid elevation (green)
  vec3 colourHigh = vec3(0.5, 0.5, 0.5);         // High elevation (grey)
  vec3 colourVeryHigh = vec3(1.0, 1.0, 1.0);     // Mountain peaks (white)
  
  // Normalize the height to a range (0.0 to 1.0)
  float normalizedHeight = clamp(vHeight / 500.0, 0.0, 1.0);
  
  // Set specular strength based on material type
  float specularStrength;
  
  // Base terrain colour based on height
  vec3 terrainColour;
  
  // Water transitions
  if (normalizedHeight < 0.005) {
    // Deepest water
    specularStrength = 1.0;
    terrainColour = colourDeepWater;
  } else if (normalizedHeight < 0.03) {
    // Deep to mid water - smoother gradient with easing function
    float t = (normalizedHeight - 0.005) / 0.025;
    t = smoothstep(0.0, 1.0, t); // Smooth easing function
    specularStrength = 1.0;
    terrainColour = mix(colourDeepWater, colourMidWater, t);
  } else if (normalizedHeight < 0.1) {
    // Mid to shallow water
    float t = (normalizedHeight - 0.03) / 0.07;
    t = smoothstep(0.0, 1.0, t);
    specularStrength = 0.9;
    terrainColour = mix(colourMidWater, colourShallow, t);
  } else if (normalizedHeight < 0.2) {
    // Shallow water to beach
    float t = (normalizedHeight - 0.1) / 0.1;
    t = smoothstep(0.0, 1.0, t);
    specularStrength = 0.7;
    terrainColour = mix(colourShallow, colourSand, t);
  } else if (normalizedHeight < 0.3) {
    // Beach to low land
    float t = (normalizedHeight - 0.2) / 0.1;
    specularStrength = 0.5;
    terrainColour = mix(colourSand, colourLowLand, t);
  } else if (normalizedHeight < 0.5) {
    // Low land to mid elevation
    float t = (normalizedHeight - 0.3) / 0.2;
    specularStrength = 0.3;
    terrainColour = mix(colourLowLand, colourMidLand, t);
  } else if (normalizedHeight < 0.8) {
    // Mid to high elevation
    float t = (normalizedHeight - 0.5) / 0.3;
    specularStrength = 0.2;
    terrainColour = mix(colourMidLand, colourHigh, t);
  } else {
    // High to very high elevation
    float t = (normalizedHeight - 0.8) / 0.2;
    specularStrength = 0.1;
    terrainColour = mix(colourHigh, colourVeryHigh, t);
  }
  
  // Simple lighting model
  vec3 norm = normalize(vNormal);
  
  // Fixed light direction
  vec3 lightDir = normalize(vec3(0.5, 0.5, 1.0));
  
  // Ambient lighting
  float ambientStrength = 0.5;
  vec3 ambient = ambientStrength * vec3(1.0);
  
  // Diffuse lighting
  float diff = max(dot(norm, lightDir), 0.2); // Minimum diffuse of 0.2
  vec3 diffuse = diff * vec3(1.0);
  
  // Specular lighting - using the height-based specular strength
  vec3 viewDir = normalize(uViewPos - vPosition);
  vec3 reflectDir = reflect(-lightDir, norm);
  float spec = pow(max(dot(viewDir, reflectDir), 0.0), 16.0);
  vec3 specular = specularStrength * spec * vec3(1.0, 1.0, 0.9);
  
  // Water-specific effects
  vec3 waterEffects = vec3(0.0);
  if (normalizedHeight < 0.1) {
    // Enhanced water reflections with intensity based on depth
    float waterDepthFactor = 1.0 - (normalizedHeight / 0.1); // 1.0 at deepest, 0.0 at shore
    float fresnel = pow(1.0 - max(dot(norm, viewDir), 0.0), 5.0);
    waterEffects = fresnel * vec3(0.2, 0.3, 0.4) * (0.7 + 0.3 * waterDepthFactor);
    
    // Add subtle cyan highlight along the depth transition edge
    float edgeHighlight = smoothstep(0.025, 0.035, normalizedHeight) * (1.0 - smoothstep(0.035, 0.045, normalizedHeight));
    waterEffects += edgeHighlight * vec3(0.0, 0.2, 0.3) * 0.5;
  }
  
  // Rim lighting
  float rimAmount = 0.3;
  float rimThreshold = 0.2;
  float rimDot = 1.0 - dot(viewDir, norm);
  float rimIntensity = smoothstep(rimThreshold - 0.01, rimThreshold + 0.01, rimDot);
  vec3 rim = rimIntensity * rimAmount * vec3(1.0, 0.8, 0.6);
  
  // Combine all lighting components
  vec3 lighting = ambient + diffuse + specular + rim;
  
  // Apply lighting to the terrain colour
  vec3 finalColour = terrainColour * lighting + waterEffects;
  
  // Mix with texture colour if needed
  finalColour = mix(finalColour, texColour.rgb, 0.1);
  
  // Set fragment colour to final colour
  fragColour = vec4(finalColour, 1.0);
}