import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync,existsSync} from 'node:fs'
import {dirname,resolve} from 'node:path'
import {Script} from 'node:vm'

const pages = execFileSync('git',['ls-files','-z','*.html'],{encoding:'utf8'}).split('\0').filter(Boolean)
assert.ok(pages.includes('index.html'))
for(const page of pages) test(page,()=>{
 const html=readFileSync(page,'utf8')
 assert.match(html,/<title>[^<]+<\/title>/i)
 for(const [,src] of html.matchAll(/<(?:img|script)\b[^>]*?\ssrc=["']([^"']+)["']/gi)){
   if(/^(?:[a-z]+:|\/\/)/i.test(src))continue
   if(["/_vercel/insights/script.js","/_vercel/speed-insights/script.js"].includes(src))continue // Injected by the hosting platform.
   const path=src.split(/[?#]/)[0]
   assert.ok(existsSync(resolve(path.startsWith('/')?'.':dirname(page),path.replace(/^\//,''))),src)
 }
 for(const [,attrs,body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
   if(!/\b(?:type|src)\s*=/i.test(attrs)) new Script(body,{filename:page})
 }
})
