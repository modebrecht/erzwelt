import { chromium } from 'playwright';
const b = await chromium.launch(), p = await b.newPage({viewport:{width:520, height:260}});
await p.goto('file:///tmp/axt.html'); await p.screenshot({path:'/tmp/ui/axt.png'}); await b.close();
