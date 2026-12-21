//#region src/engine/mobile.js
var MOBILE = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
var KEEP = /signage\/(lightbox_atlas|posters_atlas|ads_grid)\.png$/;
function texPath(path) {
	return MOBILE && path.startsWith("textures/") && !KEEP.test(path) ? "textures-m/" + path.slice(9) : path;
}
function fit(canvas) {
	if (!MOBILE || canvas.width < 1024) return canvas;
	const c = document.createElement("canvas");
	c.width = canvas.width >> 1;
	c.height = canvas.height >> 1;
	c.getContext("2d").drawImage(canvas, 0, 0, c.width, c.height);
	canvas.width = canvas.height = 1;
	return c;
}
//#endregion
export { fit as n, texPath as r, MOBILE as t };
