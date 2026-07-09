import { onMount, onCleanup } from "solid-js";
import * as THREE from "three";
import gsap from "gsap";

export default function Scene() {
  // Reference to the DOM element where the Three.js canvas will be injected
  let container!: HTMLDivElement;

  onMount(() => {
    // 1. Scene Setup: Creates the 3D container that holds all objects, lights, and cameras
    const scene = new THREE.Scene();

    // 2. Camera Setup: Defines field of view (FOV), aspect ratio, near, and far clipping planes
    const camera = new THREE.PerspectiveCamera(
      75, // FOV
      container.clientWidth / container.clientHeight, // aspect ratio
      0.1, // near clipping plane
      100, // far clipping plane
    );
    // Position the camera back along the Z-axis so the objects at center (0,0,0) are visible
    camera.position.z = 3;

    // 3. Renderer Setup: Handles drawing the 3D scene onto the 2D screen browser canvas
    const renderer = new THREE.WebGLRenderer({
      antialias: true, // Enables multisampling anti-aliasing for smooth geometry edges
      alpha: true, // Makes the canvas background transparent to let HTML backgrounds show through
    });

    // Set the rendering size to match the container dimensions
    renderer.setSize(container.clientWidth, container.clientHeight);

    // Set pixel ratio to match high-DPI (Retina) displays for maximum sharpness
    renderer.setPixelRatio(window.devicePixelRatio);

    // Append the created canvas DOM element into our container div
    container.appendChild(renderer.domElement);

    // 4. Sphere Mesh Setup: Creates a solid 3D sphere
    // Defines the spherical shape geometry with radius 1 and 32 segments vertically/horizontally
    const geometry = new THREE.SphereGeometry(1, 32, 32);

    // Material that reacts to lighting (MeshStandardMaterial) with metallic/roughness properties
    const material = new THREE.MeshStandardMaterial({
      color: "#3b82f6", // Vibrant blue
      roughness: 0.3, // Semi-glossy surface finish
      metalness: 0.2, // Light metallic reflection quality
    });

    // Create the final solid mesh combining geometry and material
    const cube = new THREE.Mesh(geometry, material);

    // 5. Wireframe Overlay Setup: Adds a futuristic wireframe mesh wrapping the sphere
    // Extracts wireframe lines from the existing sphere geometry
    const wireframeGeo = new THREE.WireframeGeometry(geometry);

    // Creates a basic line material for the wireframe with light blue color and transparency
    const wireframeMat = new THREE.LineBasicMaterial({
      color: "#60a5fa", // Glowing sky blue
      transparent: true, // Allow opacity configuration
      opacity: 0.6, // Make lines semi-transparent
    });

    // Combines line geometry and line material into Segment lines
    const wireframeLines = new THREE.LineSegments(wireframeGeo, wireframeMat);

    // 6. Group Setup: Wrap both meshes inside a parent Group for synchronized positioning & rolling
    const sphereGroup = new THREE.Group();
    sphereGroup.add(cube);
    sphereGroup.add(wireframeLines);
    scene.add(sphereGroup);

    // 7. GSAP Entrance Animations: Dynamic entry effects on component mount
    // Start both objects scaled down completely to 0
    cube.scale.set(0, 0, 0);
    wireframeLines.scale.set(0, 0, 0);

    // Scale up the solid sphere with a springy/elastic bounce effect
    gsap.to(cube.scale, {
      x: 1,
      y: 1,
      z: 1,
      duration: 2.0,
      ease: "elastic.out(1, 0.75)",
    });

    // Scale up the wireframe overlay slightly larger (1.02x) than the solid sphere with a delay
    gsap.to(wireframeLines.scale, {
      x: 1.02,
      y: 1.02,
      z: 1.02,
      duration: 2.2,
      ease: "elastic.out(1.1, 0.7)",
      delay: 0.15,
    });

    // 8. Lighting Setup: Standard illumination for the materials in the scene
    // Ambient light provides soft, global illumination to prevent pitch-black shadows
    const ambientLight = new THREE.AmbientLight(0xffffff, 2);
    scene.add(ambientLight);

    // Directional light shines from a specific source direction to add depth, highlights, and shadows
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(2, 2, 2); // Position light diagonally above and in front of the sphere
    scene.add(directionalLight);

    // 9. Scroll-Driven Position & Roll Animation
    // Calculate adaptive X coordinate based on screen size (mobile vs desktop)
    const getTargetXOffset = () => {
      return window.innerWidth < 768 ? 0.6 : 1.3;
    };

    const onScroll = () => {
      // Calculate scroll progress percentage (0.0 to 1.0)
      const scrollHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (scrollHeight <= 0) return;
      const scrollPercent = window.scrollY / scrollHeight;
      const xOffset = getTargetXOffset();

      let targetX = xOffset;
      let targetRoll = 0;

      // Section 1 -> Section 2 (Scroll 0% to 50%): Sphere rolls from right (+xOffset) to left (-xOffset)
      if (scrollPercent <= 0.5) {
        const t = scrollPercent / 0.5; // normalized 0 to 1
        targetX = xOffset - t * (xOffset * 2);
        targetRoll = t * Math.PI * 2; // Simulate a full roll rotation
      }
      // Section 2 -> Section 3 (Scroll 50% to 100%): Sphere rolls from left (-xOffset) back to right (+xOffset)
      else {
        const t = (scrollPercent - 0.5) / 0.5; // normalized 0 to 1
        targetX = -xOffset + t * (xOffset * 2);
        targetRoll = Math.PI * 2 + t * Math.PI * 2; // Keep rolling in the same direction
      }

      // Smoothly animate the group's X coordinate and rolling rotation (Z rotation)
      gsap.to(sphereGroup.position, {
        x: targetX,
        duration: 1.2,
        ease: "power2.out",
        overwrite: "auto",
      });

      gsap.to(sphereGroup.rotation, {
        z: -targetRoll, // negative roll for correct physical direction
        duration: 1.2,
        ease: "power2.out",
        overwrite: "auto",
      });
    };

    // Attach scroll listener
    window.addEventListener("scroll", onScroll);
    // Initialize positioning based on current scroll position
    onScroll();

    // 10. Mouse Movement & Hover detection:
    // Tracks cursor coordinates to drift the camera dynamically and raycasts to detect hovering the sphere
    const mouse = { x: 0, y: 0 };
    const raycaster = new THREE.Raycaster();
    const raycasterMouse = new THREE.Vector2();
    let isHovered = false;

    const onMouseMove = (event: MouseEvent) => {
      // Normalize cursor positions between -0.5 and 0.5 relative to center of viewport
      mouse.x = event.clientX / window.innerWidth - 0.5;
      mouse.y = -(event.clientY / window.innerHeight) + 0.5;

      // Normalize mouse positions between -1 and 1 for the Raycaster
      raycasterMouse.x = (event.clientX / window.innerWidth) * 2 - 1;
      raycasterMouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

      // Smoothly animate the camera position using GSAP towards cursor direction
      gsap.to(camera.position, {
        x: mouse.x * 2.2,
        y: mouse.y * 2.2,
        duration: 1.5,
        ease: "power2.out",
      });

      // Update the raycaster with the current camera and mouse position
      raycaster.setFromCamera(raycasterMouse, camera);

      // Check intersections with the solid sphere (cube)
      const intersects = raycaster.intersectObject(cube);

      if (intersects.length > 0) {
        if (!isHovered) {
          isHovered = true;
          // Expand the wireframe scale and make it glow brighter
          gsap.to(wireframeLines.scale, {
            x: 1.25,
            y: 1.25,
            z: 1.25,
            duration: 0.8,
            ease: "power2.out",
            overwrite: "auto",
          });
          gsap.to(wireframeMat, {
            opacity: 0.9,
            duration: 0.5,
            overwrite: "auto",
          });
        }
      } else {
        if (isHovered) {
          isHovered = false;
          // Scale the wireframe back to its original overlay state
          gsap.to(wireframeLines.scale, {
            x: 1.02,
            y: 1.02,
            z: 1.02,
            duration: 0.8,
            ease: "power2.out",
            overwrite: "auto",
          });
          gsap.to(wireframeMat, {
            opacity: 0.6,
            duration: 0.5,
            overwrite: "auto",
          });
        }
      }
    };

    // Attach mouse move listener to window to track global cursor position
    window.addEventListener("mousemove", onMouseMove);

    // 11. Animation/Render Loop: Renders frames continuously
    const animate = () => {
      requestAnimationFrame(animate);

      // Force the camera to stay focused on the center target as it moves with the parallax
      camera.lookAt(scene.position);

      // Render the current scene state from the perspective of the camera
      renderer.render(scene, camera);
    };

    // Start the continuous animation rendering loop
    animate();

    // 12. Responsive Resize Handler: Updates camera and renderer size when viewport changes
    const onResize = () => {
      // Recalculate camera aspect ratio based on updated container size
      camera.aspect = container.clientWidth / container.clientHeight;

      // Inform Three.js that camera settings have been modified
      camera.updateProjectionMatrix();

      // Update renderer resolution canvas sizes
      renderer.setSize(container.clientWidth, container.clientHeight);

      // Re-trigger scroll calculations to adapt X coordinates
      onScroll();
    };

    // Listen to window resize events
    window.addEventListener("resize", onResize);

    // 13. Cleanup/Teardown Hook: Cleans up listeners, animations, and GPU resources on unmount
    onCleanup(() => {
      // Remove all event listeners to avoid memory leaks
      window.removeEventListener("resize", onResize);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("scroll", onScroll);

      // Instantly kill any active GSAP animations running on elements
      gsap.killTweensOf(cube.scale);
      gsap.killTweensOf(wireframeLines.scale);
      gsap.killTweensOf(wireframeMat);
      gsap.killTweensOf(camera.position);
      gsap.killTweensOf(sphereGroup.position);
      gsap.killTweensOf(sphereGroup.rotation);

      // Dispose of Three.js objects, geometries, and materials to free GPU memory
      renderer.dispose();
      geometry.dispose();
      material.dispose();
      wireframeGeo.dispose();
      wireframeMat.dispose();

      // Remove the canvas element from DOM
      container.removeChild(renderer.domElement);
    });
  });

  // Render container div to mount canvas inside
  return <div ref={container} class="absolute inset-0" />;
}
