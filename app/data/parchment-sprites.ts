// Գեներացված է scripts/parchment3d/render-sprites.mjs-ով. ձեռքով չփոխել։
// Մագաղաթի նկարների դիրքերը՝ կադրի լայնության տոկոսով (cqw). h՝ համակարգիչ, v՝ հեռախոս։
export const PARCHMENT_SPRITES = {
  "h": {
    "height": 67.009,
    "travel": 79.286,
    "paper": {
      "x": 5.952,
      "y": 17.827,
      "w": 88.095,
      "h": 34.259
    },
    "sprites": {
      "paper": {
        "src": "/parchment/h-paper.webp",
        "x": 5.822,
        "y": 17.922,
        "w": 88.356,
        "h": 34.075
      },
      "roller-a": {
        "src": "/parchment/h-roller-a.webp",
        "x": 1.37,
        "y": 2.511,
        "w": 9.132,
        "h": 62.043
      },
      "roller-b": {
        "src": "/parchment/h-roller-b.webp",
        "x": 89.498,
        "y": 2.511,
        "w": 9.132,
        "h": 62.043
      },
      "ribbon": {
        "src": "/parchment/h-ribbon.webp",
        "x": 43.151,
        "y": 32.934,
        "w": 13.699,
        "h": 3.539
      },
      "tails": {
        "src": "/parchment/h-tails.webp",
        "x": 45.32,
        "y": 34.817,
        "w": 8.961,
        "h": 10.274
      },
      "seal-left": {
        "src": "/parchment/h-seal-left.webp",
        "x": 47.203,
        "y": 32.306,
        "w": 3.253,
        "h": 5.479
      },
      "seal-right": {
        "src": "/parchment/h-seal-right.webp",
        "x": 49.543,
        "y": 32.135,
        "w": 3.253,
        "h": 5.651
      }
    }
  },
  "v": {
    "height": 133.674,
    "travel": 108.962,
    "paper": {
      "x": 17.283,
      "y": 8.532,
      "w": 62.589,
      "h": 119.454
    },
    "sprites": {
      "paper": {
        "src": "/parchment/v-paper.webp",
        "x": 17.581,
        "y": 8.279,
        "w": 62.047,
        "h": 119.907
      },
      "roller-a": {
        "src": "/parchment/v-roller-a.webp",
        "x": 1.953,
        "y": 2.977,
        "w": 96.093,
        "h": 11.07
      },
      "roller-b": {
        "src": "/parchment/v-roller-b.webp",
        "x": 1.953,
        "y": 122.512,
        "w": 96.093,
        "h": 10.977
      },
      "ribbon": {
        "src": "/parchment/v-ribbon.webp",
        "x": 46.698,
        "y": 5.674,
        "w": 3.721,
        "h": 16.279
      },
      "tails": {
        "src": "/parchment/v-tails.webp",
        "x": 42.977,
        "y": 13.581,
        "w": 10.791,
        "h": 12.465
      },
      "seal-left": {
        "src": "/parchment/v-seal-left.webp",
        "x": 45.209,
        "y": 10.512,
        "w": 3.907,
        "h": 6.698
      },
      "seal-right": {
        "src": "/parchment/v-seal-right.webp",
        "x": 48,
        "y": 10.326,
        "w": 4,
        "h": 6.884
      }
    }
  }
} as const;

// Ինչ է անում այս ֆայլը. մագաղաթի նկարների չափերն ու դիրքերը. կարդում է parchment-situations.tsx-ը։
