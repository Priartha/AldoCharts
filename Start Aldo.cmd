@echo off
cd /d "%~dp0"
title Aldo Charts
python server.py
if errorlevel 1 pause
