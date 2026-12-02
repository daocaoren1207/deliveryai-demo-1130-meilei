import { test, expect, type Page } from '@playwright/test'

const DARK_BG = 'rgb(21, 18, 16)' // charcoal-950 #151210
const LIGHT_BG = 'rgb(251, 245, 234)' // rice-100 #fbf5ea
const CARD_BG = 'rgb(33, 31, 28)' // charcoal-900 #211f1c
const BRAND_BG = 'rgb(201, 47, 33)' // chili-600 #c92f21
const AMBER_BG = 'rgb(245, 184, 63)' // amber-400 #f5b83f
const THEME_BUTTON_NAME = /切换为深色模式|切换为浅色模式|Switch to dark mode|Switch to light mode/

/** 关闭点餐页自动弹出的双11套餐推销弹窗，避免模态遮罩拦截后续点击。 */
async function dismissPromo(page: Page) {
  const promo = page.getByRole('dialog', { name: /双11限时套餐|Double 11/ })
  await expect(promo).toBeVisible()
  await promo.getByRole('button', { name: /关闭|Close/ }).click()
  await expect(promo).not.toBeVisible()
}

/** 从首页绑定 A08 桌台并进入点餐视图（menu），顶部栏此时可见。 */
async function enterMenu(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: /A08/ }).first().click() // home → welcome
  await page.getByRole('button', { name: /进入点餐|Enter/ }).click() // welcome → menu
  await dismissPromo(page)
}

function themeButton(page: Page) {
  return page.getByRole('button', { name: THEME_BUTTON_NAME })
}

/** 读取主题相关的 DOM 状态：html class、body 背景、theme-color meta。 */
async function readThemeState(page: Page) {
  return page.evaluate(() => {
    const meta = document.querySelector('meta[name="theme-color"]')
    return {
      className: document.documentElement.className,
      bodyBg: getComputedStyle(document.body).backgroundColor,
      metaColor: meta ? meta.getAttribute('content') : null,
    }
  })
}

function parseRgb(color: string): [number, number, number] {
  const match = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
  if (!match) throw new Error(`Unsupported color value: ${color}`)
  return [Number(match[1]), Number(match[2]), Number(match[3])]
}

