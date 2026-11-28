import http from 'http';

const BASE_URL = 'http://localhost:3000';

interface TestResult {
  name: string;
  category: string;
  passed: boolean;
  message: string;
  durationMs: number;
}

const results: TestResult[] = [];

async function makeRequest(
  method: string,
  path: string,
  body?: any,
  headers: Record<string, string> = {}
): Promise<{ status: number; data: any; headers: http.IncomingHttpHeaders }> {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const reqHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...headers,
    };

    let postData = '';
    if (body !== undefined) {
      postData = typeof body === 'string' ? body : JSON.stringify(body);
      reqHeaders['Content-Length'] = Buffer.byteLength(postData).toString();
    }

    const req = http.request(
      url,
      {
        method,
        headers: reqHeaders,
      },
      (res) => {
        let rawData = '';
        res.on('data', (chunk) => {
          rawData += chunk;
        });
        res.on('end', () => {
          let parsed = rawData;
          try {
            parsed = JSON.parse(rawData);
          } catch {
            // keep as text
          }
          resolve({
            status: res.statusCode || 0,
            data: parsed,
            headers: res.headers,
          });
        });
      }
    );

    req.on('error', (err) => reject(err));
    if (postData) {
      req.write(postData);
    }
    req.end();
  });
}

async function runTest(
  name: string,
  category: string,
  fn: () => Promise<void>
) {
  const start = Date.now();
  try {
    await fn();
    const duration = Date.now() - start;
    results.push({ name, category, passed: true, message: 'PASS', durationMs: duration });
    console.log(`✅ [PASS] ${category} > ${name} (${duration}ms)`);
  } catch (err: any) {
    const duration = Date.now() - start;
    results.push({
      name,
      category,
      passed: false,
      message: err.message || String(err),
      durationMs: duration,
    });
    console.error(`❌ [FAIL] ${category} > ${name}: ${err.message}`);
  }
}

function assert(condition: boolean, msg: string) {
  if (!condition) throw new Error(msg);
}

