// ============================================
// БИОМ-КИТЫ
// ============================================
// Цвета, слои параллакса, погода и тайлы для каждого биома.
// Модуль не импортирует canvas — его читают тесты и рендер.

export const BIOME_KITS = {
  grass: {
    id: "grass",
    name: "Луга",
    ambient: 0,
    sky: {
      top: "#4aa8f0",
      middle: "#9bdcff",
      bottom: "#e8f8ff",
      sunColor: "#fff3b0",
      sunGlow: "rgba(255, 243, 176, 0.55)",
      sunX: 0.82,
      sunY: 0.2,
      sunRadius: 56,
      stars: false
    },
    layers: [
      { kind: "hills", factor: 0.08, color: "#a9dc95", accent: "#8fc97d" },
      { kind: "trees", factor: 0.18, color: "#63ad6e", accent: "#4f9360" },
      { kind: "clouds", factor: 0.3, color: "rgba(255, 255, 255, 0.9)" }
    ],
    particles: "pollen",
    tiles: {
      surface: "#6fbf4a",
      surfaceEdge: "#8fdd63",
      dirt: "#a06a3b",
      dirtDark: "#7b4e29",
      accent: "#f4d35e",
      decor: ["flower", "grass", "stone", "clover"]
    }
  },
  forest: {
    id: "forest",
    name: "Шёпот леса",
    ambient: 0.12,
    sky: {
      top: "#0f3a33",
      middle: "#1e5a45",
      bottom: "#3f7d52",
      sunColor: "#f8f0b8",
      sunGlow: "rgba(248, 240, 184, 0.4)",
      sunX: 0.72,
      sunY: 0.16,
      sunRadius: 46,
      stars: false
    },
    layers: [
      { kind: "trunks", factor: 0.12, color: "#14382f", accent: "#1f4d3d" },
      { kind: "canopy", factor: 0.22, color: "#1b4a39", accent: "#2c6b49" },
      { kind: "wisps", factor: 0.32, color: "rgba(206, 255, 190, 0.55)" }
    ],
    particles: "leaves",
    tiles: {
      surface: "#3f8a4c",
      surfaceEdge: "#63b05b",
      dirt: "#4b3a2b",
      dirtDark: "#33261c",
      accent: "#b7e36d",
      decor: ["fern", "mushroom", "leaf", "root", "flower"]
    }
  },
  caves: {
    id: "caves",
    name: "Хрустальные пещеры",
    ambient: 0.55,
    sky: {
      top: "#070d18",
      middle: "#0e2233",
      bottom: "#173a4a",
      sunColor: "#8be9ff",
      sunGlow: "rgba(139, 233, 255, 0.28)",
      sunX: 0.3,
      sunY: 0.25,
      sunRadius: 70,
      stars: false
    },
    layers: [
      { kind: "caveWalls", factor: 0.08, color: "#0a1624", accent: "#12293c" },
      { kind: "stalactites", factor: 0.16, color: "#0e2233", accent: "#1a3d52" },
      { kind: "crystals", factor: 0.26, color: "#2b6f86", accent: "#8be9ff" },
      { kind: "mist", factor: 0.3, color: "rgba(20, 60, 80, 0.35)" }
    ],
    particles: "spores",
    tiles: {
      surface: "#3d6f86",
      surfaceEdge: "#6fb7cf",
      dirt: "#233349",
      dirtDark: "#162131",
      accent: "#8be9ff",
      decor: ["crystal", "glowshroom", "stone", "moss"]
    },
    water: {
      surface: "#58d8f5",
      deep: "#0a4a63",
      highlight: "#d9fbff",
      foam: "#eaffff"
    }
  },
  snow: {
    id: "snow",
    name: "Снежные пики",
    ambient: 0,
    sky: {
      top: "#9cc9e8",
      middle: "#d8ecf8",
      bottom: "#f8fdff",
      sunColor: "#fff7e0",
      sunGlow: "rgba(255, 250, 225, 0.45)",
      sunX: 0.74,
      sunY: 0.18,
      sunRadius: 50,
      stars: false
    },
    layers: [
      {
        kind: "aurora",
        factor: 0.05,
        color: "rgba(126, 232, 200, 0.30)",
        accent: "rgba(168, 200, 255, 0.35)"
      },
      {
        kind: "peaks",
        factor: 0.08,
        color: "rgba(159, 202, 224, 0.55)",
        accent: "rgba(255, 255, 255, 0.72)"
      },
      { kind: "iceSpires", factor: 0.14, color: "#b9dcec", accent: "#eaf7ff" },
      { kind: "snowhills", factor: 0.18, color: "#dceff8", accent: "#c3e2f0" },
      { kind: "clouds", factor: 0.28, color: "rgba(255, 255, 255, 0.85)" }
    ],
    particles: "snow",
    tiles: {
      surface: "#eef9ff",
      surfaceEdge: "#ffffff",
      dirt: "#9bb7c9",
      dirtDark: "#7896a8",
      accent: "#bfe6f7",
      decor: ["snowpile", "ice", "pine"]
    }
  },
  sky: {
    id: "sky",
    name: "Небесные сады",
    ambient: 0,
    sky: {
      top: "#ff9d6e",
      middle: "#ffd49a",
      bottom: "#fff3d8",
      sunColor: "#fff4c2",
      sunGlow: "rgba(255, 224, 150, 0.55)",
      sunX: 0.78,
      sunY: 0.24,
      sunRadius: 58,
      stars: false
    },
    layers: [
      {
        kind: "islands",
        factor: 0.06,
        color: "rgba(196, 155, 120, 0.45)",
        accent: "rgba(255, 228, 180, 0.55)"
      },
      { kind: "arches", factor: 0.12, color: "#d9a36a", accent: "#f3d19c" },
      { kind: "clouds", factor: 0.2, color: "rgba(255, 255, 255, 0.82)" },
      { kind: "birds", factor: 0.28, color: "rgba(120, 78, 62, 0.55)" }
    ],
    particles: "petals",
    tiles: {
      surface: "#8fce6b",
      surfaceEdge: "#b6e88a",
      dirt: "#c9a06b",
      dirtDark: "#9c754b",
      accent: "#ffe28a",
      decor: ["cloud", "stone", "waterfall"]
    }
  },
  castle: {
    id: "castle",
    name: "Каменный замок",
    ambient: 0.5,
    sky: {
      top: "#121727",
      middle: "#2b2638",
      bottom: "#5a3f4c",
      sunColor: "#f5e6c8",
      sunGlow: "rgba(245, 230, 200, 0.35)",
      sunX: 0.78,
      sunY: 0.16,
      sunRadius: 44,
      stars: true
    },
    layers: [
      {
        kind: "towers",
        factor: 0.12,
        color: "#242031",
        accent: "#332d42",
        glow: "#ffb347"
      },
      {
        kind: "banners",
        factor: 0.16,
        color: "#5a2a33",
        accent: "#c05a5a"
      },
      { kind: "mist", factor: 0.22, color: "rgba(18, 15, 28, 0.5)" },
      { kind: "clouds", factor: 0.3, color: "rgba(200, 190, 220, 0.16)" }
    ],
    particles: "sparks",
    tiles: {
      surface: "#6f6a78",
      surfaceEdge: "#8a8494",
      dirt: "#4a4458",
      dirtDark: "#363045",
      accent: "#ffb347",
      decor: ["stone", "torch", "banner", "window"]
    }
  },
  storm: {
    id: "storm",
    name: "Грозовой край",
    ambient: 1,
    sky: {
      top: "#04060e",
      middle: "#10182b",
      bottom: "#26324e",
      sunColor: "#c9d6ff",
      sunGlow: "rgba(160, 190, 255, 0.22)",
      sunX: 0.5,
      sunY: 0.2,
      sunRadius: 34,
      stars: true
    },
    layers: [
      { kind: "clouds", factor: 0.08, color: "rgba(24, 30, 52, 0.85)" },
      { kind: "clouds", factor: 0.16, color: "rgba(36, 46, 76, 0.65)" },
      { kind: "peaks", factor: 0.26, color: "#0d1220", accent: "#2a3858" },
      { kind: "mist", factor: 0.32, color: "rgba(18, 25, 44, 0.55)" }
    ],
    particles: "rain",
    tiles: {
      surface: "#4a556e",
      surfaceEdge: "#7281a3",
      dirt: "#2b3347",
      dirtDark: "#1a2030",
      accent: "#ffbe6b",
      decor: ["stone", "crystal", "torch"]
    }
  },
  hub: {
    id: "hub",
    name: "Перекрёсток",
    ambient: 0.18,
    sky: {
      top: "#22284e",
      middle: "#5f4570",
      bottom: "#e39a6d",
      sunColor: "#ffd9a0",
      sunGlow: "rgba(255, 217, 160, 0.5)",
      sunX: 0.5,
      sunY: 0.6,
      sunRadius: 66,
      stars: true
    },
    layers: [
      { kind: "hubforest", factor: 0.1, color: "#1a2140", accent: "#28325a" },
      { kind: "hills", factor: 0.18, color: "#212a4b", accent: "#2e3a62" },
      { kind: "fireflies", factor: 0.3, color: "rgba(255, 230, 150, 0.75)" }
    ],
    particles: "fireflies",
    tiles: {
      surface: "#3f6b4c",
      surfaceEdge: "#5c8f5d",
      dirt: "#3e3127",
      dirtDark: "#2a211a",
      accent: "#ffd28a",
      decor: ["grass", "flower", "lantern"]
    }
  }
};

export function getBiomeKit(biomeId) {
  return BIOME_KITS[biomeId] || BIOME_KITS.grass;
}

export function parallaxShift(camX, factor) {
  return camX * factor;
}
