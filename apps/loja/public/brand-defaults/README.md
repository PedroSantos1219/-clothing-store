# brand-defaults/

Assets neutros usados pelo site quando não existe versão de marca personalizada.
Ficam commitados no repositório público e servem como fallback.

## Como personalizar para uma marca real

Copia o ficheiro correspondente para `apps/loja/public/brand/` (pasta ao lado,
git-ignored) com o **mesmo nome relativo**. O script `prebuild` deste projecto
detecta e copia a versão personalizada para a posição final servida pelo site.

Exemplo:

```
public/brand-defaults/favicon.svg          # neutro, no repo
public/brand/favicon.svg                   # o teu real, git-ignored
public/favicon.svg                         # gerado no prebuild, git-ignored
```

Se `public/brand/favicon.svg` não existir, o script copia o default neutro.
Assim o site nunca fica sem favicon nem sequer em ambientes limpos.

## Que ficheiros aqui vivem

- `favicon.svg` — ícone do separador do browser (32×32 lógico, SVG escala).
- `apple-touch-icon.svg` — ícone iOS quando adicionado ao ecrã inicial.
- `og/default.svg` — imagem por defeito para partilhas em redes sociais (1200×630).

Adiciona novos assets conforme forem precisos (ex: `logo-header.svg`,
`hero-mobile.jpg`). Basta pôr aqui a versão neutra e replicar a estrutura em
`brand/` para overrides.
