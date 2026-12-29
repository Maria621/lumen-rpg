# Lúmen · O Farol das Marés

[**Jogar agora**](https://maria621.github.io/lumen-rpg/) · [Captura no celular](docs/celular.jpg) · [Testes e publicação](https://github.com/Maria621/lumen-rpg/actions)

![Lúmen, uma ilha de fantasia com moinho, cabana e farol](docs/capa.jpg)

O último barco ainda está no mar e uma névoa apagou o farol. Escolha quem vai guiar a frota de volta. Esta aventura curta para um jogador reúne quatro missões, um enigma, um baú escondido e dois confrontos por turnos.

| Personagem | Vida inicial | Ataque | Estilo |
| --- | ---: | ---: | --- |
| Lia, guardiã | 38 | 7 | Resiste a mais golpes |
| Cael, arcanista | 28 | 10 | Causa mais dano |
| Yuri, patrulheiro | 33 | 9 | Equilibra ataque e resistência |

## Primeiros passos

Toque no nome de Mira ou no objetivo no alto da tela. Para explorar, clique no chão ou use as setas. A fonte recupera a vida. Quando um inimigo preparar um golpe pesado, defender reduz o dano a um ponto e dobra o próximo ataque.

![Imagem da ilha em jogo](docs/ilha.jpg)

| Comando | Teclado | Mouse ou toque |
| --- | --- | --- |
| Andar | WASD ou setas | Chão |
| Seguir a missão | E | Objetivo no topo |
| Abrir inventário | I | Bolsa |
| Consultar tarefas | J | Missões |
| Configurar som ou exportar | Esc durante exploração | Menu |
| Girar e mudar o zoom | Tab e Enter | Botões no canto direito |

## Progresso

O IndexedDB guarda uma aventura por perfil de navegador nesta origem. O jogo grava o herói, a posição, a vida, as poções, as flores, o baú e a etapa da campanha. O nível e os equipamentos de missão são derivados da etapa. O combate em andamento é temporário. Reabrir o jogo volta ao último ponto salvo antes da batalha.

Use **Menu → Exportar progresso** para baixar um JSON. No outro aparelho, selecione **Importar progresso** na tela inicial. Confirme a substituição apenas depois de conferir o personagem e o nível. A limpeza dos dados do site pode apagar o registro local. Não há conta ou sincronização em nuvem.

## Desenvolvimento

Requer Node.js 24, npm, Python 3.12 para o servidor local e um navegador moderno.

```sh
npm ci
npm run build
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Abra [localhost:8000](http://127.0.0.1:8000). Execute a compilação novamente após editar os arquivos. A pasta gerada inclui a licença MIT do Three.js.

| Módulo | Decisão de projeto |
| --- | --- |
| [game.js](src/game.js) | Regras de combate, recompensas e validação de arquivos sem dependência da interface. |
| [path.js](src/path.js) | Busca em largura numa grade com oito direções. Cada segmento é verificado contra os obstáculos principais. |
| [models.js](src/models.js) | Modelos originais compostos de geometria 3D. Partes estáticas são agrupadas para reduzir chamadas de desenho. |
| [view.js](src/view.js) | Three.js, projeção ortográfica, iluminação, animação e conversão de cliques em coordenadas da ilha. |
| [software.js](src/software.js) | Quando o WebGL 2 está indisponível, o processador desenha os mesmos triângulos com buffer de profundidade. Esse modo reduz a resolução e dispensa sombras dinâmicas. |
| [storage.js](src/storage.js) | Transações em IndexedDB. A confirmação de gravação ocorre ao concluir a transação. |
| [main.js](src/main.js) | Diálogos, eventos, movimento, som e atualização do painel. |

## Verificação

```sh
npm test
npm run build
python -m pip install playwright==1.62.0
python -m playwright install chromium
python tests/browser.py
```

Os testes de regras percorrem a campanha com os três heróis. O teste de interface usa o Chromium com toque simulado nos dois modos gráficos, conclui a aventura, verifica a recuperação após recarregar a página e importa o arquivo exportado. O GitHub Actions testa cada pull request e publica a pasta dist no GitHub Pages quando a branch main passa nas verificações.
