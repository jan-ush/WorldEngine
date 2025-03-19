let gridLen = 150; //How many units large the mesh will be
let cellSize = 25; //How large each unit is

//Base noise settings (modified by the sliders)
let noiseLevel = 512;
let noiseScale = 0.09;

//Initializes the array that will store all the points in the terrain
let grid = [];

//The farthest distance that the camera can 'see'
let maxDistance = 1500;

//Calculate the center point of the mesh
let centerX = (gridLen - 1) * cellSize / 2;
let centerY = (gridLen - 1) * cellSize / 2;

//The height multiplier for the mesh (very sensitive, defaults to 1)
let heightMult = 1;

//The maximum height of the terrain (refreshes every time the height values are generated)
let maxHeight;

//Initializing the variables that will store loaded assets
let shaderProgram; //Stores the custom shader information
let noiseTexture; //Stores the texture that can be used as a heightmap instead of the randomly generated noise (must be in black and white)
let skyTexture;

let rotationStopped = false;


function preload() {
  //Preloads assets for the program
  
  shaderProgram = loadShader('vertexShader.vert', 'fragmentShader.frag');
  testTexture = loadImage('image.png'); //used as a fallback texture if the shader breaks
  //skyTexture = loadImage('clouds.jpg');
}

function createSliders(){
  //Creates the sliders that are used for modifying the terrain
  
  noiseLevelSlider = createSlider(0, 1024, 512);
  noiseLevelSlider.position(10, 70);

  noiseScaleSlider = createSlider(0.01, 0.1, 0.09, 0.001);
  noiseScaleSlider.position(10, 100);

  heightMultSlider = createSlider(1, 10, 1, 0.1);
  heightMultSlider.position(10, 130);

}

function toggleRotation(){
  if(rotationStopped){
    rotationStopped = false;
  } else{
    rotationStopped = true;
  }
}

function createButtons(){
  //Button to regenerate terrain
  const GENCLASS = "button-normal";
  let genButton = createButton("GENERATE");
  genButton.class(GENCLASS);
  genButton.mouseReleased(cacheHeightValues);
  genButton.position(width/2-80, 10);
  genButton.size(300, 40);
  
  const PAUSECLASS = "button-normal";
  let pauseButton = createButton("STOP/START ROTATION");
  pauseButton.class(PAUSECLASS);
  pauseButton.mouseReleased(toggleRotation);
  
  pauseButton.position(width/2-80, 60);
  pauseButton.size(300, 40);
}

function setup() {
  
  //Getting the lighting normal
  let lightPos = createVector(gridLen * cellSize / 2, gridLen * cellSize / 2, 2000);
  createCanvas(1200, 1200, WEBGL);
  
  createSliders();
  createButtons();
  cacheHeightValues();


  
  //Setting up the camera
  cam2 = createCamera();
  cam2.frustum(-width / 20, width / 20, height / 20, -height / 20, 80, 10000);
  cam2.setPosition(5100, -3000, 2000);
  cam2.lookAt(1800, 1800, 0);
  cam2.roll(-11.4);

  setCamera(cam2);

  
  
  // Define lighting properties
  //Get the camera's positions (use the hardcoded values as a fallback)
  let cameraPosition = cam2.eyeX || 5100; 
  let cameraPositionY = cam2.eyeY || -3000;
  let cameraPositionZ = cam2.eyeZ || 2000;
  
  //Set the uniform variable that contains the camera data (gets passed to shader)
  shaderProgram.setUniform('uViewPos', [cameraPosition, cameraPositionY, cameraPositionZ]);

}

function draw() {
  background('#2DC8F3');
  cursor(CROSS);

  //Setting up the shader
  shader(shaderProgram);
  shaderProgram.setUniform('uTexture', testTexture);
  texture(testTexture);
  resetMatrix();
  
  shaderProgram.setUniform('uViewPos', [5100, -3000, 2000]); 
  
  //(USED FOR TESTING) enables mouse movement around the 3d scene
  //orbitControl();
  
  //Draws the mesh of the terrain
  drawQuads();
  
  //(USED FOR TESTING) draws the point grid on top of the mesh
  //drawPoints(); 
  
  
  noiseLevel = noiseLevelSlider.value();

  fill(255);
  text("Noise Level: " + noiseLevel, 100, 70);

  noiseScale = noiseScaleSlider.value();

  fill(255);
  text("Noise Scale: " + noiseScale, 100, 90);

  heightMult = heightMultSlider.value();

  fill(255);
  text("Height Multiplier: " + heightMult, 100, 110);
}





// ------------------- TERRAIN GENERATION FUNCTIONS ----------------------- //

