/* 5107 Weather Station card: a little scene drawn from the station's readings. */
const TYPE = "weather-station-5107-card";

// Reading -> the ends an entity ID can have when it isn't from this integration.
const READINGS = {
  outdoor_temperature: [], indoor_temperature: [], outdoor_humidity: [],
  indoor_humidity: [], pressure: [], wind_speed: [], wind_gust: [],
  wind_direction: [], rain_1h: ["rain_last_hour"], rain_24h: ["rain_today"],
  uv_index: [], light: [], dew_point: [], feels_like: [], comfort: [],
};
const POINTS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE",
  "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];

const ICONS = {
  drop: `<path d="M24 6C17 16 12 22 12 29a12 12 0 0 0 24 0c0-7-5-13-12-23z" fill="#5bb8f5"/>
    <path d="M18 29a6 6 0 0 0 5 6" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <circle cx="20" cy="26" r="1.6" fill="#17405c"/><circle cx="28" cy="26" r="1.6" fill="#17405c"/>
    <path d="M21.5 30q2.5 2.5 5 0" stroke="#17405c" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
  compass: `<circle cx="24" cy="24" r="18" fill="#fff6dc" stroke="#e0a83a" stroke-width="3"/>
    <text x="24" y="15" font-size="8" font-weight="700" text-anchor="middle" fill="#7a5a18">N</text>
    <g class="needle"><path d="M24 11 29 25h-10z" fill="#ee5d50"/><path d="M24 37 29 25h-10z" fill="#8aa1ad"/></g>
    <circle cx="24" cy="24" r="2.5" fill="#17405c"/>`,
  gauge: `<circle cx="24" cy="24" r="18" fill="#e9f7f1" stroke="#3aa583" stroke-width="3"/>
    <path d="M13 31a13 13 0 1 1 22 0" stroke="#a9dcc9" stroke-width="4" fill="none" stroke-linecap="round"/>
    <g class="dial"><path d="M24 12v13" stroke="#ee5d50" stroke-width="3" stroke-linecap="round"/></g>
    <circle cx="24" cy="25" r="3" fill="#17405c"/>`,
  trend: `<circle cx="24" cy="24" r="18" fill="#efeafc" stroke="#8b73d6" stroke-width="3"/>
    <g stroke="#ee5d50" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path class="rising" d="M24 35V14M15.5 22.5 24 14l8.5 8.5"/><path class="falling" d="M24 13v21M15.5 25.5 24 34l8.5-8.5"/>
    <path class="steady" d="M10.5 24H21M16 18.5l5.5 5.5-5.5 5.5M37.5 24H27M32 18.5 26.5 24l5.5 5.5"/></g>`,
  rain: `<path d="M10 22a14 14 0 0 1 28 0z" fill="#ee5d50"/><path d="M19 22a5 14 0 0 1 10 0z" fill="#ffc857"/>
    <path d="M24 8v-3M24 22v15a4 4 0 0 1-8 0" stroke="#7a4a2a" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="M9 30v5M37 28v5M32 35v5" stroke="#5bb8f5" stroke-width="2.5" stroke-linecap="round"/>`,
  uv: `<g stroke="#ffb02e" stroke-width="3" stroke-linecap="round"><path d="M24 4v5M24 39v5M4 24h5M39 24h5M10 10l3.5 3.5M34.5 34.5 38 38M38 10l-3.5 3.5M13.5 34.5 10 38"/></g>
    <circle cx="24" cy="24" r="11" fill="#ffd34f"/><path d="M14 22h20v2a4 4 0 0 1-9 0h-2a4 4 0 0 1-9 0z" fill="#23323c"/>
    <path d="M20 30q4 3 8 0" stroke="#a5630a" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
  sofa: `<path d="M9 22a5 5 0 0 1 5-9h20a5 5 0 0 1 5 9z" fill="#f08a4b"/><rect x="6" y="20" width="36" height="14" rx="6" fill="#ee6c4d"/>
    <rect x="12" y="19" width="24" height="9" rx="4" fill="#ffb27a"/><path d="M12 34v6M36 34v6" stroke="#7a4a2a" stroke-width="3" stroke-linecap="round"/>`,
};

const cloud = (x, y, s, cls) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="cloud ${cls}">
  <path d="M10 34a14 14 0 0 1 4-27 20 20 0 0 1 37-3 15 15 0 0 1 11 30z"/>
  <g class="face"><circle cx="29" cy="20" r="1.8"/><circle cx="41" cy="20" r="1.8"/><path d="M31 25q4 3.5 8 0"/></g></g></g>`;
const flower = (x, y, c) => `<g transform="translate(${x} ${y})"><g class="flower"><path d="M0 0v-12" stroke="#3f8f5b" stroke-width="2"/>
  ${[0, 72, 144, 216, 288].map((a) => `<circle cx="0" cy="-16" r="3" fill="${c}" transform="rotate(${a} 0 -12.5)"/>`).join("")}
  <circle cx="0" cy="-12.5" r="2.2" fill="#ffd34f"/></g></g>`;
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
// Scattered but steady, so the picture doesn't jump about on every update.
const spot = (i, step, size) => ((i * step) % size) + ((i * 7) % 5);

// Five stripes, each hung from the one before, so the sock can curl.
const SOCK = [0, 1, 2, 3, 4].reduceRight((rest, i) => {
  const a = 9 - i, b = 8 - i;
  return `<g transform="translate(${i ? 9.5 : 1} 0)"><g class="seg s${i}"><path d="M0-${a}H1L10.5-${b}V${b}L1 ${a}H0z" fill="${i % 2 ? "#fff" : "#f0703c"}"/>${rest}</g></g>`;
}, "");

