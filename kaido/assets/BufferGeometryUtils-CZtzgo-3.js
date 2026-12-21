import { A as BufferAttribute, j as BufferGeometry } from "./three.core-BxItva8t.js";
//#region node_modules/three/examples/jsm/utils/BufferGeometryUtils.js
/**
* Merges a set of geometries into a single instance. All geometries must have compatible attributes.
*
* @param {Array<BufferGeometry>} geometries - The geometries to merge.
* @param {boolean} [useGroups=false] - Whether to use groups or not.
* @return {?BufferGeometry} The merged geometry. Returns `null` if the merge does not succeed.
*/
function mergeGeometries(geometries, useGroups = false) {
	const isIndexed = geometries[0].index !== null;
	const attributesUsed = new Set(Object.keys(geometries[0].attributes));
	const morphAttributesUsed = new Set(Object.keys(geometries[0].morphAttributes));
	const attributes = {};
	const morphAttributes = {};
	const morphTargetsRelative = geometries[0].morphTargetsRelative;
	const mergedGeometry = new BufferGeometry();
	let offset = 0;
	for (let i = 0; i < geometries.length; ++i) {
		const geometry = geometries[i];
		let attributesCount = 0;
		if (isIndexed !== (geometry.index !== null)) {
			console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i + ". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.");
			return null;
		}
		for (const name in geometry.attributes) {
			if (!attributesUsed.has(name)) {
				console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i + ". All geometries must have compatible attributes; make sure \"" + name + "\" attribute exists among all geometries, or in none of them.");
				return null;
			}
			if (attributes[name] === void 0) attributes[name] = [];
			attributes[name].push(geometry.attributes[name]);
			attributesCount++;
		}
		if (attributesCount !== attributesUsed.size) {
			console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i + ". Make sure all geometries have the same number of attributes.");
			return null;
		}
		if (morphTargetsRelative !== geometry.morphTargetsRelative) {
			console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i + ". .morphTargetsRelative must be consistent throughout all geometries.");
			return null;
		}
		for (const name in geometry.morphAttributes) {
			if (!morphAttributesUsed.has(name)) {
				console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i + ".  .morphAttributes must be consistent throughout all geometries.");
				return null;
			}
			if (morphAttributes[name] === void 0) morphAttributes[name] = [];
			morphAttributes[name].push(geometry.morphAttributes[name]);
		}
		if (useGroups) {
			let count;
			if (isIndexed) count = geometry.index.count;
			else if (geometry.attributes.position !== void 0) count = geometry.attributes.position.count;
			else {
				console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index " + i + ". The geometry must have either an index or a position attribute");
				return null;
			}
			mergedGeometry.addGroup(offset, count, i);
			offset += count;
		}
	}
	if (isIndexed) {
		let indexOffset = 0;
		const mergedIndex = [];
		for (let i = 0; i < geometries.length; ++i) {
			const index = geometries[i].index;
			for (let j = 0; j < index.count; ++j) mergedIndex.push(index.getX(j) + indexOffset);
			indexOffset += geometries[i].attributes.position.count;
		}
		mergedGeometry.setIndex(mergedIndex);
	}
	for (const name in attributes) {
		const mergedAttribute = mergeAttributes(attributes[name]);
		if (!mergedAttribute) {
			console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the " + name + " attribute.");
			return null;
		}
		mergedGeometry.setAttribute(name, mergedAttribute);
	}
	for (const name in morphAttributes) {
		const numMorphTargets = morphAttributes[name][0].length;
		if (numMorphTargets === 0) continue;
		mergedGeometry.morphAttributes = mergedGeometry.morphAttributes || {};
		mergedGeometry.morphAttributes[name] = [];
		for (let i = 0; i < numMorphTargets; ++i) {
			const morphAttributesToMerge = [];
			for (let j = 0; j < morphAttributes[name].length; ++j) morphAttributesToMerge.push(morphAttributes[name][j][i]);
			const mergedMorphAttribute = mergeAttributes(morphAttributesToMerge);
			if (!mergedMorphAttribute) {
				console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the " + name + " morphAttribute.");
				return null;
			}
			mergedGeometry.morphAttributes[name].push(mergedMorphAttribute);
		}
	}
	return mergedGeometry;
}
/**
* Merges a set of attributes into a single instance. All attributes must have compatible properties and types.
* Instances of {@link InterleavedBufferAttribute} are not supported.
*
* @param {Array<BufferAttribute>} attributes - The attributes to merge.
* @return {?BufferAttribute} The merged attribute. Returns `null` if the merge does not succeed.
*/
function mergeAttributes(attributes) {
	let TypedArray;
	let itemSize;
	let normalized;
	let gpuType = -1;
	let arrayLength = 0;
	for (let i = 0; i < attributes.length; ++i) {
		const attribute = attributes[i];
		if (TypedArray === void 0) TypedArray = attribute.array.constructor;
		if (TypedArray !== attribute.array.constructor) {
			console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes.");
			return null;
		}
		if (itemSize === void 0) itemSize = attribute.itemSize;
		if (itemSize !== attribute.itemSize) {
			console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes.");
			return null;
		}
		if (normalized === void 0) normalized = attribute.normalized;
		if (normalized !== attribute.normalized) {
			console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes.");
			return null;
		}
		if (gpuType === -1) gpuType = attribute.gpuType;
		if (gpuType !== attribute.gpuType) {
			console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes.");
			return null;
		}
		arrayLength += attribute.count * itemSize;
	}
	const array = new TypedArray(arrayLength);
	const result = new BufferAttribute(array, itemSize, normalized);
	let offset = 0;
	for (let i = 0; i < attributes.length; ++i) {
		const attribute = attributes[i];
		if (attribute.isInterleavedBufferAttribute) {
			const tupleOffset = offset / itemSize;
			for (let j = 0, l = attribute.count; j < l; j++) for (let c = 0; c < itemSize; c++) {
				const value = attribute.getComponent(j, c);
				result.setComponent(j + tupleOffset, c, value);
			}
		} else array.set(attribute.array, offset);
		offset += attribute.count * itemSize;
	}
	if (gpuType !== void 0) result.gpuType = gpuType;
	return result;
}
/**
* Converts the given geometry to the `TrianglesDrawMode` draw mode, which
* corresponds to the `gl.TRIANGLES` primitive in WebGL. The conversion only
* rewrites the index, so the geometry is modified in place and returned.
*
* @param {BufferGeometry} geometry - The geometry to convert.
* @param {number} drawMode - The current draw mode.
* @return {BufferGeometry} The converted geometry using `TrianglesDrawMode`.
*/
function toTrianglesDrawMode(geometry, drawMode) {
	if (drawMode === 0) {
		console.warn("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles.");
		return geometry;
	}
	if (drawMode === 2 || drawMode === 1) {
		let index = geometry.getIndex();
		if (index === null) {
			const indices = [];
			const position = geometry.getAttribute("position");
			if (position !== void 0) {
				for (let i = 0; i < position.count; i++) indices.push(i);
				geometry.setIndex(indices);
				index = geometry.getIndex();
			} else {
				console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible.");
				return geometry;
			}
		}
		const numberOfTriangles = index.count - 2;
		const newIndices = [];
		if (drawMode === 2) for (let i = 1; i <= numberOfTriangles; i++) {
			newIndices.push(index.getX(0));
			newIndices.push(index.getX(i));
			newIndices.push(index.getX(i + 1));
		}
		else for (let i = 0; i < numberOfTriangles; i++) if (i % 2 === 0) {
			newIndices.push(index.getX(i));
			newIndices.push(index.getX(i + 1));
			newIndices.push(index.getX(i + 2));
		} else {
			newIndices.push(index.getX(i + 2));
			newIndices.push(index.getX(i + 1));
			newIndices.push(index.getX(i));
		}
		if (newIndices.length / 3 !== numberOfTriangles) console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles.");
		geometry.setIndex(newIndices);
		geometry.clearGroups();
		return geometry;
	} else {
		console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:", drawMode);
		return geometry;
	}
}
/**
* Modifies the supplied geometry if it is non-indexed, otherwise creates a new,
* non-indexed geometry. Returns the geometry with smooth normals everywhere except
* faces that meet at an angle greater than the crease angle.
*
* @param {BufferGeometry} geometry - The geometry to modify.
* @param {number} [creaseAngle=Math.PI/3] - The crease angle in radians.
* @return {BufferGeometry} - The updated geometry
*/
function toCreasedNormals(geometry, creaseAngle = Math.PI / 3) {
	const resultGeometry = geometry.index ? geometry.toNonIndexed() : geometry;
	const posAttr = resultGeometry.attributes.position;
	const vertexCount = posAttr.count;
	let positions;
	if (posAttr.isBufferAttribute === true && posAttr.itemSize === 3 && posAttr.normalized === false) positions = posAttr.array;
	else {
		positions = new Float64Array(vertexCount * 3);
		for (let i = 0; i < vertexCount; i++) {
			positions[3 * i + 0] = posAttr.getX(i);
			positions[3 * i + 1] = posAttr.getY(i);
			positions[3 * i + 2] = posAttr.getZ(i);
		}
	}
	const creaseDot = Math.cos(creaseAngle);
	const hashMultiplier = (1 + 1e-10) * 100;
	const faceCount = vertexCount / 3;
	const faceNormals = new Float64Array(faceCount * 3);
	for (let f = 0; f < faceCount; f++) {
		const f9 = 9 * f;
		const ax = positions[f9 + 0], ay = positions[f9 + 1], az = positions[f9 + 2];
		const bx = positions[f9 + 3], by = positions[f9 + 4], bz = positions[f9 + 5];
		const cx = positions[f9 + 6], cy = positions[f9 + 7], cz = positions[f9 + 8];
		const v1x = cx - bx, v1y = cy - by, v1z = cz - bz;
		const v2x = ax - bx, v2y = ay - by, v2z = az - bz;
		const nx = v1y * v2z - v1z * v2y;
		const ny = v1z * v2x - v1x * v2z;
		const nz = v1x * v2y - v1y * v2x;
		const invLength = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
		faceNormals[3 * f + 0] = nx * invLength;
		faceNormals[3 * f + 1] = ny * invLength;
		faceNormals[3 * f + 2] = nz * invLength;
	}
	const vertexIds = new Int32Array(vertexCount);
	const quantized = new Float64Array(vertexCount * 3);
	let tableSize = 1;
	while (tableSize < vertexCount * 2) tableSize <<= 1;
	const tableMask = tableSize - 1;
	const table = new Int32Array(tableSize);
	let uniqueCount = 0;
	for (let i = 0; i < vertexCount; i++) {
		const i3 = 3 * i;
		const qx = Math.trunc(positions[i3 + 0] * hashMultiplier);
		const qy = Math.trunc(positions[i3 + 1] * hashMultiplier);
		const qz = Math.trunc(positions[i3 + 2] * hashMultiplier);
		let slot = (Math.imul(qx, 73856093) ^ Math.imul(qy, 19349663) ^ Math.imul(qz, 83492791)) & tableMask;
		while (true) {
			const id = table[slot];
			if (id === 0) {
				const q3 = 3 * uniqueCount;
				quantized[q3 + 0] = qx;
				quantized[q3 + 1] = qy;
				quantized[q3 + 2] = qz;
				table[slot] = uniqueCount + 1;
				vertexIds[i] = uniqueCount++;
				break;
			}
			const q3 = 3 * (id - 1);
			if (quantized[q3 + 0] === qx && quantized[q3 + 1] === qy && quantized[q3 + 2] === qz) {
				vertexIds[i] = id - 1;
				break;
			}
			slot = slot + 1 & tableMask;
		}
	}
	const bucketOffsets = new Int32Array(uniqueCount + 1);
	for (let i = 0; i < vertexCount; i++) bucketOffsets[vertexIds[i] + 1]++;
	for (let i = 0; i < uniqueCount; i++) bucketOffsets[i + 1] += bucketOffsets[i];
	const bucketFaces = new Int32Array(vertexCount);
	const bucketCursors = bucketOffsets.slice(0, uniqueCount);
	for (let f = 0; f < faceCount; f++) {
		const f3 = 3 * f;
		bucketFaces[bucketCursors[vertexIds[f3 + 0]]++] = f;
		bucketFaces[bucketCursors[vertexIds[f3 + 1]]++] = f;
		bucketFaces[bucketCursors[vertexIds[f3 + 2]]++] = f;
	}
	const normalArray = new Float32Array(vertexCount * 3);
	for (let f = 0; f < faceCount; f++) {
		const f3 = 3 * f;
		const nx = faceNormals[f3 + 0];
		const ny = faceNormals[f3 + 1];
		const nz = faceNormals[f3 + 2];
		for (let n = 0; n < 3; n++) {
			const i = f3 + n;
			const id = vertexIds[i];
			let sumX = 0, sumY = 0, sumZ = 0;
			for (let k = bucketOffsets[id], end = bucketOffsets[id + 1]; k < end; k++) {
				const o3 = 3 * bucketFaces[k];
				const ox = faceNormals[o3 + 0];
				const oy = faceNormals[o3 + 1];
				const oz = faceNormals[o3 + 2];
				if (nx * ox + ny * oy + nz * oz > creaseDot) {
					sumX += ox;
					sumY += oy;
					sumZ += oz;
				}
			}
			const invLength = 1 / (Math.sqrt(sumX * sumX + sumY * sumY + sumZ * sumZ) || 1);
			normalArray[3 * i + 0] = sumX * invLength;
			normalArray[3 * i + 1] = sumY * invLength;
			normalArray[3 * i + 2] = sumZ * invLength;
		}
	}
	resultGeometry.setAttribute("normal", new BufferAttribute(normalArray, 3, false));
	return resultGeometry;
}
//#endregion
export { toTrianglesDrawMode as i, mergeGeometries as n, toCreasedNormals as r, mergeAttributes as t };
