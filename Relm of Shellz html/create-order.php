<?php
// create-order.php — Secure version with product validation
header('Content-Type: application/json; charset=utf-8');
require 'config.php';

/*----------------------------------------------------------
   1. Define your server-side product catalog
   (In a real store, you’d fetch this from a DB)
----------------------------------------------------------*/
$PRODUCTS = [
    'art1' => ['name' => 'Artwork Title 1', 'price' => 500.00],
    'art2' => ['name' => 'Artwork Title 2', 'price' => 750.00],
    'art3' => ['name' => 'Artwork Title 3', 'price' => 600.00],
    'pipe1' => ['name' => 'Mini Pipe - Compact', 'price' => 25.00],
    'bong1' => ['name' => 'Bong - Elegant Glass', 'price' => 75.00],
    'hookah1' => ['name' => 'Hookah - Deluxe', 'price' => 120.00]
];

/*----------------------------------------------------------
   2. Get the cart data from client
----------------------------------------------------------*/
$input = json_decode(file_get_contents('php://input'), true);
if (!$input || !isset($input['items']) || !is_array($input['items'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid request']);
    exit;
}

$items = $input['items'];
$purchase_items = [];
$total = 0.00;

/*----------------------------------------------------------
   3. Validate each product & compute total
----------------------------------------------------------*/
foreach ($items as $it) {
    $id = $it['id'] ?? $it['key'] ?? null;
    $qty = isset($it['quantity']) ? intval($it['quantity']) : 1;

    if (!$id || !isset($PRODUCTS[$id])) {
        http_response_code(400);
        echo json_encode(['error' => "Invalid product: $id"]);
        exit;
    }

    $product = $PRODUCTS[$id];
    $price = $product['price'];
    $name = $product['name'];
    $line_total = $price * $qty;
    $total += $line_total;

    $purchase_items[] = [
        'name' => $name,
        'unit_amount' => [
            'currency_code' => 'USD',
            'value' => number_format($price, 2, '.', '')
        ],
        'quantity' => (string)$qty
    ];
}

/*----------------------------------------------------------
   4. Create PayPal order
----------------------------------------------------------*/
$payload = [
    'intent' => 'CAPTURE',
    'purchase_units' => [[
        'amount' => [
            'currency_code' => 'USD',
            'value' => number_format($total, 2, '.', ''),
            'breakdown' => [
                'item_total' => [
                    'currency_code' => 'USD',
                    'value' => number_format($total, 2, '.', '')
                ]
            ]
        ],
        'items' => $purchase_items
    ]]
];

$accessToken = get_paypal_access_token();
if (!$accessToken) {
    http_response_code(500);
    echo json_encode(['error' => 'Unable to get PayPal access token']);
    exit;
}

$apiBase = PAYPAL_SANDBOX
    ? 'https://api-m.sandbox.paypal.com'
    : 'https://api-m.paypal.com';

$ch = curl_init("$apiBase/v2/checkout/orders");
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => [
        'Content-Type: application/json',
        "Authorization: Bearer $accessToken"
    ],
    CURLOPT_POSTFIELDS => json_encode($payload)
]);

$response = curl_exec($ch);
$code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

/*----------------------------------------------------------
   5. Return response to frontend
----------------------------------------------------------*/
if ($code >= 200 && $code < 300) {
    echo $response;
} else {
    http_response_code(500);
    echo json_encode([
        'error' => 'PayPal order creation failed',
        'http_code' => $code,
        'details' => $response
    ]);
}
