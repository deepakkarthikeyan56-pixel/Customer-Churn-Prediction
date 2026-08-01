import winreg

key_path = r"Software\Microsoft\Windows\CurrentVersion\Run"
key = winreg.OpenKey(winreg.HKEY_CURRENT_USER, key_path, 0, winreg.KEY_SET_VALUE)

pythonw = r"C:\Program Files\Python314\pythonw.exe"
server_script = r"C:\Users\Deepak karthikeyan\ChurnProject\server.py"

value = f'"{pythonw}" "{server_script}"'

winreg.SetValueEx(key, "ChurnPredictAI", 0, winreg.REG_SZ, value)
winreg.CloseKey(key)

print(f"Auto-start registered with correct path!")
print(f"  pythonw: {pythonw}")
print(f"  script:  {server_script}")
