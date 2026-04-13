import React, { useRef, useMemo, useState, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import { extractCoordinatesFromImage } from '../utils/imageExtractor';

const NUM_PARTICLES = 15000;

function Particles() {
  const meshRef = useRef();
  
  // Create an object to hold the current positions being animated
  const particlesData = useMemo(() => {
    const data = [];
    for (let i = 0; i < NUM_PARTICLES; i++) {
      data.push({
        x: (Math.random() - 0.5) * 40,
        y: (Math.random() - 0.5) * 40,
        z: (Math.random() - 0.5) * 40,
        targetX: 0,
        targetY: 0,
        targetZ: 0,
        originalTargetX: 0,
        originalTargetY: 0,
      });
    }
    return data;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  
  // State to hold the mouse position relative to the center
  const mousePos = useRef({ x: 0, y: 0 });

  useEffect(() => {
    // Fetch and calculate target positions from the logo
    extractCoordinatesFromImage('./logo.png', NUM_PARTICLES, 8) // scale = 8
      .then(targetPositions => {
        // Animate particles to their target positions
        particlesData.forEach((particle, i) => {
          const target = targetPositions[i] || new THREE.Vector3(0,0,0);
          
          // Save original target to use as a base for mouse offset
          particle.originalTargetX = target.x;
          particle.originalTargetY = target.y;

          gsap.to(particle, {
            x: target.x,
            y: target.y,
            z: target.z,
            duration: 2 + Math.random() * 1.5,
            ease: 'power3.inOut',
            delay: Math.random() * 0.5,
          });
        });
      })
      .catch(console.error);
      
    // Mouse move listener for parallax
    const handleMouseMove = (event) => {
      // Normalize mouse coordinates from -1 to 1
      mousePos.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      mousePos.current.y = -(event.clientY / window.innerHeight) * 2 + 1;
    };
    
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [particlesData]);

  // Update the mesh on every frame
  useFrame(() => {
    if (!meshRef.current) return;
    
    // Smoothly update parallax based on mouse
    particlesData.forEach((particle, i) => {
      // We apply a slight parallax effect based on depth/Z coordinate.
      // Or we can just shift them globally. Let's do a slight global shift.
      
      // Calculate offset based on mouse position
      // The deeper the particle (z), the less it moves
      const parallaxFactorX = mousePos.current.x * 0.5;
      const parallaxFactorY = mousePos.current.y * 0.5;
      
      // Actually, rather than mutating the GSAP object mid-animation, 
      // we'll apply the base GSAP position + a temporary mouse offset 
      // in the render loop.
      
      dummy.position.set(
        particle.x + parallaxFactorX * (1 + particle.z * 0.1), 
        particle.y + parallaxFactorY * (1 + particle.z * 0.1), 
        particle.z
      );
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    });
    
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[null, null, NUM_PARTICLES]}>
      <sphereGeometry args={[0.02, 8, 8]} />
      <meshBasicMaterial color="#ffffff" transparent opacity={0.8} />
    </instancedMesh>
  );
}

export default function ParticleScene() {
  return (
    <div style={{ width: '100vw', height: '100vh', background: '#000000' }}>
      <Canvas camera={{ position: [0, 0, 10], fov: 50 }}>
        <ambientLight intensity={1} />
        <Particles />
      </Canvas>
    </div>
  );
}
