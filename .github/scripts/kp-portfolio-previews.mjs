import {createRequire} from 'node:module';
import {mkdir,writeFile,rm,stat} from 'node:fs/promises';
import {resolve,join} from 'node:path';
const require=createRequire(resolve('apps/chizh-avto/package.json'));
const {chromium}=require('playwright');
const projects=[
  {
    "id": "thefeecher",
    "url": "https://thefeecher.ru/"
  },
  {
    "id": "stasis",
    "url": "https://stasis.su/"
  },
  {
    "id": "rayskii-ugolok",
    "url": "https://rayskii-ugolok.ru/"
  },
  {
    "id": "50gym",
    "url": "https://50gym.com/"
  },
  {
    "id": "lapochkino-gnezdo",
    "url": "https://lapochkino-gnezdo.ru/"
  },
  {
    "id": "barberpoint",
    "url": "https://barberpoint.ru/"
  },
  {
    "id": "tk-tali",
    "url": "https://tk-tali.ru/"
  },
  {
    "id": "pkf-tg",
    "url": "https://pkf-tg.ru/"
  },
  {
    "id": "pmrgroup",
    "url": "https://pmrgroup.ru/"
  },
  {
    "id": "perfluence",
    "url": "https://perfluence.net/"
  },
  {
    "id": "ekspress-kuban",
    "url": "https://hr.ekspress-kuban.ru/"
  },
  {
    "id": "tv-stream",
    "url": "https://tv-stream.tv/"
  },
  {
    "id": "krasinvestgrupp",
    "url": "https://krasinvestgrupp.ru/"
  },
  {
    "id": "energiya23",
    "url": "https://energiya23.com/"
  }
];
const out=resolve(process.argv[2],'KP/portfolio/previews');
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true});
const results={};let cursor=0;
async function worker(){
 while(cursor<projects.length){
  const {id,url}=projects[cursor++];const path=join(out,id+'.jpg');
  const context=await browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1,locale:'ru-RU',reducedMotion:'reduce',acceptDownloads:false});
  const page=await context.newPage();
  try{
   const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});
   if(!response?.ok())throw Error('HTTP '+response?.status());
   if(new URL(page.url()).hostname.replace(/^www\./,'')!==new URL(url).hostname.replace(/^www\./,''))throw Error('Unexpected redirect: '+page.url());
   await page.waitForFunction(()=>document.body?.innerText.trim().length>55,{timeout:15000});
   await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,2500))]));
   await page.waitForTimeout(3000);
   const body=await page.locator('body').innerText({timeout:3000});
   if(/access denied|just a moment|verify you are human|checking your browser|доступ запрещен|доступ запрещён|запускаем сайт|домен припаркован|domain for sale|502 bad gateway|403 forbidden/i.test(body.slice(0,300)))throw Error('Interstitial or error page');
   await page.screenshot({path,type:'jpeg',quality:84,animations:'disabled',timeout:12000});
   if((await stat(path)).size<10000)throw Error('Screenshot too small');
   results[id]={status:'captured',url:page.url(),title:await page.title()};
  }catch(error){await rm(path,{force:true});results[id]={status:'unavailable',error:String(error)};console.warn(id,String(error));}
  finally{await context.close();}
 }
}
try{await Promise.all(Array.from({length:4},()=>worker()));}
finally{await browser.close();await writeFile(join(out,'manifest.json'),JSON.stringify(results,null,2));}
console.log('KP portfolio screenshots',JSON.stringify(results));
