// A single stroke drawn from left to right inside the approval ring.
export const seal = {
  v: "5.9.0",
  fr: 30,
  ip: 0,
  op: 25,
  w: 48,
  h: 48,
  assets: [],
  layers: [
    {
      ty: 4,
      ind: 1,
      ip: 0,
      op: 25,
      st: 0,
      sr: 1,
      ks: {
        o: { k: 100 },
        r: { k: 0 },
        p: { k: [0, 0] },
        a: { k: [0, 0] },
        s: { k: [100, 100] },
      },
      shapes: [
        {
          ty: "sh",
          ks: {
            a: 0,
            k: {
              v: [
                [9, 24],
                [20, 34],
                [39, 13],
              ],
              i: [
                [0, 0],
                [0, 0],
                [0, 0],
              ],
              o: [
                [0, 0],
                [0, 0],
                [0, 0],
              ],
              c: false,
            },
          },
        },
        {
          ty: "st",
          c: { k: [1, 1, 1, 1] },
          o: { k: 100 },
          w: { k: 4 },
          lc: 2,
          lj: 2,
        },
        {
          ty: "tm",
          s: { k: 0 },
          e: {
            a: 1,
            k: [
              {
                t: 0,
                s: [0],
                e: [100],
                i: { x: [0.3], y: [1] },
                o: { x: [0.3], y: [0] },
              },
              { t: 21, s: [100] },
            ],
          },
          o: { k: 0 },
          m: 1,
        },
      ],
    },
  ],
};
