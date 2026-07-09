import Scene2 from "../three/Scene2";

export default function Hero() {
  return (
    <div class="relative w-full bg-black text-white font-sans selection:bg-blue-600 selection:text-white overflow-x-hidden">
      {/* Fixed 3D Canvas Background: Stays fixed in the screen behind all content */}
      <div class="fixed inset-0 w-full h-screen z-0">
        <Scene2 />
      </div>

      {/* Section 1: Intro Section (Content on Left, Sphere rolls to Right) */}
      <section class="relative min-h-screen w-full flex items-center px-6 md:px-24 z-10">
        <div class="max-w-xl pointer-events-auto">
          <span class="text-blue-500 font-mono text-sm tracking-widest uppercase">
            01 / INTRODUCTION
          </span>
          <h1 class="mt-4 text-5xl md:text-7xl font-extrabold tracking-tight bg-gradient-to-r from-white via-gray-200 to-gray-400 bg-clip-text text-transparent">
            Next-Gen <br /> 3D Graphics
          </h1>
          <p class="mt-6 text-gray-400 text-lg leading-relaxed">
            Welcome to a high-performance web experience built with SolidJS and
            Three.js. Scroll down to watch the sphere roll dynamically across
            the viewport.
          </p>
        </div>
      </section>

      {/* Section 2: Details Section (Content on Right, Sphere rolls to Left) */}
      <section class="relative min-h-screen w-full flex items-center justify-end px-6 md:px-24 z-10">
        <div class="max-w-xl pointer-events-auto text-right md:text-right">
          <span class="text-blue-500 font-mono text-sm tracking-widest uppercase">
            02 / INTERPOLATION
          </span>
          <h2 class="mt-4 text-5xl md:text-7xl font-extrabold tracking-tight bg-gradient-to-r from-gray-400 via-gray-200 to-white bg-clip-text text-transparent">
            Mathematical <br /> Aesthetics
          </h2>
          <p class="mt-6 text-gray-400 text-lg leading-relaxed">
            By mapping the scroll progress directly to 3D coordinate matrices,
            the geometry glides smoothly across the screen, rotating naturally
            as it rolls.
          </p>
        </div>
      </section>

      {/* Section 3: Interaction Section (Content on Left, Sphere rolls to Right) */}
      <section class="relative min-h-screen w-full flex items-center px-6 md:px-24 z-10">
        <div class="max-w-xl pointer-events-auto">
          <span class="text-blue-500 font-mono text-sm tracking-widest uppercase">
            03 / PLAYGROUND
          </span>
          <h2 class="mt-4 text-5xl md:text-7xl font-extrabold tracking-tight bg-gradient-to-r from-white via-gray-200 to-gray-400 bg-clip-text text-transparent">
            Interactive <br /> Playground
          </h2>
          <p class="mt-6 text-gray-400 text-lg leading-relaxed">
            Move your cursor across the screen to shift the camera perspective,
            or hover directly over the sphere to expand the wireframe lattice.
          </p>
        </div>
      </section>
    </div>
  );
}
