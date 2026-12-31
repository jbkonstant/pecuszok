// Spacer po galerii: przewijanie strony prowadzi kamerę przez sale z wypalonym światłem.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

const $ = (s) => document.querySelector(s);
const sekcja = $('#spacer'), ekran = $('#spacer .scena'), podpis = $('#podpis'), baza = sekcja.dataset.baza;
const prace = [...document.querySelectorAll('#spis [data-praca]')];
const z = (folder) => prace.filter((b) => b.dataset.folder === folder);
const spokoj = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Miejsca w salach: [strona ściany, głębokość w metrach]. Pierwszy obraz zamyka oś galerii.
const SCIANA = 4.5, KONIEC = 41, OKO = 1.6;
const SALA1 = [[-1, 1.4], [1, 3.3], [-1, 5.2], [1, 7.1], [-1, 9]], SALA2 = [[1, 13.6], [-1, 15.75], [1, 17.9]];
// [x, głębokość, wysokość postumentu, obrót]
const RZEZBY = [[-1.9, 23, 0.9, 0.35], [1.9, 25, 0.9, -0.35], [-1.9, 27.2, 0.55, 0.35], [1.9, 29.4, 0.9, -0.35]];
const OBIEKTY = [[-3.5, 35, 0.85, 0.5], [-3.5, 36.6, 0.85, 0], [-3.5, 38.2, 0.85, 1], [2.7, 35.2, 0.18, -0.9], [3.4, 37.4, 1.05, -1.1], [4.44, 39.2, 0.75, -Math.PI / 2]];

// Rozjaśnienie ciemnych materiałów pod światło sal
const ODCIEN = { s1: [4.6, 3.1, 1.7], s3: [2.6, 2.2, 1.8], o3: [2, 1.8, 1.5], o5: [1.7, 1.45, 1.1], s4: [1.25, 1.25, 1.25] };

