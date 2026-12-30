export default function Sky() {
  return (
    <svg
      className="ny-sky"
      viewBox="0 0 1000 800"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden
    >
      <defs>
        <radialGradient id="ny-halo">
          <stop stopColor="#ffdf99" stopOpacity=".28" />
          <stop offset=".38" stopColor="#ffcf85" stopOpacity=".10" />
          <stop offset="1" stopColor="#ffbd82" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ny-trail">
          <stop stopColor="#ffe6b8" stopOpacity=".1" />
          <stop offset="1" stopColor="#ffe6b8" />
        </linearGradient>
        <linearGradient id="ny-haze" x2="0" y2="1">
          <stop stopColor="#120f2f" stopOpacity="0" />
          <stop offset=".78" stopColor="#b75f94" />
          <stop offset="1" stopColor="#ffd49e" />
        </linearGradient>
        <pattern
          id="ny-stars"
          width="237"
          height="239"
          patternUnits="userSpaceOnUse"
        >
          {Array.from({ length: 45 }, (_, i) => (
            <circle
              key={i}
              cx={(i * 173) % 237}
              cy={(i * i * 47) % 239}
              r={(i % 3) * 0.45 + 0.4}
              fill="#fff6df"
              opacity={0.25 + (i % 5) * 0.15}
            />
          ))}
          <path d="M88 62l2 7 6 2-6 2-2 8-2-8-6-2 6-2Z" fill="#ffdcaa" />
        </pattern>
        <pattern
          id="ny-windows"
          width="27"
          height="37"
          patternUnits="userSpaceOnUse"
        >
          <path fill="#ffcf9e" d="M2 4h3v5H2zM18 22h3v5h-3zM10 22h3v5h-3z" />
          <path
            fill="#f0a6d8"
            opacity=".45"
            d="M18 4h3v5h-3zM2 14h3v5H2zM10 31h3v5h-3z"
          />
        </pattern>
        <g id="ny-city">
          {[0, 1].map((layer) => (
            <g key={layer}>
              {Array.from({ length: 45 }, (_, i) => {
                const h =
                  20 + (((i + layer * 7) ** 2 * 19) % 97) * (layer ? 0.65 : 1);
                return (
                  <g
                    key={i}
                    transform={`translate(${i * 23 - layer * 9} ${700 - h})`}
                  >
                    {i % 4 === 0 && (
                      <path d="M6 1v-8h5v-21h1V-7h6v8" fill="#201938" />
                    )}
                    <rect
                      width="27"
                      height={h}
                      fill={layer ? "#130f29" : "#422747"}
                    />
                    <rect
                      width="24"
                      height={h}
                      fill="url(#ny-windows)"
                      opacity={0.25 + (i % 5) * 0.13}
                    />
                  </g>
                );
              })}
            </g>
          ))}
        </g>
      </defs>
      <rect width="1000" height="700" fill="url(#ny-haze)" />
      <rect width="1000" height="660" fill="url(#ny-stars)" />
      <g transform="translate(600 135)">
        <circle r="120" fill="url(#ny-halo)" />
        <path
          d="M-14 -22 A27 27 0 1 0 26 5 A25 25 0 0 1 -14 -22Z"
          fill="#ffedc5"
        />
        <path
          d="M12 -18l1.4 6 5 1-5 1.5L12 -4l-1.5-5.5-5-1.5 5-1Z"
          fill="#fff2cf"
        />
      </g>
      {[0, 1, 2].map((i) => (
        <g
          key={i}
          transform={`translate(${290 + i * 169} ${124 - i * 36}) rotate(145)`}
        >
          <g className="ny-meteor" style={{ animationDelay: -i * 2.9 + "s" }}>
            <path d="M-122 0L0 -1V1Z" fill="url(#ny-trail)" />
            <circle r="2" fill="#fff1c9" />
          </g>
        </g>
      ))}
      {[
        [295, 200],
        [710, 260],
        [825, 128],
        [157, 365],
        [395, 119],
        [674, 453],
      ].map(([x, y], i) => (
        <g
          key={x}
          transform={`translate(${x} ${y}) scale(${0.55 + (i % 3) * 0.23})`}
        >
          <g
            className="ny-sparks"
            style={{ animationDelay: -i * 0.79 + "s" }}
            stroke={["#ffc4d9", "#ffe2a6", "#b4d8ff"][i % 3]}
            strokeLinecap="round"
          >
            {Array.from({ length: 42 }, (_, j) => (
              <path
                key={j}
                strokeWidth={(j % 3) + 1}
                transform={`rotate(${(j * 360) / 42}) scale(${0.6 + ((j * j) % 7) * 0.066})`}
                d="M0 28v3m0 9v24m0 8v3m0 6v1"
              />
            ))}
          </g>
        </g>
      ))}
      <path
        d="M0 665Q120 585 285 634T650 624T1000 627V700H0Z"
        fill="#522643"
        opacity=".48"
      />
      <use href="#ny-city" />
      <use
        href="#ny-city"
        transform="translate(0 1400) scale(1 -1)"
        opacity=".45"
      />
      {Array.from({ length: 100 }, (_, i) => (
        <path
          key={i}
          stroke="#fdacac"
          opacity=".32"
          d={`M${(i * 179) % 1000} ${702 + ((i * i) % 97)}h${8 + (i % 23)}`}
        />
      ))}
    </svg>
  );
}
