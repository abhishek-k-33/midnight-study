Fonts for the share images (lib/og/fonts.ts). Static instances from Google Fonts
(Fraunces 144pt SemiBold + Italic, Instrument Sans Medium, IBM Plex Mono Medium),
cut to Latin with fontTools:

  python3 -m fontTools.subset <font>.ttf --output-file=<font>.ttf \
    --unicodes="U+0020-007E,U+00A0-00FF,U+2013-2014,U+2018-201E,U+2022,U+2026,U+2190,U+2192" \
    --layout-features="kern,liga,lnum,pnum,tnum"

All four are under the SIL Open Font License 1.1 (OFL.txt, Fraunces' copy;
Instrument Sans and IBM Plex Mono use the same licence).

NotoSerifDevanagari-plate.woff2 and NotoSerifGujarati-plate.woff2 (weight 500) are for the
language plate on the home page (components/home/Plates.tsx). They hold only the
letters of "हिन्दी मराठी" and "ગુજરાતી", from Google Fonts' `text=` subsetting:

  https://fonts.googleapis.com/css2?family=Noto+Serif+Devanagari:wght@500&text=हिन्दीमराठी
  https://fonts.googleapis.com/css2?family=Noto+Serif+Gujarati:wght@500&text=ગુજરાતી

Another word on the plate needs new files. Both are under the SIL Open Font License 1.1.
