import { createRequire } from 'node:module';
import { mkdir, readFile, stat } from 'node:fs/promises';
import { resolve, join } from 'node:path';
const require = createRequire(resolve('apps/chizh-avto/package.json'));
const { chromium } = require('playwright');
const root = resolve(process.argv[2] || '.', 'KP');
const out = join(root, 'assets', 'share-preview.jpg');
await mkdir(join(root, 'assets'), {recursive:true});
const source = await readFile('.github/scripts/kp-share-cover.html','utf8');
const browser = await chromium.launch({headless:true});
try {
  const page = await browser.newPage({viewport:{width:1200,height:630},deviceScaleFactor:1});
  await page.setContent(source,{waitUntil:'load'});
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(img=>img.decode()));});
  const valid=await page.evaluate(()=>document.images.length===1&&document.images[0].naturalWidth>0&&document.querySelector('.copy').getBoundingClientRect().bottom<=630);
  if(!valid)throw Error('Social cover image or composition invalid');
  await page.screenshot({path:out,type:'jpeg',quality:90,animations:'disabled'});
  if((await stat(out)).size<10000)throw Error('Social cover JPEG too small');
  console.log('KP Open Graph cover: 1200x630 JPEG, '+(await stat(out)).size+' bytes');
} finally { await browser.close(); }
