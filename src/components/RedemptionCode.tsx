import { QRCodeSVG } from 'qrcode.react'
import { useTranslation } from 'react-i18next'
import type { PackagePurchase } from '@/types'

interface RedemptionCodeProps {
  purchase: PackagePurchase
  size?: 'default' | 'large'
}

/**
 * 套餐核销码：二维码 + 12 位数字码 + 「待核销」状态 + 到店出示说明。
 * 详情页成功态与订单页「查看核销码」复用同一组件，保证两处展示一致。
 * 二维码面板固定白底深码，深色主题下也可扫描。
 */
export function RedemptionCode({ purchase, size = 'default' }: RedemptionCodeProps) {
  const { t } = useTranslation()
  const qrSize = size === 'large' ? 220 : 180

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <div className="rounded-2xl bg-white p-4 shadow-card" role="img" aria-label={t('package.qr_alt')} data-testid="redemption-qr">
        <QRCodeSVG value={purchase.code} size={qrSize} level="M" bgColor="#ffffff" fgColor="#211f1c" />
      </div>
      <p className="break-all font-mono text-xl font-extrabold tracking-[0.2em] text-charcoal-900 dark:text-rice-100" data-testid="redemption-code">{purchase.code}</p>
      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-charcoal-700 dark:bg-amber-400/15 dark:text-amber-400">{t('package.status_pending')}</span>
      <p className="text-xs text-charcoal-500 dark:text-rice-300">{t('package.redemption_hint')}</p>
    </div>
  )
}
