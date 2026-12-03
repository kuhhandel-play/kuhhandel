import React from 'react';

/* Cartoon farm behind the home page and the portrait start screen. One static drawing, two framings:
   wide for landscape (barn on the left, silo on the right, fence along the bottom) and tall for the
   portrait start screen (sky, sun and clouds on top, barn in the bottom third). Nothing animated, no
   scrim over the drawing itself: the panels and the title plates carry their own dark green. */

function Defs({ p }: { p: string }) {
    return <defs>
        <linearGradient id={p + '-sky'} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffc272" />
            <stop offset="48%" stopColor="#ffdda4" />
            <stop offset="100%" stopColor="#fff2d2" />
        </linearGradient>
        <linearGradient id={p + '-hill'} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#b6e07c" />
            <stop offset="100%" stopColor="#7cbb4c" />
        </linearGradient>
        <linearGradient id={p + '-field'} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7cc44d" />
            <stop offset="100%" stopColor="#42882c" />
        </linearGradient>
        <linearGradient id={p + '-barn'} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ea6a44" />
            <stop offset="100%" stopColor="#c33d24" />
        </linearGradient>
        <linearGradient id={p + '-roof'} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#c2361f" />
            <stop offset="100%" stopColor="#8f1f0d" />
        </linearGradient>
        <linearGradient id={p + '-silo'} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#e9eff0" />
            <stop offset="55%" stopColor="#cfd9da" />
            <stop offset="100%" stopColor="#a9b6b8" />
        </linearGradient>
    </defs>;
}

/* unit barn: roof apex at (0,0), 480 wide, 400 tall */
function Barn({ p, x, y, s }: { p: string; x: number; y: number; s: number }) {
    return <g transform={`translate(${x} ${y}) scale(${s})`}>
        <path d="M-248 156 L0 0 L248 156 Z" fill={`url(#${p}-roof)`} stroke="#fff8ea" strokeWidth="14" strokeLinejoin="round" />
        <rect x="-204" y="156" width="408" height="244" fill={`url(#${p}-barn)`} />
        <rect x="-204" y="156" width="408" height="18" fill="#fff8ea" />
        <rect x="-204" y="156" width="18" height="244" fill="#fff8ea" />
        <rect x="186" y="156" width="18" height="244" fill="#fff8ea" />
        <rect x="-32" y="66" width="64" height="46" rx="4" fill="#fff8ea" />
        <rect x="-24" y="74" width="48" height="30" rx="2" fill="#7d3a17" />
        <rect x="-72" y="248" width="144" height="152" rx="4" fill="#fff8ea" />
        <rect x="-62" y="258" width="124" height="142" fill="#8e3a1c" />
        <path d="M-62 258 L62 400 M62 258 L-62 400" stroke="#fff8ea" strokeWidth="12" />
    </g>;
}

/* unit silo: dome at (0,0), 120 wide, 340 tall */
function Silo({ p, x, y, s }: { p: string; x: number; y: number; s: number }) {
    return <g transform={`translate(${x} ${y}) scale(${s})`}>
        <rect x="-58" y="34" width="116" height="300" fill={`url(#${p}-silo)`} stroke="#8e9b9d" strokeWidth="4" />
        <path d="M-58 40 A58 46 0 0 1 58 40 Z" fill="#eef4f5" stroke="#8e9b9d" strokeWidth="4" />
        <rect x="-58" y="120" width="116" height="12" fill="#9daaac" />
        <rect x="-58" y="232" width="116" height="12" fill="#9daaac" />
    </g>;
}

function Tree({ x, y, s, dark }: { x: number; y: number; s: number; dark?: boolean }) {
    const leaf = dark ? '#3f8a2c' : '#57a637';
    const leaf2 = dark ? '#4f9c36' : '#6cbc45';
    return <g transform={`translate(${x} ${y}) scale(${s})`}>
        <rect x="-11" y="-40" width="22" height="120" rx="6" fill="#8a5a2e" />
        <circle cx="-34" cy="-60" r="44" fill={leaf} />
        <circle cx="34" cy="-56" r="40" fill={leaf} />
        <circle cx="0" cy="-96" r="48" fill={leaf2} />
        <circle cx="-14" cy="-58" r="30" fill={leaf2} />
    </g>;
}

function Fence({ y, from, to }: { y: number; from: number; to: number }) {
    const posts = [];
    for (let x = from; x <= to; x += 96) posts.push(x);
    return <g>
        <rect x={from} y={y + 26} width={to - from} height="13" fill="#c98f52" />
        <rect x={from} y={y + 70} width={to - from} height="13" fill="#b87d43" />
        {posts.map((x, i) => <rect key={i} x={x - 9} y={y} width="18" height="120" rx="4" fill="#d9a267" stroke="#a9713a" strokeWidth="3" />)}
    </g>;
}

