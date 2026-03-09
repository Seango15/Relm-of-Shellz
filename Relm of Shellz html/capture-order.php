<?php
// capture-order.php — Securely captures and logs completed PayPal orders
header('Content-Type: application/json; charset=utf-8');
require 'config.php';

$input = json_decode(file_get_contents('php://input'), true);
$orderId = $input['orderID'] ?? null;

if (!$orderId) {
    http_response_code(400);
    echo json_encode(['error' => 'Missing order ID']);
    exit;
}

$accessToken = get_paypal_access_token();
if (!$accessToken) {
    http_response_code(500);
    echo json_encode(['error' => 'Unable to get PayPal access token']);
    exit;
}

$apiBase = PAYPAL_SANDBOX
    ? 'https://api-m.sandbox.paypal.com'
    : 'https://api-m.paypal.com';

// 1️⃣ Capture payment
$ch = curl_init("$apiBase/v2/checkout/orders/$orderId/capture");
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => [
        "Content-Type: application/json",
        "Authorization: Bearer $accessToken"
    ]
]);
$response = curl_exec($ch);
$code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

$data = json_decode($response, true);

if ($code >= 200 && $code < 300 && isset($data['id'])) {
    // 2️⃣ Log the order
    $logDir = __DIR__ . '/orders';
    if (!file_exists($logDir)) mkdir($logDir, 0755, true);

    $logFile = "$logDir/logs.json";
    $existing = [];
    if (file_exists($logFile)) {
        $existing = json_decode(file_get_contents($logFile), true) ?: [];
    }

    $entry = [
        'paypal_order_id' => $data['id'],
        'status' => $data['status'],
        'payer' => $data['payer'] ?? [],
        'purchase_units' => $data['purchase_units'] ?? [],
        'captured_at' => date('Y-m-d H:i:s')
    ];

    $existing[] = $entry;
    file_put_contents($logFile, json_encode($existing, JSON_PRETTY_PRINT));

    echo json_encode(['success' => true, 'order' => $entry]);
} else {
    http_response_code(500);
    echo json_encode([
        'error' => 'Capture failed',
        'http_code' => $code,
        'details' => $response
    ]);
}
