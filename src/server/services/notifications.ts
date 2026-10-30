// src/server/services/notifications.ts

export interface OrderNotificationPayload {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  shippingAddress?: {
    city?: string;
    addressLine1?: string;
    addressLine2?: string;
  };
  paymentMethod?: string;
  totalTMT: number;
  items?: Array<{
    brand: string;
    modelName?: string;
    model?: string;
    quantity: number;
    subtotalTMT: number;
  }>;
  notes?: string | null;
}

/**
 * Formats an order notification message in plain text for instant Telegram delivery.
 */
export function buildOrderTelegramMessage(order: OrderNotificationPayload): string {
  const lines: string[] = [
    `⌚ SAGAT — New Watch Order`,
    `Order #: ${order.orderNumber}`,
    `Customer: ${order.customerName}`,
    `Phone: ${order.customerPhone}`,
  ];

  if (order.shippingAddress?.city || order.shippingAddress?.addressLine1) {
    const addr = [order.shippingAddress.city, order.shippingAddress.addressLine1, order.shippingAddress.addressLine2]
      .filter(Boolean)
      .join(', ');
    lines.push(`Delivery: ${addr}`);
  }

  if (order.paymentMethod) {
    lines.push(`Payment: ${order.paymentMethod}`);
  }

  if (Array.isArray(order.items) && order.items.length > 0) {
    lines.push('', 'Items:');
    for (const item of order.items) {
      const title = `${item.brand} ${item.modelName || item.model || ''}`.trim();
      lines.push(`• ${title} x${item.quantity} — ${Number(item.subtotalTMT).toLocaleString('en-US')} TMT`);
    }
  }

  lines.push('', `Total: ${Number(order.totalTMT).toLocaleString('en-US')} TMT`);

  if (order.notes) {
    lines.push(`Notes: ${order.notes}`);
  }

  return lines.join('\n');
}

/**
 * Dispatches an instant Telegram message to the boutique owner/staff channel
 * when `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` are configured.
 * Non-blocking: never throws or delays customer checkout.
 */
export async function notifyNewOrder(order: OrderNotificationPayload): Promise<boolean> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();

  if (!botToken || !chatId) {
    return false;
  }

  try {
    const text = buildOrderTelegramMessage(order);
    const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
      }),
    });

    if (!response.ok) {
      console.warn(`[NOTIFICATIONS] Telegram API responded with HTTP ${response.status}`);
      return false;
    }

    return true;
  } catch (err) {
    console.warn('[NOTIFICATIONS] Failed to send Telegram order alert:', err);
    return false;
  }
}
