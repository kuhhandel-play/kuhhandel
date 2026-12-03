/* One animal family for the home strip: flat vector heads, one outline weight, one light source
   (highlight top-left), warm palette. Order matches IMGS: rooster, goose, cat, dog, sheep, goat,
   donkey, buffalo, cow, horse. */
import React from 'react';

const OL = '#5b3a1c';       // the single outline colour
const EYE = '#3a2210';
const INK = '#6b3f1d';

const S = { stroke: OL, strokeWidth: 2, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

function Eyes({ y, dx, r = 2.5 }: { y: number; dx: number; r?: number }) {
    return <>
        <ellipse cx={32 - dx} cy={y} rx={r} ry={r * 1.12} fill={EYE} />
        <ellipse cx={32 + dx} cy={y} rx={r} ry={r * 1.12} fill={EYE} />
        <circle cx={32 - dx - 0.9} cy={y - 1} r={0.85} fill="#fff" opacity=".92" />
        <circle cx={32 + dx - 0.9} cy={y - 1} r={0.85} fill="#fff" opacity=".92" />
    </>;
}

function Shine({ cx = 24, cy = 21, rx = 8, ry = 5 }: { cx?: number; cy?: number; rx?: number; ry?: number }) {
    return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#fff" opacity=".16" transform={`rotate(-24 ${cx} ${cy})`} />;
}

function Ears({ y, dx, rx, ry, rot, fill, inner }: { y: number; dx: number; rx: number; ry: number; rot: number; fill: string; inner?: string }) {
    return <>
        <ellipse cx={32 - dx} cy={y} rx={rx} ry={ry} fill={fill} {...S} transform={`rotate(${rot} ${32 - dx} ${y})`} />
        <ellipse cx={32 + dx} cy={y} rx={rx} ry={ry} fill={fill} {...S} transform={`rotate(${-rot} ${32 + dx} ${y})`} />
        {inner ? <>
            <ellipse cx={32 - dx} cy={y} rx={rx * .55} ry={ry * .55} fill={inner} transform={`rotate(${rot} ${32 - dx} ${y})`} />
            <ellipse cx={32 + dx} cy={y} rx={rx * .55} ry={ry * .55} fill={inner} transform={`rotate(${-rot} ${32 + dx} ${y})`} />
        </> : null}
    </>;
}

function Horse() {
    const fur = '#c98a4c';
    return <>
        <path d="M23 14L19 4l10 6z" fill={fur} {...S} />
        <path d="M41 14L45 4l-10 6z" fill={fur} {...S} />
        <path d="M32 11c-7 0-11 5-11 12v11c0 8 5 13 11 13s11-5 11-13V23c0-7-4-12-11-12z" fill={fur} {...S} />
        <path d="M32 8c7 0 11 4 12 10-4-3-7-4-12-4s-8 1-12 4C21 12 25 8 32 8z" fill="#7d4a1e" {...S} />
        <Shine cy={22} />
        <Eyes y={27} dx={6.5} />
        <ellipse cx="32" cy="43" rx="7.5" ry="5.5" fill="#f2dcbb" {...S} />
        <ellipse cx="29" cy="43" rx="1.2" ry="1.6" fill={INK} />
        <ellipse cx="35" cy="43" rx="1.2" ry="1.6" fill={INK} />
        <path d="M28 47c2 1.5 6 1.5 8 0" stroke={INK} strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </>;
}

function Cow() {
    return <>
        <path d="M18 19c-4-2-6-5-5-9 3 0 6 4 8 7z" fill="#e9dcc2" {...S} />
        <path d="M46 19c4-2 6-5 5-9-3 0-6 4-8 7z" fill="#e9dcc2" {...S} />
        <Ears y={26} dx={14} rx={5.2} ry={3.2} rot={-16} fill="#e7d3b4" inner="#e8a7a0" />
        <path d="M32 14c-8 0-14 5-14 13v5c0 9 6 15 14 15s14-6 14-15v-5c0-8-6-13-14-13z" fill="#f8f0e1" {...S} />
        <path d="M22 21c4-2 7 0 7 4 0 3-4 5-7 3-2-2-2-5 0-7z" fill="#4b3a2e" />
        <path d="M40 27c3-2 6 0 5 3s-5 3-6 1 0-3 1-4z" fill="#4b3a2e" />
        <Shine cx={25} cy={22} rx={7} ry={4} />
        <Eyes y={26} dx={8} />
        <ellipse cx="32" cy="42" rx="10.5" ry="7.5" fill="#efb6ab" {...S} />
        <ellipse cx="28" cy="42" rx="1.3" ry="1.8" fill="#96514a" />
        <ellipse cx="36" cy="42" rx="1.3" ry="1.8" fill="#96514a" />
        <path d="M28 46c2 1.6 6 1.6 8 0" stroke="#96514a" strokeWidth="1.3" fill="none" strokeLinecap="round" />
    </>;
}

function Buffalo() {
    const fur = '#6f6259';
    return <>
        <path d="M17 20C10 18 5 12 6 6c6 0 12 6 14 12z" fill="#e5dac4" {...S} />
        <path d="M47 20c7-2 12-8 11-14-6 0-12 6-14 12z" fill="#e5dac4" {...S} />
        <Ears y={29} dx={15} rx={5.4} ry={3.2} rot={-8} fill="#5c514a" />
        <path d="M32 14c-9 0-15 6-15 14v4c0 10 7 16 15 16s15-6 15-16v-4c0-8-6-14-15-14z" fill={fur} {...S} />
        <path d="M25 14c2-3 12-3 14 0-3 2-11 2-14 0z" fill="#4e443d" />
        <Shine cx={25} cy={23} rx={7} ry={4} />
        <Eyes y={28} dx={8} />
        <ellipse cx="32" cy="43" rx="9.5" ry="7" fill="#8d7f74" {...S} />
        <ellipse cx="28.5" cy="42" rx="1.3" ry="1.8" fill="#3b322c" />
        <ellipse cx="35.5" cy="42" rx="1.3" ry="1.8" fill="#3b322c" />
    </>;
}

function Donkey() {
    const fur = '#b9a897';
    return <>
        <path d="M24 19L17 3l11 7z" fill={fur} {...S} />
        <path d="M40 19L47 3 36 10z" fill={fur} {...S} />
        <path d="M25 17l-4-9 6 5z" fill="#e0b3ab" />
        <path d="M39 17l4-9-6 5z" fill="#e0b3ab" />
        <path d="M32 16c-6 0-10 4-10 10v9c0 8 4 12 10 12s10-4 10-12v-9c0-6-4-10-10-10z" fill={fur} {...S} />
        <Shine cx={26} cy={22} rx={6} ry={4} />
        <Eyes y={27} dx={6} />
        <ellipse cx="32" cy="42" rx="7" ry="5.2" fill="#f1e6d4" {...S} />
        <ellipse cx="29.5" cy="42" rx="1.1" ry="1.5" fill={INK} />
        <ellipse cx="34.5" cy="42" rx="1.1" ry="1.5" fill={INK} />
    </>;
}

function Goat() {
    const fur = '#f2e4c8';
    return <>
        <path d="M27 15C25 9 21 5 16 4c3 3 5 6 6 11z" fill="#cdb894" {...S} />
        <path d="M37 15c2-6 6-10 11-11-3 3-5 6-6 11z" fill="#cdb894" {...S} />
        <Ears y={28} dx={15} rx={5.6} ry={3} rot={-14} fill="#e8d5b2" inner="#d8b79a" />
        <path d="M32 15c-6 0-10 5-10 11v9c0 7 4 12 10 12s10-5 10-12v-9c0-6-4-11-10-11z" fill={fur} {...S} />
        <Shine cx={26} cy={22} rx={6} ry={4} />
        <Eyes y={28} dx={6.5} />
        <ellipse cx="32" cy="44" rx="6" ry="4.4" fill="#f9f1de" {...S} />
        <path d="M32 47c-1 0-4 5-4 8s2 4 4 4 4-1 4-4-3-8-4-8z" fill="#e6d3ae" {...S} />
        <ellipse cx="30" cy="44" rx="1" ry="1.4" fill={INK} />
        <ellipse cx="34" cy="44" rx="1" ry="1.4" fill={INK} />
    </>;
}

function Sheep() {
    const wool = '#fbf6ea';
    return <>
        <circle cx="32" cy="16" r="7.5" fill={wool} {...S} />
        <circle cx="22" cy="21" r="6.5" fill={wool} {...S} />
        <circle cx="42" cy="21" r="6.5" fill={wool} {...S} />
        <circle cx="18" cy="30" r="5.5" fill={wool} {...S} />
        <circle cx="46" cy="30" r="5.5" fill={wool} {...S} />
        <Ears y={30} dx={13} rx={4.6} ry={2.6} rot={-22} fill="#e3c9a6" />
        <ellipse cx="32" cy="33" rx="10.5" ry="12.5" fill="#f0dcc0" {...S} />
        <Shine cx={27} cy={28} rx={5} ry={3.4} />
        <Eyes y={31} dx={5.5} />
        <ellipse cx="32" cy="41" rx="3.4" ry="2.6" fill="#c9a184" {...S} />
    </>;
}

function Dog() {
    const fur = '#d99a55';
    return <>
        <path d="M20 21c-6 0-9 6-9 12s3 10 6 10 5-5 5-10z" fill="#a86a30" {...S} />
        <path d="M44 21c6 0 9 6 9 12s-3 10-6 10-5-5-5-10z" fill="#a86a30" {...S} />
        <path d="M32 14c-8 0-13 5-13 13v5c0 9 6 15 13 15s13-6 13-15v-5c0-8-5-13-13-13z" fill={fur} {...S} />
        <Shine cx={25} cy={22} rx={7} ry={4} />
        <Eyes y={27} dx={7} />
        <ellipse cx="32" cy="41" rx="8" ry="6.5" fill="#f2dfc4" {...S} />
        <ellipse cx="32" cy="38" rx="3.2" ry="2.4" fill={EYE} />
        <path d="M32 40v2M32 42c-1.4 1.6-3.4 1.4-4 0M32 42c1.4 1.6 3.4 1.4 4 0" stroke={INK} strokeWidth="1.3" fill="none" strokeLinecap="round" />
    </>;
}

function Cat() {
    const fur = '#e8a862';
    return <>
        <path d="M21 19L18 8l10 6z" fill={fur} {...S} />
        <path d="M43 19L46 8 36 14z" fill={fur} {...S} />
        <path d="M22 17l-2-6 5 3z" fill="#e8a7a0" />
        <path d="M42 17l2-6-5 3z" fill="#e8a7a0" />
        <path d="M32 16c-8 0-14 6-14 14s6 14 14 14 14-6 14-14-6-14-14-14z" fill={fur} {...S} />
        <Shine cx={25} cy={22} rx={6} ry={4} />
        <Eyes y={29} dx={6.5} r={2.8} />
        <path d="M32 35l-2.6-1.8h5.2z" fill="#d4736b" />
        <path d="M32 35v2M32 37c-1 1.2-2.6 1-3.2 0M32 37c1 1.2 2.6 1 3.2 0" stroke={INK} strokeWidth="1.2" fill="none" strokeLinecap="round" />
        <path d="M20 33h-7M20 36h-7M44 33h7M44 36h7" stroke={OL} strokeWidth="1.1" strokeLinecap="round" opacity=".75" />
    </>;
}

function Goose() {
    return <>
        <circle cx="32" cy="29" r="14" fill="#fbf7ef" {...S} />
        <Shine cx={26} cy={22} rx={7} ry={4.4} />
        <Eyes y={26} dx={6} r={2.3} />
        <path d="M23 34h18c0 6.4-4.4 9.6-9 9.6s-9-3.2-9-9.6z" fill="#eb9a3f" {...S} />
        <path d="M23 37h18" stroke="#c4762a" strokeWidth="1.3" strokeLinecap="round" />
    </>;
}

function Rooster() {
    return <>
        <path d="M23 16c0-4.4 3.4-6.6 5.4-4.4C29.4 7 34.6 7 35.6 11.6 37.6 9.4 41 11.6 41 16z" fill="#d33b2e" {...S} />
        <circle cx="32" cy="27" r="14" fill="#d4693a" {...S} />
        <Shine cx={26} cy={22} rx={6} ry={3.6} />
        <Eyes y={25} dx={6.5} r={2.4} />
        <path d="M32 37c-1.8 0-3 .8-3 2.2s1.2 2.4 3 2.4 3-1 3-2.4-1.2-2.2-3-2.2z" fill="#c8362b" {...S} />
        <path d="M26.5 30h11l-5.5 7.5z" fill="#f0b429" {...S} />
    </>;
}

const ART = [Rooster, Goose, Cat, Dog, Sheep, Goat, Donkey, Buffalo, Cow, Horse];

export function AnimalArt({ a }: { a: number }) {
    const A = ART[a % ART.length];
    return <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
        <g transform="translate(32 32) scale(1.2) translate(-32 -32)"><A /></g>
    </svg>;
}
