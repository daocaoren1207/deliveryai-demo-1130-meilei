import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BadgeCheck, Check, ChefHat, ChevronRight, Clock3, Plus, ReceiptText, RotateCcw, Sparkles, UtensilsCrossed } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { RedemptionCode } from '@/components/RedemptionCode'
import { double11Package } from '@/data/package'
import { money } from '@/lib/utils'
import type { OrderItem, OrderStage, PackagePurchase } from '@/types'

const stageIcons: Record<OrderStage, typeof Check> = {
  submitted: ReceiptText,
  accepted: Check,
  cooking: ChefHat,
  served: UtensilsCrossed,
}
const stageKeys: OrderStage[] = ['submitted', 'accepted', 'cooking', 'served']
const rank: Record<OrderStage, number> = { submitted: 0, accepted: 1, cooking: 2, served: 3 }

interface OrderViewProps {
  items: OrderItem[]
  stage: OrderStage
  purchase: PackagePurchase | null
  onAddMore: () => void
  onCancel: (uid: string) => void
  onCheckout: () => void
}

export function OrderView({ items, stage, purchase, onAddMore, onCancel, onCheckout }: OrderViewProps) {
  const { t } = useTranslation()
  const [codeOpen, setCodeOpen] = useState(false)
  const total = items.filter((item) => item.cancelState !== 'approved').reduce((sum, item) => sum + item.price * item.quantity, 0)

  // 已购买套餐时在订单页顶部展示「我的套餐」；空订单态同样展示（只买套餐未点菜也能再次查看核销码）
  const myPackageCard = purchase ? (
    <section className="rounded-3xl border border-amber-400/40 bg-amber-100/60 p-5 shadow-card dark:border-amber-400/25 dark:bg-amber-400/10" data-testid="my-package-card">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-bold text-chili-500 dark:text-chili-400"><Sparkles size={14} />{t('package.my_package')}</p>
          <h2 className="mt-1 truncate text-lg font-extrabold text-charcoal-900 dark:text-rice-100">{t('package.name')}</h2>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-charcoal-500 dark:text-rice-300">
            <strong className="text-chili-500 dark:text-chili-400">{money(double11Package.price)}</strong>
            <span className="rounded-full bg-amber-100 px-2 py-1 text-xs font-bold text-charcoal-700 dark:bg-amber-400/15 dark:text-amber-400">{t('package.status_pending')}</span>
          </p>
        </div>
        <Button variant="outline" onClick={() => setCodeOpen(true)}><BadgeCheck size={17} />{t('package.view_code')}</Button>
      </div>
    </section>
  ) : null

  const codeDialog = (
    <Dialog open={codeOpen} onOpenChange={setCodeOpen}>
      <DialogContent title={t('package.redemption_title')}>
        {purchase && <div className="mt-5"><RedemptionCode purchase={purchase} /></div>}
      </DialogContent>
    </Dialog>
  )

  if (!items.length) return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      {myPackageCard && <div className="mb-8">{myPackageCard}</div>}
      <div className="text-center"><span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-chili-500 shadow-card dark:bg-charcoal-900 dark:text-chili-400"><ReceiptText size={28} /></span><h2 className="mt-5 text-2xl font-extrabold text-charcoal-900 dark:text-rice-100">{t('order.empty_title')}</h2><p className="mt-2 text-charcoal-500 dark:text-rice-300">{t('order.empty_desc')}</p><Button onClick={onAddMore} className="mt-6"><Plus size={17} />{t('order.start')}</Button></div>
      {codeDialog}
    </main>
  )

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 lg:px-6 lg:py-8">
      {myPackageCard && <div className="mb-6">{myPackageCard}</div>}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-sm font-bold text-chili-500 dark:text-chili-400">{t('order.badge')}</p><h1 className="mt-1 text-3xl font-extrabold text-charcoal-900 dark:text-rice-100">{t('order.title')}</h1></div><Button variant="outline" onClick={onAddMore}><Plus size={17} />{t('order.add_more')}</Button></div>
      <div className="mt-6 grid gap-5 lg:grid-cols-5">
        <section className="rounded-3xl bg-charcoal-900 p-5 text-white shadow-card lg:col-span-2">
          <div className="flex items-center justify-between"><h2 className="font-bold">{t('order.progress')}</h2><span className="flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs text-amber-400"><Clock3 size={13} />{t('order.realtime')}</span></div>
          <div className="mt-6 space-y-1">
            {stageKeys.map((id, index) => {
              const active = index <= rank[stage]
              const Icon = stageIcons[id]
              return <div key={id} className="relative flex gap-4 pb-7 last:pb-0">{index < stageKeys.length - 1 && <span className={`absolute left-4 top-8 h-full w-px ${active && index < rank[stage] ? 'bg-amber-400' : 'bg-white/15'}`} />}<span className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${active ? 'bg-amber-400 text-charcoal-900' : 'bg-white/10 text-white/40 dark:text-white/60'}`}><Icon size={15} /></span><div><p className={`font-bold ${active ? 'text-white' : 'text-white/40 dark:text-white/60'}`}>{t(`order.stage.${id}.label`)}</p><p className={`mt-1 text-xs ${active ? 'text-rice-200' : 'text-white/30 dark:text-white/55'}`}>{active ? t(`order.stage.${id}.note`) : t('order.waiting')}</p></div></div>
            })}
          </div>
        </section>

        <section className="rounded-3xl bg-white p-5 shadow-card dark:bg-charcoal-900 lg:col-span-3">
          <div className="flex items-center justify-between"><div><h2 className="text-lg font-extrabold text-charcoal-900 dark:text-rice-100">{t('order.items_title')}</h2><p className="mt-1 text-xs text-charcoal-500 dark:text-rice-300">{t('order.order_no')}</p></div><span className="rounded-full bg-chili-50 px-3 py-1 text-xs font-bold text-chili-600 dark:bg-chili-500/15 dark:text-chili-400">{t('order.item_count', { count: items.length })}</span></div>
          <div className="mt-5 space-y-4">
            {items.map((item) => <div key={item.uid} className="flex gap-3 border-b border-charcoal-900/5 pb-4 last:border-0 dark:border-white/10"><img src={item.image} alt={item.name} className="h-16 w-16 rounded-xl object-cover" /><div className="min-w-0 flex-1"><div className="flex justify-between gap-3"><p className="truncate font-bold text-charcoal-900 dark:text-rice-100">{item.name} <span className="font-normal text-charcoal-500 dark:text-rice-300">× {item.quantity}</span></p><strong className="text-charcoal-900 dark:text-rice-100">{money(item.price * item.quantity)}</strong></div><p className="mt-1 text-xs text-charcoal-500 dark:text-rice-300">{item.spec} · {t('order.ordered_by', { name: item.orderedBy })}</p><div className="mt-2 flex items-center justify-between"><span className="rounded-full bg-amber-100 px-2 py-1 text-xs font-bold text-charcoal-700 dark:bg-amber-400/15 dark:text-amber-400">{t(`order.stage.${item.stage}.label`)}</span>{item.cancelState ? <span className="text-xs font-bold text-amber-500 dark:text-amber-400">{t('order.cancel_pending')}</span> : item.stage !== 'served' && <button onClick={() => onCancel(item.uid)} className="flex items-center gap-1 text-xs font-semibold text-charcoal-500 hover:text-chili-500 dark:text-rice-300 dark:hover:text-chili-400"><RotateCcw size={13} />{t('order.cancel')}</button>}</div></div></div>)}
          </div>
          <button className="mt-3 flex w-full items-center justify-between rounded-2xl bg-rice-100 p-4 text-left dark:bg-charcoal-800"><span><small className="block text-charcoal-500 dark:text-rice-300">{t('order.total')}</small><strong className="text-xl text-chili-500 dark:text-chili-400">{money(total)}</strong></span><span className="flex items-center gap-1 text-sm font-bold text-charcoal-900 dark:text-rice-100">{t('order.view_detail')}<ChevronRight size={16} /></span></button>
          <Button onClick={onCheckout} className="mt-4 w-full"><ReceiptText size={17} />{t('order.checkout')}</Button>
        </section>
      </div>
      {codeDialog}
    </main>
  )
}
