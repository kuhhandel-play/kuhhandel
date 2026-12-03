import React from 'react';

/* A cartoon farm behind the home page and the portrait start screen: warm sky, rolling hills, a barn and
   silo, a wooden fence, trees, hay. One static SVG, nothing animated. It is cropped to fill (slice), so it
   never stretches; the portrait frame is the same drawing zoomed on the barn. */
export function FarmScene({ tall }: { tall?: boolean }) {
    return <svg className="k-farm-svg" viewBox={tall ? '600 -280 480 960' : '0 0 1600 800'} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
        <defs>
            <linearGradient id="fa-sky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffd79a" />
                <stop offset="62%" stopColor="#ffe9c2" />
                <stop offset="100%" stopColor="#f8e4b4" />
            </linearGradient>
            <linearGradient id="fa-field" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8cbe63" />
                <stop offset="100%" stopColor="#4a7f38" />
            </linearGradient>
            <linearGradient id="fa-hill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#a2ce78" />
                <stop offset="100%" stopColor="#74a95a" />
            </linearGradient>
            <linearGradient id="fa-barn" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#c65c3e" />
                <stop offset="100%" stopColor="#9a442f" />
            </linearGradient>
        </defs>
        <rect x="-400" y="-700" width="2400" height="1500" fill="url(#fa-sky)" />
        <circle cx="1330" cy="120" r="58" fill="#fff3cf" opacity=".85" />
        <circle cx="1330" cy="120" r="88" fill="#fff3cf" opacity=".25" />
        <g fill="#fffaf0" opacity=".9">
            <ellipse cx="300" cy="130" rx="66" ry="30" />
            <ellipse cx="352" cy="114" rx="44" ry="25" />
            <ellipse cx="252" cy="116" rx="38" ry="21" />
            <ellipse cx="880" cy="96" rx="52" ry="24" />
            <ellipse cx="926" cy="84" rx="36" ry="19" />
        </g>
        {/* hills */}
        <path d="M0 366c150-86 270-88 400-24 116 56 236 50 366-16 130-66 274-58 414 8 80 37 168 54 260 56v410H0z" fill="url(#fa-hill)" />
        <path d="M0 414c170-68 300-48 430 8 126 54 262 44 392-12 132-57 286-44 428 16 40 15 78 24 110 28v346H0z" fill="url(#fa-field)" />
        {/* barn */}
        <g>
            <path d="M668 300l128-74 128 74v240H668z" fill="url(#fa-barn)" stroke="#7d3524" strokeWidth="6" strokeLinejoin="round" />
            <path d="M646 306l150-86 150 86-12 18-138-80-138 80z" fill="#8c3f2c" stroke="#6f2f20" strokeWidth="5" strokeLinejoin="round" />
            <rect x="752" y="396" width="88" height="144" rx="5" fill="#f7e6c4" stroke="#7d3524" strokeWidth="6" />
            <path d="M752 396l88 144M840 396l-88 144" stroke="#7d3524" strokeWidth="6" />
            <rect x="788" y="330" width="48" height="42" rx="4" fill="#f7e6c4" stroke="#7d3524" strokeWidth="5" />
            <path d="M812 330v42M788 351h48" stroke="#7d3524" strokeWidth="4" />
        </g>
        {/* silo */}
        <g>
            <rect x="948" y="330" width="82" height="210" rx="7" fill="#e3d7bf" stroke="#8a7a5f" strokeWidth="6" />
            <path d="M948 330c0-34 18-54 41-54s41 20 41 54z" fill="#b4533a" stroke="#7d3524" strokeWidth="6" strokeLinejoin="round" />
            <path d="M948 384h82M948 438h82M948 492h82" stroke="#c8ba9d" strokeWidth="5" />
        </g>
        {/* fence */}
        <g stroke="#8a5a2c" strokeWidth="7" strokeLinecap="round">
            <path d="M0 560h1600M0 604h1600" />
        </g>
        <g fill="#bd8549" stroke="#8a5a2c" strokeWidth="5">
            {Array.from({ length: 20 }).map((_, i) => <rect key={i} x={i * 82 + 10} y="528" width="18" height="98" rx="5" />)}
        </g>
        {/* trees */}
        <g>
            <rect x="196" y="396" width="24" height="112" rx="9" fill="#7a4a24" />
            <circle cx="208" cy="360" r="66" fill="#3f7a3f" />
            <circle cx="164" cy="392" r="46" fill="#4b8a46" />
            <circle cx="250" cy="388" r="48" fill="#4b8a46" />
            <rect x="1396" y="402" width="24" height="108" rx="9" fill="#7a4a24" />
            <circle cx="1408" cy="366" r="62" fill="#3f7a3f" />
            <circle cx="1456" cy="396" r="44" fill="#4b8a46" />
            <circle cx="1360" cy="394" r="46" fill="#4b8a46" />
        </g>
        {/* hay */}
        <g stroke="#b98c33" strokeWidth="5">
            <ellipse cx="470" cy="690" rx="62" ry="44" fill="#e8c46a" />
            <ellipse cx="470" cy="690" rx="38" ry="28" fill="none" />
            <ellipse cx="544" cy="716" rx="48" ry="34" fill="#eccd7c" />
            <ellipse cx="544" cy="716" rx="30" ry="21" fill="none" />
            <ellipse cx="1180" cy="704" rx="56" ry="40" fill="#e8c46a" />
            <ellipse cx="1180" cy="704" rx="35" ry="25" fill="none" />
        </g>
        {/* grass tufts */}
        <g stroke="#3f7440" strokeWidth="6" strokeLinecap="round" opacity=".7">
            <path d="M90 740c7-19 12-26 21-33M118 748c5-17 12-26 19-31M640 762c7-19 12-26 21-33M668 770c5-17 12-26 19-31M1040 752c7-19 12-26 21-33M1500 736c7-19 12-26 21-33" />
        </g>
    </svg>;
}
