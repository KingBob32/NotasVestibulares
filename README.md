# Notas & Vestibulares

Painel para comparar notas de vestibulares e analisar os resultados oficiais do
**PISM/UFJF**, do **PASES/UFV** e do **Seriado UFMG** no ciclo 2025–2027.

O app roda localmente (`http://localhost:3000`) e também publicado no GitHub
Pages: <https://kingbob32.github.io/NotasVestibulares/>. Não há login, banco de
dados, analytics nem serviços externos — tudo é estático e as notas digitadas
ficam no `localStorage` do navegador.

## O que tem no app

Quatro abas, uma para cada vestibular:

- **PISM (UFJF)** — dados oficiais do Módulo I + calculadora dos módulos.
- **PASES (UFV)** — dados oficiais da fase 1 + calculadora do RFP.
- **Seriado UFMG** — dados oficiais do resultado + calculadora das etapas.
- **ENEM** — calculadora; sem base de dados (0 registros).

A aba ENEM começa zerada porque ainda não há uma base real dela. A calculadora
continua funcionando, mas os gráficos e o resumo só aparecem quando existir uma
base.

Dentro de **PISM** existem duas visões:

1. **Resultado do Módulo I** (padrão): estatísticas do total publicado,
   distribuição por faixa de 4 pontos, tabela “quantos tiraram cada faixa”,
   busca pelo nome/inscrição e sua posição.
2. **Calculadora**: soma os três módulos do triênio, com os pesos ×2, ×3 e ×5.

Dentro de **PASES** existem duas visões:

1. **Fase 1 — resultado** (padrão): estatísticas da 1ª etapa, distribuição das
   notas RFP1, tabela “quantos tiraram cada nota”, busca pelo seu nome/inscrição
   e sua posição em relação aos demais candidatos.
2. **Calculadora RFP**: soma RFP1 + RFP2 + RFP3. A nota da 1ª etapa é
   compartilhada com a visão da fase 1.

Dentro de **Seriado UFMG** também existem duas visões:

1. **Resultado** (padrão): estatísticas da nota total, distribuição por faixa de
   1 ponto, tabela “quantos tiraram cada faixa”, busca pelo nome/inscrição e sua
   posição.
2. **Calculadora**: combina as quatro parcelas do ciclo (E1, E2, D1 e D2).

## As duas notas do PDF do PASES

No PDF oficial do PASES cada candidato aparece assim:

```
Mateus Marques Alvim, 37.00, 18.50
```

- **37,00** é a nota da prova de conhecimentos (0 a 50).
- **18,50** é a nota final da 1ª etapa (RFP1, 0 a 25), que é `37 × 0,5`.

O app usa a **segunda nota (RFP1)** como métrica principal, porque é ela que
entra na soma do RFP final:

```
RFP = RFP1 (0–25) + RFP2 (0–35) + RFP3 (0–40)
```

A nota da prova continua visível no gráfico, na tabela e na busca como
referência (`RFP1 × 2`).

## As notas do PDF do Seriado

O PDF do Seriado traz três colunas numéricas por candidato:

```
INSCRIÇÃO  NOME                              OBJETIVA  DISCURSIVA  TOTAL
2514138    ABINIELLEN GUIMARAES BEZERRA DIAS  18,00      1,60       40,00
```

- **Objetiva**: total da parte objetiva (0 a 45).
- **Discursiva**: total da parte discursiva (0 a 4).
- **Total**: nota do Seriado em uma escala de 0 a 100, calculada como
  `(objetiva + discursiva) ÷ 49 × 100`.

O app usa o **total** como métrica principal. As notas 0,00 (8.486 candidatos,
possivelmente ausentes) ficam fora da análise por padrão; existe uma opção para
incluí-las.

## As notas do Módulo I do PISM

O PISM/UFJF não publica um PDF do resultado: o site oficial lista os candidatos
por letra inicial (A–Z). Cada página traz, por candidato:

```
AARON AMORIM HAIUT   00001-26   101,00
```

- **101,00** é o total publicado (“Tot.Pts.”), em uma escala de **0 a 240**.
- Esse total é a nota do módulo (**0 a 120**) multiplicada por **2**.

O app usa o **total publicado (0–240)** como métrica principal e mostra a nota
do módulo (total ÷ 2) como referência. Ao digitar o total na aba Resultado, a
calculadora recebe automaticamente o Módulo 1 com metade do valor. As notas 0
(3.770 candidatos, possivelmente ausentes) ficam fora por padrão; existe uma
opção para incluí-las.

## Requisitos

- Node.js 20.9 ou superior
- npm

## Como rodar

```bash
npm install
npm run dev
```

Abra <http://localhost:3000>.

Para gerar a versão de produção (site estático em `out/`):

```bash
npm run build
npm run preview
```

