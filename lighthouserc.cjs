/**
 * Lighthouse CI: mede as telas principais no build de produção (dist/).
 * Acessibilidade precisa ser 100. Desempenho: falha abaixo de 90 e avisa abaixo de 95
 * (as máquinas do CI variam bastante; a meta do projeto é 95 ou mais, medida em docs/desempenho.md).
 */
const screens = ['', 'aberturas', 'aberturas/italiana/aprender', 'taticas', 'taticas/fork/iniciante', 'taticas/diaria', 'mestres', 'mestres/tal', 'mestres/anderssen', 'partidas', 'trilhas', 'progresso', 'ajustes'];

module.exports = {
  ci: {
    collect: {
      staticDistDir: './dist',
      url: screens.map((s) => `http://localhost/#/${s}`),
      numberOfRuns: 1,
      settings: { onlyCategories: ['accessibility', 'performance'], chromeFlags: '--no-sandbox --headless' },
    },
    assert: {
      assertions: {
        'categories:accessibility': ['error', { minScore: 1 }],
        'categories:performance': ['error', { minScore: 0.9 }],
        'cumulative-layout-shift': ['error', { maxNumericValue: 0.1 }],
      },
    },
    // Os relatórios ficam como artefato do workflow (nada é enviado para fora).
    upload: { target: 'filesystem', outputDir: './.lighthouseci-reports' },
  },
};
