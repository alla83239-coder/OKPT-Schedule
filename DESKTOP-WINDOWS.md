# Windows desktop build

## Build on Windows
1. Install Node.js 20 or newer.
2. Open PowerShell in the project folder.
3. Run:
   `npm.cmd install`
   `npm.cmd run desktop:build`

The `release` folder will contain:
- an NSIS installer that creates Start Menu and Desktop shortcuts;
- a portable EXE that can be launched without installation.

## Data storage
The desktop application keeps its browser storage in:
`%APPDATA%\OKPT Schedule`

The JSON backup/restore controls remain available in the application. Keep using them to transfer the working schedule between computers. Installing a new version does not replace the user-data folder.

## Notes
The application window is local and does not require a browser tab. Internet is still needed for any external online resources used by the current web interface.