O `npm run build` exporta o site para `out/`. O `npm run preview` serve essa
pasta em <http://localhost:4173>.

## Publicação no GitHub Pages

O deploy é automático: todo push na branch `main` dispara o workflow
`.github/workflows/deploy.yml`, que builda o projeto e publica o conteúdo de
`out/` no GitHub Pages.

O build do Pages usa `NEXT_PUBLIC_BASE_PATH=/NotasVestibulares` para que os
arquivos apontem para `https://kingbob32.github.io/NotasVestibulares/`. Sem essa
variável (como no `npm run dev`), o app continua na raiz `/`.

Se o site ficar em outro endereço, ajuste a variável no workflow e o `basePath`
em `next.config.mjs`.

Configuração já aplicada neste repositório: **Settings → Pages → Source =
GitHub Actions**, com o repositório público (contas gratuitas não publicam Pages
a partir de repositórios privados — se ele voltar a ser privado, o deploy para).

## Base oficial do PISM/UFJF

O arquivo `data/pism.json` contém **22.055 candidatos** extraídos do site
oficial `https://processoseletivo.ufjf.br/2026/notaspism1_posrecurso/`
(resultado do Módulo I após recursos, triênio 2025–2027):

- 18.285 candidatos com total maior que zero
- 3.770 candidatos com total 0

Cada registro tem:

```json
{
  "id": "00001-26",
  "name": "AARON AMORIM HAIUT",
  "final": 101,
  "module": 50.5,
  "situacao": "",
  "motivoExclusao": ""
}
```

- `final`: total publicado no módulo (0 a 240), `module × 2`
- `module`: nota bruta do módulo (0 a 120)
- `situacao` e `motivoExclusao`: campos do site (vazios nesta publicação)

### Estatísticas do Módulo I (total > 0)

| Medida | Valor |
| --- | --- |
| Candidatos considerados | 18.285 |
| Menor total | 3,5 |
| Maior total | 213,0 |
| Média | 83,86 |
| Mediana | 80,0 |
| Faixa mais comum | 76–79,9 (784 candidatos) |
| P25 | 55,5 |
| P75 | 108,5 |
| P90 | 134,0 |
| Desvio padrão | 36,84 |

### Regerar a base do PISM

```bash
py -X utf8 scripts/scrape-pism-ufjf.py
```

O script baixa as 26 páginas (A–Z), extrai o bloco `var testdata`, remove
duplicatas por inscrição e grava `data/pism.json`. Não há dependência externa
além da biblioteca padrão do Python.

## Base oficial do PASES

O arquivo `data/pases-fase1.json` contém **6.197 candidatos** extraídos do PDF
oficial `NOTAS PASES 2025-2027 FASE1.pdf` (Edital nº 4 – PASES 1/UFV):

- 6.196 candidatos regulares
- 1 candidato sub judice (incluído nos totais e identificado no registro)

Cada registro tem:

```json
{
  "id": "10002025",
  "name": "Abner Jose Albano Ramos",
  "raw": 36,
  "final": 18,
  "subJudice": false
}
```

- `raw`: nota na prova de conhecimentos (0 a 50)
- `final`: nota final da 1ª etapa, o RFP1 (0 a 25), sempre `raw × 0,5`

### Estatísticas da 1ª etapa (RFP1)

| Medida | Valor |
| --- | --- |
| Candidatos | 6.197 |
| Menor RFP1 | 2,5 (prova 5) |
| Maior RFP1 | 24,0 (prova 48) |
| Média | 14,30 |
| Mediana | 14,5 |
| RFP1 mais comum | 16,5 (328 candidatos, prova 33) |
| P25 | 11,5 |
| P75 | 17,0 |
| P90 | 19,0 |
| Desvio padrão | 3,82 |

### Regerar a base do PASES

O app não lê o PDF em tempo de execução; ele lê o JSON. Se precisar refazer a
extração:

```bash
py -m pip install pdfplumber
py -X utf8 scripts/parse-pases-pdf.py "caminho/para/NOTAS PASES 2025-2027 FASE1.pdf" "data/pases-fase1.json"
```

O script valida números de inscrição duplicados e confere se
`raw × 0,5 = final` em todos os registros. O `pdfplumber` é dependência apenas
do script de extração, não do app.

## Base oficial do Seriado UFMG

O arquivo `data/seriado.json` contém **45.588 candidatos** extraídos do PDF
oficial `Resultado_Desempenho_Pos_Recurso_Ordem_Alfabetica_3799326ce8.pdf`
(resultado após recursos, ciclo seriado 2025–2027):

- 37.102 candidatos com nota maior que zero
- 8.486 candidatos com nota 0,00

Cada registro tem:

```json
{
  "id": "2514138",
  "name": "ABINIELLEN GUIMARAES BEZERRA DIAS",
  "objective": 18,
  "discursive": 1.6,
  "final": 40
}
```

