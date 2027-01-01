/* Sceneo: Haus zum Steuern (WebGL2, ohne Bibliothek). Modell und Lichtkarten kommen aus render/modell.py.
   Pro Zone gibt es sechs Lichtkarten (Sonne, Himmel, vier Lampen). Der Shader mischt sie, darum kostet Schalten und Dimmen nichts.
   Gezeichnet wird nur, wenn sich etwas ändert. */
const O = 'bilder/haus3d/', ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HANDY = matchMedia('(max-width:899px)');   // wie in start.css: Darunter sind die Energie-Schilder kurz (ohne Namen), und der Zoom-Knopf steht nicht rechts im Bild
const klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), misch = (a, b, t) => a + (b - a) * t, RAD = Math.PI / 180;

/* ---------- Räume und Zustand ---------- */
const RAEUME = [
  { id: 'wohnen', n: 'Wohnzimmer', kurz: 'Wohnen', etage: 'eg', mitte: [2.7, 3.2, .7], pille: [2.6, 3.4, 1.7], weit: 6.6, az: -98, el: 34, ist: 21.4, ziel: 21.5, lampen: [['Decke', 1, 0, 'decke'], ['Stehlampe', 2, 1, 'steh']], fenster: [['Terrassentür', 0], ['Seitenfenster', 3]], storen: [0, 3] },
  { id: 'kueche', n: 'Küche', kurz: 'Küche', etage: 'eg', mitte: [8.5, 3.1, .7], pille: [9.3, 3.7, 1.8], weit: 7.6, az: -72, el: 34, ist: 21.0, ziel: 21, lampen: [['Esstisch', 3, 1, 'pendel'], ['Küchenzeile', 4, 1, 'led']], fenster: [['Fenster', 2]], storen: [2, 4, 5], tuer: true },
  { id: 'schlafen', n: 'Schlafzimmer', kurz: 'Schlafen', etage: 'og', mitte: [2.7, 3.4, 3.4], pille: [2.65, 3.6, 4.4], weit: 6.2, az: -98, el: 40, ist: 18.6, ziel: 18.5, lampen: [['Decke', 5, 0, 'decke'], ['Nachttische', 6, 1, 'steh']], fenster: [['Fenster links', 6], ['Fenster rechts', 7]], storen: [6, 7, 9] },
  { id: 'buero', n: 'Büro', kurz: 'Büro', etage: 'og', mitte: [9.3, 1.9, 3.4], pille: [9.4, 1.9, 4.6], weit: 5.9, az: -82, el: 36, ist: 20.7, ziel: 21, lampen: [['Decke', 7, 1, 'decke'], ['Stehlampe', 8, 1, 'steh']], fenster: [['Fenster', 8]], storen: [8, 10, 11] }];
/* Zwei Orte neben den Räumen: die beleuchtete Treppe und die Energie-Ansicht (beide ohne Klima, Fenster und Storen) */
const TREPPE = { id: 'treppe', n: 'Treppe', etage: 'eg', mitte: [5.75, 2.7, 1.15], weit: 4.4, hoch: 3.5, az: -56, el: 20, warm: 15, fluegel: [] };
const FLUR = { id: 'flur', stor: 0, fluegel: [] };   // Flur und Bad: nur zum Anschauen, ihr Licht hängt am Treppenlicht
const ENERGIE = { id: 'energie', n: 'Energie', etage: 'haus', mitte: [6.4, 1.9, 3.1], weit: 17.2, hoch: 10.6, az: -47, el: 19, fluegel: [] };
const LAMPEN = [...RAEUME.flatMap(r => r.lampen.map(l => ({ nr: l[1], raum: r, n: l[0], art: l[3], an: !!l[2], hell: 80 }))), { nr: 9, n: 'Aussenlicht', art: 'aussen', an: true, hell: 80 }, { nr: 10, raum: TREPPE, n: 'Treppenlicht', art: 'led', an: true, hell: 60 }];
for (const r of RAEUME) { r.warm = 20; r.stor = 0; }
/* Lautsprecher: einer je Raum. ort = Oberkante des Geräts (render/haus.py, lautsprecher), punkt = wo sein Knopf im Bild steht: auf breiter Bühne über dem Gerät,
   auf schmaler (Handy) weiter weg, weil dort die runden Knöpfe sonst aufeinander liegen.
   Die Musik kommt von Spotify, Apple Music oder vom Internetradio. Ob und was spielt, ist wie alles hier ein Beispiel. */
const QUELLEN = ['Spotify', 'Apple Music', 'Radio'];
const LAUT = RAEUME.map((r, i) => ({ raum: r, ort: [[.5, 2.05, 1.13], [7.3, 5.48, 1.17], [.5, 4.5, 3.85], [10.02, 3.12, 3.8]][i], punkt: [[[.5, 2.05, 1.55], [.5, 1.75, .6]], [[7.3, 5.48, 1.6], [6.55, 5.3, 1.1]], [[.5, 4.5, 4.28], [.5, 3.8, 3.75]], [[10.02, 3.12, 4.23], [10.3, 3, 4]]][i], an: false, quelle: 0, laut: 35 }));
// Tageszeit: Sonnenstand, Helligkeit und Aussentemperatur für jede Stunde
const hoehe = h => Math.sin(Math.PI * (h - 6.9) / 11.4), solar = h => 6.2 * Math.max(0, hoehe(h)) ** 1.3, tagHell = h => { const x = klemm((hoehe(h) + .08) / .42); return x * x * (3 - 2 * x); }, rot = h => Math.exp(-(((hoehe(h) - .1) / .2) ** 2)), draussen = h => 6 + 8.5 * Math.max(0, Math.sin(Math.PI * (h - 8) / 15));
const uhr = h => { const m = Math.round(h * 60) % 1440; return `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const Z = { raum: null, sicht: 'haus', std: 19.7, tag: tagHell(19.7), tagIst: 0, tuer: false, zu: true, tv: 0, fenster: {} };
const LICHTART = l => [.55, .47, .5, .5, .5, .5, .5, .5, .7, .55][l.nr - 1];   // Grundstärken, damit Decke und Stehlampe zusammenpassen
/* Ein Tag mit Automationen: Zeit, Auslöser, was passiert. L = Lampen (Nummer: Helligkeit), S = Storen je Raum, T = Zieltemperatur je Raum,
   M = Musik je Raum ([Quelle, Lautstärke] oder 0 für aus), F = offene Fenster als [Raum, Flügel]. Fenster öffnet nur ein Mensch von Hand, das Haus erfährt es vom Kontaktsensor. */
const TAG = [
  [0, 'Nacht', 'Alles ist aus und verriegelt', { alleAus: 1, tv: 0, F: [], S: [100, 100, 100, 100], T: [19, 19, 18, 18], zu: true }],
  [6.5, 'Wecker', 'Storen im Schlafzimmer auf, sanftes Licht, Radio leise', { L: { 6: 35 }, S: [100, 100, 40, 100], T: [21, 21, 19, 19], M: { 2: [2, 20] } }],
  [7, 'Jemand kommt herunter', 'Treppe leuchtet auf, Licht und Radio an, Storen auf', { L: { 6: 0, 3: 80, 4: 70 }, S: [0, 0, 0, 0], treppe: -1, M: { 2: 0, 1: [2, 35] } }],
  [7.5, 'Jemand lüftet das Schlafzimmer', 'Fenster offen, die Heizung pausiert', { F: [[2, 0]] }],
  [8, 'Fenster wieder zu', 'Die Heizung im Schlafzimmer läuft weiter', { F: [] }],
  [8.5, 'Alle sind weg', 'Licht und Musik aus, Tür verriegelt, Heizung tiefer', { alleAus: 1, T: [19, 19, 18, 18], zu: true }],
  [11.3, 'Solarstrom im Überschuss', 'Der Wassererwärmer lädt mit eigenem Strom', {}],
  [12.5, 'Sonne scheint stark', 'Storen im Wohnzimmer halb zu', { S: [50, 0, 0, 0] }],
  [16.8, 'Jemand kommt nach Hause', 'Tür entriegelt, Heizung wärmer, Musik im Wohnzimmer', { zu: false, tuerAuf: 1, S: [0, 0, 0, 0], T: [21.5, 21, 18.5, 20], M: { 0: [0, 30] } }],
  [17.7, 'Sonne geht unter', 'Warmes Licht geht an, auch draussen', { L: { 2: 70, 3: 80, 4: 60, 8: 60, 9: 80, 10: 60 } }],
  [20.2, 'Film startet', 'Fernseher fährt hoch, Licht gedimmt, Storen zu', { L: { 2: 25, 3: 0, 4: 15, 8: 0, 9: 40, 10: 0 }, S: [100, 0, 0, 0], zu: true, tv: 1, M: { 0: 0 } }],
  [22.5, 'Gute Nacht', 'Fernseher versinkt, die Treppe leuchtet den Weg', { alleAus: 1, tv: 0, treppe: 1, L: { 6: 25 }, S: [100, 100, 100, 100], T: [19, 19, 18, 18] }]];
/* ---------- Energie: ein Beispielhaus, gerechnet aus Tageszeit und Wetter. Keine Messwerte eines echten Hauses. ---------- */
const linie = (P, h) => { for (let i = 1; i < P.length; i++) if (h <= P[i][0]) return misch(P[i - 1][1], P[i][1], (h - P[i - 1][0]) / (P[i][0] - P[i - 1][0])); return P.at(-1)[1]; }, glocke = (h, m, b) => Math.exp(-(((h - m) / b) ** 2));
const WP_STROM = [[0, .35], [5, .35], [5.6, 1], [8.2, .9], [8.8, .4], [11.2, .4], [11.6, 1.2], [15.2, 1.2], [15.6, 0], [16.7, 0], [17, .8], [21.8, .7], [22.6, .35], [24, .35]], WASSER = [[0, 49], [6.5, 47], [7.6, 43], [11.3, 42], [13.7, 60], [18, 58], [21, 53], [24, 49]];
// plus: was das Publikum gerade einschaltet (Lampen, Fernseher, wärmere Räume); z: kleine Schwankung, damit die Werte leben
function strom(h, plus = 0, waerme = 0, z = 0) {
  const sol = solar(h) * (1 + z * .03), wp0 = linie(WP_STROM, h), wp = wp0 + waerme > .05 ? (wp0 + waerme) * (1 - z * .02) : 0, rest = (.28 + .5 * glocke(h, 7.1, .7) + .9 * glocke(h, 12.1, .5) + 1.3 * glocke(h, 18.6, .9) + .25 * glocke(h, 21, 1.2)) * (1 + z * .04) + plus;
  const ww = h > 11.3 && h < 13.7 ? klemm(sol - wp - rest - .2, 0, 3) * klemm((h - 11.3) * 6) * klemm((13.7 - h) * 6) : 0, haus = wp + ww + rest, aussen = draussen(h), vor = 36 - .45 * (aussen - 6), az = .56 * (vor + 273) / (vor - aussen + 14);
  return { sol, wp, ww, rest, haus, netz: haus - sol, aussen, vor, az, warm: wp * az, wasser: linie(WASSER, h), eigen: Math.min(sol, haus) };
}
const TAGSUMME = [{ sol: 0, haus: 0, eigen: 0, wp: 0, warm: 0 }]; for (let i = 0; i < 240; i++) { const e = strom(i / 10 + .05), v = TAGSUMME[i]; TAGSUMME.push(Object.fromEntries(Object.keys(v).map(k => [k, v[k] + e[k] / 10]))); }
const kW = (v, n = 1) => Math.abs(v).toFixed(n) + ' kW', FARBE = { solar: '#ffc640', netz: '#7d9bff', wp: '#ff7d5c', ww: '#3fdcff' }, rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
/* Lichtlinien im 3D-Haus: geschwungene Bögen (Bézier) zum Kern in der Hausmitte und von dort zur Wärmepumpe */
const KERN = [5.9, -.1, 2.72], BOGEN = { solar: [[5.8, 1.4, 6.78], [6.3, -1.7, 6.6], [5.9, -2.1, 4.2], KERN], netz: [[-2.0, -1.7, .05], [-1.9, -2.9, 2.5], [2.6, -2.2, 2.72], KERN], wp: [KERN, [9.2, -2.0, 2.72], [13.0, -.6, 3.6], [12.3, 3.1, 1.06]] };
const bezier = (P, t) => [0, 1, 2].map(i => { const u = 1 - t; return u * u * u * P[0][i] + 3 * u * u * t * P[1][i] + 3 * u * t * t * P[2][i] + t * t * t * P[3][i]; });
const kelvin = w => { const t = w / 100; return [1, misch(.60, .90, t), misch(.28, .80, t)]; };   // warm bis neutral

/* ---------- Rechnen ---------- */
const mal = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3]; return o; };
const persp = (f, s, n, w) => { const t = 1 / Math.tan(f / 2); return new Float32Array([t / s, 0, 0, 0, 0, t, 0, 0, 0, 0, (w + n) / (n - w), -1, 0, 0, 2 * w * n / (n - w), 0]); };
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(...a); return a.map(x => x / l); }, skalar = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], minus = (a, b) => a.map((x, i) => x - b[i]);
const blick = (e, z) => { const f = norm(minus(e, z)), s = norm(kreuz([0, 0, 1], f)), u = kreuz(f, s); return new Float32Array([s[0], u[0], f[0], 0, s[1], u[1], f[1], 0, s[2], u[2], f[2], 0, -skalar(s, e), -skalar(u, e), -skalar(f, e), 1]); };
const EINS = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const schieb = (x, y, z) => { const m = EINS.slice(); m[12] = x; m[13] = y; m[14] = z; return m; };
const dreh = (achse, w) => { const m = EINS.slice(), c = Math.cos(w), s = Math.sin(w), [i, j] = achse === 'x' ? [1, 2] : achse === 'y' ? [2, 0] : [0, 1]; m[i * 4 + i] = c; m[i * 4 + j] = s; m[j * 4 + i] = -s; m[j * 4 + j] = c; return m; };

/* ---------- Shader ---------- */
const TON = `
uniform float uHell;
vec3 ton(vec3 c){ // AgX, Näherung von Benjamin Wrensch
 c*=uHell;c=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104)*c;
 c=clamp((log2(max(c,1e-8))+12.47393)/16.5,0.,1.);vec3 a=c*c,b=a*a;
 c=15.5*b*a-40.14*b*c+31.96*b-6.868*a*c+.4298*a+.1191*c-.00232;
 float l=dot(c,vec3(.2126,.7152,.0722));c=pow(max(c,0.),vec3(1.22));l=dot(c,vec3(.2126,.7152,.0722));c=l+(c-l)*1.22;
 return clamp(mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*c,0.,1.);}
