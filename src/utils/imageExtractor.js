import * as THREE from 'three';

/**
 * Extracts coordinate data from an image by drawing it to a canvas and analyzing pixels.
 * @param {string} src - The source URL of the image.
 * @param {number} numParticles - The desired number of particles to sample.
 * @param {number} scale - Scaling factor for the coordinates.
 * @returns {Promise<THREE.Vector3[]>} - Array of 3D coordinates.
 */
export const extractCoordinatesFromImage = (src, numParticles = 10000, scale = 1) => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.src = src;

    img.onload = () => {
      // Create a canvas
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      
      // Determine the size to sample.
      // Scaling down the canvas can speed up extraction, we use original image dimensions for precision.
      const width = img.width;
      const height = img.height;
      canvas.width = width;
      canvas.height = height;

      // Draw the image onto the canvas
      ctx.drawImage(img, 0, 0, width, height);

      // Extract pixel data
      const imageData = ctx.getImageData(0, 0, width, height);
      const data = imageData.data;

      const validPixels = [];

      // Loop over all pixels
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const index = (y * width + x) * 4;
          const r = data[index];
          const g = data[index + 1];
          const b = data[index + 2];
          const a = data[index + 3];

          // Threshold for "brightness" / non-transparent part of the logo.
          // Since it's a white logo on black background, we check for brightness.
          const brightness = (r + g + b) / 3;
          if (brightness > 128 && a > 128) { // Adjust threshold as needed
            // Normalize coordinates from -0.5 to 0.5
            const nx = (x / width) - 0.5;
            // Invert Y axis because canvas origin is top-left, 3D is bottom-left
            const ny = -((y / height) - 0.5); 
            
            // Adjust for aspect ratio
            const aspect = width / height;
            
            validPixels.push(new THREE.Vector3(nx * aspect * scale, ny * scale, 0));
          }
        }
      }

      // We have all valid pixels, now sample the desired number
      const sampledCoordinates = [];
      if (validPixels.length === 0) {
        // Fallback if no pixels found
        for (let i = 0; i < numParticles; i++) {
          sampledCoordinates.push(new THREE.Vector3((Math.random() - 0.5) * scale, (Math.random() - 0.5) * scale, 0));
        }
        console.warn("No valid pixels found in the image. Generating random positions.");
        resolve(sampledCoordinates);
        return;
      }

      for (let i = 0; i < numParticles; i++) {
        // Pick a random valid pixel
        const randomPixel = validPixels[Math.floor(Math.random() * validPixels.length)];
        
        // Add a tiny bit of noise so particles aren't exactly on the same grid coordinate
        const noiseX = (Math.random() - 0.5) * 0.01 * scale;
        const noiseY = (Math.random() - 0.5) * 0.01 * scale;
        const noiseZ = (Math.random() - 0.5) * 0.2 * scale; // Add some depth

        sampledCoordinates.push(new THREE.Vector3(
          randomPixel.x + noiseX, 
          randomPixel.y + noiseY, 
          randomPixel.z + noiseZ
        ));
      }

      resolve(sampledCoordinates);
    };

    img.onerror = (err) => {
      console.error("Error loading image for extraction:", err);
      reject(err);
    };
  });
};