const SCENE = `
<svg viewBox="0 0 480 250" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <g class="stars">${many(34, (i) => `<circle class="star" style="animation-delay:${-(i % 7) * 0.6}s" cx="${spot(i, 73, 476)}" cy="${spot(i, 41, 120)}" r="${0.7 + (i % 3) * 0.5}"/>`)}</g>
  <g class="sun"><g class="rays" stroke="#ffd34f" stroke-width="5" stroke-linecap="round">${many(12, (i) => `<path d="M392 16v-8" transform="rotate(${i * 30} 392 52)"/>`)}</g>
    <circle cx="392" cy="52" r="26" fill="#ffd34f"/><circle cx="380" cy="59" r="4.5" fill="#ffb27a"/><circle cx="404" cy="59" r="4.5" fill="#ffb27a"/>
    <g class="blink"><circle cx="384" cy="49" r="2.6" fill="#7a4a10"/><circle cx="400" cy="49" r="2.6" fill="#7a4a10"/></g>
    <path d="M384 58q8 8 16 0" stroke="#7a4a10" stroke-width="2.6" fill="none" stroke-linecap="round"/></g>
  <g class="moon"><circle cx="392" cy="52" r="24" fill="#4b5c86"/><path class="moonlit" fill="#fff3c9"/>
    <path d="M382 49q3 3 6 0M396 49q3 3 6 0M386 58q6 5 12 0" stroke="#6a6a8f" stroke-width="2" fill="none" stroke-linecap="round"/></g>
  ${cloud(256, 14, 0.95, "c1")}${cloud(322, 60, 0.72, "c2")}<g class="extra">${cloud(376, 16, 1.2, "c3")}${cloud(214, 74, 0.6, "c2")}</g>
  <path class="hill far" d="M0 180Q90 132 200 172T480 150V250H0z"/>
  <g class="birds" stroke="#2d4a5c" stroke-width="2" fill="none" stroke-linecap="round"><path d="M205 92q5-6 10 0q5-6 10 0"/><path d="M232 82q4-5 8 0q4-5 8 0"/></g>
  <path class="hill mid" d="M0 205Q120 168 250 196T480 186V250H0z"/>
  <g transform="translate(62 214)"><path d="M-4 0 -2-34h5L5 0z" fill="#8a5a3b"/><g class="tree"><circle cx="0" cy="-52" r="25"/><circle cx="-18" cy="-39" r="16"/><circle cx="19" cy="-38" r="17"/>
    <g fill="#ee5d50"><circle cx="-10" cy="-55" r="3"/><circle cx="12" cy="-44" r="3"/><circle cx="3" cy="-66" r="3"/><circle cx="-20" cy="-37" r="3"/></g></g></g>
  <g class="post" transform="translate(130 139)"><path d="M0-11V81" stroke="#e8eef1" stroke-width="4" stroke-linecap="round"/><circle cy="-12" r="3" fill="#ffc857"/>
    <g class="sock">${SOCK}</g></g>
  <g transform="translate(222 212)"><path d="M0 0V-72" stroke="#e8eef1" stroke-width="4" stroke-linecap="round"/><path d="M-18-52h36" stroke="#e8eef1" stroke-width="3"/>
    <rect x="12" y="-52" width="12" height="15" rx="3" fill="#fff"/><path d="M14-47h8M14-43h8" stroke="#a9bac4" stroke-width="1.5"/>
    <g class="vane" ><path d="M-28-60h18" stroke="#ee5d50" stroke-width="3" stroke-linecap="round"/><path d="m-32-60 7-5v10z" fill="#ee5d50"/><path d="m-12-66 7 6-7 6z" fill="#ee5d50"/></g>
    <g transform="translate(0 -74)"><g class="spin"><path d="M0 0V-15M0 0 13 7.5M0 0-13 7.5" stroke="#c9d6dd" stroke-width="2.5"/><circle cy="-16" r="5" fill="#ffc857"/><circle cx="14" cy="8" r="5" fill="#5bb8f5"/><circle cx="-14" cy="8" r="5" fill="#ee5d50"/></g><circle r="3" fill="#fff"/></g></g>
  <g class="house" transform="translate(290 146)">
    <g class="smoke"><circle cx="112" cy="-20" r="5"/><circle cx="115" cy="-20" r="6"/><circle cx="110" cy="-20" r="4"/></g>
    <rect x="103" y="-14" width="18" height="70" fill="#b5654a"/><path d="M103-4h18M103 6h18" stroke="#9a5039" stroke-width="1.5"/>
    <rect x="8" y="14" width="142" height="54" fill="#f3e3c3"/><rect x="8" y="14" width="34" height="54" fill="#2f8f8b"/>
    <g fill="none" stroke="#7fd0c4" stroke-width="2">${many(6, (i) => `<circle cx="${17 + (i % 2) * 15}" cy="${25 + Math.floor(i / 2) * 15}" r="5.5"/>`)}</g>
    <path d="M-8 14 78-6 166 14v7L78 2-8 21z" fill="#7a4a2a"/><path d="M-8 14 78-6 166 14" stroke="#a56b41" stroke-width="2" fill="none"/>
    <rect x="48" y="26" width="17" height="42" rx="1" fill="#f0803c"/><circle cx="61" cy="48" r="1.6" fill="#ffd34f"/><rect x="51" y="30" width="6" height="6" fill="#ffe3a6"/><rect x="51" y="39" width="6" height="6" fill="#ffe3a6"/>
    <path class="glass" d="M72 60V12L78 9l66 13v38z"/><path d="M96 14v46M120 19v41M72 36h72" stroke="#7a4a2a" stroke-width="2"/>
    <g class="cat"><path d="M100 60c-1-9 2-13 7-13s8 4 7 13z" fill="#3b3f4a"/><circle cx="107" cy="45" r="6" fill="#3b3f4a"/><path d="m101 43 1-8 5 4zM113 43l-1-8-5 4z" fill="#3b3f4a"/><circle cx="104.8" cy="44.5" r="1.2" fill="#ffd34f"/><circle cx="109.2" cy="44.5" r="1.2" fill="#ffd34f"/><path class="tail" d="M113 59c8 0 8-6 5-9" stroke="#3b3f4a" stroke-width="3" fill="none" stroke-linecap="round"/></g>
  </g>
  <path class="hill near" d="M0 222Q140 200 280 216T480 212V250H0z"/>
  <g class="flowers">${flower(26, 236, "#ff8fab")}${flower(108, 232, "#c79bf2")}${flower(135, 240, "#fff")}${flower(262, 238, "#ff8fab")}${flower(284, 242, "#ffb27a")}${flower(456, 240, "#c79bf2")}</g>
  <g class="butterfly"><g class="flap"><ellipse cx="-5" cy="-3" rx="5" ry="6.5" fill="#ff8fab"/><ellipse cx="5" cy="-3" rx="5" ry="6.5" fill="#ffb27a"/></g><path d="M0-7V4" stroke="#3b3f4a" stroke-width="1.8" stroke-linecap="round"/></g>
  <g class="fireflies">${many(8, (i) => `<circle class="fly" style="animation-delay:${-i * 0.7}s" cx="${30 + spot(i, 57, 230)}" cy="${168 + spot(i, 23, 50)}" r="2.2"/>`)}</g>
  <g class="duck" transform="translate(172 234)"><ellipse cx="2" cy="4" rx="30" ry="5" fill="#8fd0f0" opacity=".8"/><g class="bob"><path d="M-14-5c0 10 26 10 26-2 0-5-6-4-10-4s-12 2-16-1z" fill="#ffd34f"/><circle cx="8" cy="-14" r="7.5" fill="#ffd34f"/><path d="m14-15 8 2.5-8 2.5z" fill="#f0803c"/><circle cx="10" cy="-16" r="1.4" fill="#3b3f4a"/>
    <path d="M-3-6v-32" stroke="#7a4a2a" stroke-width="2"/><path d="M-22-32a19 16 0 0 1 38 0z" fill="#ee5d50"/><path d="M-9-32a6 16 0 0 1 12 0z" fill="#fff"/></g></g>
  <g class="snowman" transform="translate(172 236)"><circle cy="-11" r="13" fill="#fff"/><circle cy="-31" r="9.5" fill="#fff"/><path d="M-9-39h18M-5-39v-10H5v10z" fill="#3b3f4a" stroke="#3b3f4a" stroke-width="2.5"/><path d="M-9-24q9 5 18 0l3 9" stroke="#ee5d50" stroke-width="4" fill="none" stroke-linecap="round"/><path d="m1-31 11 2-11 2z" fill="#f0803c"/><circle cx="-3.5" cy="-33" r="1.3"/><circle cx="3.5" cy="-33" r="1.3"/><circle cy="-13" r="1.5"/><circle cy="-7" r="1.5"/></g>
  <g class="leaves">${many(7, (i) => `<path class="leaf" style="animation-delay:${-i * 0.55}s" d="M0 ${70 + spot(i, 37, 110)}q6-7 12 0q-6 7-12 0z" fill="${["#f0803c", "#ffc857", "#6cc083"][i % 3]}"/>`)}</g>
  <g class="drops">${many(34, (i) => `<path class="rdrop" style="animation-delay:${-(i % 11) * 0.09}s" d="M${spot(i, 61, 490)} ${-30 - spot(i, 47, 60)}l-4 13"/>`)}</g>
  <g class="flakes">${many(30, (i) => `<circle class="flake" style="animation-delay:${-(i % 13) * 0.55}s" cx="${spot(i, 67, 480)}" cy="-8" r="${1.6 + (i % 3) * 0.8}"/>`)}</g>