float korn(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
const VS = `#version 300 es
layout(location=0) in vec4 aP;layout(location=1) in vec4 aN;layout(location=2) in vec2 aU;layout(location=3) in vec2 aH;layout(location=4) in vec4 aF;layout(location=5) in vec4 aI;
uniform mat4 uVP,uM;out vec3 vP,vN;out vec2 vU,vH;out vec3 vF;flat out ivec4 vI;
void main(){vec4 p=uM*vec4(aP.xyz/2000.,1.);vP=p.xyz;vN=mat3(uM)*aN.xyz;vU=aU;vH=aH/2400.;vF=aF.rgb*aF.rgb;vI=ivec4(aI+.5);gl_Position=uVP*p;}`;
const FS = `#version 300 es
precision highp float;in vec3 vP,vN;in vec2 vU,vH;in vec3 vF;flat in ivec4 vI;out vec4 o;
uniform sampler2D uK0,uK1,uK2,uK3,uK4,uK5,uPark,uEiche;uniform float uS[6];uniform vec3 uL[6],uA,uE[11],uAuge,uHimmel;uniform vec2 uTag[6];uniform float uDeck,uHolo,uZeit,uSolar,uT[14];uniform vec3 uTF,uTv,uFl;${TON}
float k(sampler2D t,float s){float v=texture(t,vU).r;return v*v*s;}
void main(){
 if(uDeck<.999&&korn(gl_FragCoord.xy)>=uDeck)discard;
 vec2 g=uTag[vI.x];vec3 l=uL[0]*k(uK0,uS[0])*g.x+uL[1]*k(uK1,uS[1])*g.y+uL[2]*k(uK2,uS[2])+uL[3]*k(uK3,uS[3])+uL[4]*k(uK4,uS[4])+(vI.x==0?uA:vI.x==5?uFl:uL[5])*k(uK5,uS[5]);
 vec3 f=vF;if(vI.z>0){vec3 h=vI.z==1?texture(uPark,vH).rgb:texture(uEiche,vI.z==3?vH*.8:vH).rgb;f=h*h*(vI.z==3?vec3(1.1,.95,.8):vec3(1.));}
 vec3 n=normalize(vN),v=normalize(uAuge-vP);
 // Treppe: unter jeder Stufe ein Lichtband, direkt gerechnet, damit jede Stufe einzeln schaltet
 if((vI.x==2||vI.x==5)&&vP.x<(vI.x==2?7.9:7.12)&&vP.y<5.75)for(int i=0;i<14;i++){if(uT[i]<.004)continue;float h=float(i);vec3 d=vec3(clamp(vP.x,5.33,6.09)-vP.x,1.3+.24*h-vP.y,.2*h+.146-vP.z);float r=length(d)+.01;
  l+=uTF*uT[i]*max(dot(n,d/r),0.)*(.12+.88*max(d.z/r,0.))*(d.z>.24?.12:1.)*.12/(r*(r+.09));}
 // Fernseher: weiches Licht des Bildschirms im Wohnzimmer
 if(vI.x==1&&uTv.b>.002){vec3 d=vec3(.6,3.4,1.33)-vP;float q=dot(d,d),r=sqrt(q);l+=uTv*max(dot(n,d/r),0.)*max(-d.x/r,0.)/(q+.5);}
 float gl=float(vI.w)/255.,fr=pow(1.-max(dot(n,v),0.),4.);vec3 r=reflect(-v,n);
 vec3 c=f*l+uHimmel*gl*(.05+fr)*smoothstep(-.1,.6,r.z)*(vI.x==0?1.:.25)+l*gl*fr*.35;
 if(vI.y>0)c+=uE[vI.y];
 c=ton(c);
 if(uHolo>.002){ // Energie-Ansicht: das Haus als Hologramm, unabhängig von der Tageszeit
  float a=dot(f,vec3(.3,.6,.1)),y=(.12+a)*(.55*texture(uK1,vU).r+.75*texture(uK0,vU).r),z=vP.z*5.,w=max(fwidth(z),.001);
  vec3 h=vec3(.010,.022,.045)+y*vec3(.10,.27,.46);h+=vec3(.10,.42,.60)*(1.-smoothstep(.4,1.5,abs(fract(z)-.5)/w))*.16*(1.-abs(n.z))*smoothstep(.45,.1,w);
  h+=vec3(.15,.60,.85)*(exp(-pow((vP.z-mod(uZeit*1.5,13.)+2.)*3.2,2.))*.20+fr*.10);if(gl>.85)h+=vec3(1.,.66,.16)*uTag[0].x*uSolar*.34;if(vI.y>0)h+=c*.45;
  c=mix(c,h+c*.06,uHolo);}
 o=vec4(c+(korn(gl_FragCoord.xy)-.5)/255.,1.);}`;
/* Bewegliche Teile: Fensterflügel, Glas, Storen */
const VS2 = `#version 300 es
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;uniform mat4 uVP,uM;uniform vec4 uLam;uniform vec3 uGr;out vec3 vP,vN,vQ;
void main(){vQ=aP;vec3 q=aP*uGr;if(uLam.x>0.){float i=float(gl_InstanceID),z=-min(i*uLam.y,uLam.z+i*.004);float c=cos(uLam.w),s=sin(uLam.w);q=vec3(q.x,q.y*c-q.z*s,q.y*s+q.z*c+z);}
 vec4 p=uM*vec4(q,1.);vP=p.xyz;vN=mat3(uM)*aN;gl_Position=uVP*p;}`;
const FS2 = `#version 300 es
precision highp float;in vec3 vP,vN,vQ;out vec4 o;uniform float uBild,uZeit,uHolo;uniform vec3 uEm,uFarbe,uSonne,uAmb,uInnen,uAuge,uHimmel,uNach;uniform float uGlas,uDeck;${TON}
// Fernsehbild: Bergsee am Abend, langsam ziehend
vec3 bildschirm(vec2 q){float t=uZeit*.02,b1=.50+.10*sin(q.x*5.+t*3.+1.)+.045*sin(q.x*13.+t*3.),b2=.36+.05*sin(q.x*7.-t*5.)+.03*sin(q.x*17.-t*5.);vec2 s=q-vec2(.66,.60);s.x*=1.78;
 vec3 c=mix(vec3(1.,.62,.30),vec3(.16,.22,.50),smoothstep(.45,1.,q.y));c+=vec3(1.,.72,.4)*(smoothstep(.062,.054,length(s))+.35*exp(-length(s)*6.));
 if(q.y<b1)c=mix(vec3(.40,.28,.42),vec3(.25,.2,.36),q.y);if(q.y<b2)c=vec3(.11,.11,.20);
 if(q.y<.27){float w=sin(q.y*190.+uZeit*1.1+sin(q.x*26.)*.8);c=mix(vec3(.10,.13,.25),vec3(.95,.55,.32),clamp(exp(-abs(s.x)*3.6)*(.55+.45*w),0.,1.));}return c;}
void main(){if(uDeck<.999&&korn(gl_FragCoord.xy)>=uDeck)discard;if(uBild>0.){o=vec4(bildschirm(vQ.yz+.5)*uBild,1.);return;}vec3 n=normalize(vN),v=normalize(uAuge-vP);float in_=smoothstep(-.4,.4,dot(n,-uNach));
 if(uGlas>.5){float fr=.05+.95*pow(1.-abs(dot(n,v)),5.);o=vec4(ton(uHimmel*1.3)*fr,fr*.9);return;}
 vec3 l=uSonne*max(dot(n,normalize(vec3(-.52,-.64,.57))),0.)*(1.-in_)+uAmb*(.6+.4*n.z)*(1.-.5*in_)+uInnen*in_;vec3 c=ton(uFarbe*l+uEm);if(uHolo>.002)c=mix(c,vec3(.02,.06,.10)+(dot(uFarbe,vec3(.4))+.03)*(.6+.4*n.z)*vec3(.16,.50,.78)+uEm*.08,uHolo*.94);o=vec4(c,1.);}`;
/* Stromfluss: feine Lichtlinie mit weichem Schein, darauf wandern Lichtpunkte mit Schweif. Liegt über dem Haus, damit man den Weg immer sieht.
   Als Tiefe schreibt der Shader den Abstand zur Linie: In engen Bögen überlappt sich das Band selbst, dort zählt nur der nächste Teil (siehe zeichne). */
const VS3 = `#version 300 es
layout(location=0) in vec3 aV;layout(location=1) in vec3 aP;layout(location=2) in vec3 aN;layout(location=3) in vec3 aE;uniform mat4 uVP;uniform vec3 uPx;out float vD,vS,vT;
void main(){vec4 v=uVP*vec4(aV,1.),p=uVP*vec4(aP,1.),n=uVP*vec4(aN,1.);vec2 d=normalize((n.xy/n.w-v.xy/v.w)*uPx.xy+vec2(1e-5,0.));vS=aE.x*uPx.z;vD=aE.y;vT=aE.z;gl_Position=vec4(p.xy+vec2(-d.y,d.x)*vS/uPx.xy*p.w,p.zw);}`;
const FS3 = `#version 300 es
precision highp float;in float vD,vS,vT;out vec4 o;uniform vec3 uFarbe;uniform vec4 uLauf;
void main(){float s=vS/uLauf.w,an=abs(uLauf.y),f=fract((vD-uLauf.x)/2.1);gl_FragDepth=min(abs(s)/18.,1.);if(uLauf.y<0.)f=1.-f;float schweif=an*exp(-(1.-f)*6.5)*smoothstep(1.,.985,f),rand=smoothstep(0.,.04,vT)*smoothstep(1.,.96,vT);
 float kern=exp(-s*s/1.1),schein=exp(-abs(s)/3.6),q=(kern*(.34+.26*an)+schein*.10*(.4+an)+schweif*(exp(-s*s/3.4)+schein*.55))*rand;vec3 c=mix(uFarbe,vec3(1.),clamp(schweif*kern*.85,0.,1.));
 o=vec4(c*q,clamp(q*uLauf.z,0.,1.));}`;
/* Knoten: Lichtkern mit feinen Ringen, die sich drehen und ausbreiten. Mit uArt.w < 0 die Schallringe eines Lautsprechers */
const VS4 = `#version 300 es
uniform mat4 uVP;uniform vec3 uPx,uOrt;out vec2 vQ;
void main(){vec2 q=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4?1.:-1.,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5?1.:-1.);vec4 p=uVP*vec4(uOrt,1.);vQ=q;gl_Position=vec4(p.xy+q*uPx.z/uPx.xy*p.w,p.zw);}`;
const FS4 = `#version 300 es
precision highp float;in vec2 vQ;out vec4 o;uniform vec3 uFarbe;uniform vec4 uArt;
float ring(float r,float m,float b){return smoothstep(b,0.,abs(r-m));}
void main(){float r=length(vQ),w=atan(vQ.y,vQ.x),b=1.4/uArt.y,t=uArt.x,p=fract(t*.32);
 if(uArt.w<0.){float q=exp(-r*r*30.)*.5;for(int i=0;i<3;i++){float f=fract(t*.5+float(i)/3.);q+=ring(r,.1+f*.82,b*1.7)*(1.-f)*(1.-f);}q*=smoothstep(1.,.92,r)*uArt.z;o=vec4(uFarbe*q,clamp(q*.5,0.,1.));return;} // Lautsprecher: Ringe laufen nach aussen und verklingen
 float q=exp(-r*r*60.)*1.2+exp(-r*5.)*.35+ring(r,.34,b)*.8+ring(r,.34+p*.6,b*1.5)*(1.-p)*.5*uArt.z;
 q+=uArt.w*(ring(r,.56,b*1.3)*smoothstep(.1,.16,fract(w/2.0944+t*.10))*.75+ring(r,.72,b)*smoothstep(.55,.6,fract(w/3.1416-t*.07))*.6+ring(r,.86,b*2.2)*step(.55,fract(w*7.64))*.30);q*=smoothstep(1.,.9,r);
 o=vec4(mix(uFarbe,vec3(1.),exp(-r*r*90.))*q,clamp(q*.55,0.,1.));}`;
/* Bodenschatten hinter dem Modell */
function programm(gl, v, f) {
  const p = gl.createProgram(); for (const [t, q] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(t); gl.shaderSource(s, q); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); } return { p, u };
}
function textur(gl, bild, grau) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  if (grau) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, bild); else { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, bild); gl.generateMipmap(gl.TEXTURE_2D); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameteri(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, grau ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR); const w = grau ? gl.CLAMP_TO_EDGE : gl.MIRRORED_REPEAT; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); return t;
}
const holeBild = n => new Promise((ok, nein) => { const i = new Image(); i.onload = () => i.decode().then(() => ok(i), () => ok(i)); i.onerror = nein; i.src = O + n + '.webp'; });

