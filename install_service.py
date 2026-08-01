import subprocess, sys, os

TASK_NAME = "ChurnPredictAI"

schtasks_xml = r"""<?xml version="1.0" encoding="UTF-16"?>
<Task version="1.2" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task">
  <RegistrationInfo>
    <Description>ChurnPredict AI Flask Server - Auto Start on Boot</Description>
  </RegistrationInfo>
  <Triggers>
    <LogonTrigger>
      <Enabled>true</Enabled>
    </LogonTrigger>
  </Triggers>
  <Principals>
    <Principal>
      <LogonType>InteractiveToken</LogonType>
      <RunLevel>HighestAvailable</RunLevel>
    </Principal>
  </Principals>
  <Settings>
    <MultipleInstancesPolicy>IgnoreNew</MultipleInstancesPolicy>
    <DisallowStartIfOnBatteries>false</DisallowStartIfOnBatteries>
    <StopIfGoingOnBatteries>false</StopIfGoingOnBatteries>
    <AllowHardTerminate>true</AllowHardTerminate>
    <StartWhenAvailable>true</StartWhenAvailable>
    <RunOnlyIfNetworkAvailable>false</RunOnlyIfNetworkAvailable>
    <AllowStartOnDemand>true</AllowStartOnDemand>
    <Enabled>true</Enabled>
    <Hidden>false</Hidden>
    <ExecutionTimeLimit>PT0S</ExecutionTimeLimit>
  </Settings>
  <Actions>
    <Exec>
      <Command>pythonw</Command>
      <Arguments>server.py</Arguments>
      <WorkingDirectory>C:\Users\Deepak karthikeyan\ChurnProject</WorkingDirectory>
    </Exec>
  </Actions>
</Task>"""

xml_path = os.path.join(os.environ["TEMP"], "churn_task.xml")
with open(xml_path, "w", encoding="utf-16") as f:
    f.write(schtasks_xml)

subprocess.run(["schtasks", "/Delete", "/TN", TASK_NAME, "/F"], capture_output=True)
result = subprocess.run(["schtasks", "/Create", "/TN", TASK_NAME, "/XML", xml_path], capture_output=True, text=True)

if result.returncode == 0:
    print(f"Task '{TASK_NAME}' created successfully!")
    print("Server will auto-start every time you log in to Windows.")
else:
    print(f"Error: {result.stderr}")

os.remove(xml_path)
