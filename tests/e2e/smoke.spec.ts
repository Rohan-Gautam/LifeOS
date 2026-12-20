import {test,expect} from '@playwright/test'
test('owner session',async({page})=>{
 await page.goto('/')
 await expect(page).toHaveURL(/login/)
 await page.getByLabel('Username').fill(process.env.OWNER_USERNAME!)
 await page.getByLabel('Password').fill(process.env.OWNER_PASSWORD!)
 await page.getByText('Sign in').click()
 const click=async(name:string)=>page.getByRole('button',{name,exact:true}).first().click()
 for(const width of [360,768,1280,1920]){
 await page.setViewportSize({width,height:900})
 await expect(page.getByText('Daily rhythm')).toBeVisible()
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
 if(width===360)await page.screenshot({path:'.local/mobile.png'})
 if(width===1280)await page.screenshot({path:'.local/today.png'})
 }
 await click('Capture')
 await page.getByLabel('Title').fill('Verify persistence 15m')
 await click('Save')
 await click('Tasks')
 await click('Pin Verify persistence')
 await expect(page.getByLabel('Unpin Verify persistence')).toBeVisible()
 await click('Complete Verify persistence')
 await click('Done')
 await expect(page.getByLabel('Reopen Verify persistence')).toBeVisible()
 await click('Habits')
 const log=page.locator('button[aria-label^="Log "]').first()
 await log.click()
 await expect(log).toHaveClass(/primary/)
 await page.reload()
 await expect(log).toHaveClass(/primary/)
 await click('Settings')

 await page.getByText('Colours',{exact:true}).click()
 await page.locator('summary').filter({hasText:/^Accent ·/}).click()
 await page.getByLabel('Accent',{exact:true}).fill('#facade')
 await page.getByText('Glass',{exact:true}).click()
 await page.getByLabel('Opacity',{exact:true}).fill('0.91')
 await click('Save theme')
 await expect(page.getByText('Theme saved',{exact:true})).toBeVisible()
 await page.reload()
 expect(await page.locator('#theme-vars').textContent()).toContain('--accent:#facade')
 expect(await page.locator('#theme-vars').textContent()).toContain('--glass-opacity-effective:0.91')
 await click('Settings')
 await page.getByText('Account',{exact:true}).click()
 await page.getByText('Sign out').click()
 await expect(page).toHaveURL(/login/)
})





