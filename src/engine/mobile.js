// Phones run out of memory on the full desktop texture set (about 600 MB
// once decoded on the GPU). On touch devices textures come from a
// half-resolution copy and the generated canvas atlases are halved too.
export const MOBILE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

// The signage atlases are sliced by pixel rectangles, so they stay full size.
const KEEP = /signage\/(lightbox_atlas|posters_atlas|ads_grid)\.png$/;
export function texPath(path) {
  return MOBILE && path.startsWith('textures/') && !KEEP.test(path) ? 'textures-m/' + path.slice(9) : path;
}

// Half-size copy of a generated atlas; UVs are normalised so nothing else changes.
export function fit(canvas) {
  if (!MOBILE || canvas.width < 1024) return canvas;
  const c = document.createElement('canvas');
  c.width = canvas.width >> 1; c.height = canvas.height >> 1;
  c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height);
  canvas.width = canvas.height = 1; // release the full-size backing store
  return c;
}
