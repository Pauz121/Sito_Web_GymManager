import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { renderSitePages } from './public-files.mjs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const source = await readFile(resolve(root,'assets/js/download.js'),'utf8');
const asset = name => ({ name, browser_download_url: `https://github.com/Pauz121/GymManager_relase/releases/download/desktop-v0.1.20/${name}` });
const win = asset('GymManager_0.1.20_x64-setup.exe');
const mac = asset('GymManager_0.1.20_universal.dmg');
const release = assets => ({ tag_name:'desktop-v0.1.20',draft:false,prerelease:false,assets });

async function browser(data, { error = false } = {}) {
  const keys = ['release-version','release-date','release-asset','download-link','release-status','mac-download-link','mac-release-status','release-fallback'];
  const nodes = Object.fromEntries(keys.map(key=>[key,{ textContent:'', hidden:true,attrs:{'aria-disabled':'true'},
    setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];},querySelector(){return this.link;} }]));
  nodes['release-fallback'].link={};
  let calls=0;
  const context=vm.createContext({AbortController,setTimeout,clearTimeout,Intl,
    fetch:async()=>{calls++;return{ok:!error,json:async()=>data};},
    document:{querySelector:()=>nodes['release-version'],querySelectorAll:selector=>[nodes[selector.slice(6,-1)]]}});
  vm.runInContext(source,context);
  await new Promise(resolve=>setImmediate(resolve));
  return{nodes,api:context.GymManagerRelease,calls};
}

test('Windows and universal Mac links resolve independently with one API call',async()=>{
  const{nodes,calls}=await browser(release([win,mac,asset('latest.json'),asset(mac.name+'.sig')]));
  assert.equal(calls,1);
  assert.equal(nodes['download-link'].href,win.browser_download_url);
  assert.equal(nodes['mac-download-link'].href,mac.browser_download_url);
  for(const key of ['download-link','mac-download-link'])assert.equal(nodes[key].attrs['aria-disabled'],undefined);
  assert.match(nodes['mac-release-status'].textContent,/non notarizzato/);
});
test('current Windows-only release keeps Windows available and Mac truthfully unavailable',async()=>{
  const{nodes}=await browser(release([win]));
  assert.equal(nodes['download-link'].href,win.browser_download_url);
  assert.equal(nodes['mac-download-link'].href,undefined);
  assert.equal(nodes['mac-download-link'].attrs['aria-disabled'],'true');
  assert.match(nodes['mac-release-status'].textContent,/non ancora disponibile/);
});
test('a Mac-only release never points the Windows link to a DMG',async()=>{
  const{nodes}=await browser(release([mac]));
  assert.equal(nodes['download-link'].href,undefined);
  assert.equal(nodes['mac-download-link'].href,mac.browser_download_url);
  assert.equal(nodes['release-version'].textContent,'0.1.20');
});
test('architecture-specific DMGs and updater archives are not labelled universal',async()=>{
  const{api}=await browser(release([win]));
  for(const name of ['GymManager_0.1.20_aarch64.dmg','GymManager_0.1.20_x64.dmg','GymManager.app.tar.gz','GymManager_0.1.20_universal.dmg.sig','latest.json']){
    assert.equal(api.selectMacInstaller([asset(name)]),null,name);
  }
  assert.equal(api.selectMacInstaller([mac]).name,mac.name);
});
test('a universal DMG without a URL cannot enable a download',async()=>{
  const{nodes}=await browser(release([win,{name:mac.name}]));
  assert.equal(nodes['mac-download-link'].href,undefined);
  assert.equal(nodes['mac-download-link'].attrs['aria-disabled'],'true');
});
for(const kind of ['draft','prerelease','metadata-only','http-error']){
  test(`${kind} disables both platforms and exposes official fallback`,async()=>{
    const data=release(kind==='metadata-only'?[asset('latest.json')]:[win,mac]);
    if(kind==='draft'||kind==='prerelease')data[kind]=true;
    const{nodes}=await browser(data,{error:kind==='http-error'});
    for(const key of ['download-link','mac-download-link']){
      assert.equal(nodes[key].href,undefined);assert.equal(nodes[key].attrs['aria-disabled'],'true');
    }
    assert.equal(nodes['release-fallback'].hidden,false);
  });
}
test('download page exposes named platform links/status and truthful Apple signing information',async()=>{
  const pages=await renderSitePages(root,null);const html=pages.get('download/index.html');
  assert.match(html,/data-download-link[^>]*aria-describedby="windows-release-status"/);
  assert.match(html,/data-mac-download-link[^>]*aria-describedby="mac-release-status"/);
  assert.match(html,/id="mac-release-status"[^>]*role="status"/);
  assert.match(html,/non è notarizzata da Apple/);
  assert.doesNotMatch(html,/xattr|spctl --master-disable/);
});
