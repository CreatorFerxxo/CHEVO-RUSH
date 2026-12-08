import * as THREE from 'three';

export interface ProceduralTextureSet {
  uaneTileFloor: THREE.CanvasTexture;
  uanePatioPaver: THREE.CanvasTexture;
  uaneTurfField: THREE.CanvasTexture;
  floorBump: THREE.CanvasTexture;
  uaneBrownTileWall: THREE.CanvasTexture;
  uaneSkylight: THREE.CanvasTexture;
  powerBankLabel: THREE.CanvasTexture;
  examenPaper: THREE.CanvasTexture;
  el100Badge: THREE.CanvasTexture;
  bannerUane: THREE.CanvasTexture;
  oxxoSign: THREE.CanvasTexture;
  cafeSign: THREE.CanvasTexture;
  vendingSign: THREE.CanvasTexture;
  uaneRotundaSign: THREE.CanvasTexture;
  uaneTruckLogo: THREE.CanvasTexture;
  whiteBark: THREE.CanvasTexture;
  cementitoLabel: THREE.CanvasTexture;
  mazapanFront: THREE.CanvasTexture;
  loteriaCard: THREE.CanvasTexture;
  chevoShirtStripes: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. UANE Cream 60x60cm Ceramic Floor with dark perimeter bands & subtle lane guides
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = 512;
  floorCanvas.height = 512;
  const fCtx = floorCanvas.getContext('2d')!;
  fCtx.fillStyle = '#e3d5bc';
  fCtx.fillRect(0, 0, 512, 512);

  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      fCtx.fillStyle = (row + col) % 2 === 0 ? '#e6d8bf' : '#dfd2b8';
      fCtx.fillRect(col * 128 + 2, row * 128 + 2, 124, 124);
    }
  }
  fCtx.strokeStyle = 'rgba(100, 88, 72, 0.36)';
  fCtx.lineWidth = 3;
  for (let g = 0; g <= 512; g += 128) {
    fCtx.beginPath();
    fCtx.moveTo(0, g);
    fCtx.lineTo(512, g);
    fCtx.stroke();
    fCtx.beginPath();
    fCtx.moveTo(g, 0);
    fCtx.lineTo(g, 512);
    fCtx.stroke();
  }
  fCtx.fillStyle = '#2b2623';
  fCtx.fillRect(0, 0, 26, 512);
  fCtx.fillRect(486, 0, 26, 512);
  fCtx.fillStyle = 'rgba(43, 38, 35, 0.24)';
  fCtx.fillRect(174, 0, 6, 512);
  fCtx.fillRect(332, 0, 6, 512);

  const uaneTileFloor = new THREE.CanvasTexture(floorCanvas);
  uaneTileFloor.colorSpace = THREE.SRGBColorSpace;
  uaneTileFloor.wrapS = THREE.RepeatWrapping;
  uaneTileFloor.wrapT = THREE.RepeatWrapping;
  uaneTileFloor.repeat.set(1, 2);
  uaneTileFloor.anisotropy = maxAnisotropy;

  // 2. Outdoor Courtyard Red-Brick / Stamped Stone Paver Floor (from UANE exterior photos)
  const patioCanvas = document.createElement('canvas');
  patioCanvas.width = 512;
  patioCanvas.height = 512;
  const pCtx = patioCanvas.getContext('2d')!;
  pCtx.fillStyle = '#b46960';
  pCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) {
    const offset = (y / 32) % 2 === 0 ? 0 : 32;
    for (let x = -32; x < 512; x += 64) {
      pCtx.fillStyle = ((x + y) / 32) % 3 === 0 ? '#c4796e' : '#a95f56';
      pCtx.fillRect(x + offset + 2, y + 2, 60, 28);
    }
  }
  pCtx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  pCtx.fillRect(174, 0, 6, 512);
  pCtx.fillRect(332, 0, 6, 512);
  const uanePatioPaver = new THREE.CanvasTexture(patioCanvas);
  uanePatioPaver.colorSpace = THREE.SRGBColorSpace;
  uanePatioPaver.wrapS = THREE.RepeatWrapping;
  uanePatioPaver.wrapT = THREE.RepeatWrapping;
  uanePatioPaver.repeat.set(1, 2);
  uanePatioPaver.anisotropy = maxAnisotropy;

  // 2b. Oasis Universitario Striped Green Turf & Stone Edge
  const turfCanvas = document.createElement('canvas');
  turfCanvas.width = 512;
  turfCanvas.height = 512;
  const tCtx = turfCanvas.getContext('2d')!;
  for (let row = 0; row < 4; row++) {
    tCtx.fillStyle = row % 2 === 0 ? '#317630' : '#3d8838';
    tCtx.fillRect(0, row * 128, 512, 128);
  }
  tCtx.fillStyle = 'rgba(255, 255, 255, 0.26)';
  tCtx.fillRect(174, 0, 5, 512);
  tCtx.fillRect(333, 0, 5, 512);
  const uaneTurfField = new THREE.CanvasTexture(turfCanvas);
  uaneTurfField.colorSpace = THREE.SRGBColorSpace;
  uaneTurfField.wrapS = THREE.RepeatWrapping;
  uaneTurfField.wrapT = THREE.RepeatWrapping;
  uaneTurfField.repeat.set(1, 2);
  uaneTurfField.anisotropy = maxAnisotropy;

  // 3. Floor Bump Map
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);
  bCtx.strokeStyle = '#383838';
  bCtx.lineWidth = 3;
  for (let g = 0; g <= 256; g += 64) {
    bCtx.beginPath();
    bCtx.moveTo(0, g);
    bCtx.lineTo(256, g);
    bCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(g, 0);
    bCtx.lineTo(g, 256);
    bCtx.stroke();
  }
  const floorBump = new THREE.CanvasTexture(bumpCanvas);
  floorBump.wrapS = THREE.RepeatWrapping;
  floorBump.wrapT = THREE.RepeatWrapping;
  floorBump.repeat.set(1, 2);

  // 4. UANE Brown Square Ceramic Tile Wainscoting + Cream Upper Wall
  const wallCanvas = document.createElement('canvas');
  wallCanvas.width = 256;
  wallCanvas.height = 256;
  const wCtx = wallCanvas.getContext('2d')!;
  wCtx.fillStyle = '#efe9dc';
  wCtx.fillRect(0, 0, 256, 174);
  wCtx.fillStyle = '#7d5642';
  wCtx.fillRect(0, 174, 256, 82);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 12; col++) {
      const isAccent = (row === 1 && col % 5 === 2) || (row === 2 && col % 7 === 4);
      wCtx.fillStyle = isAccent ? '#979886' : '#855c47';
      wCtx.fillRect(col * 21 + 2, 176 + row * 20, 19, 18);
    }
  }
  const uaneBrownTileWall = new THREE.CanvasTexture(wallCanvas);
  uaneBrownTileWall.colorSpace = THREE.SRGBColorSpace;
  uaneBrownTileWall.wrapS = THREE.RepeatWrapping;
  uaneBrownTileWall.wrapT = THREE.ClampToEdgeWrapping;
  uaneBrownTileWall.anisotropy = maxAnisotropy;

  // 5. UANE Atrium Gridded Skylight
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 256;
  skyCanvas.height = 256;
  const sCtx = skyCanvas.getContext('2d')!;
  sCtx.fillStyle = '#fff9eb';
  sCtx.fillRect(0, 0, 256, 256);
  sCtx.strokeStyle = '#6e473b';
  sCtx.lineWidth = 10;
  for (let g = 0; g <= 256; g += 64) {
    sCtx.beginPath();
    sCtx.moveTo(0, g);
    sCtx.lineTo(256, g);
    sCtx.stroke();
    sCtx.beginPath();
    sCtx.moveTo(g, 0);
    sCtx.lineTo(g, 256);
    sCtx.stroke();
  }
  const uaneSkylight = new THREE.CanvasTexture(skyCanvas);
  uaneSkylight.colorSpace = THREE.SRGBColorSpace;

  // 6. CHARGY · PONTE LAS PILAS Battery Label (never "POWER BANK UANE")
  const pbCanvas = document.createElement('canvas');
  pbCanvas.width = 512;
  pbCanvas.height = 256;
  const pbCtx = pbCanvas.getContext('2d')!;
  pbCtx.fillStyle = '#071324';
  pbCtx.fillRect(0, 0, 512, 256);
  pbCtx.strokeStyle = '#38bdf8';
  pbCtx.lineWidth = 8;
  pbCtx.strokeRect(12, 12, 488, 232);
  pbCtx.fillStyle = '#38bdf8';
  pbCtx.font = 'bold 56px sans-serif';
  pbCtx.textAlign = 'center';
  pbCtx.fillText('CHARGY', 256, 114);
  pbCtx.fillStyle = '#f8fafc';
  pbCtx.font = 'bold 30px sans-serif';
  pbCtx.fillText('PONTE LAS PILAS', 256, 168);
  pbCtx.fillStyle = '#22d3ee';
  pbCtx.fillRect(146, 198, 220, 14);
  const powerBankLabel = new THREE.CanvasTexture(pbCanvas);
  powerBankLabel.colorSpace = THREE.SRGBColorSpace;
  powerBankLabel.anisotropy = maxAnisotropy;

  // 7. CHEVO EXAMEN Sheet
  const exCanvas = document.createElement('canvas');
  exCanvas.width = 512;
  exCanvas.height = 512;
  const exCtx = exCanvas.getContext('2d')!;
  exCtx.fillStyle = '#fffdf7';
  exCtx.fillRect(0, 0, 512, 512);
  exCtx.fillStyle = '#dc2626';
  exCtx.fillRect(0, 0, 512, 96);
  exCtx.fillStyle = '#ffffff';
  exCtx.font = 'bold 42px sans-serif';
  exCtx.textAlign = 'center';
  exCtx.fillText('CHEVO EXAMEN', 256, 62);
  exCtx.strokeStyle = '#94a3b8';
  exCtx.lineWidth = 3;
  for (let line = 140; line <= 440; line += 46) {
    exCtx.beginPath();
    exCtx.moveTo(42, line);
    exCtx.lineTo(470, line);
    exCtx.stroke();
  }
  exCtx.fillStyle = '#dc2626';
  exCtx.font = 'bold 74px sans-serif';
  exCtx.fillText('100', 392, 420);
  const examenPaper = new THREE.CanvasTexture(exCanvas);
  examenPaper.colorSpace = THREE.SRGBColorSpace;
  examenPaper.anisotropy = maxAnisotropy;

  // 7b. EL FÉNIX Flight Power-Up Badge
  const elCanvas = document.createElement('canvas');
  elCanvas.width = 512;
  elCanvas.height = 512;
  const elCtx = elCanvas.getContext('2d')!;
  const fenixGrad = elCtx.createRadialGradient(256, 220, 30, 256, 256, 256);
  fenixGrad.addColorStop(0, '#7c2d12');
  fenixGrad.addColorStop(0.55, '#450a0a');
  fenixGrad.addColorStop(1, '#1c0505');
  elCtx.fillStyle = fenixGrad;
  elCtx.fillRect(0, 0, 512, 512);
  elCtx.strokeStyle = '#f97316';
  elCtx.lineWidth = 22;
  elCtx.strokeRect(20, 20, 472, 472);
  // Stylized Phoenix silhouette (wings + flame crest)
  elCtx.fillStyle = '#f97316';
  elCtx.beginPath();
  elCtx.moveTo(256, 84);
  elCtx.lineTo(298, 178);
  elCtx.lineTo(432, 134);
  elCtx.lineTo(344, 240);
  elCtx.lineTo(392, 286);
  elCtx.lineTo(256, 254);
  elCtx.lineTo(120, 286);
  elCtx.lineTo(168, 240);
  elCtx.lineTo(80, 134);
  elCtx.lineTo(214, 178);
  elCtx.closePath();
  elCtx.fill();
  elCtx.fillStyle = '#facc15';
  elCtx.beginPath();
  elCtx.moveTo(256, 118);
  elCtx.lineTo(282, 198);
  elCtx.lineTo(352, 182);
  elCtx.lineTo(286, 248);
  elCtx.lineTo(256, 288);
  elCtx.lineTo(226, 248);
  elCtx.lineTo(160, 182);
  elCtx.lineTo(230, 198);
  elCtx.closePath();
  elCtx.fill();
  elCtx.fillStyle = '#fef08a';
  elCtx.font = 'bold 58px sans-serif';
  elCtx.textAlign = 'center';
  elCtx.fillText('EL FÉNIX', 256, 376);
  elCtx.fillStyle = '#fb923c';
  elCtx.font = 'bold 30px sans-serif';
  elCtx.fillText('MODO VUELO', 256, 434);
  const el100Badge = new THREE.CanvasTexture(elCanvas);
  el100Badge.colorSpace = THREE.SRGBColorSpace;
  el100Badge.anisotropy = maxAnisotropy;

  // 8. Corridor Overhead CHARGY Banner
  const banCanvas = document.createElement('canvas');
  banCanvas.width = 512;
  banCanvas.height = 128;
  const banCtx = banCanvas.getContext('2d')!;
  banCtx.fillStyle = '#0f172a';
  banCtx.fillRect(0, 0, 512, 128);
  banCtx.strokeStyle = '#38bdf8';
  banCtx.lineWidth = 6;
  banCtx.strokeRect(8, 8, 496, 112);
  banCtx.fillStyle = '#38bdf8';
  banCtx.font = 'bold 40px sans-serif';
  banCtx.textAlign = 'center';
  banCtx.fillText('CHARGY', 256, 56);
  banCtx.fillStyle = '#f8fafc';
  banCtx.font = 'bold 22px sans-serif';
  banCtx.fillText('PONTE LAS PILAS · CAMPUS UANE', 256, 94);
  const bannerUane = new THREE.CanvasTexture(banCanvas);
  bannerUane.colorSpace = THREE.SRGBColorSpace;
  bannerUane.anisotropy = maxAnisotropy;

  // 8b. OXXO SMART Kiosk Sign
  const oxxoCanvas = document.createElement('canvas');
  oxxoCanvas.width = 512;
  oxxoCanvas.height = 192;
  const oxCtx = oxxoCanvas.getContext('2d')!;
  oxCtx.fillStyle = '#dc2626';
  oxCtx.fillRect(0, 0, 512, 192);
  oxCtx.fillStyle = '#facc15';
  oxCtx.fillRect(0, 148, 512, 26);
  oxCtx.fillStyle = '#ffffff';
  oxCtx.font = 'bold 74px sans-serif';
  oxCtx.textAlign = 'center';
  oxCtx.fillText('OXXO', 256, 92);
  oxCtx.fillStyle = '#fef08a';
  oxCtx.font = 'bold 34px sans-serif';
  oxCtx.fillText('SMART UANE', 256, 134);
  const oxxoSign = new THREE.CanvasTexture(oxxoCanvas);
  oxxoSign.colorSpace = THREE.SRGBColorSpace;
  oxxoSign.anisotropy = maxAnisotropy;

  // 8c. CAFÉ AZÚCAR MORENA Kiosk Sign
  const cafeCanvas = document.createElement('canvas');
  cafeCanvas.width = 512;
  cafeCanvas.height = 192;
  const cfCtx = cafeCanvas.getContext('2d')!;
  cfCtx.fillStyle = '#3b2116';
  cfCtx.fillRect(0, 0, 512, 192);
  cfCtx.strokeStyle = '#d97706';
  cfCtx.lineWidth = 10;
  cfCtx.strokeRect(10, 10, 492, 172);
  cfCtx.fillStyle = '#fef3c7';
  cfCtx.font = 'bold 40px sans-serif';
  cfCtx.textAlign = 'center';
  cfCtx.fillText('CAFÉ AZÚCAR', 256, 84);
  cfCtx.fillStyle = '#f59e0b';
  cfCtx.font = 'bold 46px sans-serif';
  cfCtx.fillText('MORENA', 256, 142);
  const cafeSign = new THREE.CanvasTexture(cafeCanvas);
  cafeSign.colorSpace = THREE.SRGBColorSpace;
  cafeSign.anisotropy = maxAnisotropy;

  // 8d. GA VENDING Front
  const venCanvas = document.createElement('canvas');
  venCanvas.width = 256;
  venCanvas.height = 512;
  const vCtx = venCanvas.getContext('2d')!;
  vCtx.fillStyle = '#1e293b';
  vCtx.fillRect(0, 0, 256, 512);
  vCtx.fillStyle = '#0284c7';
  vCtx.fillRect(0, 0, 256, 74);
  vCtx.fillStyle = '#ffffff';
  vCtx.font = 'bold 28px sans-serif';
  vCtx.textAlign = 'center';
  vCtx.fillText('GA VENDING', 128, 46);
  vCtx.fillStyle = '#bae6fd';
  vCtx.fillRect(28, 96, 152, 260);
  vCtx.fillStyle = '#0f172a';
  for (let row = 115; row < 340; row += 52) {
    vCtx.fillRect(36, row, 136, 8);
  }
  vCtx.fillStyle = '#334155';
  vCtx.fillRect(32, 390, 148, 70);
  const vendingSign = new THREE.CanvasTexture(venCanvas);
  vendingSign.colorSpace = THREE.SRGBColorSpace;
  vendingSign.anisotropy = maxAnisotropy;

  // 8e. UANE Rotunda Sign
  const uaneCanvas = document.createElement('canvas');
  uaneCanvas.width = 512;
  uaneCanvas.height = 160;
  const uCtx = uaneCanvas.getContext('2d')!;
  uCtx.fillStyle = '#d63642';
  uCtx.fillRect(0, 0, 512, 160);
  uCtx.fillStyle = '#ffffff';
  uCtx.font = 'bold 96px sans-serif';
  uCtx.textAlign = 'center';
  uCtx.fillText('UANE', 256, 114);
  const uaneRotundaSign = new THREE.CanvasTexture(uaneCanvas);
  uaneRotundaSign.colorSpace = THREE.SRGBColorSpace;
  uaneRotundaSign.anisotropy = maxAnisotropy;

  // 8e-b. UANE Institutional Truck Livery Plaque (red + blue + white bold UANE)
  const truckCanvas = document.createElement('canvas');
  truckCanvas.width = 512;
  truckCanvas.height = 192;
  const trCtx = truckCanvas.getContext('2d')!;
  trCtx.fillStyle = '#1e3a8a';
  trCtx.fillRect(0, 0, 512, 192);
  trCtx.fillStyle = '#d63642';
  trCtx.fillRect(14, 14, 484, 124);
  trCtx.fillStyle = '#ffffff';
  trCtx.fillRect(14, 138, 484, 8);
  trCtx.fillStyle = '#ffffff';
  trCtx.font = '900 84px sans-serif';
  trCtx.textAlign = 'center';
  trCtx.fillText('UANE', 256, 108);
  trCtx.fillStyle = '#f8fafc';
  trCtx.font = 'bold 20px sans-serif';
  trCtx.fillText('CAMPUS UNIVERSITARIO', 256, 174);
  const uaneTruckLogo = new THREE.CanvasTexture(truckCanvas);
  uaneTruckLogo.colorSpace = THREE.SRGBColorSpace;
  uaneTruckLogo.anisotropy = maxAnisotropy;

  // 8f. Whitewashed-base campus tree bark (faithful to Saltillo campus courtyard trees)
  const barkCanvas = document.createElement('canvas');
  barkCanvas.width = 128;
  barkCanvas.height = 256;
  const bkCtx = barkCanvas.getContext('2d')!;
  bkCtx.fillStyle = '#6b4a35';
  bkCtx.fillRect(0, 0, 128, 128);
  bkCtx.fillStyle = '#ede8de';
  bkCtx.fillRect(0, 128, 128, 128);
  const whiteBark = new THREE.CanvasTexture(barkCanvas);
  whiteBark.colorSpace = THREE.SRGBColorSpace;

  // 9. Cementito Cruz Azul Sack Label
  const cemCanvas = document.createElement('canvas');
  cemCanvas.width = 256;
  cemCanvas.height = 256;
  const cCtx = cemCanvas.getContext('2d')!;
  cCtx.fillStyle = '#f1f5f9';
  cCtx.fillRect(0, 0, 256, 256);
  cCtx.fillStyle = '#1d4ed8';
  cCtx.fillRect(0, 22, 256, 42);
  cCtx.fillRect(0, 192, 256, 42);
  cCtx.fillStyle = '#ffffff';
  cCtx.font = 'bold 26px sans-serif';
  cCtx.textAlign = 'center';
  cCtx.fillText('CRUZ AZUL', 128, 52);
  cCtx.fillStyle = '#dc2626';
  cCtx.font = 'bold 22px sans-serif';
  cCtx.fillText('CEMENTITO', 128, 220);
  const cementitoLabel = new THREE.CanvasTexture(cemCanvas);
  cementitoLabel.colorSpace = THREE.SRGBColorSpace;

  // 10. Chevo Mazapán Label
  const mazCanvas = document.createElement('canvas');
  mazCanvas.width = 256;
  mazCanvas.height = 256;
  const mCtx = mazCanvas.getContext('2d')!;
  mCtx.fillStyle = '#e7cfa6';
  mCtx.fillRect(0, 0, 256, 256);
  mCtx.fillStyle = '#dc2626';
  mCtx.fillRect(0, 96, 256, 64);
  mCtx.fillStyle = '#ffffff';
  mCtx.font = 'bold 28px sans-serif';
  mCtx.textAlign = 'center';
  mCtx.fillText('MAZAPÁN', 128, 138);
  const mazapanFront = new THREE.CanvasTexture(mazCanvas);
  mazapanFront.colorSpace = THREE.SRGBColorSpace;

  // 11. Chevo Lotería Card Motif
  const lotCanvas = document.createElement('canvas');
  lotCanvas.width = 256;
  lotCanvas.height = 256;
  const lCtx = lotCanvas.getContext('2d')!;
  lCtx.fillStyle = '#fef3c7';
  lCtx.fillRect(0, 0, 256, 256);
  lCtx.strokeStyle = '#0d9488';
  lCtx.lineWidth = 14;
  lCtx.strokeRect(10, 10, 236, 236);
  lCtx.fillStyle = '#dc2626';
  lCtx.fillRect(28, 28, 200, 38);
  lCtx.fillStyle = '#ffffff';
  lCtx.font = 'bold 24px sans-serif';
  lCtx.textAlign = 'center';
  lCtx.fillText('LOTERÍA', 128, 55);
  lCtx.fillStyle = '#f59e0b';
  lCtx.beginPath();
  lCtx.arc(128, 146, 52, 0, Math.PI * 2);
  lCtx.fill();
  lCtx.fillStyle = '#0f172a';
  lCtx.font = 'bold 22px sans-serif';
  lCtx.fillText('EL PROFE', 128, 224);
  const loteriaCard = new THREE.CanvasTexture(lotCanvas);
  loteriaCard.colorSpace = THREE.SRGBColorSpace;

  // 12. Chevo's light striped collared shirt
  const shirtCanvas = document.createElement('canvas');
  shirtCanvas.width = 128;
  shirtCanvas.height = 128;
  const shCtx = shirtCanvas.getContext('2d')!;
  shCtx.fillStyle = '#dbe4ee';
  shCtx.fillRect(0, 0, 128, 128);
  shCtx.fillStyle = '#94a3b8';
  for (let x = 0; x < 128; x += 12) {
    shCtx.fillRect(x, 0, 3, 128);
  }
  const chevoShirtStripes = new THREE.CanvasTexture(shirtCanvas);
  chevoShirtStripes.colorSpace = THREE.SRGBColorSpace;

  // 13. Radial Contact Shadow
  const shadCanvas = document.createElement('canvas');
  shadCanvas.width = 128;
  shadCanvas.height = 128;
  const scCtx = shadCanvas.getContext('2d')!;
  const grad = scCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.52)');
  grad.addColorStop(0.65, 'rgba(15, 23, 42, 0.22)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0.0)');
  scCtx.fillStyle = grad;
  scCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shadCanvas);

  return {
    uaneTileFloor,
    uanePatioPaver,
    uaneTurfField,
    floorBump,
    uaneBrownTileWall,
    uaneSkylight,
    powerBankLabel,
    examenPaper,
    el100Badge,
    bannerUane,
    oxxoSign,
    cafeSign,
    vendingSign,
    uaneRotundaSign,
    uaneTruckLogo,
    whiteBark,
    cementitoLabel,
    mazapanFront,
    loteriaCard,
    chevoShirtStripes,
    contactShadow,
    dispose: () => {
      uaneTileFloor.dispose();
      uanePatioPaver.dispose();
      uaneTurfField.dispose();
      floorBump.dispose();
      uaneBrownTileWall.dispose();
      uaneSkylight.dispose();
      powerBankLabel.dispose();
      examenPaper.dispose();
      el100Badge.dispose();
      bannerUane.dispose();
      oxxoSign.dispose();
      cafeSign.dispose();
      vendingSign.dispose();
      uaneRotundaSign.dispose();
      uaneTruckLogo.dispose();
      whiteBark.dispose();
      cementitoLabel.dispose();
      mazapanFront.dispose();
      loteriaCard.dispose();
      chevoShirtStripes.dispose();
      contactShadow.dispose();
    },
  };
}