async function main() {
  console.log('====================================================');
  console.log('   DUKANAI COMPREHENSIVE PRODUCTION TEST SUITE     ');
  console.log('====================================================\n');

  // 1. Health & Server Check
  await runTest('Server is responsive and features loaded', 'HEALTH', async () => {
    const res = await makeRequest('GET', '/api/health');
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(res.data.status === 'ok', 'Expected status to be ok');
    assert(res.data.features?.authentication === 'enabled', 'Auth should be enabled');
    assert(res.data.features?.payments === 'sandbox_ready', 'Payments should be sandbox_ready');
  });

  // 2. Authentication Flow
  let authToken = '';
  const testPhone = `98${Math.floor(10000000 + Math.random() * 90000000)}`;

  await runTest('Password validation: rejects password < 6 characters', 'AUTH', async () => {
    const res = await makeRequest('POST', '/api/auth/register', {
      name: 'Rohan Patil',
      emailOrPhone: '9811122233',
      password: '123',
    });
    assert(res.status === 400, `Expected 400 for short password, got ${res.status}`);
  });

  await runTest('User Registration: creates new cashier account', 'AUTH', async () => {
    const res = await makeRequest('POST', '/api/auth/register', {
      name: 'गजानन जाधव',
      emailOrPhone: testPhone,
      password: 'securePassword123',
      role: 'CASHIER',
      shopName: 'श्री गणेश सुपरमार्ट',
    });
    assert(res.status === 201, `Expected 201, got ${res.status}`);
    assert(res.data.token, 'Expected token in registration response');
    assert(res.data.user?.role === 'CASHIER', 'Expected user role to be CASHIER');
    authToken = res.data.token;
  });

  await runTest('Duplicate registration is rejected (409)', 'AUTH', async () => {
    const res = await makeRequest('POST', '/api/auth/register', {
      name: 'Duplicate Test',
      emailOrPhone: testPhone,
      password: 'anotherPassword123',
    });
    assert(res.status === 409, `Expected 409 Conflict, got ${res.status}`);
  });

  await runTest('User Login: fails with wrong password (401)', 'AUTH', async () => {
    const res = await makeRequest('POST', '/api/auth/login', {
      emailOrPhone: testPhone,
      password: 'wrongPassword',
    });
    assert(res.status === 401, `Expected 401, got ${res.status}`);
  });

  await runTest('User Login: succeeds with valid credentials', 'AUTH', async () => {
    const res = await makeRequest('POST', '/api/auth/login', {
      emailOrPhone: testPhone,
      password: 'securePassword123',
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(res.data.token, 'Expected session token');
    authToken = res.data.token;
  });

  await runTest('Current user verification: /api/auth/me with Bearer token', 'AUTH', async () => {
    const res = await makeRequest('GET', '/api/auth/me', undefined, {
      Authorization: `Bearer ${authToken}`,
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(res.data.user?.name === 'गजानन जाधव', 'User name mismatch');
  });

  await runTest('Unauthorized access rejected without token (401)', 'AUTH', async () => {
    const res = await makeRequest('GET', '/api/auth/me');
    assert(res.status === 401, `Expected 401, got ${res.status}`);
  });

  // 3. Storage & Document Uploads
  let uploadedFileId = '';
  await runTest('Storage: rejects invalid MIME types (e.g. text/html)', 'STORAGE', async () => {
    const res = await makeRequest('POST', '/api/storage/upload', {
      fileName: 'exploit.html',
      mimeType: 'text/html',
      base64Data: Buffer.from('<h1>Bad</h1>').toString('base64'),
    });
    assert(res.status === 400, `Expected 400 for bad mimeType, got ${res.status}`);
  });

  await runTest('Storage: uploads valid invoice image (base64)', 'STORAGE', async () => {
    // 1x1 transparent PNG base64
    const pngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAA=';
    const res = await makeRequest('POST', '/api/storage/upload', {
      fileName: 'sample_bill.png',
      mimeType: 'image/png',
      base64Data: pngBase64,
    });
    assert(res.status === 201, `Expected 201, got ${res.status}`);
    assert(res.data.fileId, 'Expected fileId');
    assert(res.data.url.startsWith('/api/storage/'), 'Expected valid download URL');
    uploadedFileId = res.data.fileId;
  });

  await runTest('Storage: retrieves stored file with proper Content-Type', 'STORAGE', async () => {
    assert(Boolean(uploadedFileId), 'File ID missing');
    const res = await makeRequest('GET', `/api/storage/${uploadedFileId}`);
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(res.headers['content-type'] === 'image/png', 'Expected image/png content type');
  });

  await runTest('Storage: deletes file cleanly', 'STORAGE', async () => {
    assert(Boolean(uploadedFileId), 'File ID missing');
    const res = await makeRequest('DELETE', `/api/storage/${uploadedFileId}`);
    assert(res.status === 200, `Expected 200, got ${res.status}`);

    // Verify 404 after deletion
    const verifyRes = await makeRequest('GET', `/api/storage/${uploadedFileId}`);
    assert(verifyRes.status === 404, `Expected 404 after deletion, got ${verifyRes.status}`);
  });

  // 4. Payments & UPI Sandbox Gateway
  let testOrderId = '';
  await runTest('Payment: rejects non-positive amount (400)', 'PAYMENTS', async () => {
    const res = await makeRequest('POST', '/api/payments/create-order', {
      amount: -50,
      customerName: 'Test Customer',
    });
    assert(res.status === 400, `Expected 400, got ${res.status}`);
  });

  await runTest('Payment: creates UPI & Razorpay sandbox order', 'PAYMENTS', async () => {
    const res = await makeRequest('POST', '/api/payments/create-order', {
      amount: 450,
      currency: 'INR',
      receipt: 'INV-TEST-001',
      customerName: 'संतोष गायकवाड',
      customerPhone: '9822099999',
      upiId: 'shreeganesh@upi',
    });
    assert(res.status === 201, `Expected 201, got ${res.status}`);
    assert(res.data.orderId, 'Expected orderId');
    assert(res.data.upiIntentUrl.includes('upi://pay'), 'Expected valid UPI Intent URI');
    assert(res.data.status === 'created', 'Expected status to be created');
    testOrderId = res.data.orderId;
  });

  await runTest('Payment: verifies and captures sandbox payment', 'PAYMENTS', async () => {
    assert(Boolean(testOrderId), 'Order ID missing');
    const res = await makeRequest('POST', '/api/payments/verify', {
      orderId: testOrderId,
      paymentId: 'pay_sandbox_12345678',
      signature: 'sandbox_simulated_sig_ok',
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(res.data.verified === true, 'Expected verified: true');
    assert(res.data.status === 'captured', 'Expected status: captured');
  });

  await runTest('Payment: idempotency test on duplicate payment callback', 'PAYMENTS', async () => {
    assert(Boolean(testOrderId), 'Order ID missing');
    const res = await makeRequest('POST', '/api/payments/verify', {
      orderId: testOrderId,
      paymentId: 'pay_sandbox_12345678',
      signature: 'sandbox_simulated_sig_ok',
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(res.data.alreadyProcessed === true, 'Expected alreadyProcessed: true on repeat');
  });

  await runTest('Payment: webhook handles payment.captured event', 'PAYMENTS', async () => {
    const res = await makeRequest('POST', '/api/payments/webhook', {
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_wh_8888',
            order_id: testOrderId,
            amount: 45000,
            status: 'captured',
          },
        },
      },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(res.data.received === true, 'Expected received: true');
  });

  // 5. WhatsApp Business Integration
  await runTest('WhatsApp: rejects invalid Indian phone number (400)', 'WHATSAPP', async () => {
    const res = await makeRequest('POST', '/api/whatsapp/send-bill', {
      phone: '12345',
      customerName: 'Invalid Phone User',
      sale: { totalAmount: 100 },
    });
    assert(res.status === 400, `Expected 400 for bad phone, got ${res.status}`);
  });

  await runTest('WhatsApp: dispatches digital bill receipt with item breakdown & UPI link', 'WHATSAPP', async () => {
    const res = await makeRequest('POST', '/api/whatsapp/send-bill', {
      phone: '9822012345',
      customerName: 'रमेश पाटील',
      shopName: 'श्री गणेश सुपरमार्ट व किराणा',
      upiId: 'shreeganesh@upi',
      sale: {
        billNumber: 'INV-8899',
        totalAmount: 385,
        paymentMode: 'UPI',
        items: [
          { name: 'Parle-G 250g', quantity: 2, unit: 'packet', total: 50 },
          { name: 'Tata Salt 1kg', quantity: 1, unit: 'packet', total: 25 },
          { name: 'Fortune Sunflower Oil 1L', quantity: 2, unit: 'packet', total: 310 },
        ],
      },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(res.data.success === true, 'Expected success: true');
    assert(res.data.messagePreview.includes('श्री गणेश सुपरमार्ट'), 'Expected shop name in message');
    assert(res.data.messagePreview.includes('₹385'), 'Expected total in message');
    assert(res.data.messagePreview.includes('upi://pay'), 'Expected UPI payment link in message');
  });

  await runTest('WhatsApp: dispatches Udhaari reminder with direct payment link', 'WHATSAPP', async () => {
    const res = await makeRequest('POST', '/api/whatsapp/send-reminder', {
      phone: '9822099999',
      customerName: 'सुरेश कांबळे',
      balanceDue: 1850,
      shopName: 'श्री गणेश सुपरमार्ट व किराणा',
      upiId: 'shreeganesh@upi',
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(res.data.success === true, 'Expected success: true');
    assert(res.data.reminderPreview.includes('₹1,850'), 'Expected balance in reminder');
    assert(res.data.reminderPreview.includes('upi://pay'), 'Expected payment link in reminder');
  });

  await runTest('WhatsApp: webhook challenge verification works', 'WHATSAPP', async () => {
    const res = await makeRequest(
      'GET',
      '/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=dukanai_verify_token&hub.challenge=test_challenge_1234'
    );
    assert(res.status === 200, `Expected 200 for webhook challenge, got ${res.status}`);
    assert(String(res.data) === 'test_challenge_1234', 'Expected challenge string back');
  });

  // 6. AI Features (Chat, Voice Intent, Multimodal Invoice OCR)
  await runTest('AI Chat: answers shop sales inquiry with ground truth context', 'AI', async () => {
    const res = await makeRequest('POST', '/api/ai/chat', {
      message: 'आजची एकूण विक्री किती झाली आहे?',
      language: 'mr',
      shopContext: {
        todaySales: 18450,
        todayProfit: 3200,
        cashSalesToday: 11000,
        upiSalesToday: 6450,
        creditSalesToday: 1000,
      },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(Boolean(res.data.reply), 'Expected reply from AI endpoint');
    assert(res.data.reply.includes('18,450') || res.data.reply.includes('18450'), 'Ground truth sales included');
  });

  await runTest('Voice Intent: extracts payment recording intent', 'AI', async () => {
    const res = await makeRequest('POST', '/api/ai/voice-intent', {
      transcript: 'रमेशने 500 रुपये जमा केले',
      language: 'mr',
      shopContext: {
        customers: [{ id: 'cust_01', name: 'रमेश पाटील' }],
      },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(
      res.data.intent === 'RECORD_CUSTOMER_PAYMENT',
      `Expected RECORD_CUSTOMER_PAYMENT, got ${res.data.intent}`
    );
    assert(res.data.amount === 500, 'Expected amount 500');
    assert(res.data.requiresConfirmation === true, 'Requires confirmation');
  });

  await runTest('Invoice OCR: extracts structured line items from bill', 'AI', async () => {
    const res = await makeRequest('POST', '/api/documents/invoice-extract', {
      imageBase64: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD...',
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(Array.isArray(res.data.items), 'Expected items array');
    assert(res.data.items.length > 0, 'Expected line items in invoice');
    assert(typeof res.data.grandTotal === 'number', 'Expected grand total');
  });

  // 7. Data Synchronization & Persistence
  await runTest('Data Sync: push shop state and retrieve snapshot', 'SYNC', async () => {
    const sampleState = {
      shopId: 'shop_demo_01',
      lastUpdated: new Date().toISOString(),
      productsCount: 42,
    };
    const pushRes = await makeRequest('POST', '/api/sync/push', {
      shopState: sampleState,
    });
    assert(pushRes.status === 200, `Expected 200 on sync push, got ${pushRes.status}`);

    const getRes = await makeRequest('GET', '/api/sync/state');
    assert(getRes.status === 200, `Expected 200 on sync state, got ${getRes.status}`);
    assert(getRes.data.shopState?.productsCount === 42, 'Expected synced productsCount');
  });

  await runTest('Inventory: movements apply once and reject overselling', 'INVENTORY', async () => {
    const shopId = `inventory-test-${Date.now()}`;
    const productId = 'inventory-product';
    const idempotencyKey = `${shopId}:SALE:invoice-1:${productId}`;
    const movement = {
      id: `sm_${idempotencyKey}`,
      idempotencyKey,
      shopId,
      productId,
      productName: 'Inventory test item',
      type: 'SALE',
      quantityChange: -3,
      previousStock: 5,
      newStock: 2,
      date: new Date().toISOString(),
      referenceId: 'invoice-1',
    };
    const product = { id: productId, name: 'Inventory test item', minStock: 1, soldStock: 0 };
    const first = await makeRequest('POST', '/api/inventory/movements', { movement, product });
    assert(first.status === 200, `Expected 200, got ${first.status}`);
    assert(first.data.product.availableStock === 2, 'Expected available stock 2');
    assert(first.data.product.soldStock === 3, 'Expected sold stock 3');

    const retry = await makeRequest('POST', '/api/inventory/movements', { movement, product });
    assert(retry.status === 200 && retry.data.duplicate, 'Expected idempotent retry');
    assert(retry.data.product.availableStock === 2, 'Retry must not deduct stock again');

    const oversell = await makeRequest('POST', '/api/inventory/movements', {
      movement: {
        ...movement,
        id: 'sm_oversell',
        idempotencyKey: `${shopId}:SALE:invoice-2:${productId}`,
        referenceId: 'invoice-2',
        quantityChange: -3,
      },
      product,
    });
    assert(oversell.status === 409, `Expected 409 for oversell, got ${oversell.status}`);
  });

  console.log('\n====================================================');
  console.log('                 TEST RESULTS SUMMARY               ');
  console.log('====================================================');
  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log(`Total Tests Run: ${results.length}`);
  console.log(`Passed:         ${passed}`);
  console.log(`Failed:         ${failed}`);
  console.log(`Success Rate:   ${((passed / results.length) * 100).toFixed(1)}%`);

  if (failed > 0) {
    console.error('\nFailed tests:');
    results.filter((r) => !r.passed).forEach((r) => {
      console.error(`- ${r.category} > ${r.name}: ${r.message}`);
    });
    process.exit(1);
  } else {
    console.log('\n✨ ALL TESTS PASSED SUCCESSFULLY! ✨');
  }
}

main().catch((err) => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});
