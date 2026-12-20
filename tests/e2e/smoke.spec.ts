import {test,expect} from '@playwright/test'
test('owner session',async({page})=>{
 await page.goto('/')
 await expect(page).toHaveURL(/login/)
 await page.getByLabel('Username').fill(process.env.OWNER_USERNAME!)
 await page.getByLabel('Password').fill(process.env.OWNER_PASSWORD!)
 await page.getByText('Sign in').click()
 await expect(page.getByText('Account',{exact:true})).toBeVisible()
 await page.getByText('Account',{exact:true}).click()
 await page.getByText('Sign out').click()
 await expect(page).toHaveURL(/login/)
})
