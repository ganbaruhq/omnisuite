# Inter

`inter-latin-vietnamese.woff2` is Inter 4.001 from [Google Fonts](https://github.com/google/fonts/tree/main/ofl/inter) (license: [OFL.txt](OFL.txt)), cut down to the Latin and Vietnamese letters and kept in **one file** so that every letter renders at the same height. Both variable axes (`opsz`, `wght`) and the features Fontsource's files have are kept. Other alphabets still come from Fontsource.

To rebuild it from `Inter[opsz,wght].ttf`:

```sh
uvx --from 'fonttools[woff]' pyftsubset 'Inter[opsz,wght].ttf' --flavor=woff2 --output-file=inter-latin-vietnamese.woff2 \
  --layout-features=kern,mark,mkmk,ccmp,locl,calt,frac,numr,dnom,pnum,tnum \
  --unicodes=U+0000-017F,U+01A0-01B0,U+02BB,U+02BC,U+02C6,U+02DA,U+02DC,U+0300-0304,U+0306-030C,U+031B,U+0323,U+0329,U+1E80-1E85,U+1E9E,U+1EA0-1EF9,U+2000-206F,U+20AB,U+20AC,U+2122,U+2190-2193,U+2212,U+2215,U+2248,U+2260,U+2264,U+2265,U+FEFF,U+FFFD
```
