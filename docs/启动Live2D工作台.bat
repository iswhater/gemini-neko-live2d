@echo off
chcp 65001 >nul
echo 正在启动 Gemini 娘 WebGL2 Live2D 工作台 (http://127.0.0.1:8765) ...
start "" "http://127.0.0.1:8765/"
python -m http.server 8765 --bind 127.0.0.1
pause
