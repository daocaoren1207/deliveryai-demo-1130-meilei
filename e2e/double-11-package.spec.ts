import { test, expect, type Page } from '@playwright/test'

const PROMO_NAME = /双11限时套餐|Double 11 Limited Set/
const CODE_PATTERN = /^\d{12}$/

/** 从首页绑定 A08 桌台并进入点餐视图（menu），此时推销弹窗自动展示。 */
async function enterMenu(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: /A08/ }).first().click() // home → welcome
  await page.getByRole('button', { name: /进入点餐|Enter/ }).click() // welcome → menu
}

function promoDialog(page: Page) {
  return page.getByRole('dialog', { name: PROMO_NAME })
}

/** 关闭双11套餐推销弹窗，恢复点餐页可操作。 */
async function dismissPromo(page: Page) {
  const promo = promoDialog(page)
  await expect(promo).toBeVisible()
  await promo.getByRole('button', { name: /关闭|Close/ }).click()
  await expect(promo).not.toBeVisible()
}

/** 进入点餐页并通过推销弹窗进入套餐详情页。 */
async function openPackageDetail(page: Page) {
  await enterMenu(page)
  await promoDialog(page).getByRole('button', { name: /立即抢购|Grab Now/ }).click()
  await expect(page).toHaveURL(/#\/package$/)
  await expect(page.getByRole('heading', { name: /双11双人畅吃套餐|Double 11 Two-Person Feast/ })).toBeVisible()
}

/** 在详情页点击购买并确认。 */
async function confirmPurchase(page: Page) {
  await page.getByRole('button', { name: /^立即抢购$|^Buy Now$/ }).click()
  const confirm = page.getByRole('dialog', { name: /确认购买|Confirm Purchase/ })
  await expect(confirm).toBeVisible()
  await confirm.getByRole('button', { name: /^确认购买$|^Confirm$/ }).click()
  await expect(confirm).not.toBeVisible()
}

/** 在点餐页加入一份锅底菜品（鎏金番茄鸳鸯锅，¥68），用于验证套餐不影响购物车。 */
async function addFirstBrothDish(page: Page) {
  await page.getByRole('button', { name: '锅底' }).click()
  await page.locator('article').first().locator('button').last().click()
  await page.getByRole('button', { name: '加入本桌购物车' }).click()
  await expect(page.getByText('本桌购物车').first()).toBeVisible()
}

test.describe('双11套餐推销与购买核销 - E2E 验收测试', () => {
  test('PKG-001: 进入点餐页自动展示双11套餐推销弹窗', async ({ page }) => {
    await enterMenu(page)
    const promo = promoDialog(page)
    await expect(promo).toBeVisible()
    await expect(promo.getByText('双11双人畅吃套餐')).toBeVisible()
    await expect(promo.getByText(/¥277/).first()).toBeVisible()
    await expect(promo.getByText(/¥199/).first()).toBeVisible()
    await expect(promo.getByText(/¥78/).first()).toBeVisible()
    await expect(promo.getByText('双11限时', { exact: true })).toBeVisible()
    await expect(promo.getByRole('button', { name: '立即抢购' })).toBeVisible()
  })

  test('PKG-002: 关闭推销弹窗后可继续点餐', async ({ page }) => {
    await enterMenu(page)
    await dismissPromo(page)
    await addFirstBrothDish(page)
    await expect(page.getByText('鎏金番茄鸳鸯锅').first()).toBeVisible()
  })

  test('PKG-003: 再次进入点餐页再次弹出推销弹窗', async ({ page }) => {
    await enterMenu(page)
    await dismissPromo(page)
    await page.getByRole('button', { name: /订单|Orders/ }).first().click()
    await expect(page).toHaveURL(/#\/order$/)
    await page.getByRole('button', { name: /点餐|Menu/ }).first().click()
    await expect(page).toHaveURL(/#\/menu$/)
    await expect(promoDialog(page)).toBeVisible()
  })

  test('PKG-004: 弹窗按钮跳转套餐详情页并展示完整信息', async ({ page }) => {
    await openPackageDetail(page)
    await expect(page.getByText('双11限时', { exact: true })).toBeVisible()
    await expect(page.getByText(/¥277/).first()).toBeVisible()
    await expect(page.getByText(/¥199/).first()).toBeVisible()
    await expect(page.getByText(/¥78/).first()).toBeVisible()
    await expect(page.getByText('鎏金番茄鸳鸯锅')).toBeVisible()
    await expect(page.getByText('柠檬青桔饮')).toBeVisible()
    await expect(page.getByRole('button', { name: '立即抢购' })).toBeVisible()
    await expect(page.getByRole('button', { name: '返回点餐' })).toBeVisible()
  })

  test('PKG-005: 从详情页返回点餐保持购物车不变', async ({ page }) => {
    await enterMenu(page)
    await dismissPromo(page)
    await addFirstBrothDish(page)
    await page.getByRole('button', { name: /订单|Orders/ }).first().click()
    await page.getByRole('button', { name: /点餐|Menu/ }).first().click()
    await promoDialog(page).getByRole('button', { name: '立即抢购' }).click()
    await expect(page).toHaveURL(/#\/package$/)
    await page.getByRole('button', { name: '返回点餐' }).click()
    await expect(page).toHaveURL(/#\/menu$/)
    await expect(promoDialog(page)).toBeVisible()
    await dismissPromo(page)
    await expect(page.getByText('鎏金番茄鸳鸯锅').first()).toBeVisible()
    await expect(page.getByText(/¥68\.00/).first()).toBeVisible()
  })

  test('PKG-006: 点击立即抢购展示购买确认弹窗', async ({ page }) => {
    await openPackageDetail(page)
    await page.getByRole('button', { name: '立即抢购' }).click()
    const confirm = page.getByRole('dialog', { name: '确认购买' })
    await expect(confirm).toBeVisible()
    await expect(confirm.getByText('双11双人畅吃套餐')).toBeVisible()
    await expect(confirm.getByText(/¥199/)).toBeVisible()
    await expect(confirm.getByRole('button', { name: '再想想' })).toBeVisible()
    await expect(confirm.getByRole('button', { name: '确认购买' })).toBeVisible()
  })

  test('PKG-007: 取消购买确认不产生购买记录', async ({ page }) => {
    await openPackageDetail(page)
    await page.getByRole('button', { name: '立即抢购' }).click()
    const confirm = page.getByRole('dialog', { name: '确认购买' })
    await confirm.getByRole('button', { name: '再想想' }).click()
    await expect(confirm).not.toBeVisible()
    await expect(page).toHaveURL(/#\/package$/)
    await expect(page.getByTestId('redemption-code')).toHaveCount(0)
    await expect(page.getByRole('button', { name: '立即抢购' })).toBeEnabled()
  })

  test('PKG-008: 购买成功展示二维码与12位数字核销码', async ({ page }) => {
    await openPackageDetail(page)
    await confirmPurchase(page)
    await expect(page.getByText('购买成功', { exact: true })).toBeVisible()
    await expect(page.getByRole('img', { name: '套餐核销二维码' })).toBeVisible()
    const code = page.getByTestId('redemption-code')
    await expect(code).toBeVisible()
    await expect(code).toHaveText(CODE_PATTERN)
    await expect(page.getByText('待核销', { exact: true })).toBeVisible()
    await expect(page.getByRole('heading', { name: '双11双人畅吃套餐' })).toBeVisible()
  })

  test('PKG-009: 套餐购买不影响菜品购物车与订单金额', async ({ page }) => {
    await enterMenu(page)
    await dismissPromo(page)
    await addFirstBrothDish(page)
    await page.getByRole('button', { name: /订单|Orders/ }).first().click()
    await page.getByRole('button', { name: /点餐|Menu/ }).first().click()
    await promoDialog(page).getByRole('button', { name: '立即抢购' }).click()
    await confirmPurchase(page)
    await page.getByRole('button', { name: '返回点餐' }).click()
    await expect(promoDialog(page)).toBeVisible()
    await dismissPromo(page)
    // 购物车仍只有菜品 ¥68，未混入套餐
    await expect(page.getByText('鎏金番茄鸳鸯锅').first()).toBeVisible()
    await expect(page.getByText(/¥68\.00/).first()).toBeVisible()
    // 只购买套餐未点菜时，订单页空态仍展示「我的套餐」
    await page.getByRole('button', { name: /订单|Orders/ }).first().click()
    await expect(page.getByText('还没有已提交订单')).toBeVisible()
    await expect(page.getByTestId('my-package-card')).toBeVisible()
  })

  test('PKG-010: 每桌限购一份，已购买后不可重复购买', async ({ page }) => {
    await openPackageDetail(page)
    await confirmPurchase(page)
    const code = await page.getByTestId('redemption-code').innerText()
    await page.getByRole('button', { name: '返回点餐' }).click()
    await expect(promoDialog(page)).toBeVisible()
    await promoDialog(page).getByRole('button', { name: '立即抢购' }).click()
    await expect(page).toHaveURL(/#\/package$/)
    const purchasedButton = page.getByRole('button', { name: '已购买' })
    await expect(purchasedButton).toBeVisible()
    await expect(purchasedButton).toBeDisabled()
    await expect(page.getByTestId('redemption-code')).toHaveText(code)
  })

  test('PKG-011: 订单页「我的套餐」可再次查看核销码', async ({ page }) => {
    // 未购买时订单页不展示卡片
    await enterMenu(page)
    await dismissPromo(page)
    await page.getByRole('button', { name: /订单|Orders/ }).first().click()
    await expect(page.getByTestId('my-package-card')).toHaveCount(0)

    // 购买后订单页展示卡片，并可再次查看同一核销码
    await page.getByRole('button', { name: /点餐|Menu/ }).first().click()
    await promoDialog(page).getByRole('button', { name: '立即抢购' }).click()
    await confirmPurchase(page)
    const code = await page.getByTestId('redemption-code').innerText()
    await page.getByRole('button', { name: /订单|Orders/ }).first().click()
    const card = page.getByTestId('my-package-card')
    await expect(card).toBeVisible()
    await expect(card.getByText('双11双人畅吃套餐')).toBeVisible()
    await expect(card.getByText(/¥199/)).toBeVisible()
    await card.getByRole('button', { name: '查看核销码' }).click()
    const dialog = page.getByRole('dialog', { name: '套餐核销码' })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('img', { name: '套餐核销二维码' })).toBeVisible()
    await expect(dialog.getByTestId('redemption-code')).toHaveText(code)
  })

  test('PKG-012: 刷新页面后购买记录与核销码清空', async ({ page }) => {
    await openPackageDetail(page)
    await confirmPurchase(page)
    await expect(page.getByTestId('redemption-code')).toBeVisible()
    await page.reload()
    await expect(page).toHaveURL(/#\/package$/)
    await expect(page.getByTestId('redemption-code')).toHaveCount(0)
    await expect(page.getByRole('button', { name: '立即抢购' })).toBeVisible()
    await page.getByRole('button', { name: '返回点餐' }).click()
    await expect(page).toHaveURL(/#\/menu$/)
    await expect(promoDialog(page)).toBeVisible()
    await dismissPromo(page)
    await page.getByRole('button', { name: /订单|Orders/ }).first().click()
    await expect(page.getByTestId('my-package-card')).toHaveCount(0)
  })

  test('PKG-013: 演示控制台重置后购买记录清空', async ({ page }) => {
    await openPackageDetail(page)
    await confirmPurchase(page)
    await page.getByRole('button', { name: '演示控制台' }).click()
    const consoleDialog = page.getByRole('dialog', { name: '演示控制台' })
    await expect(consoleDialog).toBeVisible()
    await consoleDialog.getByRole('button', { name: '一键重置演示' }).click()
    await expect(page.getByRole('button', { name: /A08/ }).first()).toBeVisible()
    await page.getByRole('button', { name: /A08/ }).first().click()
    await page.getByRole('button', { name: /进入点餐|Enter/ }).click()
    await expect(promoDialog(page)).toBeVisible()
    await dismissPromo(page)
    await page.getByRole('button', { name: /订单|Orders/ }).first().click()
    await expect(page.getByTestId('my-package-card')).toHaveCount(0)
  })

  test('PKG-014: 英文文案与深色主题下购买流程可用', async ({ page }) => {
    await openPackageDetail(page)
    await page.getByRole('button', { name: '切换语言' }).click()
    await expect(page.getByRole('heading', { name: 'Double 11 Two-Person Feast' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Buy Now' })).toBeVisible()
    await page.getByRole('button', { name: 'Switch to dark mode' }).click()
    await page.waitForTimeout(400)
    await expect(page.locator('html')).toHaveClass(/dark/)
    await page.getByRole('button', { name: 'Buy Now' }).click()
    const confirm = page.getByRole('dialog', { name: 'Confirm Purchase' })
    await confirm.getByRole('button', { name: 'Confirm' }).click()
    await expect(page.getByTestId('redemption-code')).toHaveText(CODE_PATTERN)
    await expect(page.getByText('Pending Redemption', { exact: true })).toBeVisible()
    // 深色主题下二维码面板保持白底黑码，保证可扫描
    const qrPanel = page.getByTestId('redemption-qr')
    await expect(qrPanel).toBeVisible()
    const qrBg = await qrPanel.evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(qrBg).toBe('rgb(255, 255, 255)')
  })

  test('PKG-015: 深链接 #/package 可直接进入套餐详情页', async ({ page }) => {
    await page.goto('/#/package')
    await expect(page).toHaveURL(/#\/package$/)
    await expect(page.getByRole('heading', { name: '双11双人畅吃套餐' })).toBeVisible()
    await expect(page.getByRole('button', { name: '立即抢购' })).toBeVisible()
    await page.getByRole('button', { name: '返回点餐' }).click()
    await expect(page).toHaveURL(/#\/menu$/)
    await expect(promoDialog(page)).toBeVisible()
  })
})
