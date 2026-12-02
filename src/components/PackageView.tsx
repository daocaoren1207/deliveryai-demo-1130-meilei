import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, BadgeCheck, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { RedemptionCode } from '@/components/RedemptionCode'
import { getProduct } from '@/data/menu'
import { double11Package, packageSavings } from '@/data/package'
import { money } from '@/lib/utils'
import type { PackagePurchase } from '@/types'

interface PackageViewProps {
  purchase: PackagePurchase | null
  onBack: () => void
  onPurchase: () => void
}

/**
 * 双11套餐详情页（`#/package`）：套餐信息、菜品清单、价格、购买确认与购买成功态。
 * 购买成功后展示核销码；每桌限购一份，已购买时按钮置为禁用态。
 */
export function PackageView({ purchase, onBack, onPurchase }: PackageViewProps) {
  const { t } = useTranslation()
  const [confirmOpen, setConfirmOpen] = useState(false)

  const handleBuyClick = () => {
    if (purchase) return
    setConfirmOpen(true)
  }

  const handleConfirm = () => {
    onPurchase()
    setConfirmOpen(false)
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 lg:px-6 lg:py-8">
      <button onClick={onBack} className="flex items-center gap-2 text-sm font-bold text-charcoal-500 hover:text-chili-500 dark:text-rice-300 dark:hover:text-chili-400">
        <ArrowLeft size={16} />{t('package.back_menu')}
      </button>

      <section className="mt-4 overflow-hidden rounded-3xl border border-charcoal-900/5 bg-white shadow-card dark:border-white/10 dark:bg-charcoal-900">
        <div className="relative h-48 sm:h-56">
          <img src={double11Package.image} alt={t('package.name')} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal-900/50 to-transparent" />
          <span className="absolute left-4 top-4 rounded-full bg-amber-400 px-3 py-1 text-xs font-extrabold text-charcoal-900">{t('package.badge')}</span>
        </div>
        <div className="p-5 sm:p-6">
          <h1 className="text-2xl font-extrabold text-charcoal-900 dark:text-rice-100 sm:text-3xl">{t('package.name')}</h1>
          <p className="mt-2 text-sm leading-6 text-charcoal-500 dark:text-rice-300">{t('package.desc')}</p>
          <div className="mt-4 flex flex-wrap items-end gap-3">
            <strong className="text-3xl font-extrabold text-chili-500 dark:text-chili-400">{money(double11Package.price)}</strong>
            <span className="text-sm text-charcoal-500 dark:text-rice-300"><s>{t('package.original_price')} {money(double11Package.originalPrice)}</s></span>
            <span className="rounded-full bg-chili-50 px-3 py-1 text-xs font-bold text-chili-600 dark:bg-chili-500/15 dark:text-chili-400">{t('package.save')} {money(packageSavings)}</span>
          </div>

          <div className="mt-5">
            <Button onClick={handleBuyClick} disabled={!!purchase} className="w-full">
              {purchase ? <><BadgeCheck size={17} />{t('package.purchased')}</> : <><Sparkles size={17} />{t('package.buy_now')}</>}
            </Button>
          </div>

          {purchase && (
            <section className="mt-5 rounded-2xl border border-amber-400/40 bg-amber-100/60 p-4 dark:border-amber-400/25 dark:bg-amber-400/10" data-testid="purchase-success">
              <p className="flex items-center justify-center gap-2 font-extrabold text-charcoal-900 dark:text-rice-100">
                <BadgeCheck size={18} className="text-chili-500 dark:text-chili-400" />{t('package.success_title')}
              </p>
              <div className="mt-4"><RedemptionCode purchase={purchase} size="large" /></div>
            </section>
          )}
        </div>
      </section>

      <section className="mt-5 rounded-3xl border border-charcoal-900/5 bg-white p-5 shadow-card dark:border-white/10 dark:bg-charcoal-900 sm:p-6">
        <h2 className="text-lg font-extrabold text-charcoal-900 dark:text-rice-100">{t('package.items_title')}</h2>
        <ul className="mt-2 divide-y divide-charcoal-900/5 dark:divide-white/10">
          {double11Package.items.map(({ productId, quantity }) => {
            const product = getProduct(productId)
            if (!product) return null
            return (
              <li key={productId} className="flex items-center justify-between gap-3 py-3">
                <span className="min-w-0">
                  <strong className="block truncate text-sm text-charcoal-900 dark:text-rice-100">{t(product.name)}</strong>
                  <small className="text-xs text-charcoal-500 dark:text-rice-300">× {quantity}</small>
                </span>
                <span className="shrink-0 text-sm font-semibold text-charcoal-700 dark:text-rice-200">{money(product.price * quantity)}</span>
              </li>
            )
          })}
        </ul>
      </section>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent title={t('package.confirm_title')}>
          <div className="mt-4 rounded-2xl bg-white p-4 dark:bg-charcoal-800">
            <p className="font-extrabold text-charcoal-900 dark:text-rice-100">{t('package.name')}</p>
            <p className="mt-1 text-sm text-charcoal-500 dark:text-rice-300">{t('package.confirm_desc')}</p>
            <p className="mt-3 text-2xl font-extrabold text-chili-500 dark:text-chili-400">{money(double11Package.price)}</p>
          </div>
          <div className="mt-5 flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setConfirmOpen(false)}>{t('package.confirm_cancel')}</Button>
            <Button className="flex-1" onClick={handleConfirm}>{t('package.confirm_buy')}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </main>
  )
}