- `objective`: total objetivo (0 a 45)
- `discursive`: total discursivo (0 a 4)
- `final`: nota total do Seriado (0 a 100), `(objective + discursive) ÷ 49 × 100`

### Estatísticas do Seriado (notas > 0)

| Medida | Valor |
| --- | --- |
| Candidatos considerados | 37.102 |
| Menor nota | 4,08 |
| Maior nota | 99,59 |
| Média | 53,65 |
| Mediana | 53,27 |
| Faixa mais comum | 52,0–52,9 (1.081 candidatos) |
| P25 | 43,78 |
| P75 | 63,06 |
| P90 | 72,04 |
| Desvio padrão | 13,81 |

### Regerar a base do Seriado

```bash
py -X utf8 scripts/parse-seriado-pdf.py "caminho/para/Resultado_Desempenho_Pos_Recurso_Ordem_Alfabetica.pdf" "data/seriado.json"
```

O script valida inscrições duplicadas, reconstrói as duas células com erro de
planilha (`#VALOR!` e `-`) e confere a fórmula do total. O `pdfplumber` é
dependência apenas do script de extração, não do app.

## Como usar a análise do PISM

1. Abra a aba **PISM** e mantenha **Resultado do Módulo I** selecionada.
2. Digite seu **total publicado** (0 a 240) ou busque pelo nome/inscrição.
3. A posição usa o **total exato**: mostra o percentil, quantos candidatos têm
   exatamente aquele total e quantos estão acima. As pills indicam a faixa e a
   nota do módulo (total ÷ 2).
4. O gráfico agrupa os totais em **faixas de 4 pontos** (por exemplo,
   76–79,9). Passe o mouse, toque em uma barra ou use o controle para ver
   quantos candidatos estão na faixa e a nota média do módulo.
5. Se quiser incluir os candidatos com total 0, marque **Incluir as notas 0 na
   análise** no topo.
6. A tabela **Quantos tiraram cada faixa** mostra a frequência, o percentual
   acumulado, a nota média do módulo e a faixa de posição. Também dá para baixar
   em CSV.
7. O valor digitado preenche o **Módulo 1** da calculadora com metade do total.

## Como usar a análise do PASES

1. Abra a aba **PASES** e mantenha **Fase 1 — resultado** selecionada.
2. Digite sua **RFP1** (a segunda nota do PDF, de 0 a 25) no campo
   **Nota final da 1ª etapa**.
3. Veja na hora:
   - sua posição (faixa, considerando empates);
   - o percentil (percentual de candidatos com nota menor ou igual);
   - quantos candidatos tiraram a mesma nota;
   - quantos estão acima de você.
4. Se não souber a nota, busque pelo **nome** ou **número de inscrição** na
   lista oficial. Ao clicar no resultado, a RFP1 é preenchida automaticamente.
5. No gráfico, passe o mouse, toque em uma barra ou use o controle
   **Selecionar nota** para ver a nota escolhida, quantos candidatos tiraram, o
   percentual, a nota da prova equivalente e a faixa de posição.
6. A tabela **Quantos tiraram cada nota** mostra RFP1, nota da prova,
   frequência, percentual, percentual acumulado e faixa de posição. É possível
   baixar tudo em CSV.

## Como usar a análise do Seriado

1. Abra a aba **Seriado UFMG** e mantenha **Resultado** selecionada.
2. Digite sua **nota total** (0 a 100) ou busque pelo nome/inscrição.
3. A posição usa a **nota exata**: mostra o percentil, quantos candidatos têm
   exatamente aquela nota e quantos estão acima.
4. O gráfico agrupa as notas em **faixas de 1 ponto** (por exemplo, 52,0–52,9).
   Passe o mouse, toque em uma barra ou use o controle para ver quantos
   candidatos estão na faixa e as médias de objetiva e discursiva.
5. Se quiser incluir os candidatos com nota 0,00, marque **Incluir as notas
   0,00 na análise** no topo.
6. A tabela **Quantos tiraram cada faixa** mostra a frequência, o percentual
   acumulado, as médias e a faixa de posição. Também dá para baixar em CSV.

## Quem está na frente

Quando há **até 30 candidatos acima** da sua nota, a análise mostra a lista
**Quem está na frente**, com a posição, o nome, a inscrição e a nota de cada um,
do maior para o menor. Isso vale para o PISM, o PASES e o Seriado.

Exemplo: se você tirou 212,5 no Módulo I do PISM e ficou em 2º, a lista mostra
o candidato de 213,0 que ficou em 1º. Se houver mais de 30 candidatos à frente,
a lista não aparece — só a quantidade (“acima de você”) e a posição.

## Onde ficam os dados

