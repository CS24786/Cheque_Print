Set WshShell = CreateObject("WScript.Shell")
WshShell.Run chr(34) & "release\win-unpacked\Cheque Printing & Management System.exe" & chr(34), 1, False
Set WshShell = Nothing