function relativeLuminance([r, g, b]: [number, number, number]) {
  const channel = (value: number) => {
    const s = value / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

/** WCAG 2.x 对比度计算，用于深色文字可读性断言。 */
function contrastRatio(foreground: string, background: string) {
  const l1 = relativeLuminance(parseRgb(foreground))
  const l2 = relativeLuminance(parseRgb(background))
  const [light, dark] = l1 > l2 ? [l1, l2] : [l2, l1]
  return (light + 0.05) / (dark + 0.05)
}

/** 深色模式下打开桌边服务弹窗，返回弹窗容器。 */
async function openServiceDialog(page: Page) {
  await page.getByRole('button', { name: /呼叫服务|Call Service/ }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  return dialog
}

test.describe('黑暗模式 - 全局深色主题 E2E 验收', () => {
  test('REQ-001.1: 顶部栏提供主题切换入口，与老人模式/语言按钮并列', async ({ page }) => {
    await enterMenu(page)
    const toggle = themeButton(page)
    await expect(toggle).toBeVisible()
    await expect(toggle).toHaveCount(1)
    await expect(page.getByRole('button', { name: /切换至老人模式|切换至常规模式/ })).toBeVisible()
    await expect(page.getByRole('button', { name: /切换语言|Switch language/ })).toBeVisible()
  })

  test('REQ-001.2: 浅色切换深色即时生效且页面不刷新', async ({ page }) => {
    await enterMenu(page)
    await page.evaluate(() => {
      ;(window as unknown as { __themeMarker?: string }).__themeMarker = 'kept'
    })
    await themeButton(page).click()
    // 等待 250ms 全局颜色过渡完成后再断言计算样式
    await page.waitForTimeout(400)
    const state = await readThemeState(page)
    expect(state.className).toContain('dark')
    expect(state.bodyBg).toBe(DARK_BG)
    const marker = await page.evaluate(() => (window as unknown as { __themeMarker?: string }).__themeMarker)
    expect(marker).toBe('kept')
  })

  test('REQ-001.3: 深色主题覆盖浮层，Toast 反转为浅底', async ({ page }) => {
    await enterMenu(page)
    await themeButton(page).click()
    await page.waitForTimeout(400)
    // Toast 文案描述切换后的目标状态，深色下反转为浅底深字
    const toast = page.getByText('已切换为深色模式')
    await expect(toast).toBeVisible()
    const toastBg = await toast.evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(toastBg).toBe(LIGHT_BG)
    // 桌边服务弹窗容器使用深色卡片表面
    const dialog = await openServiceDialog(page)
    const dialogBg = await dialog.evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(dialogBg).toBe(CARD_BG)
  })

  test('REQ-001.4: 再次点击切回浅色，仅存在两档状态', async ({ page }) => {
    await enterMenu(page)
    const toggle = themeButton(page)
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await page.waitForTimeout(400)
    const state = await readThemeState(page)
    expect(state.className).not.toContain('dark')
    expect(state.bodyBg).toBe(LIGHT_BG)
  })

  test('REQ-002.1: 首次访问无存储时默认浅色', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('button', { name: /A08/ }).first()).toBeVisible()
    await page.waitForTimeout(400)
    const state = await readThemeState(page)
    expect(state.className).not.toContain('dark')
    expect(state.bodyBg).toBe(LIGHT_BG)
    expect(state.metaColor).toBe('#fbf5ea')
    const stored = await page.evaluate(() => localStorage.getItem('color-theme'))
    expect(stored).toBeNull()
  })

  test('REQ-002.2: 主题偏好持久化，刷新后保持深色', async ({ page }) => {
    await enterMenu(page)
    await themeButton(page).click()
    await expect.poll(() => page.evaluate(() => localStorage.getItem('color-theme'))).toBe('dark')
    await page.reload()
    await page.waitForTimeout(400)
    const reloaded = await readThemeState(page)
    expect(reloaded.className).toContain('dark')
    expect(reloaded.bodyBg).toBe(DARK_BG)
    await dismissPromo(page) // 刷新后点餐页重新挂载并弹出推销弹窗
    await themeButton(page).click()
    await expect.poll(() => page.evaluate(() => localStorage.getItem('color-theme'))).toBe('light')
  })

  test('REQ-002.3: 本地存储不可用时切换仍可用且不报错，刷新回落浅色', async ({ page }) => {
    const pageErrors: string[] = []
    page.on('pageerror', (error) => pageErrors.push(error.message))
    await page.addInitScript(() => {
      const fail = () => {
        throw new Error('localStorage is disabled for test')
      }
      Storage.prototype.getItem = fail
      Storage.prototype.setItem = fail
    })
    await enterMenu(page)
    await themeButton(page).click()
    await page.waitForTimeout(400)
    const state = await readThemeState(page)
    expect(state.className).toContain('dark')
    expect(state.bodyBg).toBe(DARK_BG)
    expect(pageErrors).toEqual([])
    // 内存态不持久化：刷新后回落到默认浅色
    await page.reload()
    await page.waitForTimeout(400)
    const reloaded = await readThemeState(page)
    expect(reloaded.className).not.toContain('dark')
    expect(reloaded.bodyBg).toBe(LIGHT_BG)
  })

  test('REQ-002.4: 已保存深色偏好时首屏在 React 渲染前即为深色', async ({ page }) => {
    await page.addInitScript(() => {
      try {
        localStorage.setItem('color-theme', 'dark')
      } catch {
        // 存储不可用时该用例不适用
      }
      const snapshots: Array<{ className: string; rootChildren: number }> = []
      ;(window as unknown as { __themeSnapshots?: typeof snapshots }).__themeSnapshots = snapshots
      const record = () => {
        const html = document.documentElement
        if (!html) return
        const root = document.getElementById('root')
        snapshots.push({ className: html.className, rootChildren: root ? root.childElementCount : 0 })
      }
      const attach = () => {
        if (!document.documentElement) return false
        record()
        new MutationObserver(record).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
        return true
      }
      if (!attach()) {
        const bootstrap = new MutationObserver(() => {
          if (attach()) bootstrap.disconnect()
        })
        bootstrap.observe(document, { childList: true, subtree: true })
      }
    })
    await page.goto('/')
    await expect(page.getByRole('button', { name: /A08/ }).first()).toBeVisible()
    await page.waitForTimeout(400)
    const snapshots = await page.evaluate(
      () => (window as unknown as { __themeSnapshots?: Array<{ className: string; rootChildren: number }> }).__themeSnapshots || [],
    )
    const firstDark = snapshots.find((snapshot) => /\bdark\b/.test(snapshot.className))
    expect(firstDark).toBeTruthy()
    // 首次挂上 dark class 时 React 尚未渲染任何内容，证明由 index.html 内联脚本在挂载前应用
    expect(firstDark!.rootChildren).toBe(0)
    const state = await readThemeState(page)
    expect(state.metaColor).toBe('#151210')
    expect(state.bodyBg).toBe(DARK_BG)
  })

  test('REQ-003.1: 主题入口仅在顶部栏，首页与欢迎页无入口', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('button', { name: /A08/ }).first()).toBeVisible()
    await expect(themeButton(page)).toHaveCount(0)
    await page.getByRole('button', { name: /A08/ }).first().click() // welcome
    await expect(page.getByRole('button', { name: /进入点餐|Enter/ })).toBeVisible()
    await expect(themeButton(page)).toHaveCount(0)
    await page.getByRole('button', { name: /进入点餐|Enter/ }).click() // menu
    await dismissPromo(page)
    await expect(themeButton(page)).toHaveCount(1)
  })

  test('REQ-003.2: 首页与欢迎页沿用已保存的深色主题', async ({ page }) => {
    await page.addInitScript(() => {
      try {
        localStorage.setItem('color-theme', 'dark')
      } catch {
        // 存储不可用时该用例不适用
      }
    })
    await page.goto('/')
    await expect(page.getByRole('button', { name: /A08/ }).first()).toBeVisible()
    await page.waitForTimeout(400)
    const homeState = await readThemeState(page)
    expect(homeState.className).toContain('dark')
    expect(homeState.bodyBg).toBe(DARK_BG)
    await expect(themeButton(page)).toHaveCount(0)
    await page.getByRole('button', { name: /A08/ }).first().click()
    await expect(page.getByRole('button', { name: /进入点餐|Enter/ })).toBeVisible()
    await page.waitForTimeout(400)
    const welcomeState = await readThemeState(page)
    expect(welcomeState.className).toContain('dark')
    expect(welcomeState.bodyBg).toBe(DARK_BG)
    await expect(themeButton(page)).toHaveCount(0)
  })

  test('REQ-004.1: 深色保留品牌红与金色强调色', async ({ page }) => {
    await enterMenu(page)
    await themeButton(page).click()
    await page.waitForTimeout(400)
    // 分类选中态使用品牌红实心面（chili-600）
    const selectedCategory = page.getByRole('button', { name: '推荐' })
    const categoryBg = await selectedCategory.evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(categoryBg).toBe(BRAND_BG)
    // 商品卡金色徽标保持不变（amber-400 深字）
    const badge = page.locator('article').first().getByText('人气 No.1')
    const badgeBg = await badge.evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(badgeBg).toBe(AMBER_BG)
    // 主操作按钮（加入购物车）使用 chili-600 实心面
    await page.locator('article').first().locator('button').last().click()
    const addButton = page.getByRole('button', { name: '加入本桌购物车' })
    await expect(addButton).toBeVisible()
    const addBg = await addButton.evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(addBg).toBe(BRAND_BG)
  })

  test('REQ-004.2: 深色正文、辅助文字与价格对比度不低于 WCAG AA', async ({ page }) => {
    await enterMenu(page)
    await themeButton(page).click()
    await page.waitForTimeout(400)
    const card = page.locator('article').first()
    const cardBg = await card.evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(cardBg).toBe(CARD_BG)
    const titleColor = await card.locator('h3').evaluate((el) => getComputedStyle(el).color)
    const descColor = await card.locator('p').first().evaluate((el) => getComputedStyle(el).color)
    const priceColor = await card.locator('p').filter({ hasText: '¥' }).first().evaluate((el) => getComputedStyle(el).color)
    expect(contrastRatio(titleColor, cardBg)).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(descColor, cardBg)).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(priceColor, cardBg)).toBeGreaterThanOrEqual(4.5)
  })

  test('REQ-004.3: 深色下菜品图片不应用反色或滤镜', async ({ page }) => {
    await enterMenu(page)
    await themeButton(page).click()
    await page.waitForTimeout(400)
    const filter = await page.locator('article').first().locator('img').evaluate((el) => getComputedStyle(el).filter)
    expect(filter).toBe('none')
  })

  test('REQ-005: 老人模式与深色主题独立可叠加', async ({ page }) => {
    await enterMenu(page)
    await page.getByRole('button', { name: '切换至老人模式' }).click()
    await themeButton(page).click()
    await page.waitForTimeout(400)
    const state = await readThemeState(page)
    expect(state.className).toContain('elderly')
    expect(state.className).toContain('dark')
    const fontSize = await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)
    expect(fontSize).toBe('20px')
    // 切回浅色不影响老人模式
    await themeButton(page).click()
    await page.waitForTimeout(400)
    const afterState = await readThemeState(page)
    expect(afterState.className).toContain('elderly')
    expect(afterState.className).not.toContain('dark')
  })

  test('REQ-006: 主题入口中英双语且暴露当前状态', async ({ page }) => {
    await enterMenu(page)
    const zhToggle = page.getByRole('button', { name: '切换为深色模式' })
    await expect(zhToggle).toBeVisible()
    await expect(zhToggle).toHaveAttribute('aria-pressed', 'false')
    await page.getByRole('button', { name: '切换语言' }).click()
    const enToggle = page.getByRole('button', { name: 'Switch to dark mode' })
    await expect(enToggle).toBeVisible()
    await enToggle.click()
    await expect(page.getByRole('button', { name: 'Switch to light mode' })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByText('Switched to dark mode')).toBeVisible()
  })
})
