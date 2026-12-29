const { app, BrowserWindow, shell, ipcMain, safeStorage, dialog } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const crypto = require('node:crypto');
const { fileURLToPath } = require('node:url');

app.setName('ОКПТ — Воспитательная система');
app.setPath('userData', path.join(app.getPath('appData'), 'OKPT Education System'));

const DATA_DIR = app.getPath('userData');
const STORE_PATH = path.join(DATA_DIR, 'workspace.enc');
const KEY_PATH = path.join(DATA_DIR, 'workspace-key.dpapi');
const DIST_DIR = path.resolve(__dirname, '..', 'dist');

let mainWindow = null;
let cachedKey = null;

async function ensureStorageKey() {
  if (cachedKey) return cachedKey;
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('Windows не предоставил защищённое хранилище DPAPI. Локальная база не будет записана без шифрования.');
  }
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const wrapped = await fs.readFile(KEY_PATH);
    cachedKey = safeStorage.decryptString(wrapped);
  } catch (error) {
    if (error?.code !== 'ENOENT') {
      throw new Error('Не удалось расшифровать ключ локальной базы под текущей учётной записью Windows.');
    }
    cachedKey = crypto.randomBytes(32).toString('base64');
    const encrypted = safeStorage.encryptString(cachedKey);
    await fs.writeFile(KEY_PATH, encrypted, { mode: 0o600 });
  }
  return cachedKey;
}

function encryptPayload(value, keyText) {
  const key = Buffer.from(keyText, 'base64');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const plain = Buffer.from(JSON.stringify(value), 'utf8');
  const encrypted = Buffer.concat([cipher.update(plain), cipher.final()]);
  return {
    format: 'OKPT-LOCAL-DB',
    version: 1,
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
    data: encrypted.toString('base64')
  };
}

function decryptPayload(envelope, keyText) {
  if (!envelope || envelope.format !== 'OKPT-LOCAL-DB' || envelope.version !== 1) {
    throw new Error('Файл локальной базы имеет неизвестный формат.');
  }
  const key = Buffer.from(keyText, 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(envelope.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(envelope.tag, 'base64'));
  const plain = Buffer.concat([
    decipher.update(Buffer.from(envelope.data, 'base64')),
    decipher.final()
  ]).toString('utf8');
  const value = JSON.parse(plain);
  if (!value || typeof value !== 'object' || !value.tables || typeof value.tables !== 'object') {
    throw new Error('В локальной базе отсутствует структура таблиц.');
  }
  return value;
}

function assertTrustedFrame(event) {
  const frameUrl = event.senderFrame?.url || '';
  let filePath = '';
  try {
    const parsed = new URL(frameUrl);
    if (parsed.protocol !== 'file:') throw new Error('Only app files are allowed');
    filePath = path.resolve(fileURLToPath(parsed));
  } catch {
    throw new Error('Доступ к локальному хранилищу разрешён только страницам приложения ОКПТ.');
  }
  const root = DIST_DIR.toLowerCase() + path.sep.toLowerCase();
  if (!filePath.toLowerCase().startsWith(root)) {
    throw new Error('Страница не входит в локальную сборку приложения ОКПТ.');
  }
}

async function readEncryptedStore() {
  const key = await ensureStorageKey();
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf8');
    return decryptPayload(JSON.parse(raw), key);
  } catch (error) {
    if (error?.code === 'ENOENT') return null;
    throw error;
  }
}

async function writeEncryptedStore(value) {
  const key = await ensureStorageKey();
  const envelope = encryptPayload(value, key);
  const tempPath = STORE_PATH + '.tmp';
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(tempPath, JSON.stringify(envelope), { mode: 0o600 });
  await fs.rename(tempPath, STORE_PATH);
  return { saved: true, encrypted: true };
}

ipcMain.handle('okpt-local-store:read', async (event) => {
  assertTrustedFrame(event);
  return readEncryptedStore();
});