| Dado | Local |
| --- | --- |
| Notas oficiais do PISM Módulo I | `data/pism.json` |
| Notas oficiais do PASES fase 1 | `data/pases-fase1.json` |
| Notas oficiais do Seriado UFMG | `data/seriado.json` |
| ENEM | `data/enem.json` (vazio) |
| Suas notas digitadas | `localStorage` do navegador (`vestibulares:user-values:v1`) |
| Tema claro/escuro | `localStorage` (`vestibulares:theme`) |
| Aba ativa | `localStorage` (`vestibulares:active-exam:v1`) |
| Parâmetros do ENEM | `localStorage` (`vestibulares:enem-bounds:v1`) |

Suas notas nunca saem do navegador. Para apagar tudo, limpe os dados do site
no navegador ou remova as chaves acima pelo DevTools.

## Estrutura

```
app/
  page.js               carrega as bases no servidor e monta o Dashboard
  globals.css           estilos (tema claro/escuro e responsivo)
components/
  Dashboard.js          abas, comparação e persistência local
  PismPanel.js          sub-abas do PISM
  PismAnalysis.js       estatísticas, posição e busca do Módulo I
  PasesPanel.js         sub-abas do PASES
  PasesPhaseOne.js      estatísticas, posição e busca da fase 1
  SeriadoPanel.js       sub-abas do Seriado
  SeriadoAnalysis.js    estatísticas, posição e busca do Seriado
  ScoreHistogram.js     gráfico interativo de distribuição
  AheadList.js          lista de quem está à frente (até 30)
  PismFrequencyTable.js tabela de frequência do PISM + CSV
  PasesFrequencyTable.js tabela de frequência do PASES + CSV
  SeriadoFrequencyTable.js tabela de frequência do Seriado + CSV
  Calculator.js         calculadora das etapas
  GenericExamPanel.js   painel dos vestibulares sem base
lib/
  ahead.js              lista de candidatos com nota acima da sua
  pism.js               distribuição, posição e busca na base do PISM
  pases.js              distribuição, posição e busca na base do PASES
  seriado.js            distribuição, posição e busca na base do Seriado
  exams.js              fórmulas e configuração de cada vestibular
  stats.js              média, mediana, percentis, desvio padrão
  data-server.js        leitura dos JSONs no servidor
data/
  pism.json             base oficial do PISM Módulo I
  pases-fase1.json      base oficial do PASES
  seriado.json          base oficial do Seriado UFMG
scripts/
  scrape-pism-ufjf.py   raspagem e validação do site do PISM
  parse-pases-pdf.py    extração e validação do PDF do PASES
  parse-seriado-pdf.py  extração e validação do PDF do Seriado
```

## Decisões e limitações

- A métrica principal do PASES é a **RFP1 (0–25)**, a segunda nota do PDF,
  porque é a parcela somada no RFP final. A nota da prova (0–50) aparece como
  referência.
- A calculadora do PASES pede **RFP1** e **RFP2** diretamente (notas finais das
  etapas, como no resultado oficial), e calcula o RFP3 a partir do ENEM.
- A métrica principal do Seriado é a **nota total (0–100)** do PDF. O gráfico e
  a tabela agrupam em faixas de 1 ponto; a posição usa a nota exata.
- Os candidatos com nota 0,00 no Seriado ficam fora da análise por padrão para
  não distorcer a média, a mediana e o gráfico. A opção de incluí-los fica no
  topo da aba.
- Duas linhas do PDF do Seriado tinham células com erro de planilha
  (`#VALOR!` e `-`). A parcela ausente foi reconstruída a partir do total.
  Outras duas linhas têm total oficial ligeiramente diferente da fórmula; o
  valor do PDF foi preservado.
- A métrica principal do PISM é o **total publicado do Módulo I (0–240)**,
  que é a nota do módulo (0–120) × 2. O gráfico e a tabela agrupam em faixas de
  4 pontos; a posição usa o total exato. A calculadora recebe `total ÷ 2`.
- Os candidatos com total 0 no PISM ficam fora da análise por padrão para não
  distorcer a média, a mediana e o gráfico. A opção de incluí-los fica no topo
  da aba.
- A base do PISM vem de 26 páginas estáticas (A–Z) do site oficial, que embutem
  o JSON no HTML. Não há PDF. O scraper usa apenas a biblioteca padrão do Python
  e remove duplicatas por inscrição.
- A posição usa ordenação decrescente e mostra a faixa inicial–final em caso de
  empate. O percentil é a proporção de candidatos com nota menor ou igual à sua.
- O candidato sub judice do PASES entra nos totais, mas fica marcado no dado
  (`subJudice: true`).
- As bases são um retrato dos resultados publicados; alterações posteriores do
  edital exigem uma nova extração dos PDFs ou uma nova raspagem do site.
- A aba ENEM continua sem dados (0 registros) até que exista uma base real.
