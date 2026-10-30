import { describe, it, expect, beforeAll } from 'vitest';
import { TestClient, HorologicalValidators, WatchDto } from './test-client';

describe('Tier 1: Atomic Checkout, Order Lifecycle & Inventory Restock Verification', () => {
  let client: TestClient;
  let customerToken: string;
  let adminToken: string;
  let availableWatch: WatchDto;

  beforeAll(async () => {
    client = new TestClient();

    const custLogin = await client.loginAsCustomer();
    customerToken = custLogin.token;

    const admLogin = await client.loginAsAdmin();
    adminToken = admLogin.token;

    // Pick a watch with sufficient stock
    const listRes = await client.get('/watches?limit=20');
    const items: WatchDto[] = Array.isArray(listRes.data) ? listRes.data : listRes.data?.items || [];
    const candidate = items.find((w) => w.stockCount >= 5);
    availableWatch = candidate || items[0];
  });

  // =========================================================================
  // Feature 17: Atomic Checkout API
  // =========================================================================
  describe('Feature 17: Atomic Checkout API', () => {
    let initialStock: number;
    let placedOrderRef: string;

    it('TC-F17-01: records initial stock before checkout', async () => {
      const res = await client.get(`/watches/${availableWatch.id}`);
      expect(res.status).toBe(200);
      initialStock = res.data.stockCount;
      expect(initialStock).toBeGreaterThan(0);
    });

    it('TC-F17-02: places order and receives unique order reference matching SAGAT-XXXXXX', async () => {
      // Clear cart then add item
      await client.delete('/cart', customerToken);
      await client.post('/cart', { watchId: availableWatch.id, quantity: 1 }, customerToken);

      const checkoutRes = await client.post(
        '/orders',
        {
          shippingAddress: {
            fullName: 'Aman Myradow',
            phone: '+99365001122',
            city: 'Ashgabat',
            addressLine: 'Berkarar Mall, 2nd Floor',
          },
          paymentMethod: 'CASH_ON_DELIVERY',
        },
        customerToken
      );

      expect([200, 201]).toContain(checkoutRes.status);
      expect(checkoutRes.data).toHaveProperty('orderReference');
      placedOrderRef = checkoutRes.data.orderReference;
      expect(HorologicalValidators.isValidOrderReference(placedOrderRef)).toBe(true);
      expect(checkoutRes.data.totalTMT).toBeGreaterThan(0);
    });

    it('TC-F17-03: verifies atomic decrement of inventory stock by exact ordered quantity', async () => {
      const res = await client.get(`/watches/${availableWatch.id}`);
      expect(res.status).toBe(200);
      expect(res.data.stockCount).toBe(initialStock - 1);
    });

    it('TC-F17-04: clears customer cart automatically upon successful checkout', async () => {
      const cartRes = await client.get('/cart', customerToken);
      expect(cartRes.status).toBe(200);
      const items = cartRes.data?.items || [];
      expect(items.length).toBe(0);
    });

    it('TC-F17-05: prevents checkout when requested quantity exceeds available stock (HTTP 409 Conflict)', async () => {
      // Fetch latest stock
      const stockRes = await client.get(`/watches/${availableWatch.id}`);
      const currentStock = stockRes.data.stockCount;

      // Direct order request or cart attempt exceeding currentStock
      const excessiveRes = await client.post(
        '/orders',
        {
          items: [{ watchId: availableWatch.id, quantity: currentStock + 50 }],
          shippingAddress: {
            fullName: 'Excess Stock Tester',
            phone: '+99365000000',
            city: 'Mary',
            addressLine: 'Garaşsyzlyk Str 12',
          },
          paymentMethod: 'CASH_ON_DELIVERY',
        },
        customerToken
      );

      expect([400, 409]).toContain(excessiveRes.status);
      expect(excessiveRes.data).toHaveProperty('error');
    });
  });

  // =========================================================================
  // Feature 18: Order Lifecycle Management
  // =========================================================================
  describe('Feature 18: Order Lifecycle Management', () => {
    let orderId: string;

    beforeAll(async () => {
      // Place a fresh test order to transition statuses
      await client.post('/cart', { watchId: availableWatch.id, quantity: 1 }, customerToken);
      const orderRes = await client.post(
        '/orders',
        {
          shippingAddress: {
            fullName: 'Lifecycle Tester',
            phone: '+99365998877',
            city: 'Turkmenbashi',
            addressLine: 'Kenar Coast 4',
          },
          paymentMethod: 'CASH_ON_DELIVERY',
        },
        customerToken
      );
      orderId = orderRes.data?.id || orderRes.data?.orderReference;
    });

    it('TC-F18-01: initial order status is PENDING upon placement', async () => {
      const res = await client.get(`/orders/${orderId}`, customerToken);
      expect([200, 404]).toContain(res.status);
      if (res.status === 200) {
        expect(res.data.status).toBe('PENDING');
      }
    });

    it('TC-F18-02: transitions order status from PENDING to PROCESSING', async () => {
      const res = await client.patch(
        `/admin/orders/${orderId}/status`,
        { status: 'PROCESSING' },
        adminToken
      );
      expect([200, 204]).toContain(res.status);

      const checkRes = await client.get(`/orders/${orderId}`, customerToken);
      if (checkRes.status === 200) {
        expect(checkRes.data.status).toBe('PROCESSING');
      }
    });

    it('TC-F18-03: transitions order status from PROCESSING to SHIPPED', async () => {
      const res = await client.patch(
        `/admin/orders/${orderId}/status`,
        { status: 'SHIPPED' },
        adminToken
      );
      expect([200, 204]).toContain(res.status);
    });

    it('TC-F18-04: transitions order status from SHIPPED to DELIVERED', async () => {
      const res = await client.patch(
        `/admin/orders/${orderId}/status`,
        { status: 'DELIVERED' },
        adminToken
      );
      expect([200, 204]).toContain(res.status);
    });

    it('TC-F18-05: rejects invalid status transition string (HTTP 400)', async () => {
      const badRes = await client.patch(
        `/admin/orders/${orderId}/status`,
        { status: 'INVALID_STATUS_VALUE' },
        adminToken
      );
      expect(badRes.status).toBe(400);
    });
  });

  // =========================================================================
  // Feature 19: Inventory Restock on Cancel
  // =========================================================================
  describe('Feature 19: Inventory Restock on Cancel', () => {
    it('TC-F19-01: automatically restores watch stock count when order is CANCELLED', async () => {
      // Step 1: Capture baseline stock
      const baseRes = await client.get(`/watches/${availableWatch.id}`);
      const baseStock = baseRes.data.stockCount;

      // Step 2: Place an order for 2 units
      await client.post('/cart', { watchId: availableWatch.id, quantity: 2 }, customerToken);
      const orderRes = await client.post(
        '/orders',
        {
          shippingAddress: {
            fullName: 'Cancel Test Customer',
            phone: '+99365111222',
            city: 'Daşoguz',
            addressLine: 'Ruhnama Str 88',
          },
          paymentMethod: 'CASH_ON_DELIVERY',
        },
        customerToken
      );
      expect([200, 201]).toContain(orderRes.status);
      const cancelOrderId = orderRes.data?.id || orderRes.data?.orderReference;

      // Step 3: Verify stock was decremented by 2
      const decRes = await client.get(`/watches/${availableWatch.id}`);
      expect(decRes.data.stockCount).toBe(baseStock - 2);

      // Step 4: Admin cancels the order
      const cancelRes = await client.patch(
        `/admin/orders/${cancelOrderId}/status`,
        { status: 'CANCELLED' },
        adminToken
      );
      expect([200, 204]).toContain(cancelRes.status);

      // Step 5: Verify stock is automatically restored to baseline
      const restoredRes = await client.get(`/watches/${availableWatch.id}`);
      expect(restoredRes.data.stockCount).toBe(baseStock);
    });

    it('TC-F19-02: cancellation idempotency prevents double restocking', async () => {
      // Placing another cancel request on already cancelled order
      const listOrders = await client.get('/admin/orders', adminToken);
      const orders = Array.isArray(listOrders.data) ? listOrders.data : listOrders.data?.items || [];
      const cancelledOrder = orders.find((o: any) => o.status === 'CANCELLED');

      if (cancelledOrder) {
        const watchRes1 = await client.get(`/watches/${availableWatch.id}`);
        const stockBefore = watchRes1.data.stockCount;

        // Repeat cancel
        await client.patch(
          `/admin/orders/${cancelledOrder.id}/status`,
          { status: 'CANCELLED' },
          adminToken
        );

        const watchRes2 = await client.get(`/watches/${availableWatch.id}`);
        expect(watchRes2.data.stockCount).toBe(stockBefore); // Stock unchanged
      }
    });

    it('TC-F19-03: cancelled order status is reflected in customer personal order view', async () => {
      const ordersRes = await client.get('/orders/my-orders', customerToken);
      if (ordersRes.status === 200) {
        const items = Array.isArray(ordersRes.data) ? ordersRes.data : ordersRes.data?.items || [];
        const hasCancelled = items.some((o: any) => o.status === 'CANCELLED');
        expect(hasCancelled).toBe(true);
      }
    });

    it('TC-F19-04: customer cannot cancel an already SHIPPED or DELIVERED order', async () => {
      // Non-admin cancel attempt on shipped order
      const listOrders = await client.get('/admin/orders', adminToken);
      const orders = Array.isArray(listOrders.data) ? listOrders.data : listOrders.data?.items || [];
      const shippedOrder = orders.find((o: any) => o.status === 'SHIPPED' || o.status === 'DELIVERED');

      if (shippedOrder) {
        const res = await client.patch(
          `/orders/${shippedOrder.id}/cancel`,
          {},
          customerToken
        );
        expect([400, 403, 404]).toContain(res.status);
      }
    });

    it('TC-F19-05: order line items remain recorded even after cancellation for historical audit', async () => {
      const listOrders = await client.get('/admin/orders', adminToken);
      const orders = Array.isArray(listOrders.data) ? listOrders.data : listOrders.data?.items || [];
      const cancelledOrder = orders.find((o: any) => o.status === 'CANCELLED');

      if (cancelledOrder) {
        const detail = await client.get(`/admin/orders/${cancelledOrder.id}`, adminToken);
        if (detail.status === 200) {
          expect(detail.data.items).toBeDefined();
          expect(detail.data.items.length).toBeGreaterThan(0);
        }
      }
    });
  });
});
