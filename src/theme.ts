export const colors = {
  background: '#121212',
  surface: '#1e1e1e',
  surfacePressed: '#2b2b2b',
  // The active one of several choices on a surface.
  selectedTool: '#3f4a42',
  border: '#343434',
  // Behind a message that covers the screen.
  scrim: 'rgba(0, 0, 0, 0.88)',

  text: '#ffffff',
  textMuted: '#a9b0ad',
  accent: '#4caf50',
  error: '#ff8a80',

  // The core is the band, or the velvet of the closed crowns.
  crowns: {
    bronze: {
      top: '#d99a6c',
      bottom: '#8d5524',
      core: '#f0c29c',
      outline: '#f7dcc4',
    },
    silver: {
      top: '#dfe6eb',
      bottom: '#8593a0',
      core: '#f5f8fa',
      outline: '#ffffff',
    },
    gold: {
      top: '#ffd54f',
      bottom: '#ef8f00',
      core: '#ffecb3',
      outline: '#fff3c4',
    },
    emerald: {
      top: '#69e29b',
      bottom: '#0f8a52',
      core: '#c8f7dc',
      outline: '#e3fcee',
    },
    diamond: {
      top: '#8fe3ff',
      bottom: '#1f7fd6',
      core: '#d3f3ff',
      outline: '#effbff',
    },
    ruby: {
      top: '#ffd54f',
      bottom: '#ef8f00',
      core: '#d81b45',
      outline: '#fff3c4',
    },
    legend: {
      top: '#ffd54f',
      bottom: '#ef8f00',
      core: '#8e24aa',
      outline: '#fff8dc',
    },
  },
  // Every crown that is not earned yet, whatever its own colors are.
  crownLocked: {
    top: '#5c5c5c',
    bottom: '#3a3a3a',
    core: '#747474',
    outline: '#8c8c8c',
  },
  // One for each level, from easy to hard.
  difficulty: ['#81c784', '#d4e157', '#ffca28', '#ff8f3d', '#ff5a52'],
  flameLit: {
    top: '#ffb300',
    bottom: '#f4511e',
    core: '#ffd54f',
    outline: '#fff3c4',
  },
  flameOut: {
    top: '#6b6b6b',
    bottom: '#4a4a4a',
    core: '#8b8b8b',
    outline: '#b5b5b5',
  },
  tacticCamera: {
    top: '#7fdb84',
    bottom: '#2a7d33',
    lens: '#0f2e16',
    flash: '#ffd54f',
    outline: '#eafbe9',
  },

  squareLight: '#ffffdd',
  squareDark: '#86a666',
  // Drawn on top of a square, so they work on light and dark ones.
  lastMove: 'rgba(0, 155, 199, 0.41)',
  selected: 'rgba(20, 85, 30, 0.5)',
  hint: 'rgba(255, 170, 0, 0.6)',
  bestMove: '#1565c0',
  legalTarget: 'rgba(20, 60, 20, 0.35)',
  dropTarget: '#ffffff',
  // The marks for a right and a wrong move, with the icon and ring on top.
  moveCorrect: '#2e7d32',
  moveWrong: '#d32f2f',
  onMoveBadge: '#ffffff',

  evaluationWhite: '#f2f2f2',
  evaluationBlack: '#4a4a4a',
};

export const fonts = {
  medium: 'Outfit_500Medium',
  bold: 'Outfit_700Bold',
};
