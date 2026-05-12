@echo off
echo Starting RoadSOS Web App...
cd /d "%~dp0"
echo Running from: %CD%
npx serve . --listen 3000
pause
