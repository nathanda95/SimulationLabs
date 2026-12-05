/* global document */

// Executed in Chromium during asset generation. Coordinates are normalized to the radius of the globe.
export function renderPlanet({ world, angle, size, background }) {
  const tau = 2 * Math.PI;
  const saturate = (n) => Math.min(1, Math.max(0, n));
  const fract = (n) => n - Math.floor(n);
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (lo, hi, n) => {
    const t = saturate((n - lo) / (hi - lo));
    return t * t * (3 - 2 * t);
  };
  const decode = (hex) =>
    hex.match(/../g).map((part) => (parseInt(part, 16) / 255) ** 2.2);
  const blend = (a, b, t) => a.map((channel, i) => mix(channel, b[i], t));
  const ramp = (a, b, c, t) =>
    t < 0.53 ? blend(a, b, t / 0.53) : blend(b, c, (t - 0.53) / 0.47);
  const [dark, mid, light] = world.colors.map(decode);
  const air = decode(world.air);
  const pale = decode('d8eefc');
  const black = [0, 0, 0];
  const [sx, sy, sz] = world.sun;
  const radius = world.radius * size;
  const cos = Math.cos(world.spin + angle);
  const sin = Math.sin(world.spin + angle);
  const axisCos = Math.cos(world.axis);
  const axisSin = Math.sin(world.axis);
  const edge = 0.8 / radius;

  function hash(x, y, z, seed = world.seed) {
    let n =
      Math.imul(x, 374761393) ^
      Math.imul(y, 668265263) ^
      Math.imul(z, 1274126177) ^
      seed;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  function noise(x, y, z) {
    const a = Math.floor(x);
    const b = Math.floor(y);
    const c = Math.floor(z);
    const u = smooth(0, 1, x - a);
    const v = smooth(0, 1, y - b);
    const w = smooth(0, 1, z - c);
    const plane = (k) =>
      mix(
        mix(hash(a, b, k), hash(a + 1, b, k), u),
        mix(hash(a, b + 1, k), hash(a + 1, b + 1, k), u),
        v,
      );
    return mix(plane(c), plane(c + 1), w);
  }

  function relief(x, y, z) {
    return (
      0.52 * noise(x * 3, y * 3, z * 3) +
      0.26 * noise(x * 8, y * 8, z * 8) +
      0.14 * noise(x * 20, y * 20, z * 20) +
      0.08 * noise(x * 53, y * 53, z * 53)
    );
  }

  const wave = (n) => 0.5 + 0.5 * Math.sin(n);
  const coal = decode('312041');
  const basalt = decode('24344c');
  const silver = decode('aabbd1');
  const ice = decode('d9ebf8');
  const moss = decode('6ba286');
  const forest = decode('286664');
  const ochre = decode('bc784f');
  const sand = decode('efd4a1');
  const shallow = decode('359998');
  const ocean = decode('163755');
  const magma = decode('ff9b43');

  function assemblyPiece(column, row) {
    const wrapped = (column + 56) % 56;
    const blockX = Math.floor(wrapped / 4);
    const blockY = Math.floor(row / 4);
    const turn = Math.floor(hash(blockX, blockY, 73) * 4);
    let x = wrapped % 4;
    let y = ((row % 4) + 4) % 4;
    for (let i = 0; i < turn; i++) [x, y] = [3 - y, x];
    const shape =
      y === 0 ? (x === 3 ? 1 : 0) : y === 1 ? (x === 0 ? 0 : 1) : x < 2 ? 2 : 3;
    return (blockY * 14 + blockX) * 4 + shape;
  }

  function material(x, y, z, t, grain) {
    const longitude = Math.atan2(x, z);
    const latitude = Math.asin(Math.max(-1, Math.min(1, y)));
    const u = (longitude / tau + 1.5) * 56;
    const v = (latitude / Math.PI + 0.5) * 29;
    const column = Math.floor(u) % 56;
    const row = Math.floor(v);
    const cell = hash(column, row, 12);
    const dx = fract(u);
    const dy = fract(v);
    const seam = Math.min(dx, dy, 1 - dx, 1 - dy);
    const tileEdge = smooth(0.015, 0.12, seam);
    const bend = noise(x * 5 + 17, y * 5, z * 5);
    let pigment;
    let value = t;
    let emission = 0;
    let sheen = 0.07;
    let emissiveColor = air;

    switch (world.type) {
      case 'cells': {
        const panel = smooth(0.025, 0.14, seam);
        const live = cell > 0.81 || (t > 0.68 && cell > 0.48);
        value = t * 0.74 + cell * 0.3 - (1 - panel) * 0.14;
        emission = live ? panel * (0.32 + grain * 0.18) : 0;
        sheen = 0.24 * panel;
        break;
      }
      case 'bands': {
        const stormX = x - 0.36;
        const stormY = (y + 0.21) * 2.25;
        const stormR = Math.hypot(stormX, stormY, (z - 0.9) * 0.85);
        const vortex = Math.atan2(stormY, stormX);
        const jet = y * 48 + bend * 4 + t * 5;
        const belts = 0.61 * wave(jet) + 0.14 * wave(jet * 2.71 + grain);
        const eye = wave(stormR * 29 - vortex * 3) * 0.6 + 0.2;
        value = mix(0.17 + belts, eye, 1 - smooth(0.11, 0.37, stormR));
        break;
      }
      case 'veins': {
        const folded = Math.abs(t - (0.47 + 0.11 * Math.sin(bend * 7)));
        const seam = 1 - smooth(0.014, 0.052, folded);
        pigment = blend(
          ramp(coal, mid, light, saturate(t * 1.45 - 0.13)),
          magma,
          seam * 0.3,
        );
        emission = seam * (0.19 + 0.32 * bend) * smooth(0.17, 0.56, 1 - grain);
        emissiveColor = magma;
        sheen = 0.15;
        break;
      }
      case 'network': {
        const signal =
          smooth(0.42, 0.66, bend) * (1 - smooth(0.017, 0.057, seam));
        const hub = Math.hypot(dx - 0.5, dy - 0.5);
        const nodes = cell > 0.76 ? (1 - smooth(0.06, 0.26, hub)) * 0.64 : 0;
        value = 0.22 + t * 0.62 - (1 - tileEdge) * 0.13;
        emission = signal * 0.51 + nodes;
        sheen = 0.22 + tileEdge * 0.08;
        break;
      }
      case 'facets': {
        const fu = fract(u / 4);
        const fv = fract(v / 3);
        const facet = fu + fv > 1 ? 1 : 0;
        const facetId = hash(Math.floor(u / 4) % 14, Math.floor(v / 3), facet);
        const bevel =
          1 -
          smooth(
            0.008,
            0.072,
            Math.min(fu, 1 - fu, fv, 1 - fv, Math.abs(fu + fv - 1)),
          );
        value = 0.21 + 0.39 * facetId + t * 0.33 + bevel * 0.17;
        emission = bevel * facetId * 0.11;
        sheen = 0.31 * (0.4 + facetId);
        break;
      }
      case 'blocks': {
        const piece = assemblyPiece(column, row);
        const separation = Math.min(
          assemblyPiece(column - 1, row) === piece ? 1 : dx,
          assemblyPiece(column + 1, row) === piece ? 1 : 1 - dx,
          assemblyPiece(column, row - 1) === piece ? 1 : dy,
          assemblyPiece(column, row + 1) === piece ? 1 : 1 - dy,
        );
        const finish = hash(piece, 36, 12);
        const lip = smooth(0.01, 0.095, separation);
        const step = Math.floor((0.71 * finish + 0.29 * t) * 6) / 6;
        value = 0.24 + step * 0.83 - (1 - lip) * 0.24 + tileEdge * 0.045;
        if (finish > 0.77) pigment = blend(forest, sand, saturate(value));
        sheen = 0.15 + 0.26 * step;
        break;
      }
      case 'channels': {
        const bank = wave(y * 33 + bend * 2.7 + 0.85 * Math.sin(x * 6 + z * 4));
        const dry = smooth(0.49, 0.63, bank + (t - 0.5) * 0.24);
        pigment = blend(
          blend(ocean, shallow, t * 0.65),
          ramp(dark, mid, sand, t),
          dry,
        );
        sheen = mix(0.34, 0.06, dry);
        emission =
          0.24 * dry * (1 - smooth(0.03, 0.1, seam)) * smooth(0.64, 0.88, cell);
        break;
      }
      case 'forest': {
        const land = smooth(0.43, 0.465, t);
        const littoral = blend(ocean, shallow, smooth(0.3, 0.44, t));
        pigment = blend(
          littoral,
          ramp(forest, moss, light, saturate(t * 1.54 - 0.34)),
          land,
        );
        sheen = mix(0.28, 0.045, land);
        break;
      }
      case 'cities': {
        const land = smooth(0.36, 0.51, t);
        const districts = noise(x * 15, y * 15, z * 15);
        const street = 1 - smooth(0.018, 0.08, seam);
        const core = 1 - smooth(0.035, 0.32, Math.hypot(dx - 0.5, dy - 0.5));
        pigment = blend(ocean, ramp(dark, mid, light, t * 0.92), land);
        emission =
          0.44 *
          land *
          smooth(0.43, 0.66, districts) *
          (street * 0.38 + core * cell);
        emissiveColor = sand;
        sheen = 0.17;
        break;
      }
      case 'ocean': {
        const current = wave(t * 47 + x * 4 + y * 5 + bend * 4);
        const shoal = smooth(0.49, 0.76, t) * (0.4 + 0.6 * current);
        pigment = ramp(dark, mid, light, 0.26 + 0.61 * shoal);
        sheen = 0.44;
        emission =
          shoal * (1 - smooth(0.0, 0.055, Math.abs(current - 0.92))) * 0.12;
        break;
      }
      case 'ridges': {
        const scrapes = 1 - Math.abs(2 * wave(t * 22 + bend * 2) - 1);
        const ridge = scrapes ** 4;
        pigment = blend(
          ramp(basalt, mid, silver, t),
          ice,
          ridge * 0.68 * smooth(0.31, 0.65, t),
        );
        sheen = 0.22 * ridge;
        break;
      }
      case 'biomes': {
        const cold = smooth(0.61, 0.9, Math.abs(y) + bend * 0.22);
        const land = smooth(0.41, 0.451, t);
        const arid = smooth(0.35, 0.63, bend - Math.abs(y) * 0.22);
        const green = ramp(forest, moss, light, saturate(t * 1.21 - 0.18));
        const continent = blend(blend(green, ochre, arid), ice, cold);
        pigment = blend(
          blend(ocean, shallow, smooth(0.3, 0.43, t)),
          continent,
          land,
        );
        sheen = mix(0.31, 0.06, land);
        break;
      }
    }

    return {
      pigment:
        pigment ??
        ramp(dark, mid, light, saturate(value + (grain - 0.5) * 0.13)),
      emission,
      sheen,
      emissiveColor,
    };
  }

  function cloudField(x, y, z) {
    const shift = noise(x * 4, y * 5, z * 4);
    const large = noise(x * 7 + shift * 3, y * 13 + shift * 4, z * 7);
    const curls = noise(x * 22 + large * 2, y * 31, z * 22 + large * 3);
    const fine = noise(x * 61, y * 78, z * 61);
    return smooth(0.47, 0.75, large * 0.71 + curls * 0.2 + fine * 0.09);
  }

  function surface(x, y, z) {
    const axialX = x * axisCos + y * axisSin;
    const ty = y * axisCos - x * axisSin;
    const tx = axialX * cos + z * sin;
    const tz = z * cos - axialX * sin;
    const t = relief(tx, ty, tz);
    const grain = noise(tx * 103, ty * 103, tz * 103);
    const { pigment, emission, sheen, emissiveColor } = material(
      tx,
      ty,
      tz,
      t,
      grain,
    );
    const sun = x * sx + y * sy + z * sz;
    const slope =
      (t - relief(tx - 0.014, ty - 0.011, tz + 0.006)) * world.relief;
    const direct = smooth(-0.15, 0.94, sun + slope);
    const bounce = 0.095 + 0.055 * saturate(0.3 + x * 0.6 + y * 0.57 + z * 0.6);
    const fresnel = (1 - z) ** 3;
    const scatter =
      fresnel * (0.085 + 0.43 * smooth(-0.3, 0.86, sun)) * world.haze;
    const glint =
      saturate(x * sx * 0.55 + y * sy * 0.55 + z * (0.75 + sz * 0.23)) ** 17;
    const clouds = world.clouds ? cloudField(tx, ty, tz) * world.clouds : 0;
    const shadow = world.clouds
      ? cloudField(tx - 0.023, ty - 0.027, tz + 0.014) * 0.15 * world.clouds
      : 0;
    const lighting = bounce + direct * 0.88 * (1 - shadow);
    const aurora = world.aurora
      ? (1 - smooth(0.014, 0.075, Math.abs(Math.abs(ty) - (0.72 + t * 0.19)))) *
        smooth(0.36, 0.69, noise(tx * 11, ty * 10, tz * 11)) *
        (0.37 - direct * 0.2)
      : 0;
    return pigment.map((channel, i) => {
      const coldFill = i === 0 ? 0.81 : i === 1 ? 0.94 : 1.17;
      const diffuse = channel * lighting * mix(coldFill, 1, direct);
      const materialLight =
        diffuse +
        glint * sheen * (1 - clouds) +
        emissiveColor[i] * emission * (1.0 - direct * 0.64);
      const cloudLight = pale[i] * (0.16 + 0.84 * direct);
      return (
        mix(materialLight, cloudLight, clouds) + air[i] * (scatter + aurora)
      );
    });
  }

  function layer(bottom, top, amount) {
    const opacity = amount + bottom[3] * (1 - amount);
    if (opacity <= 0) return [...black, 0];
    const weight = amount / opacity;
    return [
      mix(bottom[0], top[0], weight),
      mix(bottom[1], top[1], weight),
      mix(bottom[2], top[2], weight),
      opacity,
    ];
  }

  function sampleRing(x, y, bodyZ) {
    const ring = world.ring;
    const cosTilt = Math.cos(ring.tilt);
    const sinTilt = Math.sin(ring.tilt);
    const across = x * cosTilt + y * sinTilt;
    const depth = (y * cosTilt - x * sinTilt) / ring.open;
    const r = Math.hypot(across, depth);
    const radial = (r - ring.inner) / (ring.outer - ring.inner);
    const z = depth * Math.sqrt(1 - ring.open ** 2);
    if (radial <= -edge || radial >= 1 + edge || z < bodyZ) return null;
    const azimuth = Math.atan2(depth, across);
    const striation = wave(radial * 71 + 0.6 * Math.sin(radial * 13));
    const fine = wave(radial * 192 + azimuth * 2);
    const gap = smooth(0.035, 0.088, Math.abs(radial - ring.gap));
    const density =
      gap * smooth(-edge, 0.07, radial) * (1 - smooth(0.89, 1 + edge, radial));
    const bands = 0.2 + 0.29 * wave(radial * 13) + 0.3 * striation + 0.1 * fine;
    const distanceToSun = x * sx + y * sy + z * sz;
    const castShadow =
      distanceToSun < 0
        ? smooth(0.87, 1.12, Math.sqrt(Math.max(0, r * r - distanceToSun ** 2)))
        : 1;
    const sunlight =
      (0.5 + 0.39 * castShadow) * (0.78 + 0.22 * wave(azimuth + 1.8));
    return [
      blend(mid, light, bands).map((channel) => channel * sunlight),
      density * bands * ring.opacity,
    ];
  }

  function shadeMoon(x, y, moon) {
    const nx = (x - moon[0]) / moon[2];
    const ny = (y - moon[1]) / moon[2];
    const dist = Math.hypot(nx, ny);
    if (dist >= 1 + edge / moon[2]) return null;
    const nz = Math.sqrt(Math.max(0, 1 - dist * dist));
    const sun = smooth(-0.17, 0.98, nx * sx + ny * sy + nz * sz);
    const lumps = relief(nx + moon[2], ny + 1, nz + 2);
    const crater = smooth(0.02, 0.11, Math.abs(lumps - 0.47));
    const mineral = blend(
      basalt,
      silver,
      saturate(lumps * 1.24 + 0.13 * crater),
    );
    return [
      mineral.map((channel) => channel * (0.16 + sun * 0.88)),
      1 - smooth(1 - edge / moon[2], 1 + edge / moon[2], dist),
    ];
  }

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(size, size);
  const centerX = world.center?.[0] ?? 0;
  const centerY = world.center?.[1] ?? 0;
  const squash = world.flatten ?? 1;
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const x = (column + 0.5 - size / 2) / radius - centerX;
      const y = (row + 0.5 - size / 2) / radius - centerY;
      const localY = y / squash;
      const bearing = world.edge ? Math.atan2(localY, x) : 0;
      const shape =
        world.edge === 'faceted'
          ? Math.cos(Math.PI / 14) /
            Math.cos(((fract(((bearing - 0.1) / tau) * 14) - 0.5) * tau) / 14)
          : world.edge === 'ridge'
            ? 0.988 +
              0.012 * Math.sin(bearing * 15) +
              0.005 * Math.cos(bearing * 29)
            : 1;
      const r = Math.hypot(x, localY) / shape;
      const z = Math.sqrt(Math.max(0, 1 - r * r));
      let pixel = [...black, 0];

      const dawn = smooth(-0.47, 0.88, x * sx + localY * sy + 0.28);
      if (r > 0.94 && r < 1.35) {
        const density = Math.exp(-Math.max(0, r - 1) * world.airFalloff);
        const outerFade = 1 - smooth(1.21, 1.35, r);
        pixel = layer(
          pixel,
          blend(air, pale, dawn * 0.22),
          density * outerFade * (0.19 + dawn * 0.38) * world.haze,
        );
      }

      if (world.ring) {
        const ring = sampleRing(x, y, -Infinity);
        if (ring) pixel = layer(pixel, ring[0], ring[1]);
      }

      if (r < 1 + edge) {
        const capped = Math.max(1, r);
        const alpha = 1 - smooth(1 - edge, 1 + edge, r);
        pixel = layer(
          pixel,
          surface(x / (capped * shape), localY / (capped * shape), z),
          alpha,
        );

        if (world.ring) {
          const front = sampleRing(x, y, z);
          if (front) pixel = layer(pixel, front[0], front[1] * alpha);
        }
      }

      for (const moon of world.moons ?? []) {
        const moonPixel = shadeMoon(x, y, moon);
        if (moonPixel) pixel = layer(pixel, moonPixel[0], moonPixel[1]);
      }

      const i = (row * size + column) * 4;
      if (pixel[3] > 0.001) {
        for (let channel = 0; channel < 3; channel++) {
          const linear = pixel[channel];
          const mapped = (linear * (1 + linear * 0.47)) / (1 + linear * 0.78);
          image.data[i + channel] = Math.round(
            saturate(mapped) ** (1 / 2.2) * 255,
          );
        }
        image.data[i + 3] = Math.round(pixel[3] * 255);
      }
    }
  }

  if (background) {
    const backdrop = ctx.createRadialGradient(
      size * 0.43,
      size * 0.44,
      0,
      size * 0.48,
      size * 0.5,
      size * 0.63,
    );
    backdrop.addColorStop(0, '#1b293e');
    backdrop.addColorStop(0.64, '#0b1321');
    backdrop.addColorStop(1, '#070c16');
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 245; i++) {
      const strength = hash(i, 2, 43, 812);
      ctx.fillStyle = 'rgba(177,208,245,' + (0.09 + strength * 0.38) + ')';
      ctx.beginPath();
      ctx.arc(
        hash(i, 1, 43, 812) * size,
        hash(i, 3, 43, 812) * size,
        0.3 + strength ** 5 * 1.4,
        0,
        tau,
      );
      ctx.fill();
    }
    const overlay = document.createElement('canvas');
    overlay.width = overlay.height = size;
    overlay.getContext('2d').putImageData(image, 0, 0);
    ctx.drawImage(overlay, 0, 0);
  } else {
    ctx.putImageData(image, 0, 0);
  }
  return canvas;
}