/* ---------- Bedienfeld ---------- */
const SYM = {
  tv: '<rect x="3" y="4" width="18" height="11.500" rx="1.800"/><path d="M12 15.500v5M8 20.500h8"/>', treppe: '<path d="M3 20h4.500v-4.500H12V11h4.500V6.500H21"/>', blitz: '<path d="M13 3L5.500 13.500H12L11 21l7.500-10.500H12z"/>', wp: '<circle cx="12" cy="12" r="9"/><path d="M12 12c0-3 1-5 3.200-5.500M12 12c2.600 1.500 3.800 3.400 3.200 5.500M12 12c-2.600 1.500-4.900 1.400-6.400-.2"/>', tropfen: '<path d="M12 3.500c3.500 4.200 5.500 7 5.500 10a5.500 5.500 0 0 1-11 0c0-3 2-5.800 5.500-10z"/>', netz: '<path d="M8 21l4-18 4 18M5 8h14M6.500 12.500h11M9 16.500h6"/>',
  licht: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>', klima: '<path d="M14 14.8V5a2 2 0 0 0-4 0v9.800a4 4 0 1 0 4 0z"/><path d="M12 9v8"/>', fenster: '<rect x="4" y="3.500" width="16" height="17" rx="1.500"/><path d="M12 3.500v17M4 12h16"/>',
  musik: '<path d="M9 17.500V5.500l10-2v12"/><circle cx="6.500" cy="17.500" r="2.500"/><circle cx="16.500" cy="15.500" r="2.500"/>',
  storen: '<path d="M4 4h16M5 8h14M5 12h14M5 16h14M12 16v4"/>', tuer: '<path d="M6 21V4.500A1.500 1.500 0 0 1 7.500 3h9A1.500 1.500 0 0 1 18 4.500V21M3.500 21h17M14.500 12v1"/>', spiel: '<path d="M8 5.500v13l10.500-6.500z" fill="currentColor"/>', pause: '<path d="M8.500 5.500v13M15.500 5.500v13" stroke-width="3"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', haus: '<path d="M4 11l8-7 8 7M6 9.500V20h12V9.500"/>', sonne: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600l1.500 1.500M16.900 16.900l1.500 1.500M5.600 18.400l1.500-1.500M16.900 7.100l1.500-1.500"/>', mond: '<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>',
  zu: '<rect x="5" y="10.500" width="14" height="10" rx="2.200"/><path d="M8 10.500V7.800a4 4 0 0 1 8 0v2.700"/>', auf: '<rect x="5" y="10.500" width="14" height="10" rx="2.200"/><path d="M8 10.500V7.800a4 4 0 0 1 7.700-1.500"/>' };