ipcMain.handle('okpt-local-store:write', async (event, value) => {
  assertTrustedFrame(event);
  const size = Buffer.byteLength(JSON.stringify(value ?? {}), 'utf8');
  if (size > 64 * 1024 * 1024) throw new Error('Локальная база превышает допустимый размер 64 МБ.');
  return writeEncryptedStore(value);
});

function encryptPortableBackup(value, passphrase) {
  const salt=crypto.randomBytes(16),iv=crypto.randomBytes(12);
  const key=crypto.scryptSync(passphrase,salt,32);
  const cipher=crypto.createCipheriv('aes-256-gcm',key,iv);
  const encrypted=Buffer.concat([cipher.update(Buffer.from(JSON.stringify(value),'utf8')),cipher.final()]);
  return {format:'OKPT-PORTABLE-BACKUP',version:1,salt:salt.toString('base64'),iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),data:encrypted.toString('base64')};
}

function decryptPortableBackup(bundle,passphrase) {
  if(bundle?.format!=='OKPT-PORTABLE-BACKUP'||bundle?.version!==1)throw new Error('Выбранный файл не является резервной копией ОКПТ.');
  const key=crypto.scryptSync(passphrase,Buffer.from(bundle.salt,'base64'),32);
  const decipher=crypto.createDecipheriv('aes-256-gcm',key,Buffer.from(bundle.iv,'base64'));
  decipher.setAuthTag(Buffer.from(bundle.tag,'base64'));
  const plain=Buffer.concat([decipher.update(Buffer.from(bundle.data,'base64')),decipher.final()]).toString('utf8');
  const value=JSON.parse(plain);
  if(!value||typeof value!=='object'||!value.tables||typeof value.tables!=='object')throw new Error('В резервной копии отсутствует структура локальной базы.');
  return value;
}

ipcMain.handle('okpt-local-store:backup-export', async (event, passphrase) => {
  assertTrustedFrame(event);
  if(typeof passphrase!=='string'||passphrase.length<10)throw new Error('Пароль резервной копии должен содержать не менее 10 символов.');
  const state=await readEncryptedStore();
  if(!state)throw new Error('Локальная база пока пуста.');
  const bundle=encryptPortableBackup(state,passphrase);
  const result=await dialog.showSaveDialog(mainWindow,{
    title:'Сохранить переносимую зашифрованную копию ОКПТ',
    defaultPath:'OKPT-local-backup-'+new Date().toISOString().slice(0,10)+'.okptbackup',
    filters:[{name:'Резервная копия ОКПТ',extensions:['okptbackup']}]
  });
  if(result.canceled||!result.filePath)return {canceled:true};
  await fs.writeFile(result.filePath,JSON.stringify(bundle),{mode:0o600});
  return {canceled:false,filePath:result.filePath};
});

ipcMain.handle('okpt-local-store:backup-import', async (event, passphrase) => {
  assertTrustedFrame(event);
  if(typeof passphrase!=='string'||passphrase.length<10)throw new Error('Введи пароль резервной копии длиной не менее 10 символов.');
  const result=await dialog.showOpenDialog(mainWindow,{
    title:'Восстановить переносимую копию ОКПТ',
    properties:['openFile'],
    filters:[{name:'Резервная копия ОКПТ',extensions:['okptbackup']}]
  });
  if(result.canceled||!result.filePaths?.[0])return {canceled:true};
  const bundle=JSON.parse(await fs.readFile(result.filePaths[0],'utf8'));
  const state=decryptPortableBackup(bundle,passphrase);
  await writeEncryptedStore(state);
  return {canceled:false,restored:true};
});

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 940,
    minWidth: 1100,
    minHeight: 720,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#f3f5f8',
    title: 'ОКПТ — Единая система воспитательной работы',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      nodeIntegrationInSubFrames: true,
      sandbox: true
    }
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) event.preventDefault();
  });
  mainWindow.loadFile(path.join(DIST_DIR, 'education', 'index.html'));
  mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
