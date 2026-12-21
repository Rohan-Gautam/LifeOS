import {test,expect,type Page} from '@playwright/test'
async function login(page:Page){
 await page.goto('/login')
 await page.getByLabel('Username').fill(process.env.OWNER_USERNAME!)
 await page.getByLabel('Password',{exact:true}).fill(process.env.OWNER_PASSWORD!)
 await page.getByText('Sign in').click()
 await expect(page.getByText('Daily rhythm')).toBeVisible()
}
test('autosave survives reload without pressing save',async({page})=>{
 await login(page)
 await page.getByRole('button',{name:'Settings'}).click()
 await page.getByText('Pine & Ember',{exact:true}).click()
 await page.waitForTimeout(1800)
 await page.reload()
 expect(await page.locator('#theme-vars').textContent()).toContain('--accent:#34d399')
})
