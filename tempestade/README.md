# Lúmen • Tempestade
[Jogar a prévia](https://maria621.github.io/lumen-rpg/tempestade/)

Explore três ilhas ou entre diretamente na Prova dos Cinco. Cada vitória na prova libera uma bênção para o duelo seguinte. A campanha também permite enfrentar os guardiões por turnos.

- Use WASD ou as setas. Na arena, arraste para se mover, pressione Espaço para esquivar e Q para liberar uma onda. Cristais recuperam vida e recarregam a onda.
- No mapa, clique no chão, nos personagens ou no objetivo. Procure o cofre escondido de Teo e memorize a ordem das runas.
- A campanha é salva em um banco IndexedDB exclusivo da prévia. O menu permite exportar e importar o progresso. A prova é independente. O login remoto está desativado nesta edição.

Nesta pasta, execute `npm ci`, `npm test` e `npm run build`. Sirva a pasta dist por HTTP. Com Playwright e Chromium instalados, execute `python tests/browser.py` para validar a campanha com WebGL e renderização por software.
