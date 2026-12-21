@echo off
if not exist "D:\Bcoders\HQ\relay.py" exit /b 2
powershell.exe -NoProfile -NonInteractive -Command "Start-Process -FilePath 'py.exe' -WindowStyle Hidden -ArgumentList '-I','-B','D:\Bcoders\HQ\relay.py','--start'"