const sym = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${SYM[n]}</svg>`, grad = t => t.toFixed(1).replace('.', ',').replace(',', '.') + '°';
const SZENEN = [['Abend', { 1: 0, 2: 80, 3: 70, 4: 60, 5: 0, 6: 60, 7: 0, 8: 60, 9: 80, 10: 60 }, 0], ['Hell', { 1: 90, 2: 90, 3: 90, 4: 90, 5: 90, 6: 90, 7: 90, 8: 90, 9: 90, 10: 90 }, 0], ['Film', { 1: 0, 2: 25, 3: 0, 4: 15, 5: 0, 6: 0, 7: 0, 8: 0, 9: 40 }, 100, [0]], ['Nacht', { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 25, 7: 0, 8: 0, 9: 0 }, 100], ['Aus', { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 }, 0]];

export async function start(host) {
  const c = document.createElement('canvas'), gl = c.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!gl) return;
  const [kopf, blob, park, eiche] = await Promise.all([fetch(O + 'haus.json').then(r => r.json()), fetch(O + 'haus.bin.gz').then(async r => { const b = await r.arrayBuffer(), u = new Uint8Array(b); return u[0] === 31 && u[1] === 139 ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b; }), holeBild('parkett'), holeBild('eiche')]);
  const zonen = ['aussen', 'eg', 'og'], karten = {}; await Promise.all(zonen.map(async z => { karten[z] = await Promise.all([0, 1, 2, 3, 4, 5].map(k => holeBild(`${z}-${k}`))); }));

  const P1 = programm(gl, VS, FS), P2 = programm(gl, VS2, FS2), P3 = programm(gl, VS3, FS3), P4 = programm(gl, VS4, FS4), leer = gl.createVertexArray(), netz = {};
  // Karten einzeln auf die Grafikkarte laden, damit das Scrollen nicht stockt
  const luft = () => new Promise(r => setTimeout(r, 12));
  for (const z of zonen) {
    const tex = []; for (const b of karten[z]) { tex.push(textur(gl, b, true)); await luft(); }
    const m = kopf.zonen[z], vao = gl.createVertexArray(); gl.bindVertexArray(vao); const S = 28;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(blob, m.v[0], m.v[1] * S), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(blob, m.i[0], m.i[1] * 4), gl.STATIC_DRAW);
    [[4, gl.SHORT, false, 0], [4, gl.BYTE, true, 8], [2, gl.UNSIGNED_SHORT, true, 12], [2, gl.SHORT, false, 16], [4, gl.UNSIGNED_BYTE, true, 20], [4, gl.UNSIGNED_BYTE, false, 24]].forEach(([n, t, no, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, no, S, o); });
    netz[z] = { vao, teile: m.teile, tex, s: kopf.skala[z] };
  }
  const tPark = textur(gl, park), tEiche = textur(gl, eiche);
  // Einheitswürfel für bewegliche Teile
  const W = []; for (const [a, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) { const n = [0, 0, 0]; n[a] = s; const b = (a + 1) % 3, d = (a + 2) % 3, e = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].map(([x, y]) => { const p = [0, 0, 0]; p[a] = s / 2; p[b] = x * s / 2; p[d] = y / 2; return p; }); for (const p of e) W.push(...p, ...n); }
  const wuerfel = gl.createVertexArray(); gl.bindVertexArray(wuerfel); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(W), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); gl.bindVertexArray(null);

  // Lichtlinien für den Stromfluss: je Punkt zwei Ecken, der Shader zieht sie in Bildschirmbreite auseinander
  const leitung = {}; for (const k in BOGEN) { const N = 72, P = Array.from({ length: N + 1 }, (_, i) => bezier(BOGEN[k], i / N)), D = []; let l = 0; P.forEach((p, i) => { if (i) l += Math.hypot(...minus(p, P[i - 1])); for (const s of [-1, 1]) D.push(...P[Math.max(0, i - 1)], ...p, ...P[Math.min(N, i + 1)], s, l, i / N); });
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(D), gl.STATIC_DRAW); [0, 1, 2, 3].forEach(i => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 48, i * 12); }); leitung[k] = { vao, n: D.length / 12 }; }
  gl.bindVertexArray(null);

  /* Fenster: jedes hat einen Flügel zum Kippen und einen Storen */
  const F = kopf.fenster.map((f, i) => { const og = f.z0 > 2.6, wand = (og ? 'og_' : 'eg_') + (f.achse === 'x' ? 'vorn' : f.aussen < 0 ? 'links' : 'rechts'), m = (f.u + f.v) / 2, raum = og && (f.achse === 'x' ? m > 5.2 && m < 7.1 : f.aussen > 0 && m > 3.4) ? FLUR : RAEUME[(og ? 2 : 0) + (f.achse === 'x' ? m > 5.18 ? 1 : 0 : f.aussen < 0 ? 0 : 1)]; return { ...f, i, og, wand, raum, tuer: f.achse === 'x' && f.u > 5.5 && f.u < 5.6 && !og, kipp: 0, kippSoll: 0, stor: 0 }; });
  // Reihenfolge der Fenster in RAEUME: nach Lage zugeordnet, nicht nach Nummer
  for (const r of RAEUME) { const eigene = F.filter(f => f.raum === r && !f.tuer); r.F = eigene; r.fluegel = r.fenster.map(([n], k) => ({ n, f: eigene[k], auf: false })); }

  /* ---------- Aufbau der Oberfläche ---------- */
  host.innerHTML = `<div class="h3-buehne"><div class="h3-kopf"><div class="h3-lage glas"><span data-temp></span><span data-solar></span><span data-tuerlage></span></div><div class="h3-etagen glas" role="group" aria-label="Ansicht">${[['haus', 'Haus'], ['og', 'Oben'], ['eg', 'Unten']].map(([k, n]) => `<button type="button" data-sicht="${k}">${n}</button>`).join('')}<button type="button" data-ort="energie">${sym('blitz')}Energie</button>${''}</div></div>
   <div class="h3-pillen"></div>
   <div class="h3-zoom glas"><button type="button" data-zoom=".72" aria-label="Näher">${sym('plus')}</button><button type="button" data-zoom="1.390" aria-label="Weiter weg">${sym('minus')}</button></div>
   <p class="h3-meldung glas" aria-live="polite"><b></b><span></span></p>
   <div class="h3-tag glas"><button type="button" data-spiel aria-label="Ganzen Tag abspielen">${sym('spiel')}</button><div>${TAG.slice(1).map(e => `<i style="--p:${e[0] / 23.9}"></i>`).join('')}<output class="h3-zeit" data-uhr></output><input type="range" min="0" max="23.9" step=".1" value="19.7" data-std aria-label="Tageszeit"></div></div></div>
   <div class="h3-feld"></div>`;
  const $ = (s, w = host) => w.querySelector(s), $$ = (s, w = host) => [...w.querySelectorAll(s)], buehne = $('.h3-buehne'), pillen = $('.h3-pillen'), feld = $('.h3-feld'), kopfEl = $('.h3-kopf');
  buehne.prepend(c); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Steuerbares 3D-Modell eines Hauses. Ziehen dreht, zwei Finger zoomen.'); host.classList.add('bereit');
  const PILLEN = [...RAEUME.map(r => ({ r, ort: r.pille, html: `<i></i>${r.kurz} <span></span><u>${sym('musik')}</u><em>${sym('fenster')}offen</em>` })), { tuer: true, ort: [6.07, -.05, 1.5], html: `${sym('zu')}${sym('auf')}Haustür <span></span>` },
    ...LAMPEN.filter(l => l.raum).map(l => ({ l, ort: { 1: [2.7, 3.0, 2.3], 2: [4.72, 4.9, 1.68], 3: [8.85, 2.97, 1.7], 4: [8.2, 5.4, 1.4], 5: [2.6, 2.4, 5.1], 6: [1.2, 5.38, 3.55], 7: [9.2, 1.8, 5.1], 8: [11.0, .62, 4.45], 10: [6.5, 2.1, 1.9] }[l.nr], html: sym('licht'), aria: l.n })),
    { fern: true, ort: [.75, 3.4, .5], html: sym('tv'), aria: 'Fernseher hoch- oder hinunterfahren' },
    ...LAUT.map(q => ({ s: q, ort: q.punkt[0], html: sym('musik'), aria: 'Musik ' + q.raum.n })),
    ...[['solar', 'Solar', 'sonne', [5.8, 1.4, 6.78], -34], ['haus', 'Haus', 'haus', KERN, 62], ['wp', 'Wärmepumpe', 'wp', [12.3, 3.1, 1.06], -34], ['netz', 'Netz', 'netz', [-2.0, -1.7, .05], -34]].map(([e, n, i, ort, dy]) => ({ e, ort, dy, html: `${sym(i)}<b>${n}</b> <span></span>` })),
    ...RAEUME.flatMap(r => r.fluegel.map(w => ({ w, r, ort: w.f.achse === 'x' ? [(w.f.u + w.f.v) / 2, .1, w.f.z1 - .35] : [w.f.mitte, (w.f.u + w.f.v) / 2, w.f.z1 - .3], html: `${sym('fenster')}offen`, aria: `${r.n}: ${w.n} offen` })))];
  for (const p of PILLEN) { const b = p.b = document.createElement('button'); b.type = 'button'; b.className = p.s ? 'punkt ton' : p.l || p.fern ? 'punkt' : p.e ? 'pille strom s-' + p.e : p.w ? 'pille melder' : p.tuer ? 'pille schloss' : 'pille'; b.innerHTML = p.html; if (p.aria) b.setAttribute('aria-label', p.aria); pillen.append(b);
    b.addEventListener('click', () => { if (p.w) fensterInfo(p.w); else if (p.fern) lift(!Z.tv); else if (p.e) { if (Z.raum !== ENERGIE) waehle(ENERGIE); reiter = { solar: 'solar', wp: 'wp' }[p.e] || 'fluss'; zeichneFeld(); } else if (p.r) waehle(p.r); else if (p.tuer) tuerTipp(); else if (p.s) { p.s.an = !p.s.an; reiter = 'musik'; zeichneFeld(); } else { p.l.an = !p.l.an; zeichneFeld(); } wach(); }); }

  let reiter = 'licht';
  // Bedienen lässt sich an der Haustür nur das Schloss. Ob sie offen steht, meldet der Türkontakt
  const riegel = () => { Z.zu = !Z.zu; if (Z.zu) Z.tuer = false; }, tuerText = () => Z.tuer ? 'offen' : Z.zu ? 'verriegelt' : 'entriegelt';
  const tuerTipp = () => { if (Z.raum !== RAEUME[1]) waehle(RAEUME[1]); else riegel(); reiter = 'tuer'; zeichneFeld(); wach(); };   // in der Übersicht: zur Tür gehen; dort: Schloss umstellen
  // Fenster und Terrassentür haben nur einen Kontaktsensor: Das Dashboard zeigt, ob sie offen sind, öffnen kann es sie nicht
  const fensterInfo = w => { reiter = 'fenster'; zeichneFeld(); melde(`${w.n}: ${w.auf ? 'offen' : 'geschlossen'}`, 'Der Kontaktsensor meldet nur offen oder zu.'); wach(); };
  const lift = hoch => { Z.tv = +hoch; reiter = 'tv'; kamera(Z.raum); zeichneFeld(); wach(); }, tvText = () => tvIst > .995 ? 'oben' : tvIst < .005 ? 'im Möbel versenkt' : Z.tv ? 'fährt hoch' : 'fährt hinunter';
  const stand = auf => `<b class="h3-stand${auf ? ' auf' : ''}">${auf ? 'offen' : 'geschlossen'}</b>`;
  const klimaText = r => r.fluegel.some(w => w.auf) ? ['Fenster offen, Heizung pausiert', 'pause'] : r.ist < r.ziel - .15 ? ['Heizt auf ' + grad(r.ziel), 'heizt'] : r.ist > r.ziel + .3 ? ['Kühlt langsam ab', ''] : ['Zieltemperatur erreicht', ''];
  const schalter = (an, name, attr) => `<button type="button" class="h3-schalter" role="switch" aria-checked="${an}" aria-label="${name}" ${attr}></button>`;
  // Schema des Stromflusses: Beschriftung als Text, Linien und Kern zeichnet maleFluss auf die Fläche dahinter
  const fluss = klein => `<span class="h3-fluss${klein ? ' klein' : ''}"><canvas aria-hidden="true"></canvas>${[['solar', 'Solar', 'l o'], ['netz', '<i data-e="richtung"></i>', 'l u'], ['wp', 'Wärmepumpe', 'r o'], ['ww', 'Warmwasser', 'r u'], ['haus', 'Haus', 'm']].map(([k, n, w]) => `<span class="k ${w} k-${k}"><span>${n}</span><b><em data-e="${k}"></em><small>kW</small></b></span>`).join('')}</span>`;
  function zeichneFeld() {
    const r = Z.raum;
    if (!r) {
      const kachel = (attr, an, icon, n, text) => `<button type="button" class="h3-kachel" ${attr} aria-pressed="${an}">${sym(icon)}<b>${n}</b><small>${text}</small></button>`, alle = RAEUME.every(q => q.stor > 50), an = LAMPEN.filter(l => l.an).length, offen = RAEUME.reduce((n, q) => n + q.fluegel.filter(w => w.auf).length, 0), ton_ = LAUT.filter(q => q.an);
      feld.innerHTML = `<div class="h3-titel h3-ueber"><h3>Ganzes Haus</h3><p>${offen ? `${an} ${an === 1 ? 'Licht' : 'Lichter'} an<b>${offen} Fenster offen</b>` : `${an} von ${LAMPEN.length} Lichtern an`}</p></div>
       <button type="button" class="h3-streif" data-ort="energie" aria-label="Energie öffnen">${fluss(true)}</button>
       <div class="h3-raeume">${RAEUME.map((q, i) => `<button type="button" data-raum="${i}"${q.fluegel.some(w => w.auf) ? ' class="kalt"' : ''}><b>${q.kurz}</b><span>${grad(q.ist)}</span></button>`).join('')}<button type="button" data-ort="treppe"><b>Treppe</b><span>${LAMPEN[9].an ? 'an' : 'aus'}</span></button></div>
       <div class="h3-szenen">${SZENEN.map(([n], i) => `<button type="button" data-szene="${i}">${n}</button>`).join('')}</div>
       <div class="h3-kacheln">${kachel('data-an="9"', LAMPEN[8].an, 'licht', 'Aussenlicht', LAMPEN[8].an ? 'an' : 'aus')}${kachel('data-allestoren', alle, 'storen', 'Storen', alle ? 'zu' : 'offen')}${kachel('data-musikalle', ton_.length > 0, 'musik', 'Musik', !ton_.length ? 'aus' : ton_.length === LAUT.length ? 'überall' : ton_.length === 1 ? ton_[0].raum.kurz : ton_.length + ' Räume')}${kachel('data-riegel', Z.zu, Z.zu ? 'zu' : 'auf', 'Haustür', tuerText())}</div>
       <div class="h3-plan"><h4>Automationen an diesem Tag</h4><ol>${TAG.slice(1).map((e, i) => `<li><button type="button" data-plan="${i + 1}"${schrittNr === i + 1 ? ' aria-current="true"' : ''}><time>${uhr(e[0])}</time>${e[1]}</button></li>`).join('')}</ol></div>`;
    } else if (r === TREPPE) {
      const l = LAMPEN[9]; feld.dataset.reiter = 'treppe';
      feld.innerHTML = `<div class="h3-titel"><h3>Treppe</h3><button type="button" data-zurueck>${sym('haus')}Ganzes Haus</button></div>
       <div class="h3-teil" data-t="treppe"><div class="h3-reihe h3-zeile"><span>Stufen</span><input type="range" min="5" max="100" value="${l.hell}" data-hell="10" aria-label="Helligkeit Treppenlicht" style="--v:${l.an ? l.hell : 0}%">${schalter(l.an, 'Treppenlicht', 'data-an="10"')}</div><div class="h3-reihe h3-zeile"><span>Lichtfarbe</span><input class="warm" type="range" min="0" max="100" value="${r.warm}" data-warm aria-label="Lichtfarbe, warm bis neutral"></div>
       <div class="h3-szenen"><button type="button" data-gang="1">Hochgehen</button><button type="button" data-gang="-1">Hinuntergehen</button></div><p class="h3-klein">Bewegungsmelder unten und oben: Die Stufen leuchten nacheinander auf und gehen von selbst wieder aus.</p></div>`;
    } else if (r === ENERGIE) {
      if (!['fluss', 'wp', 'solar'].includes(reiter)) reiter = 'fluss'; feld.dataset.reiter = reiter;
      const wert = (k, n) => `<div><dt>${n}</dt><dd data-e="${k}"></dd></div>`, X = h => (h / 24 * 320).toFixed(1), Y = v => (76 - v * 11).toFixed(1), kurve = k => Array.from({ length: 97 }, (_, i) => `${X(i / 4)} ${Y(strom(i / 4)[k])}`).join('L');
      feld.innerHTML = `<div class="h3-titel"><h3>Energie <small>Beispielwerte</small></h3><button type="button" data-zurueck>${sym('haus')}Ganzes Haus</button></div>
       <div class="h3-reiter" role="group" aria-label="Was ansehen?">${[['fluss', 'Stromfluss', 'blitz'], ['wp', 'Wärmepumpe', 'wp'], ['solar', 'Solar', 'sonne']].map(([k, n, i]) => `<button type="button" data-reiter="${k}" aria-pressed="${k === reiter}">${sym(i)}${n}</button>`).join('')}</div>
       <div class="h3-teil" data-t="fluss">${fluss(false)}<p class="h3-klein h3-satz" data-e="satz"></p></div>
       <div class="h3-teil" data-t="wp"><h4>Wärmepumpe</h4><dl class="h3-werte">${wert('wpStrom', 'Strom')}${wert('wpWarm', 'Wärme')}${wert('wpAz', 'Arbeitszahl')}${wert('wpVor', 'Vorlauf')}${wert('wpAussen', 'Draussen')}${wert('wpTag', 'Wärme heute')}</dl></div>
       <div class="h3-teil" data-t="solar"><h4>Solaranlage</h4><svg class="h3-kurve" viewBox="0 0 320 78" preserveAspectRatio="none" role="img" aria-label="Tagesverlauf: Solarstrom und Verbrauch"><defs><linearGradient id="h3sonne" x2="0" y2="1"><stop stop-color="#ffc640" stop-opacity=".5"/><stop offset="1" stop-color="#ffc640" stop-opacity="0"/></linearGradient></defs><path class="s" d="M0 76L${kurve('sol')}L320 76z"/><path class="v" d="M${kurve('haus')}"/><path class="j" data-jetzt d="M0 0V78"/></svg><p class="h3-legende"><span>Solar</span><span>Verbrauch</span></p><dl class="h3-werte">${wert('solJetzt', 'Jetzt')}${wert('solTag', 'Heute')}${wert('solSelbst', 'Selbst genutzt')}</dl></div>`;
    } else {
      const R = [['licht', 'Licht'], ['klima', 'Klima'], ['fenster', 'Fenster'], ['storen', 'Storen'], ['musik', 'Musik'], ...(r.tuer ? [['tuer', 'Tür']] : []), ...(r.id === 'wohnen' ? [['tv', 'TV']] : [])]; if (!R.some(x => x[0] === reiter)) reiter = 'licht';
      const [kt, kk] = klimaText(r), L = LAMPEN.filter(l => l.raum === r), m = LAUT[RAEUME.indexOf(r)];
      feld.innerHTML = `<div class="h3-titel"><h3>${r.n}</h3><button type="button" data-zurueck>${sym('haus')}Ganzes Haus</button></div>
       <div class="h3-reiter" role="group" aria-label="Was steuern?">${R.map(([k, n]) => `<button type="button" data-reiter="${k}" aria-pressed="${k === reiter}">${sym(k)}${n}</button>`).join('')}</div>
       <div class="h3-teil" data-t="licht">${L.map(l => `<div class="h3-reihe h3-zeile"><span>${l.n}</span><input type="range" min="5" max="100" value="${l.hell}" data-hell="${l.nr}" aria-label="Helligkeit ${l.n}" style="--v:${l.an ? l.hell : 0}%">${schalter(l.an, l.n, `data-an="${l.nr}"`)}</div>`).join('')}<div class="h3-reihe h3-zeile"><span>Lichtfarbe</span><input class="warm" type="range" min="0" max="100" value="${r.warm}" data-warm aria-label="Lichtfarbe, warm bis neutral"></div></div>
       <div class="h3-teil h3-klima ${kk}" data-t="klima"><button type="button" data-grad="-.5" aria-label="Kühler">${sym('minus')}</button><p><b data-ziel>${grad(r.ziel)}</b><span data-kt>${kt}</span><small data-ist>Jetzt ${grad(r.ist)}</small></p><button type="button" data-grad=".5" aria-label="Wärmer">${sym('plus')}</button></div>
       <div class="h3-teil" data-t="fenster">${r.fluegel.map(w => `<div class="h3-reihe"><span>${w.n}</span>${stand(w.auf)}</div>`).join('')}<p class="h3-klein">Kontaktsensoren melden, ob etwas offen steht. Dann pausiert die Heizung im Raum.</p></div>
       <div class="h3-teil" data-t="storen"><div class="h3-reihe h3-zeile"><span>Storen <small data-st>${r.stor ? r.stor + ' % zu' : 'offen'}</small></span><input type="range" min="0" max="100" value="${r.stor}" data-stor aria-label="Storen schliessen" style="--v:${r.stor}%"></div><div class="h3-szenen"><button type="button" data-storen="0">Auf</button><button type="button" data-storen="50">Halb</button><button type="button" data-storen="100">Zu</button></div></div>
       <div class="h3-teil" data-t="musik"><div class="h3-reihe h3-zeile"><span>Lautstärke</span><input type="range" min="0" max="100" value="${m.laut}" data-laut aria-label="Lautstärke" style="--v:${m.an ? m.laut : 0}%">${schalter(m.an, 'Musik', 'data-musik')}</div><div class="h3-szenen" role="group" aria-label="Quelle">${QUELLEN.map((q, i) => `<button type="button" data-quelle="${i}" aria-pressed="${m.quelle === i}">${q}</button>`).join('')}</div><p class="h3-klein">Jeder Raum einzeln oder alle zusammen. Steuerbar am Handy und am Dashboard.</p></div>
       ${r.tuer ? `<div class="h3-teil" data-t="tuer"><div class="h3-reihe"><span>Schloss <small>${Z.zu ? 'verriegelt' : 'entriegelt'}</small></span>${schalter(Z.zu, 'Haustür verriegeln', 'data-riegel')}</div><div class="h3-reihe"><span>Türkontakt</span>${stand(Z.tuer)}</div></div>` : ''}
       ${r.id === 'wohnen' ? `<div class="h3-teil" data-t="tv"><div class="h3-reihe"><span>TV-Lift <small data-tvlage>${tvText()}</small></span></div><div class="h3-szenen"><button type="button" data-tv="1" aria-pressed="${!!Z.tv}">Hochfahren</button><button type="button" data-tv="0" aria-pressed="${!Z.tv}">Versenken</button></div><p class="h3-klein">Der Fernseher verschwindet im Möbel. Die Szene «Film» fährt ihn mit hoch.</p></div>` : ''}`;
      feld.dataset.reiter = reiter;
    }
    feld.classList.toggle('imraum', !!r); anzeige();
  }
  /* Energie: aktuelle Werte rechnen und eintragen */
  let EN = strom(Z.std), eigen = 0;
  function rechneStrom() { const t = performance.now() / 1000, z = ruhig ? 0 : .6 * Math.sin(t * .9) + .4 * Math.sin(t * 2.3 + 1), heizt = linie(WP_STROM, Z.std) > .05 ? RAEUME.reduce((a, r) => a + (r.fluegel.some(w => w.auf) ? 0 : klemm(r.ziel - r.ist, 0, 3)), 0) * .12 : 0; EN = strom(Z.std, LAMPEN.reduce((a, l) => a + (l.an ? l.hell * .00012 : 0), 0) + Z.tv * .11, heizt, z); }
  const zeigE = (k, t) => { for (const e of $$(`[data-e="${k}"]`, feld)) if (e.textContent !== t) e.textContent = t; };
  function energieText() {
    rechneStrom(); const e = EN, i = klemm(Math.floor(Z.std * 10), 0, 239), a = TAGSUMME[i], b = TAGSUMME[i + 1], f = Z.std * 10 - i, S = k => misch(a[k], b[k], f), anteil = Math.round(e.eigen / e.haus * 100), ein = e.netz < -.05, bez = e.netz > .05;
    eigen = e.eigen / e.haus; if (Z.raum && Z.raum !== ENERGIE) return;
    const T = { solar: kW(e.sol), netz: kW(e.netz), haus: kW(e.haus), wp: kW(e.wp), ww: kW(e.ww) }; for (const k in T) zeigE(k, T[k].slice(0, -3)); for (const p of PILLEN) if (p.e) { $('span', p.b).textContent = T[p.e]; if (p.e === 'netz') $('b', p.b).textContent = ein ? 'Einspeisung' : bez ? 'Netzbezug' : 'Netz'; }
    zeigE('richtung', ein ? 'Einspeisung' : bez ? 'Netzbezug' : 'Netz'); zeigE('satz', e.sol < .05 ? 'Ohne Sonne kommt der Strom aus dem Netz.' : e.ww > .3 ? 'Der Wassererwärmer lädt mit eigenem Strom.' : `${anteil} % des Stroms kommen vom eigenen Dach.`);
    zeigE('wpStrom', e.wp ? kW(e.wp) : 'Pause'); zeigE('wpWarm', kW(e.warm)); zeigE('wpAz', e.wp ? e.az.toFixed(1) : '–'); zeigE('wpVor', e.wp ? Math.round(e.vor) + '°' : '–'); zeigE('wpAussen', grad(e.aussen)); zeigE('wpTag', S('warm').toFixed(0) + ' kWh');
    zeigE('solJetzt', kW(e.sol)); zeigE('solTag', S('sol').toFixed(1) + ' kWh'); zeigE('solSelbst', S('sol') > .05 ? Math.round(S('eigen') / S('sol') * 100) + ' %' : '–');
    $('[data-jetzt]', feld)?.setAttribute('transform', `translate(${Z.std / 24 * 320} 0)`);
  }
  const LEISTUNG = () => ({ solar: EN.sol, netz: EN.netz, haus: EN.haus, wp: EN.wp, ww: EN.ww });
  let massNeu = true, massArt = '', massBr = 0;   // Breite der Beschriftungen: nur neu messen, wenn sich Ansicht, Türtext oder Bühne ändern
  function anzeige() {
    host.dataset.ansicht = Z.raum ? 'raum' : Z.sicht; { const m = host.dataset.ansicht + tuerText() + RAEUME.map(q => +q.fluegel.some(w => w.auf)).join('') + LAUT.map(q => +q.an).join(''); if (m !== massArt) { massArt = m; massNeu = true; } }
    $('[data-uhr]').textContent = uhr(Z.std); $('[data-temp]').textContent = 'Draussen ' + grad(draussen(Z.std)); energieText(); const kw = EN.sol, so = $('[data-solar]'); so.hidden = kw < .05; so.textContent = 'Solar ' + kw.toFixed(1) + ' kW'; const tl = $('[data-tuerlage]'); tl.textContent = 'Tür ' + tuerText(); tl.dataset.w = Z.tuer;
    for (const b of $$('[data-sicht]')) b.setAttribute('aria-pressed', b.dataset.sicht === Z.sicht && Z.raum !== ENERGIE); $('.h3-etagen [data-ort]').setAttribute('aria-pressed', Z.raum === ENERGIE); const zr = $('[data-std]'); if (document.activeElement !== zr) zr.value = Z.std; zr.parentElement.style.setProperty('--v', Z.std / 23.9); zr.setAttribute('aria-valuetext', uhr(Z.std) + ' Uhr');
    for (const p of PILLEN) {
      if (p.l) p.b.classList.toggle('an', p.l.an); else if (p.w || p.e) continue; else if (p.fern) p.b.classList.toggle('an', !!Z.tv); else if (p.s) p.b.classList.toggle('an', p.s.an);
      else if (p.tuer) { p.b.classList.toggle('offen', Z.tuer); p.b.classList.toggle('zu', Z.zu && !Z.tuer); $('span', p.b).textContent = tuerText(); } else { $('span', p.b).textContent = grad(p.r.ist); p.b.classList.toggle('an', LAMPEN.some(l => l.raum === p.r && l.an)); p.b.classList.toggle('kalt', p.r.fluegel.some(w => w.auf)); p.b.classList.toggle('ton', LAUT[RAEUME.indexOf(p.r)].an); }
    }
  }
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, r = Z.raum, fok = feld.contains(b) && document.activeElement === b;   // fok: der Knopf hatte den Fokus. Safari gibt ihn beim Tippen nicht, dort bliebe sonst ein Fokusrahmen stehen
    if (d.sicht) { Z.raum = null; sicht(d.sicht); } else if (d.zoom) { K.zd = klemm(K.zd * d.zoom, 3.2, 46); frei = true; }
    else if ('spiel' in d) return spiele(!spielt); else if (d.plan) { halt_(); stunde(TAG[d.plan][0] + .05); } else if (d.raum) { waehle(RAEUME[d.raum]); if (fok) $('[data-reiter][aria-pressed=true]', feld)?.focus({ preventScroll: true }); return wach(); } else if (d.ort) { waehle(d.ort === 'treppe' ? TREPPE : ENERGIE); if (fok) $('[data-zurueck]', feld)?.focus({ preventScroll: true }); return wach(); } else if ('zurueck' in d) { const von = RAEUME.indexOf(r); Z.raum = null; sicht('haus'); zeichneFeld(); if (fok) $(von < 0 ? `[data-ort="${r.id}"]` : `[data-raum="${von}"]`, feld)?.focus({ preventScroll: true }); return wach(); }
    else if (d.reiter) { const war = reiter; reiter = d.reiter; if (r.id === 'wohnen' && (war === 'tv') !== (reiter === 'tv')) kamera(r); } else if (d.tv) lift(+d.tv); else if (d.gang) gehe(+d.gang); else if (d.szene) { const [, L, st, nur] = SZENEN[d.szene]; for (const l of LAMPEN) { l.an = L[l.nr] > 0; if (l.an) l.hell = L[l.nr]; } RAEUME.forEach((q, i) => { q.stor = !nur || nur.includes(i) ? st : 0; }); Z.tv = +(d.szene === '2'); if (d.szene === '2') LAUT[0].an = false; else if (d.szene > 2) for (const q of LAUT) q.an = false; if (d.szene === '3') { Z.tuer = false; Z.zu = true; } halt_(); melde('Szene «' + SZENEN[d.szene][0] + '»', ['Warmes Licht im ganzen Haus', 'Alle Lichter sind an', 'Fernseher fährt hoch, Licht gedimmt, Storen zu', 'Storen zu, Tür verriegelt, Nachttischlicht', 'Licht und Musik sind aus'][d.szene]); }
    else if (d.an) { const l = LAMPEN[d.an - 1]; l.an = !l.an; } else if (d.grad) r.ziel = klemm(r.ziel + +d.grad, 15, 25); else if (d.storen) r.stor = +d.storen;
    else if ('allestoren' in d) { const zu = RAEUME.every(q => q.stor > 50); for (const q of RAEUME) q.stor = zu ? 0 : 100; } else if ('riegel' in d) riegel();
    else if ('musik' in d) { const q = LAUT[RAEUME.indexOf(r)]; q.an = !q.an; } else if (d.quelle) { const q = LAUT[RAEUME.indexOf(r)]; q.quelle = +d.quelle; q.an = true; }
    else if ('musikalle' in d) { const an = LAUT.some(q => q.an), von = LAUT.find(q => q.an) || LAUT[0]; for (const q of LAUT) { q.an = !an; if (!an) q.quelle = von.quelle; } melde(an ? 'Musik aus' : 'Musik überall', an ? 'Alle Lautsprecher sind still' : `Alle Lautsprecher spielen zusammen: ${QUELLEN[von.quelle]}`); } else return;
    const merk = ['szene', 'an', 'reiter', 'tv', 'gang', 'grad', 'storen', 'allestoren', 'riegel', 'musik', 'quelle', 'musikalle', 'sicht', 'plan'].find(k => k in d), alt = merk && fok ? `[data-${merk}${d[merk] ? `="${d[merk]}"` : ''}]` : null;
    zeichneFeld(); if (alt) $(alt, feld)?.focus({ preventScroll: true }); wach();
  });
  host.addEventListener('input', e => {
    const d = e.target.dataset, v = +e.target.value, r = Z.raum; if ('std' in d) { halt_(); stunde(v); return; } e.target.style.setProperty('--v', v + '%');
    if (d.hell) { const l = LAMPEN[d.hell - 1]; l.hell = v; if (!l.an) { l.an = true; $(`[data-an="${l.nr}"]`, feld).setAttribute('aria-checked', true); } } else if ('warm' in d) r.warm = v; else if ('laut' in d) { const q = LAUT[RAEUME.indexOf(r)]; q.laut = v; if (!q.an && v) { q.an = true; $('[data-musik]', feld).setAttribute('aria-checked', true); } } else if ('stor' in d) { r.stor = v; $('[data-st]', feld).textContent = v ? v + ' % zu' : 'offen'; }
    anzeige(); wach();
  });

  /* ---------- Tageslauf ---------- */
  let spielt = false, schrittNr = -1, meldeUhr = 0;
  const meldung = $('.h3-meldung'), melde = (kopf, text) => { $('b', meldung).textContent = kopf; $('span', meldung).textContent = text; meldung.classList.add('da'); clearTimeout(meldeUhr); meldeUhr = setTimeout(() => meldung.classList.remove('da'), 4600); };
  function wende(a) {
    if (a.alleAus) { for (const l of LAMPEN) l.an = false; for (const q of LAUT) q.an = false; }
    for (const i in a.M || {}) { const q = LAUT[i], m = a.M[i]; q.an = !!m; if (m) [q.quelle, q.laut] = m; }
    if (a.F) RAEUME.forEach((q, i) => q.fluegel.forEach((w, k) => { w.auf = a.F.some(([x, y]) => x === i && y === k); w.f.kippSoll = +w.auf; }));
    for (const n in a.L || {}) { const l = LAMPEN[n - 1]; l.an = a.L[n] > 0; if (l.an) l.hell = a.L[n]; } a.S?.forEach((v, i) => { RAEUME[i].stor = v; }); a.T?.forEach((v, i) => { RAEUME[i].ziel = v; }); if ('tv' in a) Z.tv = a.tv; if ('zu' in a) { Z.zu = a.zu; Z.tuer = false; }
  }
  const schrittBei = h => { let n = 0; TAG.forEach((e, i) => { if (e[0] <= h) n = i; }); return n; };
  let tuerUhr = 0;
  function stunde(h, still) {   // Uhr stellen; wird eine Automation überschritten, läuft sie ab
    Z.std = h; Z.tag = tagHell(h); const n = schrittBei(h);
    if (n !== schrittNr) {
      schrittNr = n; for (let i = 0; i <= n; i++) wende(TAG[i][3]); clearTimeout(tuerUhr);
      if (!still) { melde(`${uhr(TAG[n][0])}  ${TAG[n][1]}`, TAG[n][2]); if (TAG[n][3].treppe) gehe(TAG[n][3].treppe); if (TAG[n][3].tuerAuf) { Z.tuer = true; tuerUhr = setTimeout(() => { Z.tuer = false; zeichneFeld(); wach(); }, 2600); } }
      zeichneFeld();
    } else anzeige(); wach();
  }
  const halt_ = () => { if (spielt) spiele(false); };
  function spiele(an) {
    spielt = an; const b = $('[data-spiel]'); b.innerHTML = sym(an ? 'pause' : 'spiel'); b.setAttribute('aria-label', an ? 'Anhalten' : 'Ganzen Tag abspielen'); if (!an) return; if (Z.std > 18.9 || Z.std < 5.8) stunde(5.8);   // der Tag beginnt am Morgen
    let vor = 0; const lauf = t => { if (!spielt || !sichtbar) return spielt && spiele(false); const dt = vor ? Math.min(60, t - vor) / 1000 : 0; vor = t; const nah = TAG.some(e => Z.std >= e[0] && Z.std < e[0] + .35), h = Z.std + dt * (nah ? .17 : 2); if (h >= 23.3) return spiele(false); stunde(h); requestAnimationFrame(lauf); }; requestAnimationFrame(lauf);
  }

  /* ---------- Kamera ---------- */
  const FOV = 30 * RAD, K = { z: [5.8, 2.4, 2.4], d: 30, az: -62, el: 18 }; K.zz = [...K.z]; K.zd = K.d; K.zaz = K.az; K.zel = K.el; let frei = false;
  const passt = (b, h) => { const ch = Math.max(1, c.clientHeight), t = Math.tan(FOV / 2); return Math.max(b / 2 / (t * c.clientWidth / ch), h / 2 / (t * Math.max(.4, (ch - (ch < 300 ? 84 : 108)) / ch))); };
  function ziel(z, b, h, az, el) { K.zz = z; K.zd = passt(b, h); K.zaz = az + Math.round((K.az - az) / 360) * 360; K.zel = el; frei = false; }
  function sicht(s) { Z.sicht = s; Z.raum = null; const w = c.clientWidth > 700 ? 0 : 1; if (s === 'haus') ziel([5.9, 1.9, w ? 3.25 : 2.7], w ? 14.2 : 17.4, w ? 8.7 : 10.4, -62, 17); else if (s === 'og') ziel([5.8, 2.9, 3.3], w ? 14 : 15.2, w ? 7.6 : 8.6, -68, 46); else ziel([5.8, 2.4, .5], w ? 14.2 : 15.6, w ? 7.8 : 8.8, -68, 48); }
  function kamera(r) { if (r.id === 'wohnen' && reiter === 'tv') ziel([1.55, 3.2, .85], 4.9, 4.2, -47, 22); else if (r === ENERGIE && c.clientWidth <= 700 && HANDY.matches) ziel([5.5, 1.15, 3.2], 16.4, 9.2, r.az, r.el); else ziel(r.mitte, r.weit, r.hoch || 4.4, r.az, r.el); }   // Energie am Handy: so breit, dass der Knoten fürs Netz links und die Wärmepumpe rechts samt Ring im Bild sind
  function waehle(r) { Z.raum = r; Z.sicht = r.etage; if (r === ENERGIE) reiter = 'fluss'; kamera(r); zeichneFeld(); }
  const finger = new Map(); let spreiz = 0, tippe = null, aktiv = false;
  // Auch Gesten, die auf einer Beschriftung beginnen, zählen
  let gezogen = false; buehne.addEventListener('click', e => { if (gezogen) { e.stopPropagation(); e.preventDefault(); gezogen = false; } }, true);
  buehne.addEventListener('pointerdown', e => { if (e.target.closest('.h3-kopf,.h3-zoom,.h3-tag')) return; if (!finger.size) gezogen = false; finger.set(e.pointerId, [e.clientX, e.clientY]); if (e.target === c) c.setPointerCapture(e.pointerId); tippe = finger.size === 1 ? [e.clientX, e.clientY, e.timeStamp] : null; spreiz = 0; aktiv = true; wach(); });
  buehne.addEventListener('pointermove', e => {
    const a = finger.get(e.pointerId); if (!a) return; const b = [e.clientX, e.clientY], dx = b[0] - a[0], dy = b[1] - a[1]; finger.set(e.pointerId, b);
    if (tippe && Math.hypot(b[0] - tippe[0], b[1] - tippe[1]) > 8) tippe = null; if (!tippe) gezogen = true;
    if (finger.size === 1) { if (tippe) return; K.zaz -= dx * .32; if (e.pointerType === 'mouse') K.zel = klemm(K.zel + dy * .22, 6, 80); }
    else { const [p, q] = [...finger.values()], s = Math.hypot(p[0] - q[0], p[1] - q[1]); if (spreiz) K.zd = klemm(K.zd * spreiz / s, 3.2, 46); spreiz = s; K.zaz -= dx * .14; K.zel = klemm(K.zel + dy * .12, 6, 80); }
    wach();
  });
  const hoch = e => { if (tippe && e.type === 'pointerup' && e.timeStamp - tippe[2] < 500 && e.target === c) tippen(e); finger.delete(e.pointerId); spreiz = 0; tippe = null; };
  buehne.addEventListener('pointerup', hoch); buehne.addEventListener('pointercancel', hoch); buehne.addEventListener('pointerleave', e => { if (e.target === buehne && e.pointerType === 'mouse') { finger.clear(); aktiv = false; } });
  c.addEventListener('wheel', e => { if (!aktiv && !e.ctrlKey) return; e.preventDefault(); K.zd = klemm(K.zd * Math.exp(e.deltaY * (e.ctrlKey ? .01 : .0016)), 3.2, 46); wach(); }, { passive: false });
  for (const g of ['gesturestart', 'gesturechange']) buehne.addEventListener(g, e => e.preventDefault());
  buehne.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  // Tippen: Strahl gegen die Raumboxen
  function tippen(e) {
    const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = 1 - (e.clientY - r.top) / r.height * 2, a = r.width / r.height, t = Math.tan(FOV / 2), f = norm(minus(K.z, auge)), s = norm(kreuz(f, [0, 0, 1])), u = kreuz(s, f), d = f.map((q, i) => q + s[i] * x * t * a + u[i] * y * t); let best = null, bd = 1e9;
    if (Z.raum === ENERGIE) return;
    if (Z.raum) { const D = norm(d), nahe = (p, m) => { const v = minus(p, auge), k = skalar(v, D); return Math.hypot(...v.map((q, i) => q - D[i] * k)) < m; };   // Lampen und Türschloss selbst antippen, Fenster zeigen ihren Zustand
      const p = PILLEN.find(p => p.l?.raum === Z.raum && nahe(p.ort, .42)) || PILLEN.find(p => p.s?.raum === Z.raum && nahe(p.s.ort, .3)); if (p) { p.b.click(); return; }
      if (Z.raum.id === 'wohnen') { const k = (.72 - auge[0]) / d[0], y_ = auge[1] + d[1] * k, z_ = auge[2] + d[2] * k; if (k > 0 && y_ > 2.7 && y_ < 4.1 && z_ > .06 && z_ < (Z.tv ? 1.75 : .9)) return lift(!Z.tv); }
      if (Z.raum.tuer) { const k = (.13 - auge[1]) / d[1], x_ = auge[0] + d[0] * k, z_ = auge[2] + d[2] * k; if (k > 0 && x_ > 5.55 && x_ < 6.6 && z_ > 0 && z_ < 2.25) return tuerTipp(); }
      const w = PILLEN.find(p => p.w && p.r === Z.raum && nahe(p.ort, .55)); if (w) return fensterInfo(w.w); }

    for (const q of RAEUME) { if (Z.sicht === 'eg' && q.etage === 'og') continue; const o = q.etage === 'og', l = q.pille[0] < 5, B = [[l ? 0 : o ? 7.15 : 5.18, 0, o ? 2.8 : 0], [l ? 5.18 : 11.6, o && !l ? 3.45 : 6, o ? 5.35 : 2.5]]; let n = 0, w = 1e9; for (let i = 0; i < 3; i++) { let p = (B[0][i] - auge[i]) / d[i], v = (B[1][i] - auge[i]) / d[i]; if (p > v) [p, v] = [v, p]; n = Math.max(n, p); w = Math.min(w, v); } if (n < w && n < bd) { bd = n; best = q; } }
    if (best) { if (best !== Z.raum) waehle(best); } else if (Z.raum) { sicht('haus'); zeichneFeld(); }
  }

  /* ---------- Zeichnen ---------- */
  let schritt = .13, auge = [0, 0, 0], sichtbar = false, laeuft = false, tuerIst = 0, hub = 0, hubOG = 0; const deck = {}, hell = new Array(11).fill(0), warm = LAMPEN.map(l => kelvin(l.raum ? l.raum.warm : 15)), storIst = F.map(() => 0);
  const zu = (a, b, k, e = .002) => Math.abs(b - a) < e ? b : a + (b - a) * k; let lebt = false; const nach = (a, b, k, e) => { const n = ruhig ? b : zu(a, b, k, e); if (n !== b) lebt = true; return n; };
  function wach() { if (!laeuft && sichtbar) { laeuft = true; letzt = 0; requestAnimationFrame(bild); } }
  let letzt = 0, tvIst = 0, tvWar = '', luefter = 0, zeitS = 0; const stufe = new Array(14).fill(0), ton = LAUT.map(() => 0), lauf3 = { solar: 0, netz: 0, haus: 0, wp: 0, ww: 0 };
  // Treppe: Schalten läuft Stufe um Stufe durch. «gehe» ist der Bewegungsmelder: an vor den Füssen, aus hinter ihnen.
  let gangT = -1e9, gangR = 1, schaltT = -1e9, schaltAn = LAMPEN[9].an; const gehe = r => { gangR = r; gangT = performance.now(); wach(); };
  /* Schema im Bedienfeld: Die Linie läuft unter dem Text durch und schwingt in den Kern. Lichtpunkte zeigen Richtung und Leistung. */
  function maleFluss() {
    const cv = $('.h3-fluss canvas', feld); if (!cv) return; const dpr = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const x = cv.getContext('2d'), klein = cv.parentNode.classList.contains('klein'), cx = w / 2, cy = h / 2, R = klein ? h / 2 - 2 : Math.min(h / 2 - 3, w / 2 - 88), ri = R * (klein ? .84 : .80), P = LEISTUNG(), t = zeitS, farbe_ = (k, a) => `rgb(${rgb(FARBE[k]).map(v => Math.round(v * 255)).join(' ')}/${a})`;
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
    const y1 = h * .5 - (klein ? 3 : 5), y2 = h - 2;
    for (const [k, rechts, y] of [['solar', 0, y1], ['netz', 0, y2], ['wp', 1, y1], ['ww', 1, y2]]) {
      const an = Math.abs(P[k]) >= .05, ze = cy + (y === y1 ? -.16 : .36) * R, xe = cx - Math.sqrt(R * R - (ze - cy) ** 2), xa = Math.min(w * (klein ? .30 : .27), xe - 14), X = v => rechts ? w - v : v, B = [[xa, y], [xa + (xe - xa) * .55, y], [xa + (xe - xa) * .45, ze], [xe, ze]];
      const L1 = xa, L2 = Math.hypot(xe - xa, ze - y) * 1.04, L = L1 + L2, pt = d => { if (d < L1) return [X(d), y]; const q = bezier(B.map(b => [...b, 0]), Math.min(1, (d - L1) / L2)); return [X(q[0]), q[1]]; };   // d: Weg vom Rand zum Kern
      const g = x.createLinearGradient(X(0), 0, X(xe), 0); g.addColorStop(0, farbe_(k, 0)); g.addColorStop(.25, farbe_(k, an ? .32 : .12)); g.addColorStop(1, farbe_(k, an ? .75 : .2)); x.strokeStyle = g;
      for (const [b, a] of an ? [[5, .16], [1.2, 1]] : [[1, 1]]) { x.globalAlpha = a; x.lineWidth = b; x.beginPath(); x.moveTo(X(0), y); x.lineTo(X(xa), y); x.bezierCurveTo(...B.slice(1).flatMap(q => [X(q[0]), q[1]])); x.stroke(); }
      if (an) { const nachInnen = rechts ? -1 : Math.sign(P[k]), ab = klein ? 58 : 74, ph = ((Math.abs(lauf3[k]) * 30) % ab + ab) % ab, S = klein ? 20 : 30;
        for (let d = ph - ab; d < L + S; d += ab) for (let i = 0; i < 12; i++) { const e = d - S * i / 12; if (e < 2 || e > L) continue; const [px, py] = pt(nachInnen > 0 ? e : L - e), q = (1 - i / 12) ** 2 * Math.min(1, e / 20, (L - e) / 6 + .2); x.globalAlpha = q; x.fillStyle = i ? farbe_(k, .9) : '#fff'; x.beginPath(); x.arc(px, py, i ? 1.5 * (1 - i / 16) : 1.9, 0, 7); x.fill(); if (!i) { x.globalAlpha = q * .28; x.fillStyle = farbe_(k, 1); x.beginPath(); x.arc(px, py, 6, 0, 7); x.fill(); } } }
    }
    // Kern: Ring zeigt den Anteil Solarstrom, darin drehen sich feine Bögen
    const bogen = (r, a, b, f, l, al = 1) => { x.globalAlpha = al; x.strokeStyle = f; x.lineWidth = l; x.beginPath(); x.arc(cx, cy, r, a, b); x.stroke(); }, O_ = -Math.PI / 2, T = Math.PI * 2, e = klemm(eigen), gl_ = x.createRadialGradient(cx, cy, 0, cx, cy, R); gl_.addColorStop(0, farbe_('ww', .16)); gl_.addColorStop(.75, farbe_('ww', .05)); gl_.addColorStop(1, farbe_('ww', 0)); x.globalAlpha = 1; x.fillStyle = gl_; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
    x.lineCap = 'butt'; const l = klein ? 2 : 2.6, rr = R - 3; for (const [a, b, f] of [[O_, O_ + T * e, FARBE.solar], [O_ + T * e, O_ + T, FARBE.netz]]) if (b - a > .02) { bogen(rr, a, b, f, l * 3.2, .16); bogen(rr, a, b, f, l, .95); }
    for (let i = 0; i < 3; i++) bogen(ri, t * .35 + i * T / 3, t * .35 + i * T / 3 + 1.1, '#9fe9ff', 1, .5); if (!klein) for (let i = 0; i < 48; i++) bogen(ri - 5, i * T / 48, i * T / 48 + .03, '#9fe9ff', 3, .28);
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  }
  function bewege(dt) {
    const t = performance.now(), l = LAMPEN[9], ziel_ = l.an ? (l.hell / 100) ** 1.7 : 0; if (l.an !== schaltAn) { schaltAn = l.an; schaltT = t; }
    for (let i = 0; i < 14; i++) {
      const dran = ruhig ? 0 : i * 75, n = gangR > 0 ? i : 13 - i, g = (t - gangT) / 1000 - (ruhig ? 0 : n * .2); let z = t - schaltT < dran ? (l.an ? 0 : stufe[i]) : ziel_; if (g > 0 && g < 3.6) z = Math.max(z, l.an ? 1 : (l.hell / 100) ** 1.7, .25); if (t - gangT < 6600 || t - schaltT < 1200) lebt = true;
      stufe[i] = nach(stufe[i], z, 1 - Math.pow(z > stufe[i] ? .80 : .93, dt), .003);
    }
    if (tvIst !== Z.tv) { tvIst = ruhig ? Z.tv : Z.tv ? Math.min(1, tvIst + dt / 200) : Math.max(0, tvIst - dt / 200); lebt = true; } { const e = tvText(); if (e !== tvWar) { tvWar = e; const f = $('[data-tvlage]', feld); if (f) f.textContent = e; } }
    zeitS = ruhig ? 8 : t / 1000; if (tvIst > .9 && Z.raum && Z.raum.id === 'wohnen' && !ruhig) lebt = true;
    if (!ruhig && LAUT.some(q => q.an && q.raum === Z.raum)) lebt = true;   // Schallringe laufen, solange im gezeigten Raum Musik spielt. In der Übersicht reicht der langsame Takt des Stromflusses
    if (!ruhig) { luefter += dt * (EN.wp > .05 ? .10 + EN.wp * .06 : 0); const P = LEISTUNG(); for (const k in lauf3) lauf3[k] += Math.sign(P[k]) * dt * (Math.abs(P[k]) < .05 ? 0 : .010 + .011 * Math.sqrt(Math.abs(P[k]))); if (Z.raum === ENERGIE) lebt = true; }
  }
  const NORMAL = { vorn: [0, -1], hinten: [0, 1], links: [-1, 0], rechts: [1, 0] };
  function bild(t) {
    const dt = letzt ? Math.min(120, t - letzt) / 16.7 : 1; letzt = t; lebt = false; schritt = 1 - Math.pow(.90, dt); const k = 1 - Math.pow(.88, dt), kk = 1 - Math.pow(finger.size ? .55 : .90, dt);
    for (let i = 0; i < 3; i++) K.z[i] = nach(K.z[i], K.zz[i], kk); K.d = nach(K.d, K.zd, kk, .01); K.az = nach(K.az, K.zaz, kk, .03); K.el = nach(K.el, K.zel, kk, .03); Z.tagIst = nach(Z.tagIst, Z.tag, k * .7, .004); tuerIst = nach(tuerIst, +Z.tuer, k * .7, .004);
    for (const l of LAMPEN) { hell[l.nr] = nach(hell[l.nr], l.an ? (l.hell / 100) ** 1.7 : 0, k, .003); const w = kelvin(l.raum ? l.raum.warm : 15); warm[l.nr - 1] = warm[l.nr - 1].map((v, i) => nach(v, w[i], k, .003)); }
    LAUT.forEach((q, i) => { ton[i] = nach(ton[i], +q.an, k, .01); });
    F.forEach((f, i) => { storIst[i] = nach(storIst[i], f.tuer ? 0 : f.raum.stor / 100, k * .45, .004); f.kipp = nach(f.kipp, f.kippSoll, k * .6, .004); });
    bewege(dt); zeichne(); maleFluss();
    // Hauptansicht: Steht sonst alles still, läuft nur der Stromfluss mit halber Bildrate. Ausser Sicht steht alles.
    if (!sichtbar) laeuft = false; else if (lebt || finger.size) requestAnimationFrame(bild); else if (!ruhig && !Z.raum) setTimeout(() => requestAnimationFrame(bild), 20); else laeuft = false;
  }
  function zeichne() {
    const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr); if (!w || !h) return; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const az = K.az * RAD, el = K.el * RAD, T = Z.tagIst; auge = [K.z[0] + K.d * Math.cos(el) * Math.cos(az), K.z[1] + K.d * Math.cos(el) * Math.sin(az), K.z[2] + K.d * Math.sin(el)];
    const VP = mal(persp(FOV, w / h, Math.max(.3, K.d * .08), K.d + 30), blick(auge, K.z)), haus = Z.sicht === 'haus', tvBlick = Z.raum?.id === 'wohnen' && reiter === 'tv';   // Beim Blick auf den Fernseher und die Treppe stehen Haustür und Terrassentür nicht im Weg
    const eD = nach(deck.energie ?? 0, Z.raum === ENERGIE ? 1 : 0, schritt * .8, .01); deck.energie = eD;
    const R_ = rot(Z.std) * klemm(T * 3) * .9, hg = [0, 1, 2].map(i => misch(misch([.043, .055, .080][i], [.80, .845, .90][i], T), [.86, .60, .47][i], R_ * .55 * klemm(T * 2))).map((v, i) => misch(v, [.018, .032, .058][i], eD)); gl.viewport(0, 0, w, h); gl.clearColor(...hg, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND);
    buehne.style.setProperty('--tag', T * (1 - eD));
    // Dach und Obergeschoss heben sich ab und verschwinden
    const dD = nach(deck.dach ?? 1, haus ? 1 : 0, schritt, .01), dO = nach(deck.ogz ?? 1, Z.sicht === 'eg' ? 0 : 1, schritt, .01); deck.dach = dD; deck.ogz = dO; const hD = (1 - dD) * 1.6 + (1 - dO) * 1.2, hO = (1 - dO) * 1.6, cam = [Math.cos(az), Math.sin(az)];
    const wandDeck = n => { const og = n.startsWith('og'), q = NORMAL[n.slice(3)], offen = Z.sicht === (og ? 'og' : 'eg'), vorn = q[0] * cam[0] + q[1] * cam[1] > .16; deck[n] = nach(deck[n] ?? 1, offen && vorn ? 0 : 1, schritt, .01); return deck[n] * (og ? dO : 1); };
    const sonne = [1.0, .93, .82].map((v, i) => misch([.024, .033, .056][i], v * misch(1.05, [1.15, .62, .34][i], R_), T)), himmel = [.62, .76, 1.0].map((v, i) => misch([.022, .031, .056][i], v * .72, T)), hSpiegel = [0, 1, 2].map(i => misch([.05, .075, .14][i], [.75, .88, 1.05][i], T));
    const farbe = nr => { const l = LAMPEN[nr - 1], s = hell[nr] * LICHTART(l); return warm[nr - 1].map(v => v * s); }, summe = (...n) => n.map(farbe).reduce((a, b) => a.map((v, i) => v + b[i] / n.length), [0, 0, 0]);
    const zuR = RAEUME.map(r => { let a = 0, b = 0; for (const f of r.F) { const g = (f.v - f.u) * (f.z1 - f.z0); a += g; b += g * storIst[f.i]; } return b / a; });
    const tag = new Float32Array([1, 1, ...zuR.flatMap(z => [1 - z, 1 - z * .72]), 1, 1]);
    gl.useProgram(P1.p); const u = P1.u; gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform3fv(u.uAuge, auge); gl.uniform3fv(u.uHimmel, hSpiegel); gl.uniform2fv(u.uTag, tag); gl.uniform1f(u.uHell, misch(HELL[0], HELL[1], T)); gl.uniform3fv(u.uA, farbe(9));
    const E = new Float32Array(33); for (let i = 1; i < 10; i++) { const f = farbe(i); for (let j = 0; j < 3; j++) E[i * 3 + j] = f[j] * (i === 4 || i === 9 ? 14 : 5); } E.set([.16, .26, .42], 30); gl.uniform3fv(u.uE, E);
    const tvE = tvIst * tvIst * (3 - 2 * tvIst), tvHell = klemm((tvIst - .55) * 2.6), tFarbe = warm[9].map(v => v * .95); gl.uniform1f(u.uHolo, eD); gl.uniform1f(u.uZeit, zeitS); gl.uniform1f(u.uSolar, klemm(EN.sol / 6)); gl.uniform1fv(u.uT, stufe.map((v, i) => i > 11 ? v * dO : v)); gl.uniform3fv(u.uTF, tFarbe); gl.uniform3fv(u.uFl, farbe(10)); gl.uniform3fv(u.uTv, [.62, .48, .50].map(v => v * tvHell * (.95 + .05 * Math.sin(zeitS * 1.3))));
    ['uK0', 'uK1', 'uK2', 'uK3', 'uK4', 'uK5', 'uPark', 'uEiche'].forEach((n, i) => gl.uniform1i(u[n], i)); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, tPark); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, tEiche);
    const LK = { aussen: [farbe(9), summe(1, 2), summe(3, 4), summe(5, 6, 7, 8)], eg: [1, 2, 3, 4].map(farbe), og: [5, 6, 7, 8].map(farbe) }, spill = [1 - zuR[0] * .9, 1 - zuR[1] * .9, 1 - (zuR[2] + zuR[3]) * .45]; LK.aussen = LK.aussen.map((f, i) => i ? f.map(v => v * spill[i - 1]) : f);
    for (const z of zonen) {
      const m = netz[z]; gl.bindVertexArray(m.vao); m.tex.forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); }); gl.uniform1fv(u.uS, m.s); gl.uniform3fv(u.uA, z === 'aussen' ? LK.aussen[3] : farbe(9)); gl.uniform3fv(u.uL, new Float32Array([...sonne, ...himmel, ...LK[z].flat()]));
      for (const [n, [von, zahl]] of Object.entries(m.teile)) {
        let d = 1, M = EINS; if (n === 'dach') { d = dD; M = schieb(0, 0, hD); } else if (n === 'og') { d = dO; M = schieb(0, 0, hO); } else if (n === 'tuer') { d = deck.tuerblatt = nach(deck.tuerblatt ?? 1, Z.raum === TREPPE || tvBlick ? 0 : 1, schritt, .01); M = mal(schieb(5.6, .13, 0), mal(dreh('z', tuerIst * 78 * RAD), schieb(-5.6, -.13, 0))); } else if (n.includes('_')) { d = wandDeck(n); if (n[0] === 'o') M = schieb(0, 0, hO); }
        if (d < .01) continue; gl.uniform1f(u.uDeck, d); gl.uniformMatrix4fv(u.uM, false, M); gl.drawElements(gl.TRIANGLES, zahl, gl.UNSIGNED_INT, von * 4);
      }
    }
    // Fenster, Storen, Glas
    gl.useProgram(P2.p); const v = P2.u; gl.uniform1f(v.uHolo, eD); gl.bindVertexArray(wuerfel); gl.uniformMatrix4fv(v.uVP, false, VP); gl.uniform3fv(v.uAuge, auge); gl.uniform3fv(v.uHimmel, hSpiegel); gl.uniform1f(v.uHell, misch(HELL[0], HELL[1], T)); gl.uniform3fv(v.uSonne, sonne.map(x => x * 1.3)); gl.uniform3fv(v.uAmb, himmel.map(x => x * .8));
    const kiste = (M, x, y, zz, gx, gy, gz) => { gl.uniformMatrix4fv(v.uM, false, mal(M, schieb(x, y, zz))); gl.uniform3f(v.uGr, gx, gy, gz); gl.drawArrays(gl.TRIANGLES, 0, 36); };
    // Wo eine Wand ausgeblendet ist, bleibt ein schmaler Sockel stehen
    gl.uniform3f(v.uFarbe, .30, .31, .33); gl.uniform4f(v.uLam, 0, 0, 0, 0); gl.uniform3fv(v.uInnen, [0, 0, 0]); gl.uniform3fv(v.uNach, [0, 0, -1]); gl.uniform1f(v.uGlas, 0);
    for (const n in deck) if (n.includes('_') && deck[n] < .99 && !(n[0] === 'o' && dO < .01)) { const z0 = (n[0] === 'o' ? 2.8 + hO : 0) + .035, s = n.slice(3), g = 1 - deck[n]; gl.uniform1f(v.uDeck, g); if (s === 'vorn' || s === 'hinten') { if (n === 'eg_vorn') { kiste(EINS, 2.775, .13, z0, 5.55, .262, .09); kiste(EINS, 9.1, .13, z0, 5, .262, .09); } else kiste(EINS, 5.8, s === 'vorn' ? .13 : 5.87, z0, 11.6, .262, .09); } else kiste(EINS, s === 'links' ? .13 : 11.47, 3, z0, .262, 6, .09); }
    const glaeser = []; const basis = f => { const b = f.v - f.u, zz = f.og ? hO : 0; return f.achse === 'x' ? schieb(f.u, f.mitte, f.z0 + zz) : mal(schieb(f.mitte, f.aussen < 0 ? f.v : f.u, f.z0 + zz), dreh('z', (f.aussen < 0 ? -90 : 90) * RAD)); };   // lokal: x entlang, -y nach aussen, z hoch
    for (const f of F) {
      const hier = Z.raum === f.raum && !(tvBlick && f.achse === 'x'), dw = deck[f.wand] ?? 1, d = Math.max(dw, hier ? 1 : 0) * (f.og ? dO : 1), ds = Math.max(dw, hier ? .5 : 0) * (f.og ? dO : 1); if (d < .01) continue;   // Fenster des offenen Raums bleiben sichtbar, auch wenn die Wand weg ist
      const M = basis(f), b = f.v - f.u, h = f.z1 - f.z0, r = .055, L = LAMPEN.filter(l => l.raum === f.raum).reduce((a, l) => { const q = farbe(l.nr); return a.map((x, i) => x + q[i] * .5); }, [0, 0, 0]);
      gl.uniform1f(v.uDeck, d); gl.uniform3fv(v.uInnen, L); gl.uniform3fv(v.uNach, f.achse === 'x' ? [0, -1, 0] : [f.aussen, 0, 0]); gl.uniform3f(v.uFarbe, .035, .037, .042); gl.uniform4f(v.uLam, 0, 0, 0, 0);
      if (!f.tuer) { kiste(M, b / 2, 0, r / 2, b, .09, r); kiste(M, b / 2, 0, h - r / 2, b, .09, r); kiste(M, r / 2, 0, h / 2, r, .09, h); kiste(M, b - r / 2, 0, h / 2, r, .09, h); for (let i = 1; i < f.n; i++) kiste(M, b * i / f.n, 0, h / 2, r, .09, h); }
      else { kiste(M, b / 2, 0, h - .02, b, .1, .04); kiste(M, .02, 0, h / 2, .04, .1, h); kiste(M, b - .02, 0, h / 2, .04, .1, h); }
      if (f.tuer) continue; const bn = b / f.n, off = f.n === 3 ? 1 : 0;
      for (let i = 0; i < f.n; i++) { const N = i === off && f.kipp > 0 ? mal(M, mal(schieb(0, .03, r), mal(dreh('x', -f.kipp * 24 * RAD), schieb(0, -.03, -r)))) : M, a = bn * i + r * .8, w = bn - r * 1.6, s = .045; if (i === off) { kiste(N, a + w / 2, .03, r + s / 2, w, .06, s); kiste(N, a + w / 2, .03, h - r - s / 2, w, .06, s); kiste(N, a + s / 2, .03, h / 2, s, .06, h - 2 * r); kiste(N, a + w - s / 2, .03, h / 2, s, .06, h - 2 * r); kiste(N, a + w - s / 2, .075, h * .48, .022, .03, .13); } glaeser.push([f, d, N, a + w / 2, .02, h / 2, w - (i === off ? .09 : 0), .012, h - 2 * r]); }
      // Storen: Lamellen fahren von oben herunter
      const st = storIst[f.i]; { const n = Math.ceil(h / .075); gl.uniform3f(v.uFarbe, .50, .51, .52); kiste(M, b / 2, -.075, h - .03, b - .02, .07, .06); if (st > .01) { gl.uniform1f(v.uDeck, ds); gl.uniform4f(v.uLam, 1, .075, st * (h - .06), misch(.25, 1.15, klemm(st * 1.6 - .6))); gl.uniformMatrix4fv(v.uM, false, mal(M, schieb(b / 2, -.075, h - .05))); gl.uniform3f(v.uGr, b - .03, .072, .006); gl.disable(gl.CULL_FACE); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, Math.min(n, Math.ceil(st * h / .075) + 1)); gl.enable(gl.CULL_FACE); gl.uniform4f(v.uLam, 0, 0, 0, 0); } }
    }
    // Fernseher auf dem Lift, Lichtbänder der Treppe, Lüfter der Wärmepumpe
    const raumL = farbe(1).map((v, i) => .5 * (v + farbe(2)[i]) + himmel[i] * .25 * (1 - zuR[0]));
    gl.uniform1f(v.uDeck, 1); gl.uniform4f(v.uLam, 0, 0, 0, 0); gl.uniform3fv(v.uSonne, [0, 0, 0]); gl.uniform3fv(v.uAmb, himmel.map(x => x * .2)); gl.uniform3fv(v.uInnen, raumL); gl.uniform3fv(v.uNach, [-1, 0, 0]);
    if (tvIst > .002) { const oben_ = .884 + tvE * .87, m = oben_ - .02 - .395; gl.uniform3f(v.uFarbe, .36, .22, .12); kiste(EINS, .545, 3.4, oben_ - .01, .15, 1.48, .02); gl.uniform3f(v.uFarbe, .02, .021, .024); kiste(EINS, .545, 3.4, m, .04, 1.40, .79); kiste(EINS, .525, 3.4, (.86 + m) / 2, .03, .34, Math.max(.01, m - .86));
      gl.uniform1f(v.uBild, .04 + .96 * tvHell); gl.uniform1f(v.uZeit, zeitS); kiste(EINS, .566, 3.4, m, .004, 1.375, .765); gl.uniform1f(v.uBild, 0); }
    gl.uniform3f(v.uFarbe, .5, .5, .5); stufe.forEach((s, i) => { if (i > 11 && dO < .5) return; gl.uniform3fv(v.uEm, tFarbe.map(x => x * s * 5)); kiste(EINS, 5.71, 1.3 + .24 * i, .2 * i + .148 + (i > 11 ? hO : 0), .78, .016, .012); }); gl.uniform3fv(v.uEm, [0, 0, 0]);
    gl.uniform3fv(v.uSonne, sonne.map(x => x * 1.3)); gl.uniform3fv(v.uAmb, himmel.map(x => x * .9)); gl.uniform3fv(v.uInnen, [0, 0, 0]); gl.uniform3fv(v.uNach, [1, 0, 0]); gl.uniform3f(v.uFarbe, .30, .31, .33); for (let i = 0; i < 5; i++) kiste(mal(schieb(12.472, 3.075, .5), dreh('x', luefter + i * 72 * RAD)), 0, 0, .17, .008, .085, .28); kiste(EINS, 12.476, 3.075, .5, .016, .1, .1);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(v.uGlas, 1); for (const [, d, ...q] of glaeser) { gl.uniform1f(v.uDeck, d); kiste(...q); }
    // Lautsprecher: Wer spielt, sendet Ringe aus. Mit Tiefentest, damit Dach und Wände sie verdecken. Zur Kamera hin vorgezogen, damit das Gerät selbst sie nicht abschneidet
    if (eD < .98 && ton.some(q => q > .01)) {
      gl.disable(gl.CULL_FACE); gl.useProgram(P4.p); gl.bindVertexArray(leer); gl.uniformMatrix4fv(P4.u.uVP, false, VP); gl.uniform3f(P4.u.uFarbe, .13, .78, .47);
      LAUT.forEach((q, i) => { const og = q.raum.etage === 'og', st = ton[i] * (og ? dO : 1) * (1 - eD); if (st < .01 || (Z.raum && q.raum !== Z.raum)) return; /* im Raumbild nur der eigene Lautsprecher: Die anderen stünden still */ const o = [q.ort[0], q.ort[1], q.ort[2] + (og ? hO : 0) + .04], zu_ = minus(auge, o), l_ = Math.hypot(...zu_), p = o.map((x, j) => x + zu_[j] / l_ * .3);
        const r = Math.max(9 * dpr, (.26 + .3 * q.laut / 100) * h / 2 / (Math.tan(FOV / 2) * (VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15])));   // Reichweite der Ringe in Metern, wächst mit der Lautstärke
        gl.uniform3f(P4.u.uPx, w / 2, h / 2, r); gl.uniform3fv(P4.u.uOrt, p); gl.uniform4f(P4.u.uArt, zeitS, r, st, -1); gl.drawArrays(gl.TRIANGLES, 0, 6); });
    }
    // Stromfluss: in der Hauptansicht fein über dem Haus, in der Energie-Ansicht kräftig mit Kern und Ringen
    deck.fluss = nach(deck.fluss ?? 1, !Z.raum && haus ? 1 : 0, schritt, .01); const da = Math.max(eD, deck.fluss);
    if (da > .02) {
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); const P = LEISTUNG(), tag_ = T * (1 - eD), st = da * misch(.85, 1, eD), px = h / 2, W_ = (c.clientWidth > 700 ? 20 : 16) * dpr, mass = dpr * (c.clientWidth > 700 ? 1.15 : .95);
      gl.useProgram(P3.p); gl.uniformMatrix4fv(P3.u.uVP, false, VP); gl.uniform3f(P3.u.uPx, w / 2, px, W_);
      for (const n in leitung) { const an = Math.abs(P[n]) >= .05; if (!an && eD < .5) continue; gl.uniform3fv(P3.u.uFarbe, (an ? rgb(FARBE[n]) : [.35, .42, .55]).map(q => q * st)); gl.uniform4f(P3.u.uLauf, lauf3[n] % 2.1, an ? Math.sign(P[n]) : 0, misch(.45, 1, tag_), mass); gl.bindVertexArray(leitung[n].vao);
        // Erst nur den Abstand zur Linie in die Tiefe schreiben, dann jeden Bildpunkt genau einmal färben: sonst addiert sich der Schein in engen Bögen zu Streifen
        gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.colorMask(false, false, false, false); gl.depthFunc(gl.LESS); gl.drawArrays(gl.TRIANGLE_STRIP, 0, leitung[n].n);
        gl.depthMask(false); gl.colorMask(true, true, true, true); gl.depthFunc(gl.LEQUAL); gl.drawArrays(gl.TRIANGLE_STRIP, 0, leitung[n].n); }
      gl.depthFunc(gl.LESS); gl.disable(gl.DEPTH_TEST);
      gl.useProgram(P4.p); gl.bindVertexArray(leer); gl.uniformMatrix4fv(P4.u.uVP, false, VP);
      const punkt = (ort, f, r, kern, an) => { gl.uniform3f(P4.u.uPx, w / 2, px, r * dpr); gl.uniform3fv(P4.u.uOrt, ort); gl.uniform3fv(P4.u.uFarbe, f.map(q => q * st)); gl.uniform4f(P4.u.uArt, zeitS, r * dpr, +an, kern); gl.drawArrays(gl.TRIANGLES, 0, 6); };
      const gr = c.clientWidth > 700 ? 1 : .72; for (const [n, ort] of [['solar', BOGEN.solar[0]], ['netz', BOGEN.netz[0]], ['wp', BOGEN.wp[3]]]) if (eD > .5 || Math.abs(P[n]) >= .05) punkt(ort, rgb(FARBE[n]), misch(20, 34, eD) * gr, 0, Math.abs(P[n]) >= .05);
      punkt(KERN, [.62, .90, 1], misch(18, 74, eD) * gr, eD, 1);
    }
    gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
    // Beschriftungen
    const cw = c.clientWidth, ch = c.clientHeight, obenE = cw <= 700 && Z.raum === ENERGIE ? kopfEl.offsetTop + kopfEl.offsetHeight + 16 : 62;   // schmale Bühne: Die Leiste oben reicht über die ganze Breite und kann zweizeilig sein, Energie-Schilder bleiben darunter
    if (massNeu || cw !== massBr) { for (const p of PILLEN) { p.br = p.b.offsetWidth; p.eng = !!p.e && cw <= 700 && HANDY.matches; const em = p.r && !p.w && p.b.lastElementChild; p.ver = em && em.offsetWidth ? (em.offsetWidth + 7) / 2 : 0; } massNeu = false; massBr = cw; }   // ver: Der Zusatz «offen» wächst nach links, damit er die Beschriftung daneben nicht überdeckt
    for (const p of PILLEN) {
      const og = p.ort[2] > 2.7, r = Z.raum; let an = p.l ? p.l.raum === r : p.s ? p.s.raum === r : p.fern ? r?.id === 'wohnen' : p.e ? r === ENERGIE || (p.e === 'solar' && !r && Z.sicht === 'haus' && c.clientWidth > 700) : p.w ? p.w.auf && p.r === r : p.tuer ? Z.sicht !== 'og' && (!r || r.tuer) : !r && (Z.sicht === 'haus' || p.r.etage === Z.sicht || (Z.sicht === 'og' && 0)); const q = [...(p.s ? p.s.punkt[cw > 700 ? 0 : 1] : p.ort), 1], X = [0, 1, 3].map(i => VP[i] * q[0] + VP[i + 4] * q[1] + VP[i + 8] * q[2] + VP[i + 12]), x = (X[0] / X[2] * .5 + .5) * cw, y0 = (.5 - X[1] / X[2] * .5) * ch, y = p.w ? klemm(y0, 80, ch - 92) : y0 + (p.e === 'netz' && p.eng && y0 + 34 <= ch - 80 ? 34 : p.dy || 0);   // die Meldung am offenen Fenster bleibt sichtbar, auch wenn das Fenster am unteren Bildrand liegt. Am Handy steht das Schild fürs Netz unter seinem Knoten, weil darüber die Leitung verläuft. Nur wo darunter die Leiste im Weg ist (sehr niedrige Bühne), steht es wie am Computer darüber
      if (X[2] < 0 || x < 8 || x > cw - 8 || y < (p.e ? obenE : 62) || y > ch - (p.eng ? 80 : 74)) an = false; an = !!an; if (p.an !== an) { p.an = an; p.b.classList.toggle('da', an); p.b.inert = !an; } if (an) { const hb = Math.min(p.br / 2 + 8, cw / 2); p.b.style.transform = `translate(${klemm(x - p.ver, hb, cw - hb).toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; }   // am Rand ganz im Bild halten. Am Handy (eng) berühren die Energie-Schilder die Leiste unten nicht, seit das Schild fürs Netz unter seinem Knoten steht
    }
  }
  const HELL = [2.7, 1.12];
  const passeAn = () => { massNeu = true; if (!frei) { const r = Z.raum; if (r) kamera(r); else sicht(Z.sicht); } wach(); };   // Bühne anders gross oder Wechsel zwischen Handy- und Computer-Layout: Ausschnitt und Schilder neu einpassen
  new ResizeObserver(passeAn).observe(c); HANDY.addEventListener('change', passeAn);
  let begruesst = false; new IntersectionObserver(([e]) => { sichtbar = e.isIntersecting; wach(); if (sichtbar && !begruesst && e.intersectionRatio > .6) { begruesst = true; if (Z.raum === ENERGIE) melde('Energie am Mittag', 'Uhr unten verschieben: Die Werte folgen der Tageszeit'); else melde('So gehts', 'Raum antippen oder unten den Tag abspielen'); } }, { threshold: [0, .7] }).observe(c);
  c.addEventListener('webglcontextlost', e => { e.preventDefault(); sichtbar = false; host.classList.add('verloren'); });
  // Temperaturen bewegen sich langsam zum Ziel, bei offenem Fenster sinken sie
  setInterval(() => { if (!sichtbar || document.hidden) return; for (const r of RAEUME) { const auf = r.fluegel.some(w => w.auf), z = auf ? Math.max(draussen(Z.std), r.ziel - 3) : r.ziel; r.ist += klemm((z - r.ist) * .2, auf ? -.1 : -.05, .1); if (r === Z.raum) { const [t, k] = klimaText(r), e = $('.h3-klima', feld); $('[data-ist]', e).textContent = 'Jetzt ' + grad(r.ist); $('[data-kt]', e).textContent = t; e.className = 'h3-teil h3-klima ' + k; } } anzeige(); }, 1000);
  stunde(Z.std, true); sicht('haus'); Object.assign(K, { z: [...K.zz], d: K.zd * 1.25, az: K.zaz - 40, el: K.zel + 10 }); zeichneFeld();
  // Von der Karte «Ihr Haus als 3D-Dashboard» auf der Startseite: dieselbe Ansicht wie auf dem Bild dort
  const mittag = () => { halt_(); stunde(12.4, true); waehle(ENERGIE); wach(); };
  host.steuer = { mittag, strom, gehe, lift, get EN() { return EN; }, TREPPE, ENERGIE, Z, K, waehle, sicht, wach, zeichneFeld, stunde, spiele, LAMPEN, RAEUME, LAUT, HELL };
}
