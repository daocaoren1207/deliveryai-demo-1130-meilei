export type OrderStage = 'submitted' | 'accepted' | 'cooking' | 'served'
export type ViewName = 'home' | 'welcome' | 'menu' | 'order' | 'checkout' | 'package'

export interface Product {
  id: string
  name: string
  description: string
  category: string
  price: number
  image: string
  badge?: string
  orderedCount?: number
  options?: {
    portion?: string[]
    flavor?: string[]
    spicy?: string[]
  }
}

export interface CartItem {
  uid: string
  productId: string
  name: string
  price: number
  quantity: number
  image: string
  spec: string
  orderedBy: string
}

export interface OrderItem extends CartItem {
  stage: OrderStage
  cancelState?: 'requested' | 'approved'
}

export interface ServiceRequest {
  id: string
  type: string
  createdAt: string
  status: 'waiting' | 'responded'
}

/** 套餐内的一道菜品引用，数量与菜品 id 对应 `src/data/menu.ts`。 */
export interface PackageItem {
  productId: string
  quantity: number
}

/** 双11套餐静态配置。 */
export interface PackageOffer {
  id: string
  nameKey: string
  descKey: string
  originalPrice: number
  price: number
  image: string
  items: PackageItem[]
}

/** 当前桌台的套餐购买记录（仅前端内存态，刷新/重置清空）。 */
export interface PackagePurchase {
  packageId: string
  table: string
  code: string
  purchasedAt: number
}

export interface AppState {
  view: ViewName
  table: string | null
  diners: string[]
  cart: CartItem[]
  orderItems: OrderItem[]
  orderStage: OrderStage
  soldOut: string[]
  services: ServiceRequest[]
  paid: boolean
  packagePurchase: PackagePurchase | null
  lastMessage: string
}

export type AppAction =
  | { type: 'BIND_TABLE'; table: string }
  | { type: 'SET_VIEW'; view: ViewName }
  | { type: 'ADD_CART'; item: CartItem }
  | { type: 'CHANGE_QTY'; uid: string; delta: number }
  | { type: 'SUBMIT_ORDER' }
  | { type: 'SET_STAGE'; stage: OrderStage }
  | { type: 'TOGGLE_SOLD_OUT'; productId: string }
  | { type: 'CALL_SERVICE'; service: string }
  | { type: 'RESPOND_SERVICES' }
  | { type: 'REQUEST_CANCEL'; uid: string }
  | { type: 'PAY' }
  | { type: 'PURCHASE_PACKAGE'; purchase: PackagePurchase }
  | { type: 'RESET' }
  | { type: 'SET_MESSAGE'; message: string }
