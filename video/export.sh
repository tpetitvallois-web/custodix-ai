#!/bin/zsh
# Exports pour le site : MP4 H.264 (lecture partout), WebM VP9 (plus léger), affiche JPG.
set -e
cd ${0:a:h}
M=out/master.mp4
# Musique de fond : composition originale (compose.py), recalculée à la durée exacte de la vidéo, puis ramenée à -18 LUFS.
# MUSIC=<fichier> pour en utiliser une autre (les pistes HeyGen du compte gratuit ne peuvent pas être diffusées publiquement).
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $M)
if [ -z "$MUSIC" ]; then .venv/bin/python compose.py $D music/aucteva-bed.wav; MUSIC=music/aucteva-bed.wav; fi
ffmpeg -v error -y -i $MUSIC -t $D -af "afade=t=in:d=0.6,afade=t=out:st=$(echo "$D - 2.8" | bc):d=2.8,loudnorm=I=-18:TP=-1.5:LRA=11" -ar 48000 -ac 2 out/bed.wav
ffmpeg -v error -y -i $M -c:v libx264 -preset veryslow -crf 23 -tune animation -profile:v high -level 4.1 -pix_fmt yuv420p -movflags +faststart -an out/video-only.mp4
ffmpeg -v error -y -i out/video-only.mp4 -i out/bed.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 128k -shortest -movflags +faststart out/aucteva-demo.mp4
ffmpeg -v error -y -i $M -c:v libvpx-vp9 -crf 36 -b:v 0 -row-mt 1 -deadline good -cpu-used 2 -pass 1 -an -f null /dev/null
ffmpeg -v error -y -i $M -c:v libvpx-vp9 -crf 36 -b:v 0 -row-mt 1 -deadline good -cpu-used 2 -pass 2 -an out/video-only.webm
ffmpeg -v error -y -i out/video-only.webm -i out/bed.wav -map 0:v -map 1:a -c:v copy -c:a libopus -b:a 96k -shortest out/aucteva-demo.webm
rm -f ffmpeg2pass-0.log
ffmpeg -v error -y -ss ${POSTER:-19} -i $M -frames:v 1 -q:v 4 out/aucteva-demo.jpg
ls -la out/aucteva-demo.*