function cacheHeightValues() {
  //Creates a heightmap of the terrain based on the built in noise function, and caches it to an array (This heightmap is regenerated and cached whenever the button is pressed.)
  
  let nt = noiseScale * frameCount;
  
  
  //Loop through the entire grid of points to get their height values
  for (let i = 0; i < gridLen; i++) {
    grid[i] = [];
    for (let j = 0; j < gridLen; j++) {
      
      // Calculate the noise value at the current coordinates
      let noiseValue = noise(noiseScale * i, noiseScale * j, nt) * noiseLevel;

      // Calculate the distance from the center
      let x = i * cellSize;
      let y = j * cellSize;
      let distance = dist(x, y, centerX, centerY);

      // Apply a falloff function (applied to the heightmap to create an island-like mesh)
      // The falloff function allows for points closer to the center to be higher, cutting off at a certain radius to create an island
      
      let falloff = 1.0 - (distance / maxDistance); // Linear falloff
      falloff = max(falloff, 0.0); // Clamp to ensure no negative values

      // Apply the falloff to the noise value
      grid[i][j] = noiseValue * falloff * heightMult;
      maxHeight = 1 * noiseLevel * heightMult;
      
      //Pass max height to the shader
      shaderProgram.setUniform('uMaxHeight', maxHeight);
    }
  }
} 

function getHeightAtPos(x, y) {
  //Used to get height values from a specific texture, not used in the random generation
  
  let color = noiseTexture.get(x, y);
  let height = map(brightness(color), 0, 255, 0, 100);
  return height*2;
}


function drawQuads() {
  //Draws the mesh onto the screen (run every frame)
  
  push();
  noStroke();
  
  // Calculate the center of the mesh
  let centerX = gridLen * cellSize / 2;
  let centerY = gridLen * cellSize / 2;

  // Translate to the center of the mesh
  translate(centerX, centerY, 0);
  
  if(!rotationStopped){
    // Apply rotation around the center
    let axis = createVector(0, 0, 1); // Creates a rotation axis
    rotate(millis() / 10000 * PI / 2, axis); // Rotates the scene, making a full rotation every 10 seconds (10,000 ms)
  }
  
  
  // Translate back to the original position
  translate(-centerX, -centerY, 0);


  beginShape(TRIANGLES); //Draws the mesh out of triangles (helps with shaders and creates a low-poly effect)
  
  //Looping through each point in the grid
  for (let i = 0; i < gridLen - 1; i++) {
    for (let j = 0; j < gridLen - 1; j++) {
      //Gets the first vertex of the triangle
      let x1 = i * cellSize;
      let y1 = j * cellSize;
      let z1 = grid[i][j];
      
      //Extrapolates to get the next 2 vertices of the triangle, as well as one extra to make two triangles (one square)
      
      let x2 = (i + 1) * cellSize;
      let y2 = j * cellSize;
      let z2 = grid[i+1][j];

      let x3 = (i + 1) * cellSize;
      let y3 = (j + 1) * cellSize;
      let z3 = grid[i + 1][j + 1];

      let x4 = i * cellSize;
      let y4 = (j + 1) * cellSize;
      let z4 = grid[i][j + 1];

      // Calculate normal for the first triangle (For lighting)
      let v1 = createVector(x2 - x1, y2 - y1, z2 - z1);
      let v2 = createVector(x3 - x1, y3 - y1, z3 - z1);
      let normal1 = p5.Vector.cross(v1, v2);
      normal1.normalize();

      // Calculate normal for the second triangle (For lighting)
      let v3 = createVector(x3 - x1, y3 - y1, z3 - z1);
      let v4 = createVector(x4 - x1, y4 - y1, z4 - z1);
      let normal2 = p5.Vector.cross(v3, v4);
      normal2.normalize();

      // Gets the normal of the First triangle, and draws it to the screen
      normal(normal1.x, normal1.y, normal1.z);
      vertex(x1, y1, z1);
      
      normal(normal1.x, normal1.y, normal1.z);
      vertex(x2, y2, z2);
      
      normal(normal1.x, normal1.y, normal1.z);
      vertex(x3, y3, z3);

      // Gets the normal of the Second triangle, and draws it to the screen
      normal(normal2.x, normal2.y, normal2.z);
      vertex(x1, y1, z1);
      
      normal(normal2.x, normal2.y, normal2.z);
      vertex(x3, y3, z3);
      
      normal(normal2.x, normal2.y, normal2.z);
      vertex(x4, y4, z4);
    }
  }
  endShape();

  // Draws a box beneath the terrain
  translate(gridLen * cellSize / 2, gridLen * cellSize / 2, -500);
  box(gridLen * cellSize, gridLen * cellSize, 990);

  pop();
}

function drawPoints(){
  // [USED FOR TESTING] Maps each point in the terrain without generating the meshes in between (For performance reasons, it only draws every fourth point in the array. This can be changed by increasing/decreasing the pointInterval variable)
  
  stroke(255);
  
  let pointInterval = 4;
  
  for (let i = 0; i < gridLen; i += pointInterval) {
    for (let j = 0; j < gridLen; j += pointInterval) {
      push();
      
      let centerX = gridLen * cellSize / 2;
      let centerY = gridLen * cellSize / 2;
    
      // Translate to the center of the mesh
      translate(centerX, centerY, 0);
    
      // Apply rotation around the center
      let axis = createVector(0, 0, 1); // Rotate around the Z-axis
      rotate(millis() / 10000 * PI / 2, axis);
    
      // Translate back to the original position
      translate(-centerX, -centerY, 0);
      point(i*cellSize, j*cellSize, grid[i][j]);

      pop();
    }
  }
}