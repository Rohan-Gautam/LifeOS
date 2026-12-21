import {test,expect} from '@playwright/test'
test('Today scroll trace',async({page})=>{
await page.goto('/login')
await page.getByLabel('Username').fill(process.env.OWNER_USERNAME!)
await page.getByLabel('Password',{exact:true}).fill(process.env.OWNER_PASSWORD!)
await page.getByText('Sign in').click()
await expect(page.getByText('Daily rhythm')).toBeVisible()
await page.waitForTimeout(800)
const cdp=await page.context().newCDPSession(page)
const finished=new Promise<void>(done=>cdp.once('Tracing.tracingComplete',()=>done()))
let draws=0
cdp.on('Tracing.dataCollected',({value})=>{draws+=value.filter(e=>e.name==='DrawFrame').length})
await cdp.send('Tracing.start',{categories:'devtools.timeline,disabled-by-default-devtools.timeline.frame,cc',transferMode:'ReportEvents'})
const fps=await page.evaluate(()=>new Promise<number>(resolve=>{
const start=performance.now();let frames=0
function scroll(t:number){frames++;window.scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*(1-Math.cos((t-start)/340))/2);if(t-start<2200)requestAnimationFrame(scroll);else resolve(frames*1000/(t-start))}
requestAnimationFrame(scroll)
}))
await cdp.send('Tracing.end');await finished
console.log('Today trace',Math.round(fps),'rAF/s',draws,'DrawFrame events')
expect(fps).toBeGreaterThan(0)
})