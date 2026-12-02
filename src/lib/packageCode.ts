const CODE_LENGTH = 12

/**
 * 生成 12 位纯数字核销码（允许前导 0）。
 * 优先使用 crypto.getRandomValues + 拒绝采样（仅接受 < 250 的字节），避免取模偏差；
 * crypto 不可用或抛错时降级为 Math.random。码只在购买事件处理器中生成一次并写入状态。
 */
export function generateRedemptionCode(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const digits: string[] = []
      const buffer = new Uint8Array(CODE_LENGTH)
      let cursor = buffer.length
      while (digits.length < CODE_LENGTH) {
        if (cursor >= buffer.length) {
          crypto.getRandomValues(buffer)
          cursor = 0
        }
        const byte = buffer[cursor++]
        if (byte < 250) digits.push(String(byte % 10))
      }
      return digits.join('')
    }
  } catch {
    // crypto 不可用时走下方 Math.random 降级分支
  }
  return Array.from({ length: CODE_LENGTH }, () => Math.floor(Math.random() * 10)).join('')
}