</svg>`;

const STYLE = `
:host{display:block}
ha-card{overflow:hidden;container-type:inline-size;color:var(--primary-text-color)}
.scene{position:relative;aspect-ratio:480/250;overflow:hidden;background:linear-gradient(var(--top),var(--bottom));--top:#58b7ee;--bottom:#d8f1fb;--ink:#12344a;color:var(--ink);transition:color 1s}
.scene svg{position:absolute;inset:0;width:100%;height:100%;display:block}
.dusk{--top:#5a5fa8;--bottom:#ffb88a;--ink:#fff}
.night{--top:#101a3d;--bottom:#3c4f86;--ink:#fff}
.gray{--top:#7d95a5;--bottom:#cfdbe1;--ink:#0f2c3d}
.night.gray{--top:#1a2338;--bottom:#46546f;--ink:#fff}
.dusk.gray{--top:#565f7d;--bottom:#b9a4a4;--ink:#fff}
.scene.asleep svg{filter:grayscale(.75) opacity(.7)}
.far{fill:#9ad3a8}.mid{fill:#77c08a}.near{fill:#58ab70}.tree{fill:#3f9a5d}
.dusk .far{fill:#8e9a92}.dusk .mid{fill:#6b8f7a}.dusk .near{fill:#4f7d63}.dusk .tree{fill:#3d7355}
.night .far{fill:#33507a}.night .mid{fill:#2a4a63}.night .near{fill:#234250}.night .tree{fill:#23525a}
.snowy .far{fill:#e3edf3}.snowy .mid{fill:#edf4f8}.snowy .near{fill:#f9fcfd}
.night.snowy .far{fill:#7088b0}.night.snowy .mid{fill:#8ea5c6}.night.snowy .near{fill:#b0c3dc}
.cloud{fill:#fff}.face{fill:#5b7383;stroke:none}.face path{fill:none;stroke:#5b7383;stroke-width:1.8;stroke-linecap:round}
.gray .cloud{fill:#dfe7ec}.night .cloud{fill:#8796ba}.night .face{opacity:.75}
.star,.fly{fill:#fff6cf}.fly{fill:#e8ff8a}.smoke{fill:#fff;opacity:.75}
.glass{fill:#bfe6f5}.dusk .glass,.night .glass{fill:#ffdf8e}
.rdrop{stroke:#dff2ff;stroke-width:2.2;stroke-linecap:round;opacity:.85}.flake{fill:#fff}
.stars,.moon,.extra,.fireflies,.duck,.snowman,.leaves,.drops,.flakes,.smoke,.butterfly{display:none}
.night .stars,.night .moon,.gray .extra,.cold .smoke,.warm.night .fireflies,.windy .leaves{display:inline}
.warm:not(.night):not(.wet) .butterfly{display:inline}
.night .sun,.night .birds,.wet .sun,.wet .moon,.wet .stars,.wet .birds,.wet .fireflies,.overcast .sun,.overcast .moon,.overcast .stars,.clear .cloud{display:none}
.rainy .duck,.rainy .drops,.snowy .snowman,.snowy .flakes{display:inline}.snowy .flowers{display:none}
.hero{position:absolute;left:4%;top:6%;text-align:left;text-shadow:0 1px 10px rgb(255 255 255/.45)}
.night .hero,.dusk .hero{text-shadow:0 1px 8px rgb(0 0 0/.45)}
button{all:unset;box-sizing:border-box;cursor:pointer;-webkit-tap-highlight-color:transparent}
button:focus-visible{outline:3px solid #ffc857;outline-offset:2px;border-radius:12px}
.title{font-size:14px;font-weight:600}
.temp{display:block;font-size:clamp(32px,11.5cqw,64px);line-height:1.05;font-weight:700;letter-spacing:-1px;font-variant-numeric:tabular-nums}
.feels{font-size:14px;font-weight:500}
.quip{padding:12px 18px 0;font-size:16px;font-weight:600}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(132px,1fr));gap:10px;padding:12px 14px 16px}
.tile{display:flex;align-items:center;gap:10px;padding:10px;border-radius:16px;background:var(--secondary-background-color,#eef4f7);min-width:0;transition:transform .15s}
.tile:hover{transform:translateY(-2px)}
.tile svg{width:42px;height:42px;flex:none}
.tile span{display:block;min-width:0;overflow-wrap:anywhere}
.label{font-size:12px;color:var(--secondary-text-color,#5b7383)}
.value{font-size:17px;font-weight:700;line-height:1.2;font-variant-numeric:tabular-nums}
.forecast{grid-column:1/-1;display:block;padding:10px 6px}.forecast .label{padding:0 6px 6px}
.forecast .days{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:2px;text-align:center}
.forecast .days svg{display:block;margin:2px auto;width:36px;height:36px}
.forecast b{display:block;font-size:13px}.forecast .uv{font-size:14px;font-weight:700}
.forecast .sky{font-size:11.5px;line-height:1.2;color:var(--secondary-text-color,#5b7383)}.forecast .range{font-size:12px;margin-top:3px;font-variant-numeric:tabular-nums}
.note{font-size:12px;color:var(--secondary-text-color,#5b7383)}
[hidden]{display:none!important}
.needle,.dial{transition:transform 1s;transform-origin:24px 24px}.dial{transform-origin:24px 25px}
.vane{transform-origin:0 -60px;transition:transform 1s}.sock{transform-origin:0 0;transition:transform 1s}
.seg{transform-origin:0 0;--bend:calc(var(--limp,70deg)*.11);transform:rotate(var(--bend));transition:transform 1s}.s0{--bend:calc(var(--limp,70deg)*.56)}
@container (max-width:340px){.title,.feels{font-size:12px}.tiles{grid-template-columns:1fr 1fr}.tile{flex-direction:column;align-items:flex-start;gap:4px}}
@media (prefers-reduced-motion:no-preference){
.rays{transform-origin:392px 52px;animation:turn 40s linear infinite}
.blink{transform-origin:392px 49px;animation:blink 5s infinite}
.c1{animation:drift 16s ease-in-out infinite alternate}.c2{animation:drift 22s ease-in-out infinite alternate-reverse}.c3{animation:drift 19s ease-in-out infinite alternate}
.spin{animation:turn var(--spin,0s) linear infinite}
.tree{transform-origin:0 -34px;animation:sway var(--sway,5s) ease-in-out infinite alternate}
.flower{transform-origin:0 0;animation:sway var(--sway,5s) ease-in-out infinite alternate}
.seg{animation:flutter var(--flap,2s) ease-in-out infinite alternate}.s1{animation-delay:-.2s}.s2{animation-delay:-.4s}.s3{animation-delay:-.6s}.s4{animation-delay:-.8s}
.star{animation:twinkle 3.6s infinite}.fly{animation:glow 4.2s infinite}
.smoke circle{transform-box:fill-box;transform-origin:center;animation:puff 5s linear infinite}.smoke circle:nth-child(2){animation-delay:-1.7s}.smoke circle:nth-child(3){animation-delay:-3.3s}
.tail{transform-origin:113px 59px;animation:sway 2.2s ease-in-out infinite alternate}
.birds{animation:drift 9s ease-in-out infinite alternate}
.butterfly{animation:flit 14s ease-in-out infinite}.flap{animation:flap .28s ease-in-out infinite alternate}
.bob{animation:bob 1.8s ease-in-out infinite alternate}
.rdrop{animation:fall .95s linear infinite}.flake{animation:snow 7s linear infinite}.leaf{animation:blow 3.8s linear infinite}}
@media (prefers-reduced-motion:reduce){.butterfly{transform:translate(150px,196px)}.rdrop{transform:translateY(120px)}.flake{transform:translateY(90px)}}
@keyframes turn{to{transform:rotate(360deg)}}
@keyframes blink{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.1)}}
@keyframes drift{from{transform:translateX(-9px)}to{transform:translateX(13px)}}
@keyframes sway{from{transform:rotate(-3deg)}to{transform:rotate(4deg)}}
@keyframes flutter{from{transform:rotate(calc(var(--bend) - 3deg))}to{transform:rotate(calc(var(--bend) + 3deg))}}
@keyframes twinkle{50%{opacity:.25}}
@keyframes glow{0%,100%{opacity:0;transform:translate(0,0)}50%{opacity:1;transform:translate(9px,-12px)}}
@keyframes puff{from{transform:translate(0,0) scale(.5);opacity:.9}to{transform:translate(20px,-42px) scale(1.5);opacity:0}}
@keyframes flit{0%,100%{transform:translate(112px,204px)}25%{transform:translate(150px,178px)}50%{transform:translate(262px,206px)}75%{transform:translate(180px,190px)}}
@keyframes flap{to{transform:scaleX(.35)}}
@keyframes bob{from{transform:translateY(0) rotate(-3deg)}to{transform:translateY(-3px) rotate(3deg)}}
@keyframes fall{to{transform:translate(-90px,330px)}}
@keyframes snow{50%{transform:translate(14px,130px)}to{transform:translate(-6px,270px)}}
@keyframes blow{from{transform:translate(-20px,0) rotate(0)}to{transform:translate(510px,26px) rotate(25deg)}}
`;

/** Path for the lit part of the moon, northern view. Phase 0 is new, 0.5 full. */
function moonPath(phase) {
  const r = 24, x = 392, y = 52, bulge = Math.cos(phase * 2 * Math.PI) * r;
  const waxing = phase < 0.5;
  return `M${x} ${y - r}A${r} ${r} 0 0 ${waxing ? 1 : 0} ${x} ${y + r}` +
    `A${Math.abs(bulge).toFixed(2)} ${r} 0 0 ${(bulge > 0) === waxing ? 0 : 1} ${x} ${y - r}z`;
}
const moonPhase = (now) => (((now - Date.UTC(2000, 0, 6, 18, 14)) / 86400000 / 29.530588853) % 1 + 1) % 1;

const HOUR = 3600000;

// Small pictures and words for each forecast day.
const PUFF = (fill, y = 0) => `<path transform="translate(0 ${y})" d="M12 33a8 8 0 0 1 1-16 11 11 0 0 1 21-2 9 9 0 0 1 1 18z" fill="${fill}"/>`;
const SUNNY = (x, y, r) => `<g stroke="#ffb02e" stroke-width="2.5" stroke-linecap="round">${many(8, (i) => `<path d="M${x} ${y - r - 3}v-4" transform="rotate(${i * 45} ${x} ${y})"/>`)}</g><circle cx="${x}" cy="${y}" r="${r}" fill="#ffd34f"/>`;
const DAYS = {
  sun: SUNNY(24, 24, 11),
  partly: SUNNY(31, 16, 8) + PUFF("#b9cad5", 7),
  cloud: PUFF("#a9bcc8", 1),
  rain: PUFF("#9db2c0", -5) + `<path d="M16 34l-2 7M25 34l-2 7M34 34l-2 7" stroke="#3f9fe0" stroke-width="3" stroke-linecap="round"/>`,
  storm: PUFF("#8499a8", -5) + `<path d="M26 25l-7 10h6l-3 9 9-12h-6l4-7z" fill="#ffb02e"/>`,
  snow: PUFF("#9db2c0", -5) + `<g fill="#6fb6e8"><circle cx="15" cy="35" r="2.4"/><circle cx="24" cy="41" r="2.4"/><circle cx="33" cy="35" r="2.4"/></g>`,
  fog: `<path d="M9 17h30M14 25h25M9 33h26" stroke="#a9bcc8" stroke-width="4.5" stroke-linecap="round"/>`,
  wind: `<path d="M8 20h21a5 5 0 1 0-5-5M8 28h28a5 5 0 1 1-5 5M8 36h13" stroke="#7fa3b8" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
};
const CONDITIONS = {
  sunny: ["sun", "Sunny"], "clear-night": ["sun", "Clear"], partlycloudy: ["partly", "Partly cloudy"], cloudy: ["cloud", "Cloudy"],
  rainy: ["rain", "Rain"], pouring: ["rain", "Heavy rain"], lightning: ["storm", "Storms"], "lightning-rainy": ["storm", "Storms"],
  snowy: ["snow", "Snow"], "snowy-rainy": ["snow", "Sleet"], hail: ["snow", "Hail"], fog: ["fog", "Fog"],
  windy: ["wind", "Windy"], "windy-variant": ["wind", "Windy"], exceptional: ["storm", "Severe"],
};

/** The sky from a Home Assistant weather entity: clear, partly, overcast, or null if it can't say. */
function skyOf(weather) {
  const cover = weather?.attributes?.cloud_coverage, is = weather?.state;
  if (!is || ["unavailable", "unknown"].includes(is)) return null;
  if (typeof cover === "number") return cover <= 15 ? "clear" : cover <= 75 ? "partly" : "overcast";
  if (["sunny", "clear-night", "windy"].includes(is)) return "clear";
  if (["partlycloudy", "windy-variant"].includes(is)) return "partly";
  return is === "exceptional" ? null : "overcast";
}

class WeatherStation5107Card extends HTMLElement {
  static getStubConfig() { return {}; }
  static getConfigForm() {
    return {
      schema: [
        { name: "name", selector: { text: {} } },
        { name: "weather", selector: { entity: { filter: { domain: "weather" } } } },
      ],
      computeLabel: (field) => (field.name === "weather" ? "Weather service, for the clouds and forecast" : "Name"),
    };
  }

  setConfig(config) {
    this._config = config || {};
    this._hassSeen = null;
    this._earlier = this._asked = null;
    if (this._hass) this.hass = this._hass;
  }

  getCardSize() { return 9; }
  getGridOptions() { return { columns: 12, min_columns: 6 }; }

  set hass(hass) {
    this._hass = hass;
    if (!this._config) return;
    if (!this._root) this._build();
    const ids = this._find(hass);
    this._askEarlier(ids.pressure);
    // Redraw only when one of our own readings, or the sun, has changed.
    this._weather = this._findWeather(hass);
    this._followForecast();
    const seen = [...Object.values(ids), "sun.sun", this._weather].map((id) => hass.states[id]);
    if (this._hassSeen?.length === seen.length && seen.every((s, i) => s === this._hassSeen[i])) return;
    this._hassSeen = seen;
    this._ids = ids;
    this._draw();
  }

  _find(hass) {
    const ids = {};
    for (const entity of Object.values(hass.entities || {})) {
      if (entity.platform !== "weather_station_5107" || !(entity.translation_key in READINGS)) continue;
      if (this._config.device_id && entity.device_id !== this._config.device_id) continue;
      ids[entity.translation_key] ??= entity.entity_id;
    }
    for (const [key, others] of Object.entries(READINGS)) {
      const guess = [key, ...others].map((k) => `sensor.weather_station_${k}`).find((id) => hass.states[id]);
      if (!ids[key] && guess) ids[key] = guess;
      if (this._config.entities?.[key]) ids[key] = this._config.entities[key];
    }
    return ids;
  }

  /** The chosen weather service, or the home one. With several and no choice, don't guess: it could be another town's. */
  _findWeather(hass) {
    if (this._config.weather) return this._config.weather;
    const all = Object.keys(hass.states).filter((id) => id.startsWith("weather."));
    return ["weather.forecast_home", "weather.home"].find((id) => all.includes(id)) || (all.length === 1 ? all[0] : undefined);
  }

  connectedCallback() { if (this._root) this._followForecast(); }
  disconnectedCallback() { this._stopForecast(); }

  _stopForecast() {
    this._following?.stop?.();
    this._following = null;
  }

  /** Home Assistant sends the forecast now, and again whenever it changes. */
  async _followForecast() {
    const id = this._weather, can = this._hass?.states[id]?.attributes?.supported_features || 0;
    const type = can & 1 ? "daily" : can & 4 ? "twice_daily" : null, key = type && `${id} ${type}`;
    const was = this._following;
    // No key can mean the service is only away for a moment, as in a restart.
    if (!key || was?.key === key || !this.isConnected || !this._hass.connection?.subscribeMessage) return;
    if (this._retry?.key === key && Date.now() < this._retry.at) return;
    this._stopForecast();
    if (was) this._drawForecast(null);
    const mine = this._following = { key };
    try {
      const stop = await this._hass.connection.subscribeMessage((msg) => {
        if (this._following === mine) this._drawForecast(msg.forecast);
      }, { type: "weather/subscribe_forecast", forecast_type: type, entity_id: id });
      if (this._following === mine) mine.stop = stop;
      else stop();
    } catch (err) {
      if (this._following === mine) this._following = null;
      this._retry = { key, at: Date.now() + 60000 };
    }
  }

  _drawForecast(forecast) {
    const zone = this._hass.config?.time_zone, lang = this._hass.locale?.language || this._hass.language;
    const dayOf = (when) => when.toLocaleDateString("en-CA", { timeZone: zone }), today = dayOf(new Date()), days = new Map();
    for (const part of forecast || []) {
      const when = new Date(part.datetime), date = dayOf(when);
      if (date < today) continue;
      if (!days.has(date)) days.set(date, { when });
      const day = days.get(date), night = part.is_daytime === false;
      if (night) day.low = part.temperature;
      else { day.high = part.temperature; day.low ??= part.templow; }
      if (!night || !day.condition) day.condition = part.condition;
      if (typeof part.uv_index === "number") day.uv = Math.max(day.uv ?? 0, part.uv_index);
    }
    const five = [...days].slice(0, 5), deg = (t) => (typeof t === "number" ? `${Math.round(t)}°` : "");
    this._forecast.hidden = !five.length;
    this._forecast.querySelector(".days").replaceChildren(...five.map(([date, day]) => {
      const [icon, word] = CONDITIONS[day.condition] || ["cloud", ""], el = document.createElement("span");
      el.innerHTML = `<b></b><svg viewBox="0 0 48 48" aria-hidden="true">${DAYS[icon]}</svg><span class="uv"></span><span class="sky"></span><span class="range"></span>`;
      const put = (s, text) => { el.querySelector(s).textContent = text; };
      put("b", date === today ? "Today" : day.when.toLocaleDateString(lang, { weekday: "short", timeZone: zone }));
      put(".uv", day.uv === undefined ? "" : `UV ${Math.round(day.uv)}`);
      put(".sky", word);
      put(".range", [deg(day.high), deg(day.low)].filter(Boolean).join(" / "));
      return el;
    }));
  }

  /** Every five minutes, look up what the pressure was three hours ago. */
  async _askEarlier(id) {
    const now = Date.now(), start = now - 3 * HOUR;
    if (!id || !this._hass.callWS || (this._asked?.id === id && now - this._asked.at < 300000)) return;
    const asked = this._asked = { id, at: now };
    let earlier = null;
    try {
      const past = await this._hass.callWS({
        type: "history/history_during_period", start_time: new Date(start).toISOString(),
        entity_ids: [id], minimal_response: true, no_attributes: true,
      });
      const first = (past[id] || []).find((p) => !Number.isNaN(parseFloat(p.s)));
      // The first one may have been set before the three hours began.
      earlier = { value: first ? parseFloat(first.s) : NaN, at: first ? Math.max(start, (first.lu || 0) * 1000) : now };
    } catch (err) { /* No history in this Home Assistant, so no barometer tile. */ }
    if (this._asked !== asked) return;
    this._earlier = earlier;
    if (this._ids) this._draw();
  }

  /** Rising, Falling or Steady over three hours, or "" when it's too soon to tell. */
  _trend() {
    const s = this._state("pressure"), now = s ? parseFloat(s.state) : NaN;
    if (Number.isNaN(now) || !this._earlier) return "";
    const { value, at } = this._earlier, hours = Math.min(3, (Date.now() - at) / HOUR);
    // Under an hour is too short. A huge jump means the unit was changed.
    if (!(hours >= 1) || Math.abs(now / value - 1) > 0.15) return "";
    const change = (now - value) * (this._num("pressure") / now) * (3 / hours);
    return Math.abs(change) < 1 ? "Steady" : change > 0 ? "Rising" : "Falling";
  }

  _build() {
    this._root = this.attachShadow({ mode: "open" });
    this._root.innerHTML = `<style>${STYLE}</style><ha-card>
      <div class="scene">${SCENE}<button class="hero"><span class="title"></span><span class="temp"></span><span class="feels"></span></button></div>
      <div class="quip"></div><div class="tiles"></div></ha-card>`;
    this._$ = (s) => this._root.querySelector(s);
    this._tiles = {};
    const tile = (id, icon, label, key) => {
      const el = document.createElement("button");
      el.className = "tile";
      el.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">${ICONS[icon]}</svg><span><span class="label"></span><span class="value"></span><span class="note"></span></span>`;
      el.querySelector(".label").textContent = label;
      el.addEventListener("click", () => this._more(key));
      this._$(".tiles").append(el);
      this._tiles[id] = { el, key };
    };
    tile("inside", "sofa", "Inside", "indoor_temperature");
    tile("humidity", "drop", "Humidity", "outdoor_humidity");
    tile("wind", "compass", "Wind", "wind_speed");
    tile("rain", "rain", "Rain today", "rain_24h");
    tile("pressure", "gauge", "Pressure", "pressure");
    tile("trend", "trend", "Barometer", "pressure");
    tile("uv", "uv", "UV index", "uv_index");
    this._forecast = document.createElement("button");
    this._forecast.className = "tile forecast";
    this._forecast.hidden = true;
    this._forecast.innerHTML = `<span class="label">5-day forecast</span><span class="days"></span>`;
    this._forecast.addEventListener("click", () => this._more(null, this._weather));
    this._$(".tiles").append(this._forecast);
    this._$(".hero").addEventListener("click", () => this._more("outdoor_temperature"));
  }

  _more(key, entityId = this._ids[key]) {
    if (!entityId) return;
    this.dispatchEvent(new CustomEvent("hass-more-info", {
      detail: { entityId }, bubbles: true, composed: true,
    }));
  }

  _state(key) {
    const s = this._hass.states[this._ids[key]];
    return s && !["unavailable", "unknown", ""].includes(s.state) ? s : null;
  }
  _text(key) {
    const s = this._state(key);
    if (!s) return "";
    if (this._hass.formatEntityState) return this._hass.formatEntityState(s);
    return `${s.state} ${s.attributes.unit_of_measurement || ""}`.trim();
  }
  /** Reading in °C, km/h, mm or hPa, whatever Home Assistant displays. */
  _num(key) {
    const s = this._state(key), v = s ? parseFloat(s.state) : NaN;
    if (Number.isNaN(v)) return null;
    const to = {
      "°F": (x) => (x - 32) / 1.8, K: (x) => x - 273.15,
      mph: (x) => x * 1.609344, "m/s": (x) => x * 3.6, kn: (x) => x * 1.852, "ft/s": (x) => x * 1.09728,
      in: (x) => x * 25.4, cm: (x) => x * 10, inHg: (x) => x * 33.8639, mmHg: (x) => x * 1.33322, kPa: (x) => x * 10, psi: (x) => x * 68.9476,
    }[s.attributes.unit_of_measurement];
    return to ? to(v) : v;
  }

  _light() {
    const sun = this._hass.states["sun.sun"], up = sun?.attributes?.elevation;
    if (typeof up === "number") return up > 6 ? "day" : up > -6 ? "dusk" : "night";
    const h = new Date().getHours();
    return h >= 8 && h < 17 ? "day" : h >= 6 && h < 20 ? "dusk" : "night";
  }

  _draw() {
    const n = (k) => this._num(k), temp = n("outdoor_temperature"), light = this._light();
    const wind = n("wind_speed") ?? 0, gust = Math.max(n("wind_gust") ?? 0, wind);
    const wet = (n("rain_1h") ?? 0) > 0, snow = wet && temp !== null && temp <= 1;
    const pressure = n("pressure"), asleep = temp === null && n("indoor_temperature") === null;
    // The station's own rain comes first, then the weather service. Pressure can't say: it falls with altitude.
    const sky = wet ? "overcast" : skyOf(this._hass.states[this._weather]);
    const gray = sky === "overcast";
    const scene = this._$(".scene");
    scene.className = ["scene", light, gray && "gray", sky, wet && "wet",
      snow ? "snowy" : wet && "rainy", temp !== null && temp < 10 && "cold", temp !== null && temp > 14 && "warm",
      gust >= 30 && "windy", asleep && "asleep"].filter(Boolean).join(" ");
    scene.style.setProperty("--spin", wind > 0 ? `${Math.max(0.35, 9 / Math.sqrt(wind) - 0.8).toFixed(2)}s` : "0s");
    // Limp when calm, straight out from about 28 km/h (15 knots), like a real one.
    scene.style.setProperty("--limp", `${(78 * (1 - Math.min(1, Math.sqrt(wind / 28)))).toFixed(0)}deg`);
    scene.style.setProperty("--flap", `${Math.max(0.3, 2.2 - wind / 15).toFixed(2)}s`);
    scene.style.setProperty("--sway", `${Math.max(0.7, 5 - gust / 10).toFixed(2)}s`);
    this._$(".moonlit").setAttribute("d", moonPath(moonPhase(Date.now())));

    this._$(".title").textContent = this._config.name || "Outside";
    this._$(".temp").textContent = this._text("outdoor_temperature") || "--";
    const feels = this._text("feels_like");
    this._$(".feels").textContent = feels ? `Feels like ${feels}` : "";
    this._$(".quip").textContent = this._quip({ temp, light, wet, snow, gust, asleep, overcast: sky === "overcast" });

    const set = (id, value, note = "") => {
      const { el } = this._tiles[id];
      el.hidden = !value;
      el.querySelector(".value").textContent = value;
      el.querySelector(".note").textContent = note;
    };
    const both = (a, b) => [a, b].filter(Boolean).join(", ");
    const dir = this._state("wind_direction")?.state, gusts = this._text("wind_gust");
    const inside = this._text("indoor_humidity"), hour = this._text("rain_1h");
    set("inside", this._text("indoor_temperature"), inside && `${inside} humidity`);
    const dew = this._text("dew_point");
    set("humidity", this._text("outdoor_humidity"), dew && `Dew point ${dew}`);
    set("wind", this._text("wind_speed"), both(dir && `From ${dir}`, gusts && `gusts ${gusts}`));
    set("rain", this._text("rain_24h"), wet && hour ? `${hour} this hour` : "");
    set("pressure", this._text("pressure"));
    const trend = this._trend();
    set("trend", trend);
    for (const word of ["Rising", "Falling", "Steady"]) {
      this._$(`.${word.toLowerCase()}`).toggleAttribute("hidden", word !== trend);
    }
    const uv = n("uv_index");
    set("uv", this._text("uv_index"), uv === null ? "" : uv < 3 ? "Low" : uv < 6 ? "Moderate" : uv < 8 ? "High" : uv < 11 ? "Very high" : "Extreme");

    const point = POINTS.indexOf(dir);
    this._$(".post").toggleAttribute("hidden", point < 0);
    if (point >= 0) {
      // The sock blows away from the wind, east to the right, and looks shorter when it's coming or going.
      const across = -Math.sin(point * Math.PI / 8), side = across < -0.01 ? -1 : 1;
      this._$(".sock").style.transform = `scaleX(${(side * Math.max(0.6, Math.abs(across))).toFixed(2)})`;
      // The needle and the vane point to where the wind comes from. The vane is seen side on.
      this._$(".needle").style.transform = `rotate(${point * 22.5}deg)`;
      this._$(".vane").style.transform = point > 0 && point < 8 ? "scaleX(-1)" : "";
    }
    if (pressure !== null) {
      this._$(".dial").style.transform = `rotate(${Math.max(-115, Math.min(115, (pressure - 1013) * 3))}deg)`;
    }
  }

  _quip({ temp, light, wet, snow, gust, asleep, overcast }) {
    if (asleep) return "The station is having a nap. No readings just now.";
    if (snow) return "Cold and wet out there. Cocoa weather!";
    if (wet) return "Lovely weather for ducks!";
    if (gust >= 50) return "Hold on to your hat!";
    if (gust >= 30) return "A fine day to fly a kite.";
    if (temp === null) return "All cozy inside.";
    if (temp <= 0) return "Brr! Bundle up, buttercup.";
    if (temp >= 32) return "Toasty! Time for something with ice in it.";
    if (overcast) return light === "night" ? "Tucked in under the clouds. Sleep tight!" : "A soft gray day. Good for tea and a book.";
    if (light === "night") return temp > 14 ? "The fireflies are out. Sweet dreams!" : "Sleep tight, the stars are on duty.";
    if (light === "dusk") return "What a pretty sky.";
    if (temp < 10) return "Crisp and bright. Sweater weather!";
    if (temp < 18) return "Fresh air, happy trees.";
    return "It's gorgeous out. Go and enjoy it!";
  }
}

if (!customElements.get(TYPE)) {
  customElements.define(TYPE, WeatherStation5107Card);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: TYPE,
    name: "5107 Weather Station",
    description: "A cheerful little scene that follows your weather station.",
    preview: true,
    documentationURL: "https://github.com/elleonblanco/WeatherStation5107",
  });
}
