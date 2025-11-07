!include "FileFunc.nsh"
!include "LogicLib.nsh"

Section -InstallBackendService
  SetOutPath "$INSTDIR\server"
  nsExec::Exec '"$INSTDIR\node.exe" "$INSTDIR\server\install-service.cjs"'
SectionEnd
