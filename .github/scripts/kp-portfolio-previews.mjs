import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile, stat, rm } from 'node:fs/promises';
import { resolve, join } from 'node:path';
const require = createRequire(resolve('apps/chizh-avto/package.json'));
const { chromium } = require('playwright');
const root=resolve(process.argv[2]||'.','KP/portfolio');
const assets=join(root,'previews');
const projects=[
  {
    "slug": "thefeecher",
    "url": "https://thefeecher.ru/"
  },
  {
    "slug": "stasis",
    "url": "https://stasis.su/"
  },
  {
    "slug": "rayskii-ugolok",
    "url": "https://rayskii-ugolok.ru/"
  },
  {
    "slug": "50gym",
    "url": "https://50gym.com/"
  },
  {
    "slug": "lapochkino-gnezdo",
    "url": "https://lapochkino-gnezdo.ru/"
  },
  {
    "slug": "perfluence",
    "url": "https://perfluence.net/"
  },
  {
    "slug": "ekspress-kuban",
    "url": "https://hr.ekspress-kuban.ru/"
  },
  {
    "slug": "tk-tali",
    "url": "https://tk-tali.ru/"
  },
  {
    "slug": "pkf-tg",
    "url": "https://pkf-tg.ru/"
  },
  {
    "slug": "tv-stream",
    "url": "https://tv-stream.tv/"
  },
  {
    "slug": "krasinvestgrupp",
    "url": "https://krasinvestgrupp.ru/"
  },
  {
    "slug": "pmrgroup",
    "url": "https://pmrgroup.ru/"
  },
  {
    "slug": "energiya23",
    "url": "https://energiya23.com/"
  },
  {
    "slug": "barberpoint",
    "url": "https://barberpoint.ru/"
  }
];
await mkdir(assets,{recursive:true});
let markup=await readFile(join(root,'index.html'),'utf8');
const manifest={};
const browser=await chromium.launch({headless:true});
let cursor=0;
try {
  await Promise.all(Array.from({length:3},async()=>{
    while(cursor<projects.length){
      const {slug,url}=projects[cursor++];
      const file=join(assets,slug+'.jpg');
      const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1,reducedMotion:'reduce',locale:'ru-RU',acceptDownloads:false});
      const page=await context.newPage();
      try {
        const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:22000});
        if(!response?.ok())throw Error('HTTP '+response?.status());
        await page.waitForFunction(()=>document.body?.innerText.trim().length>80&&!/^(Запускаем сайт|Just a moment|Access denied)/i.test(document.body.innerText.trim()),{timeout:10000});
        await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,2000))]));
        await page.waitForTimeout(1400);
        const info=await page.evaluate(()=>({title:document.title,body:document.body.innerText.slice(0,500)}));
        if(/access denied|доступ запрещен|checking your browser|cloudflare ray id|captcha|проверка браузера|домен продается|domain for sale|bad gateway|server error|service unavailable/i.test(info.title+' '+info.body))throw Error('Blocking or error page');
        await page.screenshot({path:file,type:'jpeg',quality:82,animations:'disabled',timeout:10000,fullPage:false});
        if((await stat(file)).size<10000)throw Error('Screenshot too small');
        manifest[slug]={status:'captured',source:url,preview:'previews/'+slug+'.jpg'};
        console.log('Captured',slug);
      }catch(e){await rm(file,{force:true});manifest[slug]={status:'unavailable',source:url,error:String(e).slice(0,220)};console.warn('Preview unavailable',slug,String(e));}
      finally{await context.close();}
    }
  }));
}finally{await browser.close();}
for(const [slug,record] of Object.entries(manifest)){
  if(record.status==='captured')markup=markup.replace('<!-- KP_PREVIEW:'+slug+' -->','<img src="./previews/'+slug+'.jpg" alt="Первый экран сайта" width="1440" height="900" loading="lazy" decoding="async">');
}
await writeFile(join(root,'index.html'),markup);
await writeFile(join(root,'previews.json'),JSON.stringify(manifest,null,2));
console.log('KP portfolio captured '+Object.values(manifest).filter(x=>x.status==='captured').length+'/'+projects.length);
