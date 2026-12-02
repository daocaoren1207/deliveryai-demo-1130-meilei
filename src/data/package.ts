import hotpot from '@/assets/hotpot.jpg'
import type { PackageOffer } from '@/types'

// 双11双人畅吃套餐：菜品单价合计 277（68+42+48+39+28+16+18×2），活动价 199，立省 78。
// 菜品名称/描述复用 menu.p* 的既有 i18n key，不重复维护文案。
export const double11Package: PackageOffer = {
  id: 'double11-feast',
  nameKey: 'package.name',
  descKey: 'package.desc',
  originalPrice: 277,
  price: 199,
  image: hotpot,
  items: [
    { productId: 'p1', quantity: 1 },
    { productId: 'p3', quantity: 1 },
    { productId: 'p4', quantity: 1 },
    { productId: 'p5', quantity: 1 },
    { productId: 'p7', quantity: 1 },
    { productId: 'p9', quantity: 1 },
    { productId: 'p10', quantity: 2 },
  ],
}

export const packageSavings = double11Package.originalPrice - double11Package.price
