// Embed the app icon and version info into the Windows .exe without needing Wine.
const path = require('path');
const fs = require('fs');
exports.default = async function (ctx) {
  if (ctx.electronPlatformName !== 'win32') return;
  // WebGPU shader compiler: not used by this app, removing it keeps the download under 100 MB
  for (const f of ['dxcompiler.dll', 'dxil.dll']) { const p = path.join(ctx.appOutDir, f); if (fs.existsSync(p)) fs.unlinkSync(p); }
  const ResEdit = await import('resedit');
  const pngToIco = (await import('png-to-ico')).default;
  const exe = path.join(ctx.appOutDir, ctx.packager.appInfo.productFilename + '.exe');
  const icoBuf = await pngToIco(path.join(__dirname, 'icon.png'));
  const ico = ResEdit.Data.IconFile.from(icoBuf);
  const res = ResEdit.NtExecutableResource.from(ResEdit.NtExecutable.from(fs.readFileSync(exe), { ignoreCert: true }));
  const exeObj = ResEdit.NtExecutable.from(fs.readFileSync(exe), { ignoreCert: true });
  const r = ResEdit.NtExecutableResource.from(exeObj);
  const groups = ResEdit.Resource.IconGroupEntry.fromEntries(r.entries);
  const id = groups.length ? groups[0].id : 1;
  const lang = groups.length ? groups[0].lang : 1033;
  ResEdit.Resource.IconGroupEntry.replaceIconsForResource(r.entries, id, lang, ico.icons.map(i => i.data));
  const vi = ResEdit.Resource.VersionInfo.fromEntries(r.entries)[0];
  if (vi) {
    const v = ctx.packager.appInfo.version.split('.').map(Number);
    vi.setFileVersion(v[0], v[1], v[2], 0); vi.setProductVersion(v[0], v[1], v[2], 0);
    vi.setStringValues({ lang: 1033, codepage: 1200 }, { FileDescription: 'Church Presenter', ProductName: 'Church Presenter', CompanyName: 'Church Presenter', OriginalFilename: 'Church Presenter.exe', InternalName: 'Church Presenter', LegalCopyright: 'Church Presenter' });
    vi.outputToResourceEntries(r.entries);
  }
  r.outputResource(exeObj);
  fs.writeFileSync(exe, Buffer.from(exeObj.generate()));
  void res;
};
