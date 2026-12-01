# MONTE QUEBRA-CABEÇA — Documentação de Instalação e Execução

O **MONTE QUEBRA-CABEÇA** é um módulo completo integrado ao **BRINQUE COM JOGOS**, desenvolvido com **React + TypeScript + Tailwind CSS**, **Node.js + Express**, **Canvas API** (peças recortadas em formato real de quebra-cabeça com encaixes macho/fêmea) e **SQLite** com persistência de imagens em disco.

## Recursos Principais

- **Tela Inicial**: seleção/criação de jogador, atalhos para Jogar, Galeria de Imagens, Cadastrar Imagem, Ranking, Regras do Jogo, retomada de partidas interrompidas e pódio de melhores jogadores.
- **Galeria e Gestão de Imagens**: 6 imagens de demonstração pré-cadastradas + upload persistente validado (`JPG`, `JPEG`, `PNG`, `WEBP` com verificação de assinatura binária), edição, ativação/desativação e exclusão.
- **Tamanhos de 4 × 4 (16 peças) até 50 × 50 (2.500 peças)**: presets rápidos, dificuldades (`Fácil`, `Médio`, `Difícil`, `Personalizado`) e seleção independente de linhas e colunas.
- **Peças em Formato Real de Quebra-Cabeça**: quadro de referência em preto e branco com contornos reais de encaixe + faixa horizontal inferior embaralhada com peças coloridas recortadas no mesmo formato.
- **Otimização e Zoom**: renderização em camadas offscreen no Canvas, zoom de 100% a 600%, arraste quando ampliado, modo de confirmação para celular e paginação/rolagem horizontal fluida até 2.500 peças.
- **Ranking Completo**: ordenação pelo menor tempo de conclusão com filtros por imagem, tema, quantidade de peças, dificuldade e jogador.

## Estrutura do Banco de Dados (`data/jigsaw_puzzle.sqlite`)

- `jogadores` (`id`, `nome`, `data_cadastro`)
- `imagens` (`id`, `nome`, `tema`, `caminho_imagem`, `caminho_miniatura`, `status`, `data_cadastro`)
- `partidas` (`id`, `jogador_id`, `imagem_id`, `linhas`, `colunas`, `total_pecas`, `dificuldade`, `seed`, `tempo_segundos`, `data_inicio`, `data_conclusao`, `status`)
- `pecas_partida` (`id`, `partida_id`, `linha_original`, `coluna_original`, `posicao_embaralhada`, `status_encaixe`)

Arquivos enviados pelos usuários são gravados com nomes seguros (UUID) em `data/puzzle_uploads/`.

## Instalação e Execução Local

```bash
# 1. Instalar dependências
npm install

# 2. Executar em modo desenvolvimento (porta 3000)
npm run dev

# 3. Executar testes unitários (regras do quebra-cabeça + banco SQLite)
npx --yes tsx --test src/utils/jigsawEngine.test.ts server/jigsawDb.test.ts

# 4. Verificar tipagem e gerar build de produção
npm run lint
npm run build
NODE_ENV=production npm start
```
