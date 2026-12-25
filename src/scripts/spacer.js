// Spacer po galerii: przewijanie strony prowadzi kamerę przez sale z wypalonym światłem.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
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
const OBIEKTY = [[-3.5, 35, 0.85, 0.5], [-3.5, 36.6, 0.85, 0.5], [-3.5, 38.2, 0.85, 1], [2.7, 35.2, 0.18, -0.9], [3.4, 37.4, 1.05, -1.1], [4.44, 39.2, 0.75, -Math.PI / 2]];

const JASNIEJ = { s1: 3.2, s3: 1.9, o3: 1.4, o5: 1.5 };

async function start() {
  const r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  let ostrosc = Math.min(devicePixelRatio, 1.75); r.setPixelRatio(ostrosc);
  const scena = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(45, 1, 0.05, 60);
  const tex = new THREE.TextureLoader(), glb = new GLTFLoader();
  const kolor = (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  let brudne = true, gora = 0;

  const [dane, swiatlo, sciana, faktura] = await Promise.all([fetch(baza + '3d/hall.json').then((o) => o.json()), tex.loadAsync(baza + '3d/hall.webp').then(kolor), tex.loadAsync(baza + '3d/wejscie.webp').then(kolor), tex.loadAsync(baza + '3d/faktura.webp')]);
  faktura.wrapS = faktura.wrapT = THREE.MirroredRepeatWrapping; faktura.anisotropy = 4;

  // Sale i świetliki
  const geo = new THREE.BufferGeometry(), n = dane.p.length / 12;
  geo.setAttribute('position', new THREE.Float32BufferAttribute(dane.p, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(dane.u, 2));
  geo.setIndex(Array.from({ length: n }, (_, i) => [0, 1, 2, 0, 2, 3].map((k) => i * 4 + k)).flat());
  const sale = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: swiatlo, side: THREE.DoubleSide, dithering: true }));
  // Ślady pędzla na ścianach, liczone z położenia w metrach
  sale.material.onBeforeCompile = (s) => {
    s.uniforms.faktura = { value: faktura };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vM; uniform sampler2D faktura;').replace('#include <map_fragment>', '#include <map_fragment>\nif (vM.y < 4.59) diffuseColor.rgb *= texture2D(faktura, vec2(vM.x + vM.z, vM.y) / 2.6).r / .78;');
  };
  scena.add(sale);
  for (const [a, b] of [[-1.6, 9.6], [21.9, 30.6], [33.9, 39.6]]) {
    const niebo = new THREE.Mesh(new THREE.PlaneGeometry(3, b - a), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3.1, 3.25) }));
    niebo.rotation.x = Math.PI / 2; niebo.position.set(0, 5.04, -(a + b) / 2); scena.add(niebo);
  }

  // Odbicia w brązie, stali i szkle pochodzą z samej galerii
  const swiat = new THREE.Scene(), kopia = new THREE.Group();
  kopia.add(...scena.children.map((o) => o.clone())); kopia.position.set(0, -1.4, 26); swiat.add(kopia);
  scena.environment = new THREE.PMREMGenerator(r).fromScene(swiat, 0.01, 0.05, 40).texture;

  // Podłoga: wypalone światło i rozmyte odbicie sal
  const f = dane.podloga, v2 = (i) => ({ value: new THREE.Vector2(f[i], f[i + 1]) });
  const podloga = new Reflector(new THREE.PlaneGeometry(9, 53), { textureWidth: 512, textureHeight: 512, multisample: 0, clipBias: 0.002, shader: {
    name: 'Podloga',
    uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, mapa: { value: null }, a: v2(0), b: v2(2), d: v2(6) },
    vertexShader: `uniform mat4 textureMatrix; varying vec4 vR; varying vec2 vU; varying vec3 vP;
      void main(){ vU=uv; vR=textureMatrix*vec4(position,1.); vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform sampler2D tDiffuse, mapa; uniform vec2 a,b,d; varying vec4 vR; varying vec2 vU; varying vec3 vP;
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){
        vec3 baza=texture2D(mapa,a+(b-a)*vU.x+(d-a)*clamp((vU.y*53.-9.)/44.,.002,.998)).rgb; // przed wejściem brzegowy kolor
        vec2 u=vR.xy/vR.w; float k=6.2831*h(gl_FragCoord.xy); vec3 o=vec3(0.);
        for(int i=0;i<6;i++){ float f=float(i); float q=.0016+.011*sqrt((f+.5)/6.); o+=texture2D(tDiffuse,u+q*vec2(cos(k+f*2.4)*.7,sin(k+f*2.4)*1.6)).rgb; }
        o=min(o/6.,vec3(1.2));
        float kat=1.-abs(normalize(cameraPosition-vP).y); float fr=.10+.50*pow(kat,4.);
        gl_FragColor=vec4(mix(baza,o,fr),1.);
        #include <colorspace_fragment>
      }` } });
  podloga.material.uniforms.mapa.value = swiatlo; // poza szablonem, bo Reflector klonuje uniformy razem z teksturą
  podloga.rotation.x = -Math.PI / 2; podloga.position.set(0, 0, -14.5); scena.add(podloga);

  // Wejście: malowana ściana z wizytówki, zielone pole to drzwi. Wymiary w metrach, ściana na z = 3.
  const PRZOD = 3, LEWA = -1.34, PRAWA = 1.34, gorna = (x) => -1.98 + Math.sqrt(5.41 ** 2 - (x - 2.17) ** 2);
  const pole = (x) => [new THREE.Vector2(x, -0.05), new THREE.Vector2(x, gorna(x))], luk = Array.from({ length: 33 }, (_, i) => LEWA + (PRAWA - LEWA) * i / 32).map((x) => pole(x)[1]);
  const obrys = [pole(LEWA)[0], ...luk, pole(PRAWA)[0]];
  const maluj = (g) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + 9) / 12.2, p.getY(i) / 10.6); return g; };
  const farba = new THREE.MeshBasicMaterial({ map: sciana }), oscieze = new THREE.MeshBasicMaterial({ color: 0xc9480d }), kant = new THREE.MeshBasicMaterial({ color: 0x084a2f });
  const mur = new THREE.Shape([[-9, -0.05], [3.2, -0.05], [3.2, 10.6], [-9, 10.6]].map((p) => new THREE.Vector2(...p))); mur.holes.push(new THREE.Path(obrys));
  const murBryla = new THREE.Mesh(maluj(new THREE.ExtrudeGeometry(mur, { depth: 0.3, bevelEnabled: false })), [farba, oscieze]); murBryla.position.z = PRZOD - 0.3; scena.add(murBryla);
  const zawias = new THREE.Group(), skrzydlo = new THREE.Mesh(maluj(new THREE.ExtrudeGeometry(new THREE.Shape(obrys), { depth: 0.07, bevelEnabled: false })), [farba, kant]);
  zawias.position.set(PRAWA, 0, PRZOD - 0.07); skrzydlo.position.x = -PRAWA; zawias.add(skrzydlo); scena.add(zawias);

  const cele = [], przystanki = [];
  const zaladuj = (m, b, gotowe) => tex.load(b.dataset.src, (t) => { m.map = kolor(t); m.color.setScalar(1); m.needsUpdate = true; gotowe(t.image.width / t.image.height); brudne = true; });

  // Płótno na blejtramie z miękkim cieniem
  const plamka = document.createElement('canvas'); plamka.width = plamka.height = 128;
  const g2 = plamka.getContext('2d');
  // Cień z nakładanych prostokątów, bo filter: blur na canvasie nie działa w Safari
  for (let i = 0; i < 24; i++) { g2.fillStyle = 'rgba(0,0,0,.085)'; g2.beginPath(); g2.roundRect(4 + i, 4 + i, 120 - 2 * i, 120 - 2 * i, 14 - i * 0.4); g2.fill(); }
  const cien = new THREE.CanvasTexture(plamka);
  const powies = (b, x, g, obrot, maxS, maxW, jasnosc = 1) => {
    const gr = new THREE.Group(), front = new THREE.MeshBasicMaterial({ color: 0xdddddd }), bok = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xd9d4ca).multiplyScalar(jasnosc) });
    const plotno = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.05), [bok, bok, bok, bok, front, bok]); plotno.position.z = 0.035;
    const c = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cien, transparent: true, opacity: 0.3, depthWrite: false })); c.position.set(0, -0.06, 0.006);
    gr.add(c, plotno); gr.position.set(x, 1.62, -g); gr.rotation.y = obrot; scena.add(gr); plotno.userData.b = b; cele.push(plotno);
    zaladuj(front, b, (p) => { const w = Math.min(maxW, maxS / p), s = w * p; plotno.scale.set(s, w, 1); c.scale.set(s + 0.46, w + 0.46, 1); });
  };
  z('obrazy').slice(1, 6).forEach((b, i) => { const [s, g] = SALA1[i]; powies(b, s * SCIANA, g, -s * Math.PI / 2, 2.1, 1.75); przystanki.push([s, g, b]); });
  z('kolekcja').slice(0, 3).forEach((b, i) => { const [s, g] = SALA2[i]; powies(b, s * SCIANA, g, -s * Math.PI / 2, 2.05, 1.7, 0.25); przystanki.push([s, g, b]); });
  if (z('obrazy')[0]) powies(z('obrazy')[0], 0, KONIEC, 0, 3.5, 2.6);

  // Bryły na postumentach; praca bez modelu staje tam jako zdjęcie
  const postaw = (b, [x, g, y, obrot]) => {
    const dodaj = (o) => { o.position.set(x, y, -g); o.rotation.y = obrot; scena.add(o); o.traverse((m) => { if (m.isMesh) { m.userData.b = b; cele.push(m); } }); brudne = true; };
    const model = b.dataset.model;
    if (!model) { const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), m); zaladuj(m, b, (p) => o.scale.set(0.9 * p, 0.9, 1)); return dodaj(o); }
    if (model === 'o6') return tex.load(baza + '3d/tkanina.webp', (t) => {
      const plat = new THREE.PlaneGeometry(1.1, 1.65, 60, 1), p = plat.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 + 0.02 * Math.sin(p.getX(i) * 16) * (p.getY(i) < 0 ? 1 : 0.35));
      plat.translate(0, 0.83, 0); plat.computeVertexNormals();
      const gr = new THREE.Group(), drazek = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.24, 12), new THREE.MeshStandardMaterial({ color: 0x5b3a22, roughness: 0.6 }));
      drazek.rotation.z = Math.PI / 2; drazek.position.set(0, 1.66, 0.05);
      gr.add(new THREE.Mesh(plat, new THREE.MeshStandardMaterial({ map: kolor(t), roughness: 1, side: THREE.DoubleSide })), drazek); dodaj(gr);
    });
    glb.load(`${baza}3d/${model}.glb`, ({ scene: o }) => {
      let szkla = 0;
      o.traverse((k) => {
        if (!k.isMesh) return;
        k.material.envMapIntensity = k.material.metalness > 0.5 ? 2.1 : 1.35;
        if (JASNIEJ[model]) k.material.color.setScalar(JASNIEJ[model]);
        // Prawdziwa refrakcja wymaga dodatkowego przebiegu całej sceny, więc szkło jest półprzezroczyste
        if (k.material.transmission) k.material = new THREE.MeshPhysicalMaterial({ ...(szkla++ ? { color: 0x2f5fe0, emissive: 0x0a1c66 } : { color: 0xff6a10, emissive: 0x8a2c00 }), roughness: 0.03, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1 });
      });
      dodaj(o);
    });
  };
  z('rzezby').slice(0, 4).forEach((b, i) => postaw(b, RZEZBY[i]));
  z('obiekty').slice(0, 6).forEach((b, i) => postaw(b, OBIEKTY[i]));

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
    const wys = Math.max(4.6, 4.9 / kamera.aspect), x = 1.95 - wys * kamera.aspect / 2, tg = Math.tan(kamera.fov * Math.PI / 360);
    trasa[0].p.set(x, wys / 2, PRZOD + wys / 2 / tg); trasa[0].c.set(x, wys / 2, -12);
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
  // Gdy ruch się zacina, obniża rozdzielczość, aż sprzęt nadąży
  let ostatnia = 0, wolne = 0;
  const dopasuj = (czas) => {
    const dt = czas - ostatnia; ostatnia = czas; if (!(dt > 0 && dt < 250)) return;
    wolne = Math.max(0, wolne + (dt > 26 ? 1 : -0.5));
    if (wolne > 10 && ostrosc > 0.6) { ostrosc = Math.max(0.6, ostrosc * 0.8); wolne = 0; r.setPixelRatio(ostrosc); mierz(); }
  };
  const klatka = (czas) => {
    const d = cel() - postep, mx = mysz.x - mm.x, my = mysz.y - mm.y;
    if (!widac || (!brudne && Math.abs(d) < 1e-5 && Math.abs(mx) + Math.abs(my) < 1e-3)) return;
    dopasuj(czas); brudne = false; postep += spokoj ? d : d * 0.085; mm.x += mx * 0.06; mm.y += my * 0.06;
    const { u, blisko } = naTrasie(postep); kp.getPoint(u, kamera.position); kc.getPoint(u, c);
    kamera.position.y += mm.y * 0.04; kamera.lookAt(c);
    const wejscie = Math.min(1, postep / trasa[1].t), otwarcie = Math.min(1, Math.max(0, (wejscie - 0.12) / 0.8));
    zawias.rotation.y = -1.85 * otwarcie * otwarcie * (3 - 2 * otwarcie);
    document.body.style.setProperty('--wstep', Math.max(0, 1 - wejscie * 2.6)); podloga.visible = wejscie > 0.01; // na wizytówce podłogi nie widać
    document.body.classList.toggle('wsrodku', wejscie > 0.39);
    kamera.rotateY(-mm.x * 0.035); r.render(scena, kamera);
    if (blisko !== teraz) { teraz = blisko; podpis.textContent = blisko.b ? blisko.b.dataset.podpis : sekcja.dataset.przewin; podpis.hidden = !blisko.b && blisko !== trasa[0]; podpis.disabled = !blisko.b; }
  };
  podpis.onclick = () => teraz.b?.click();
  r.setAnimationLoop(klatka);
  new IntersectionObserver(([o]) => { widac = o.isIntersecting; brudne = true; }).observe(sekcja);
  // Do testów: window.spacer(0..1) ustawia kamerę bez czekania
  window.spacer = (t) => { scrollTo(0, sekcja.offsetTop - gora + t * (sekcja.offsetHeight - ekran.offsetHeight)); postep = cel(); brudne = true; klatka(); };

  const promien = new THREE.Raycaster(), traf = (e) => {
    const o = el.getBoundingClientRect(); promien.setFromCamera(new THREE.Vector2((e.clientX - o.left) / o.width * 2 - 1, 1 - (e.clientY - o.top) / o.height * 2), kamera);
    return promien.intersectObjects([...cele, sale, murBryla, skrzydlo], false)[0]?.object.userData.b;
  };
  el.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; if (!spokoj) { mysz.x = e.offsetX / el.clientWidth * 2 - 1; mysz.y = 1 - e.offsetY / el.clientHeight * 2; } el.style.cursor = traf(e) ? 'pointer' : ''; });
  el.addEventListener('click', (e) => traf(e)?.click());
  sekcja.classList.add('gotowe');
}

// Bez WebGL zostaje zdjęcie sali z linkiem do obrazów
start().catch((e) => { console.warn('Galeria 3D niedostępna:', e); sekcja.style.height = ''; podpis.hidden = true; });
