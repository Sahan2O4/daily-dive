/* ---------- gfx/palettes.js ----------
   Light, sky and water colours for each fishing spot, all in one place.
   Only looks live here. Fish speed and other rules stay in ../gameData.js.
   AI ASSISTANCE: written with the help of Claude AI (Anthropic). */
export const PALETTES = {
  // sunny late morning
  pond: { top: 0x2f8fe0, horizon: 0xd9f0ee, sunCol: 0xfff0c4, glow: [-0.45, 0.42, -0.8], clouds: 0.62, stars: 0, aurora: 0,
    hemiSky: 0xd6efff, hemiGround: 0x6f8a4a, hemi: 1.75, sun: 3.1, light: 0xfff1d0, fog: 0xcfe9e6, fogD: 0.0085,
    shallow: 0x7fe0cf, deep: 0x1187a0, foam: 0.75, bed: 0x5fae9c, caustic: 0.55,
    sand: 0xe6cf95, grass: 0x6fb84c, tree: 0x3f9a4c, rock: 0x8f9a98, moss: 0x7cb04a, hills: [0x6db463, 0x9fd3a0], hillH: 7, tufts: 0x86c94f },
  // tropical noon
  reef: { top: 0x1484e6, horizon: 0xc9f3fb, sunCol: 0xffffff, glow: [0.45, 0.5, -0.75], clouds: 0.5, stars: 0, aurora: 0,
    hemiSky: 0xdaf6ff, hemiGround: 0x9fb89a, hemi: 1.6, sun: 2.7, light: 0xfff6e0, fog: 0xbdeef6, fogD: 0.006,
    shallow: 0x9ff5e4, deep: 0x17b3cf, foam: 0.8, bed: 0xe8d59c, caustic: 0.7,
    sand: 0xf0d79c, grass: 0x7fcf6a, tree: 0x3fae6b, rock: 0xe08f78, moss: 0xffb59a, hills: null, tufts: null },
  // blue hour with northern lights
  fjord: { top: 0x10265c, horizon: 0xe8b8c8, sunCol: 0xffd0b8, glow: [-0.4, 0.12, -0.9], clouds: 0.22, stars: 0.6, aurora: 1,
    hemiSky: 0xb7cdf6, hemiGround: 0x7a90b8, hemi: 1.75, sun: 1.9, light: 0xffdcc8, fog: 0xb9b8d8, fogD: 0.0085,
    shallow: 0x9fe6ee, deep: 0x1b6f9c, foam: 0.5, bed: 0x5f9db8, caustic: 0.4,
    sand: 0xe9f1f7, grass: 0xf4f8fb, tree: 0x2d5a4a, rock: 0xb9c9d8, moss: 0xffffff, hills: [0x8fa3cf, 0xf6f4fb], hillH: 6.5, tufts: null },
  // hazy golden evening
  swamp: { top: 0x5aa39a, horizon: 0xffe9b4, sunCol: 0xffd68a, glow: [0.35, 0.2, -0.9], clouds: 0.35, stars: 0, aurora: 0,
    hemiSky: 0xf2f3d8, hemiGround: 0x5a6a38, hemi: 1.6, sun: 2.8, light: 0xffe6ba, fog: 0xd3dcae, fogD: 0.0125,
    shallow: 0xc4d478, deep: 0x4f8a4a, foam: 0.3, bed: 0x8a8a4a, caustic: 0.35,
    sand: 0xa8875a, grass: 0x6da347, tree: 0x4f7a34, rock: 0x8a8672, moss: 0x8fb03e, hills: [0x6f9a5c, 0xa8bd7c], hillH: 5, tufts: 0x8fbd4c },
  // lantern festival by moonlight
  night: { top: 0x070b2c, horizon: 0x3b4f9a, sunCol: 0xf4f6ff, glow: [-0.22, 0.27, -0.94], clouds: 0.28, stars: 1, aurora: 0, moon: 1,
    hemiSky: 0x93a8f2, hemiGround: 0x2b3a5c, hemi: 1.25, sun: 1.5, light: 0xb9ccff, fog: 0x26356e, fogD: 0.011,
    shallow: 0x4f9fd8, deep: 0x133a86, foam: 0.35, bed: 0x3f6aa8, caustic: 0.28,
    sand: 0x5f6a92, grass: 0x34665c, tree: 0x24564c, rock: 0x6f78a4, moss: 0x4f8a78, hills: [0x24336a, 0x3c5090], hillH: 8, tufts: 0x3f8068 }
};
// title screen: bright lake in the morning
export const MENU_PALETTE = { ...PALETTES.pond, top: 0x2b8ff0, horizon: 0xd2f1fb, glow: [0.3, 0.3, -0.9], clouds: 0.5, shallow: 0x6fd6ec, deep: 0x1f86d8, foam: 0, fog: 0xe6f3ea, hills: [0x5fb277, 0xa8d8b4], hillH: 9 };