async function start() {
  const r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  const pelna = Math.min(devicePixelRatio, 2); let wRuchu = pelna; r.setPixelRatio(pelna);
  const scena = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(45, 1, 0.05, 60);
  const glb = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  // Telefon dostaje tekstury w połowie rozdzielczości
  const m = Math.min(screen.width, screen.height) < 700 || r.capabilities.maxTextureSize < 4096 ? '-m' : '';
  const kolor = (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  let brudne = true, gora = 0, jedzie = false;

  // Obrazy dekodują się poza głównym wątkiem i trafiają do karty graficznej, zanim będą potrzebne, więc nie szarpią przewijania
  const starySafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent) && !(navigator.userAgent.match(/Version\/(\d+)/)?.[1] >= 17);
  const wczytaj = async (url, { barwa = true, odwroc = true, powtarzaj = false, lustro = false } = {}) => {
    let t;
    if (starySafari) { t = await new THREE.TextureLoader().loadAsync(url); t.flipY = odwroc; }
    else {
      const o = await fetch(url); if (!o.ok) throw new Error(`${o.status} ${url}`);
      t = new THREE.Texture(await createImageBitmap(await o.blob(), { imageOrientation: odwroc ? 'flipY' : 'from-image', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })); t.flipY = false;
    }
    if (barwa) kolor(t); if (powtarzaj) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
    if (lustro) t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
    t.needsUpdate = true; r.initTexture(t); return t;
  };
  // Czeka, aż przewijanie ustanie, chyba że bryła zaraz będzie potrzebna
  const postoj = async () => { while (jedzie && kamera.position.z > -14) await new Promise((ok) => setTimeout(ok, 120)); };
  const wolnaChwila = () => new Promise((ok) => (window.requestIdleCallback ? requestIdleCallback(ok, { timeout: 1500 }) : setTimeout(ok, 60)));

  const [dane, swiatlo, sciana, tynk, lastryko] = await Promise.all([fetch(baza + '3d/hall.json').then((o) => o.json()), wczytaj(`${baza}3d/hall${m}.webp`), wczytaj(`${baza}3d/wejscie${m}.webp`, { lustro: true }) /* ściana ciągnie się poza namalowane pole, także w bardzo szerokim oknie */, wczytaj(baza + '3d/tynk.webp', { barwa: false, powtarzaj: true }), wczytaj(baza + '3d/lastryko.webp', { powtarzaj: true })]);

  // Sale i świetliki
  // Każda sala osobno: bliższe rysują się pierwsze i zasłaniają dalsze, zanim te zdążą kosztować
  const tynkowane = new THREE.MeshBasicMaterial({ map: swiatlo, side: THREE.DoubleSide, dithering: true }), sale = [];
  const GRANICE = [11.25, 20.25, 32.25, 99], ktora = Array.from({ length: dane.p.length / 12 }, (_, i) => { const g = -(dane.p[i * 12 + 2] + dane.p[i * 12 + 5] + dane.p[i * 12 + 8] + dane.p[i * 12 + 11]) / 4; return GRANICE.findIndex((x) => g < x); });
  GRANICE.forEach((_, nr) => {
    const q = ktora.flatMap((k, i) => (k === nr ? [i] : [])), geo = new THREE.BufferGeometry(), srodek = -[4, 15.75, 26.25, 36.75][nr];
    geo.setAttribute('position', new THREE.Float32BufferAttribute(q.flatMap((i) => dane.p.slice(i * 12, i * 12 + 12).map((v, k) => (k % 3 === 2 ? v - srodek : v))), 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(q.flatMap((i) => dane.u.slice(i * 8, i * 8 + 8)), 2));
    geo.setIndex(q.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map((k) => i * 4 + k)));
    const o = new THREE.Mesh(geo, tynkowane); o.position.z = srodek; sale.push(o);
  });
  // Drobna faktura tynku, liczona z położenia w metrach
  tynkowane.onBeforeCompile = (s) => {
    s.uniforms.tynk = { value: tynk };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vM; uniform sampler2D tynk;').replace('#include <map_fragment>', '#include <map_fragment>\nif (vM.y < 4.59) diffuseColor.rgb *= texture2D(tynk, vec2(vM.x + vM.z, vM.y) / 1.7).r / .8;');
  };
  scena.add(...sale);
  for (const [a, b] of [[-1.6, 9.6], [21.9, 30.6], [33.9, 39.6]]) {
    const niebo = new THREE.Mesh(new THREE.PlaneGeometry(3, b - a), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5.3, 5.8) }));
    niebo.rotation.x = Math.PI / 2; niebo.position.set(0, 5.04, -(a + b) / 2); scena.add(niebo);
  }

  // Szyny i reflektory: [x, głębokość, x celu, wysokość celu]
  const REFLEKTORY = [...SALA1.map(([s, g]) => [s * 2, g, s * SCIANA, 1.6]), ...SALA2.map(([s, g]) => [s * 1.9, g, s * SCIANA, 1.6]), ...RZEZBY.map(([x, g, y]) => [x * 0.4, g - 1.6, x, y + 0.4]), [-1.2, 35.6, -3.6, 1], [-1.2, 37.6, -3.6, 1], [1.7, 36, 3, 0.6]];
  // Drobne elementy są scalone w pojedyncze siatki: każda osobna część to osobne polecenie dla karty, a setki takich poleceń zacinają ruch
  const skrzynka = (sx, sy, sz, x, y, z, kolory) => {
    const g = new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z), k = kolory.flatMap((c) => { const q = new THREE.Color(c); return Array(4).fill([q.r, q.g, q.b]).flat(); });
    g.setAttribute('color', new THREE.Float32BufferAttribute(k, 3)); g.deleteAttribute('uv'); g.deleteAttribute('normal'); return g;
  };
  const zlepek = new THREE.MeshBasicMaterial({ vertexColors: true }), osprzet = new THREE.Group(), tuby = [], zarowki = [];
  for (const [x, a, b] of [[-2, -1, 10.4], [2, -1, 10.4], [-1.9, 12, 19.5], [1.9, 12, 19.5], [-1.75, 21, 31.5], [1.75, 21, 31.5], [-1.75, 33, 40.5], [1.75, 33, 40.5]]) tuby.push(new THREE.BoxGeometry(0.035, 0.03, b - a).translate(x, 4.57, -(a + b) / 2));
  for (const [x, g, cx, cy] of REFLEKTORY) {
    const o = new THREE.Object3D(); o.position.set(Math.sign(x) * Math.max(1.75, Math.abs(x)), 4.44, -g); o.lookAt(cx, cy, -g); o.updateMatrix();
    tuby.push(new THREE.CylinderGeometry(0.045, 0.045, 0.17, 20).rotateX(Math.PI / 2).applyMatrix4(o.matrix)); zarowki.push(new THREE.CircleGeometry(0.036, 20).translate(0, 0, 0.087).applyMatrix4(o.matrix));
  }
  osprzet.add(new THREE.Mesh(mergeGeometries(tuby), new THREE.MeshBasicMaterial({ color: 0x1b1a19 })), new THREE.Mesh(mergeGeometries(zarowki), new THREE.MeshBasicMaterial({ color: new THREE.Color(26, 23, 18) })));
  scena.add(osprzet);

  // Bryły odbijają salę, w której stoją
  const swiat = new THREE.Scene(), kopia = new THREE.Group(), pmrem = new THREE.PMREMGenerator(r);
  kopia.add(...scena.children.map((o) => o.clone()));
  const posadzka = new THREE.Mesh(new THREE.PlaneGeometry(9, 44), new THREE.MeshBasicMaterial({ color: 0x9a948a })); posadzka.rotation.x = -Math.PI / 2; posadzka.position.z = -19; kopia.add(posadzka); swiat.add(kopia);
  const ENV = [[0, 1.3, 26.4], [0, 1.2, 36.2]].map(([x, y, g]) => { kopia.position.set(-x, -y, g); return pmrem.fromScene(swiat, 0, 0.05, 40).texture; });

  // Podłoga: wypalone światło i lastryko i odbicie sal, rozmyte przez poziomy mipmapy
  const f = dane.podloga, v2 = (i) => ({ value: new THREE.Vector2(f[i], f[i + 1]) });
  const podloga = new Reflector(new THREE.PlaneGeometry(9, 53), { textureWidth: m ? 256 : 512, textureHeight: m ? 256 : 512, multisample: 4, clipBias: 0.002, shader: {
    name: 'Podloga',
    uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, mapa: { value: null }, wzor: { value: null }, a: v2(0), b: v2(2), d: v2(6) },
    vertexShader: `uniform mat4 textureMatrix; varying vec4 vR; varying vec2 vU; varying vec3 vP;
      void main(){ vU=uv; vR=textureMatrix*vec4(position,1.); vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform sampler2D tDiffuse, mapa, wzor; uniform vec2 a,b,d; varying vec4 vR; varying vec2 vU; varying vec3 vP;
      void main(){
        vec3 baza=texture2D(mapa,a+(b-a)*vU.x+(d-a)*clamp((vU.y*53.-9.)/44.,.002,.998)).rgb; // przed wejściem brzegowy kolor
        baza*=texture2D(wzor,vP.xz/2.2).rgb/vec3(.57,.517,.464);
        vec2 u=vR.xy/vR.w; vec3 o=vec3(0.);
        for(int i=0;i<5;i++){ float f=float(i)-2.; o+=textureLod(tDiffuse,u+vec2(0.,f*.0032),0.6+abs(f)*.5).rgb*(1.-abs(f)*.22); }
        o/=3.68;
        float kat=1.-abs(normalize(cameraPosition-vP).y); float fr=.05+.62*pow(kat,4.5);
        gl_FragColor=vec4(baza*(1.-fr)+min(o,vec3(1.6))*fr,1.);
        #include <colorspace_fragment>
      }` } });
  podloga.material.uniforms.mapa.value = swiatlo; podloga.material.uniforms.wzor.value = lastryko; // poza szablonem, bo Reflector klonuje uniformy razem z teksturą
  Object.assign(podloga.getRenderTarget().texture, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  podloga.rotation.x = -Math.PI / 2; kamera.layers.enable(1); // warstwa 1: drobiazgi, których nie widać w rozmytym odbiciu
  podloga.position.set(0, 0, -14.5); scena.add(podloga);

  // Wejście: malowana ściana z wizytówki, zielone pole to drzwi. Wymiary w metrach, ściana na z = 3.
  const PRZOD = 3, LEWA = -1.34, PRAWA = 1.34, gorna = (x) => -1.98 + Math.sqrt(5.41 ** 2 - (x - 2.17) ** 2);
  const pole = (x) => [new THREE.Vector2(x, -0.05), new THREE.Vector2(x, gorna(x))], luk = Array.from({ length: 33 }, (_, i) => LEWA + (PRAWA - LEWA) * i / 32).map((x) => pole(x)[1]);
  const obrys = [pole(LEWA)[0], ...luk, pole(PRAWA)[0]];
  const maluj = (g) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + 9) / 12.2, p.getY(i) / 10.6); return g; };
  const farba = new THREE.MeshBasicMaterial({ map: sciana }), oscieze = new THREE.MeshBasicMaterial({ color: 0xc9480d }), kant = new THREE.MeshBasicMaterial({ color: 0x084a2f });
  const mur = new THREE.Shape([[-16, -0.05], [3.2, -0.05], [3.2, 15], [-16, 15]].map((p) => new THREE.Vector2(...p))); mur.holes.push(new THREE.Path(obrys));
  const murBryla = new THREE.Mesh(maluj(new THREE.ExtrudeGeometry(mur, { depth: 0.3, bevelEnabled: false })), [farba, oscieze]); murBryla.position.z = PRZOD - 0.3; scena.add(murBryla);
  const zawias = new THREE.Group(), skrzydlo = new THREE.Mesh(maluj(new THREE.ExtrudeGeometry(new THREE.Shape(obrys), { depth: 0.07, bevelEnabled: false })), [farba, kant]);
  zawias.position.set(PRAWA, 0, PRZOD - 0.07); skrzydlo.position.x = -PRAWA; zawias.add(skrzydlo); scena.add(zawias);

  const klucz = new THREE.DirectionalLight(0xfff0dc, 2.2); klucz.position.set(-0.35, 1, 0.75); scena.add(klucz); // tylko dla brył, sale mają światło wypalone

  // Wszystko, co stoi za drzwiami
  const wSrodku = [...sale, podloga, osprzet], powitanie = $('.powitanie'); let zamkniete = true, wstep = null;
  // Rysuje tylko to, co da się zobaczyć: nic za zamkniętymi drzwiami i nic, co zasłaniają jeszcze ściany
  const widocznosc = () => wSrodku.forEach((o) => (o.visible = !zamkniete && -kamera.position.z > (o.userData.od ?? -99)));

  const cele = [], przystanki = [];
  const zaladuj = (m, b, gotowe) => wczytaj(b.dataset.src).then((t) => { m.map = t; m.color.setScalar(1); m.needsUpdate = true; gotowe(t.image.width / t.image.height); brudne = true; }).catch((e) => console.warn('Brak zdjęcia pracy:', e));

  // Płótno w ramie pływającej, cień liczony dokładnie z rozmiaru, obok podpis jak w muzeum
  const listwa = (c) => ['b', 'b', 'g', 'd', 'p', 'b'].map((k) => c[k]), jeden = (c) => Array(6).fill(c), klocek = new THREE.BoxGeometry(1, 1, 1);
  const DAB = listwa({ p: 0xb08a5c, g: 0xd2ad7c, b: 0x8c6a43, d: 0x5b4229 }), CZERN = listwa({ p: 0x23211f, g: 0x3b3835, b: 0x191716, d: 0x0c0b0a });
  const cienMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { p: { value: new THREE.Vector2(1, 1) }, moc: { value: 1 } },
    vertexShader: 'varying vec2 v; uniform vec2 p; void main(){ v=position.xy*(p+1.); gl_Position=projectionMatrix*modelViewMatrix*vec4(v,0.,1.); }',
    fragmentShader: `varying vec2 v; uniform vec2 p; uniform float moc;
      float e(float x){ return x/sqrt(1.+x*x*.9); }
      float c(vec2 q,float s){ vec2 a=(q+p*.5)/s,b=(q-p*.5)/s; return .25*clamp(e(a.x)-e(b.x),0.,2.)*clamp(e(a.y)-e(b.y),0.,2.); }
      void main(){ float k=.34*c(v+vec2(0.,.075),.075)+.42*c(v+vec2(0.,.018),.022); gl_FragColor=vec4(.05,.035,.03,k*moc*smoothstep(.5,.32,max(abs(v.x)-p.x*.5,abs(v.y)-p.y*.5))); }` });
  const plakietka = (b) => {
    const k = document.createElement('canvas'); k.width = 512; k.height = 300; const g = k.getContext('2d'); g.fillStyle = '#f6f3ec'; g.fillRect(0, 0, 512, 300); g.fillStyle = '#141414';
    const [tytul, autor = ''] = b.dataset.podpis.split(', '); g.font = '700 44px "Archivo Variable","Onest Variable",Arial'; g.fillText(autor || tytul, 40, 92, 430); if (autor) { g.font = '400 36px "Archivo Variable","Onest Variable",Arial'; g.fillText(tytul, 40, 148, 430); }
    return new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.117), new THREE.MeshBasicMaterial({ map: kolor(new THREE.CanvasTexture(k)) }));
  };
  const powies = (b, x, g, obrot, maxS, maxW, ciemno = false) => {
    // Drugiej sali nie widać z wejścia, więc jej obrazy czekają, aż kamera się zbliży
    const od = ciemno ? 6.5 : -99;
    const gr = new THREE.Group(), front = new THREE.MeshBasicMaterial({ color: 0xdddddd }), plotno = new THREE.Mesh(klocek, front), rama = new THREE.Mesh(new THREE.BufferGeometry(), zlepek), cien = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), cienMat());
    // Światło reflektora pada z góry, więc dół płótna jest odrobinę ciemniejszy
    front.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n#ifdef USE_MAP\ndiffuseColor.rgb *= mix(.80, 1.03, smoothstep(-.1, .95, vMapUv.y)) * (1. - .10 * pow(abs(vMapUv.x - .5) * 2., 3.));\n#endif'); };
    const podpisObrazu = plakietka(b);
    cien.layers.set(1); podpisObrazu.layers.set(1); cien.position.z = 0.004; cien.frustumCulled = false; cien.material.uniforms.moc.value = ciemno ? 1.5 : 1;
    gr.add(cien, rama, plotno, podpisObrazu); gr.position.set(x, 1.62, -g); gr.rotation.y = obrot; gr.userData.od = od; scena.add(gr); wSrodku.push(gr); plotno.userData.b = b; cele.push(plotno);
    zaladuj(front, b, (p) => {
      const w = Math.min(maxW, maxS / p), s = w * p, R = 0.022, L = 0.012, z = 0.03;
      plotno.scale.set(s, w, 0.045); plotno.position.z = z;
      const o = L + R / 2, listwy = ciemno ? CZERN : DAB, S = s + 2 * (L + R), px = s / 2 + 0.3, py = -w / 2 + 0.1;
      rama.geometry = mergeGeometries([skrzynka(s + 2 * L, w + 2 * L, 0.02, 0, 0, 0.014, jeden(0x0d0c0b)), skrzynka(0.2, 0.117, 0.006, px, py, 0.004, jeden(0xb9b2a5)),
        ...[[0, w / 2 + o, S, R], [0, -w / 2 - o, S, R], [-s / 2 - o, 0, R, w + 2 * L], [s / 2 + o, 0, R, w + 2 * L]].map(([x, y, sx, sy]) => skrzynka(sx, sy, 0.062, x, y, 0.031, listwy))]);
      cien.material.uniforms.p.value.set(S, w + 2 * (L + R)); podpisObrazu.position.set(px, py, 0.0075);
    });
  };
  z('obrazy').slice(1, 6).forEach((b, i) => { const [s, g] = SALA1[i]; powies(b, s * SCIANA, g, -s * Math.PI / 2, 2.1, 1.75); przystanki.push([s, g, b]); });
  z('kolekcja').slice(0, 3).forEach((b, i) => { const [s, g] = SALA2[i]; powies(b, s * SCIANA, g, -s * Math.PI / 2, 2.05, 1.7, true); przystanki.push([s, g, b]); });
  if (z('obrazy')[0]) powies(z('obrazy')[0], 0, KONIEC, 0, 3.5, 2.6);

  // Bryły na postumentach; praca bez modelu staje tam jako zdjęcie
  const postaw = async (b, [x, g, y, obrot]) => {
    await postoj(); await wolnaChwila();
    const dodaj = (o) => {
      o.position.set(x, y, -g); o.rotation.y = obrot; o.updateMatrixWorld(true);
      // Kliknięcia sprawdza prostopadłościan, nie dziesiątki tysięcy trójkątów
      const b3 = new THREE.Box3().setFromObject(o), pole = new THREE.Mesh(new THREE.BoxGeometry(...b3.getSize(new THREE.Vector3()).toArray()), farba); b3.getCenter(pole.position); pole.visible = false; pole.userData.b = b; cele.push(pole);
      scena.add(pole); r.compileAsync(o, kamera, scena).then(() => { scena.add(o); o.userData.od = g > 32 ? 24 : -99; wSrodku.push(o); widocznosc(); brudne = true; });
    };
    const model = b.dataset.model, env = ENV[g < 32 ? 0 : 1], daleka = b.dataset.folder === 'rzezby';
    if (!model) { const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), m); zaladuj(m, b, (p) => o.scale.set(0.9 * p, 0.9, 1)); return dodaj(o); }
    if (model === 'o6') return wczytaj(baza + '3d/tkanina.webp').then((t) => {
      const plat = new THREE.PlaneGeometry(1.1, 1.65, 60, 1), p = plat.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 + 0.02 * Math.sin(p.getX(i) * 16) * (p.getY(i) < 0 ? 1 : 0.35));
      plat.translate(0, 0.83, 0); plat.computeVertexNormals();
      const gr = new THREE.Group(), drazek = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.24, 12), new THREE.MeshStandardMaterial({ color: 0x5b3a22, roughness: 0.6, envMap: env }));
      drazek.rotation.z = Math.PI / 2; drazek.position.set(0, 1.66, 0.05);
      gr.add(new THREE.Mesh(plat, new THREE.MeshStandardMaterial({ map: t, roughness: 1, side: THREE.DoubleSide, envMap: env, envMapIntensity: 1.3 })), drazek); dodaj(gr);
    });
    const plik = (n, barwa) => model !== 'o2' && wczytaj(`${baza}3d/${model}-${n}.webp`, { barwa, odwroc: false });
    return Promise.all([glb.loadAsync(`${baza}3d/${model}.glb`), plik('k', true), plik('n', false), daleka && glb.loadAsync(`${baza}3d/${model}-d.glb`)]).then(([{ scene: o }, k, nm, dal]) => {
      let szkla = 0;
      const ubierz = (co) => co.traverse((q) => {
        if (!q.isMesh) return;
        const t = q.material;
        // Prawdziwa refrakcja wymaga dodatkowego przebiegu całej sceny, więc szkło jest półprzezroczyste
        if (!k) q.material = new THREE.MeshPhysicalMaterial({ ...(szkla++ ? { color: 0x2f5fe0, emissive: 0x0a1c66 } : { color: 0xff6a10, emissive: 0x7a2600 }), roughness: 0.02, transparent: true, opacity: 0.66, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1 });
        else { t.map = k; t.normalMap = nm; t.vertexColors = false; if (ODCIEN[model]) t.color.setRGB(...ODCIEN[model]); }
        q.material.envMap = env; q.material.envMapIntensity = t.metalness > 0.5 ? 1.5 : 1.25; q.material.needsUpdate = true;
      });
      ubierz(o); if (!dal) return dodaj(o);
      // Z daleka wystarcza prostsza siatka z tą samą fakturą
      ubierz(dal.scene); const lod = new THREE.LOD(); lod.addLevel(o, 0); lod.addLevel(dal.scene, 9, 0.08); dodaj(lod);
    });
  };
  // Po kolei, w wolnych chwilach, żeby wczytywanie nie zatrzymywało strony
  const bryly = [...z('rzezby').slice(0, 4).map((b, i) => [b, RZEZBY[i]]), ...z('obiekty').slice(0, 6).map((b, i) => [b, OBIEKTY[i]])];
  const ustawBryly = async () => { for (const [b, gdzie] of bryly) await postaw(b, gdzie).catch((e) => console.warn('Brak modelu:', e)); };

  // Trasa: p pozycja, c punkt patrzenia, b praca, w długość odcinka
  const V = (x, y, g) => new THREE.Vector3(x, y, -g);
  const trasa = [{ p: V(0, 0, 0), c: V(0, 0, 0), w: 0 }, { p: V(0, OKO, -4.9), c: V(0, OKO, 12), w: 1.5 }, { p: V(0, OKO, -1.8), c: V(0, OKO, 12), w: 0.9 }];
  for (const [s, g, b] of przystanki) trasa.push({ p: V(s * 0.45, OKO, g - 0.75), c: V(s * SCIANA, OKO, g), b, w: 1 });
  z('rzezby').slice(0, 4).forEach((b, i) => { const [x, g, y] = RZEZBY[i]; trasa.push({ p: V(-x * 0.35, 1.65, g - 2.1), c: V(x, y + 0.4, g), b, w: 1 }); });
  if (z('obiekty')[1]) trasa.push({ p: V(0.6, OKO, 35), c: V(-3.5, 1.1, 36.6), szkla: true, b: z('obiekty')[1], w: 1.2 });
  if (z('obiekty')[3]) trasa.push({ p: V(-0.9, 1.5, 34.4), c: V(3.2, 0.95, 36.8), krzeslo: true, b: z('obiekty')[3], w: 1 });
  trasa.push({ p: V(0, OKO, 34.6), c: V(0, 1.62, KONIEC), b: z('obrazy')[0], w: 1 }, { p: V(0, 1.62, 39), c: V(0, 1.62, KONIEC), b: z('obrazy')[0], w: 0.8 });
  let suma = 0; trasa.forEach((t) => (t.t = suma += t.w)); trasa.forEach((t) => (t.t /= suma));
  sekcja.style.height = `${100 + suma * 75}vh`;
  const krzywa = (k, napiecie) => new THREE.CatmullRomCurve3(trasa.map((t) => t[k]), false, 'catmullrom', napiecie), kp = krzywa('p', 0.35), kc = krzywa('c', 0.2);

  const el = r.domElement; el.setAttribute('aria-hidden', 'true'); ekran.insertBefore(el, podpis);
  const mierz = () => {
    const w = ekran.clientWidth, h = ekran.clientHeight; gora = parseFloat(getComputedStyle(ekran).top) || 0; r.setSize(w, h, false); kamera.aspect = w / h;
    // Na wąskim ekranie szerszy kadr, żeby obraz zmieścił się w całości
    kamera.fov = w / h > 1.1 ? 44 : Math.min(72, 2 * Math.atan(0.29 / (w / h)) * 180 / Math.PI);
    // Pierwszy kadr to wizytówka: prawa krawędź ekranu zawsze na żółtym pasie, dół na podłodze
    const wys = Math.min(Math.max(4.6, 4.9 / kamera.aspect), 13.5, 15.6 / kamera.aspect), x = 1.95 - wys * kamera.aspect / 2, tg = Math.tan(kamera.fov * Math.PI / 360);
    trasa[0].p.set(x, wys / 2, PRZOD + wys / 2 / tg); trasa[0].c.set(x, wys / 2, -12);
    // Przycisk wejścia leży na środku zielonych drzwi
    powitanie.style.setProperty('--dx', `${(0.5 - x / (wys * kamera.aspect)) * 100}%`); powitanie.style.setProperty('--dy', `${(1 - 1.28 / wys) * 100}%`);
    const wasko = kamera.aspect < 1; // na telefonie krok w tył przy naczyniach i krzesło na środku
    trasa.find((t) => t.szkla)?.p.copy(wasko ? V(2.6, OKO, 36.6) : V(0.6, OKO, 35));
    trasa.find((t) => t.krzeslo)?.c.copy(wasko ? V(2.75, 0.85, 35.4) : V(3.2, 0.95, 36.8));
    kamera.updateProjectionMatrix(); brudne = true;
  };
  new ResizeObserver(mierz).observe(ekran); mierz();

  const mysz = { x: 0, y: 0 }, mm = { x: 0, y: 0 }, c = new THREE.Vector3();
  let postep = 0, teraz = null, widac = true;
  const cel = () => { const o = sekcja.getBoundingClientRect(); return Math.min(1, Math.max(0, (gora - o.top) / (o.height - ekran.offsetHeight))); };
  // Zwalnia przy każdej pracy i przyspiesza między nimi
  const naTrasie = (t) => { let i = 1; while (i < trasa.length - 1 && t > trasa[i].t) i++; const a = trasa[i - 1], b = trasa[i], k = (t - a.t) / (b.t - a.t); return { u: (i - 1 + k * k * (3 - 2 * k)) / (trasa.length - 1), blisko: k < 0.5 ? a : b }; };
  // W spoczynku zawsze pełna ostrość. Gdy sprzęt nie nadąża, obniża ją tylko na czas przewijania
  let ostatnia = 0, wolne = 0, stoiOd = 0;
  let powitanieOd = Infinity, ostatniUchyl = 0;
  const ostrosc = (x) => { if (r.getPixelRatio() !== x) r.setPixelRatio(x); };
  const klatka = (czas = performance.now()) => {
    const dt = czas - ostatnia; ostatnia = czas;
    const d = cel() - postep, mx = mysz.x - mm.x, my = mysz.y - mm.y;
    if (Math.abs(d) > 2e-4) { stoiOd = czas; if (!jedzie) { jedzie = true; ostrosc(wRuchu); } } else if (jedzie && czas - stoiOd > 450) { jedzie = false; ostrosc(pelna); brudne = true; }
    // Na powitaniu drzwi co kilka sekund lekko się uchylają, żeby było widać, że coś za nimi jest
    const faza = (czas - powitanieOd) % 4600, uchyl = !spokoj && postep < 0.004 && sekcja.classList.contains('gotowe') && faza > 0 && faza < 1700 ? 0.2 * Math.sin(Math.PI * faza / 1700) ** 2 : 0;
    if (uchyl !== ostatniUchyl) { ostatniUchyl = uchyl; brudne = true; }
    if (!widac || (!brudne && Math.abs(d) < 1e-5 && Math.abs(mx) + Math.abs(my) < 1e-3)) return;
    if (jedzie && dt > 0 && dt < 250) { wolne = Math.max(0, wolne + (dt > 26 ? 1 : -0.5)); if (wolne > 8 && wRuchu > 0.7) { wRuchu = Math.max(0.7, wRuchu * 0.85); wolne = 0; ostrosc(wRuchu); } }
    // Tempo liczone z czasu, nie z liczby klatek: ruch wygląda tak samo na każdym sprzęcie
    const k = Math.max(0, Math.min(dt, 100)) / 1000, za = (tau) => 1 - Math.exp(-k / tau);
    brudne = false; postep += spokoj ? d : d * za(0.19); mm.x += mx * za(0.27); mm.y += my * za(0.27);
    const { u, blisko } = naTrasie(postep); kp.getPoint(u, kamera.position); kc.getPoint(u, c);
    kamera.position.y += mm.y * 0.04; kamera.lookAt(c);
    const wejscie = Math.min(1, postep / trasa[1].t), otwarcie = Math.min(1, Math.max(0, (wejscie - 0.12) / 0.8));
    zawias.rotation.y = -1.85 * otwarcie * otwarcie * (3 - 2 * otwarcie) - uchyl;
    const w = Math.max(0, 1 - wejscie * 2.6); if (w !== wstep) powitanie.style.setProperty('--wstep', wstep = w);
    zamkniete = zawias.rotation.y > -1e-4; widocznosc();
    document.body.classList.toggle('wsrodku', wejscie > 0.39);
    kamera.rotateY(-mm.x * 0.035); r.render(scena, kamera);
    if (blisko !== teraz) {
      teraz = blisko; podpis.textContent = blisko.b ? blisko.b.dataset.podpis : sekcja.dataset.zwiedzaj; podpis.hidden = blisko === trasa[0]; podpis.disabled = !blisko.b;
      const nr = blisko.b ? SALE.indexOf(blisko === trasa.at(-1) || blisko === trasa.at(-2) ? 'obiekty' : blisko.b.dataset.folder) : 0;
      sale4.forEach((a, i) => (i === nr ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    }
  };
  podpis.onclick = () => teraz.b?.click();

  // Przejście po przyciskach: „Wejdź” prowadzi za drzwi, nazwa sali przenosi na jej początek
  const SALE = ['obrazy', 'kolekcja', 'rzezby', 'obiekty'], sale4 = [...document.querySelectorAll('.sale button')];
  const doY = (t) => sekcja.offsetTop - gora + t * (sekcja.offsetHeight - ekran.offsetHeight);
  let spacer = 0;
  const przerwij = () => { spacer = 0; };
  for (const z of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(z, przerwij, { passive: true });
  const wejdz = () => {
    const a = scrollY, b = doY(trasa[2].t), start = performance.now(), ile = spokoj ? 1 : 3600, moj = (spacer = start);
    const krok = (czas) => { if (spacer !== moj) return; const k = Math.min(1, Math.max(0, (czas - start) / ile)); scrollTo(0, a + (b - a) * (k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2)); if (k < 1) requestAnimationFrame(krok); };
    requestAnimationFrame(krok);
  };
  const skocz = (t) => { ekran.classList.add('skok'); setTimeout(() => { scrollTo(0, doY(t)); postep = t; brudne = true; ekran.classList.remove('skok'); }, spokoj ? 0 : 220); };
  document.querySelectorAll('[data-wejdz]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); document.body.classList.remove('menu'); if (postep < trasa[1].t * 0.4) wejdz(); else skocz(trasa[2].t); }));
  sale4.forEach((a, i) => (a.onclick = () => { const x = i ? trasa.find((q) => q.b?.dataset.folder === SALE[i]) : trasa[2]; if (x) skocz(x.t); }));
  new IntersectionObserver(([o]) => { widac = o.isIntersecting; brudne = true; }).observe(sekcja);
  // Do testów: window.spacer(0..1) ustawia kamerę bez czekania
  window.spacer = (t) => { scrollTo(0, doY(t)); postep = cel(); brudne = true; klatka(); };

  const promien = new THREE.Raycaster(), traf = (e) => {
    const o = el.getBoundingClientRect(); promien.setFromCamera(new THREE.Vector2((e.clientX - o.left) / o.width * 2 - 1, 1 - (e.clientY - o.top) / o.height * 2), kamera);
    return promien.intersectObjects([...cele, ...sale, murBryla, skrzydlo], false)[0]?.object.userData.b;
  };
  el.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; if (!spokoj) { mysz.x = e.offsetX / el.clientWidth * 2 - 1; mysz.y = 1 - e.offsetY / el.clientHeight * 2; } ruchMyszy = e; });
  el.addEventListener('click', (e) => (postep < trasa[1].t * 0.4 ? wejdz() : traf(e)?.click()));
  // Kursor sprawdzany najwyżej raz na klatkę i tylko, gdy kamera stoi
  let ruchMyszy = null;
  r.setAnimationLoop((czas) => { klatka(czas); if (ruchMyszy && !jedzie) { el.style.cursor = postep < trasa[1].t * 0.4 || traf(ruchMyszy) ? 'pointer' : ''; ruchMyszy = null; } });

  // Shadery kompilują się w tle; do tego czasu widać tę samą kompozycję jako obraz
  zamkniete = false; kamera.position.set(0, OKO, 1.8); kamera.lookAt(0, OKO, -12); kamera.updateMatrixWorld(); widocznosc();
  await r.compileAsync(scena, kamera);
  // Próba generalna pod okładką: wszystko trafia na kartę, a zmierzony czas mówi, z jaką ostrością sprzęt udźwignie ruch
  const gl = r.getContext(), px = new Uint8Array(4), proba = () => { const s = performance.now(); r.render(scena, kamera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - s; };
  proba(); proba(); const ms = Math.min(proba(), proba(), proba());
  if (ms > 13) wRuchu = Math.max(0.7, Math.min(pelna, pelna * Math.sqrt(13 / ms)));
  klatka();
  sekcja.classList.add('gotowe'); powitanieOd = performance.now() + 1200;
  ustawBryly();
}

// Bez WebGL zostaje zdjęcie sali z linkiem do obrazów
start().catch((e) => { console.warn('Galeria 3D niedostępna:', e); sekcja.style.height = ''; podpis.hidden = true; });