function Hay({ x, y, r }: { x: number; y: number; r: number }) {
    return <g>
        <circle cx={x} cy={y} r={r} fill="#ecc767" stroke="#c9a13c" strokeWidth="4" />
        <circle cx={x} cy={y} r={r * 0.62} fill="none" stroke="#c9a13c" strokeWidth="4" />
        <circle cx={x} cy={y} r={r * 0.28} fill="none" stroke="#c9a13c" strokeWidth="4" />
    </g>;
}

export function FarmScene({ tall }: { tall?: boolean }) {
    if (tall) {
        const p = 'b';
        return <svg className="k-farm-svg" viewBox="600 -300 480 1040" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
            <Defs p={p} />
            <rect x="300" y="-820" width="1000" height="1340" fill={`url(#${p}-sky)`} />
            <circle cx="1000" cy="-150" r="104" fill="#ffe08a" opacity=".45" />
            <circle cx="1000" cy="-150" r="64" fill="#ffd35c" />
            <g fill="#ffffff">
                <ellipse cx="700" cy="-206" rx="78" ry="34" />
                <ellipse cx="766" cy="-230" rx="50" ry="26" />
                <ellipse cx="640" cy="-232" rx="40" ry="22" />
                <ellipse cx="906" cy="-34" rx="64" ry="28" />
                <ellipse cx="958" cy="-56" rx="42" ry="22" />
            </g>
            <path d="M300 470c90-58 190-62 280-14 86 46 176 40 260-12 78-50 168-44 260 12v420H300z" fill={`url(#${p}-hill)`} />
            <path d="M300 560c110-50 210-38 300 8 84 42 180 36 268-10 80-42 172-32 232 8v300H300z" fill={`url(#${p}-field)`} />
            <Tree x="606" y="556" s={0.84} />
            <Tree x="1076" y="548" s={0.78} dark />
            <Barn p={p} x={840} y={412} s={0.72} />
            <g fill="#ffffff" opacity=".9">
                <circle cx="676" cy="700" r="6" />
                <circle cx="1010" cy="722" r="5" />
                <circle cx="660" cy="762" r="5" />
            </g>
            <g fill="#ffd94e">
                <circle cx="676" cy="700" r="3" />
                <circle cx="1010" cy="722" r="2.5" />
                <circle cx="660" cy="762" r="2.5" />
            </g>
        </svg>;
    }
    const p = 'a';
    return <svg className="k-farm-svg" viewBox="0 0 1600 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
        <Defs p={p} />
        <rect x="-500" y="-700" width="2600" height="1400" fill={`url(#${p}-sky)`} />
        <circle cx="1400" cy="150" r="92" fill="#ffe08a" opacity=".45" />
        <circle cx="1400" cy="150" r="58" fill="#ffd35c" />
        <g fill="#ffffff">
            <ellipse cx="300" cy="118" rx="88" ry="36" />
            <ellipse cx="368" cy="94" rx="56" ry="28" />
            <ellipse cx="240" cy="96" rx="44" ry="22" />
            <ellipse cx="960" cy="100" rx="64" ry="30" />
            <ellipse cx="1014" cy="80" rx="42" ry="22" />
        </g>
        <path d="M0 280c140-80 280-84 420-20 120 54 250 46 380-16 140-66 300-58 460 12 90 40 190 58 340 60v484H0z" fill={`url(#${p}-hill)`} />
        <path d="M0 360c180-60 340-46 500 8 140 46 300 38 460-10 120-36 240-30 640 26v416H0z" fill={`url(#${p}-field)`} />
        <Tree x="1078" y="338" s={1.3} />
        <Tree x="1560" y="352" s={1.2} dark />
        <Barn p={p} x={620} y={168} s={1.15} />
        <Silo p={p} x={1352} y={170} s={1} />
        <Hay x={906} y={702} r={44} />
        <Hay x={1016} y={716} r={34} />
        <Fence y={640} from={-40} to={1660} />
        <g fill="#ffffff" opacity=".8">
            <circle cx="700" cy="700" r="8" />
            <circle cx="760" cy="748" r="6" />
            <circle cx="600" cy="742" r="6" />
            <circle cx="1300" cy="720" r="7" />
            <circle cx="1380" cy="756" r="5" />
        </g>
        <g fill="#ffd94e">
            <circle cx="700" cy="700" r="4" />
            <circle cx="760" cy="748" r="3" />
            <circle cx="600" cy="742" r="3" />
            <circle cx="1300" cy="720" r="3.5" />
            <circle cx="1380" cy="756" r="2.5" />
        </g>
    </svg>;
}
