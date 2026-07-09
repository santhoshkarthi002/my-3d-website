import { onCleanup, onMount, createSignal, Show } from "solid-js";
import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import gsap from "gsap";

export default function Scene2() {
  let container!: HTMLDivElement;
  let animationFrameId: number;

  const [loadingProgress, setLoadingProgress] = createSignal<number>(0);
  const [isLoaded, setIsLoaded] = createSignal<boolean>(false);

  onMount(() => {
    // 1. Scene Setup
    const scene = new THREE.Scene();
    scene.background = null;

    // 2. Camera Setup
    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / container.clientHeight,
      0.1,
      100,
    );
    camera.position.set(2, 1.9, 8); // Framed nicely for the standing/walking height

    // 3. Renderer Setup
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // 4. Orbit Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 2;
    controls.maxDistance = 15;
    controls.target.set(0, 1.0, 0); // Focus on chest level

    // 5. Lighting Setup
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
    scene.add(ambientLight);

    const mainLight = new THREE.DirectionalLight(0xffffff, 2.5);
    mainLight.position.set(10, 15, 10);
    mainLight.castShadow = true;
    mainLight.shadow.mapSize.width = 2048;
    mainLight.shadow.mapSize.height = 2048;
    mainLight.shadow.camera.near = 0.5;
    mainLight.shadow.camera.far = 40;
    const d = 15;
    mainLight.shadow.camera.left = -d;
    mainLight.shadow.camera.right = d;
    mainLight.shadow.camera.top = d;
    mainLight.shadow.camera.bottom = -d;
    mainLight.shadow.bias = -0.0005;
    scene.add(mainLight);

    const fillLight = new THREE.DirectionalLight(0x60a5fa, 1.2);
    fillLight.position.set(-10, 5, -10);
    scene.add(fillLight);

    // 6. Animation System States
    let mixer: THREE.AnimationMixer | null = null;
    const actions: Record<string, THREE.AnimationAction> = {};

    // Create a parent group for the character to handle scroll positioning & rotation
    const characterGroup = new THREE.Group();
    scene.add(characterGroup);

    let scrollTimeoutId: any = null;

    // 8. Load FBX Model and Animations
    const loader = new FBXLoader();
    let baseModel: THREE.Group | null = null;
    const animClips: THREE.AnimationClip[] = [];

    // Setup the mixer using all gathered clips
    const setupMixer = () => {
      if (!baseModel) return;
      if (animClips.length > 0) {
        mixer = new THREE.AnimationMixer(baseModel);

        animClips.forEach((clip) => {
          const action = mixer!.clipAction(clip);
          actions[clip.name] = action;
        });
      }
      setIsLoaded(true);
    };

    // Load main character model
    loader.load(
      "/models/Aj.fbx",
      (fbx) => {
        baseModel = fbx;

        // Configure shadows
        baseModel.traverse((node) => {
          if ((node as THREE.Mesh).isMesh) {
            const mesh = node as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
          }
        });

        // Center and normalize size of the model
        const box = new THREE.Box3().setFromObject(baseModel);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());

        // Shift model position inside its parent group to center it (base at y = 0)
        baseModel.position.set(-center.x, -box.min.y, -center.z);

        // Scale model to a standard height (e.g. 2.2 units)
        const maxDim = Math.max(size.x, size.y, size.z);
        if (maxDim > 0) {
          const scale = 2.2 / maxDim;
          baseModel.scale.set(scale, scale, scale);
        }

        characterGroup.add(baseModel);

        // Load walking animation
        loader.load(
          "/models/Walking.fbx",
          (walkFbx) => {
            if (walkFbx.animations && walkFbx.animations.length > 0) {
              walkFbx.animations.forEach((clip) => {
                clip.name = "Walking";
                animClips.push(clip);
              });
            }
          },
          undefined,
          (err) => {
            console.error("Failed to load Walking.fbx:", err);
            setupMixer();
          },
        );
        // Load hip hop dancing animation
        loader.load(
          "/models/HipHopDancing.fbx",
          (danceFbx) => {
            if (danceFbx.animations && danceFbx.animations.length > 0) {
              danceFbx.animations.forEach((clip) => {
                clip.name = "Hip Hop Dance";
                animClips.push(clip);
              });
            }
            setupMixer();
          },
          undefined,
          (err) => {
            console.error("Failed to load HipHopDancing.fbx:", err);
            setupMixer();
          },
        );
      },
      (progress) => {
        const percent = (progress.loaded / progress.total) * 100;
        setLoadingProgress(Math.round(percent));
      },
      (error) => {
        console.error("An error occurred loading the main FBX model:", error);
      },
    );

    // 9. Animation/Render Loop
    const clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const delta = clock.getDelta();

      // Update AnimationMixer
      if (mixer) {
        mixer.update(delta);
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // 10. Handle Resize
    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener("resize", handleResize);

    // 11. Cleanup
    onCleanup(() => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animationFrameId);
      controls.dispose();
      renderer.dispose();

      if (scrollTimeoutId !== null) {
        clearTimeout(scrollTimeoutId);
      }

      // Kill GSAP tweens
      gsap.killTweensOf(characterGroup.position);
      gsap.killTweensOf(characterGroup.rotation);

      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        if (Array.isArray(object.material)) {
          object.material.forEach((mat) => mat.dispose());
        } else {
          object.material.dispose();
        }
      });

      if (container && renderer.domElement) {
        container.removeChild(renderer.domElement);
      }
    });
  });

  return (
    <div class="relative w-full h-screen bg-radial from-slate-900 via-slate-950 to-black overflow-hidden">
      {/* 3D Canvas Viewport */}
      <div ref={container} class="absolute inset-0 w-full h-full z-0" />

      {/* Loading overlay */}
      <Show when={!isLoaded()}>
        <div class="absolute inset-0 bg-slate-950/80 backdrop-blur-md flex flex-col items-center justify-center z-50 text-white">
          <div class="relative flex items-center justify-center">
            <div class="w-20 h-20 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
            <div class="absolute text-sm font-mono font-bold text-blue-400">
              {loadingProgress()}%
            </div>
          </div>
          <p class="mt-6 text-slate-300 font-semibold tracking-wider animate-pulse">
            LOADING FBX MODEL & ANIMATIONS
          </p>
        </div>
      </Show>
    </div>
  );
}
