// ============================================
// CANVAS
// ============================================

export const canvas = document.getElementById("game");
export const ctx = canvas.getContext("2d");

// Канвас растягивается на экран: плавное сглаживание бережёт шрифты и SVG.
ctx.imageSmoothingEnabled = true;
