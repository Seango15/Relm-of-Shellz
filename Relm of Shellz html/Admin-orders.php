<?php
require 'includes/db_connect.php';

$stmt = $pdo->query("SELECT * FROM orders ORDER BY created_at DESC");
$orders = $stmt->fetchAll(PDO::FETCH_ASSOC);
?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Orders | Admin</title>
<style>
body { font-family: Arial; margin: 40px; }
table { border-collapse: collapse; width: 100%; }
th, td { padding: 8px 12px; border: 1px solid #ccc; }
th { background: #333; color: #fff; }
</style>
</head>
<body>
<h1>PayPal Orders</h1>
<table>
<tr><th>ID</th><th>Buyer</th><th>Email</th><th>Amount</th><th>Status</th><th>Date</th></tr>
<?php foreach ($orders as $o): ?>
<tr>
<td><?= htmlspecialchars($o['paypal_order_id']) ?></td>
<td><?= htmlspecialchars($o['payer_name']) ?></td>
<td><?= htmlspecialchars($o['payer_email']) ?></td>
<td>$<?= htmlspecialchars($o['amount']) ?> <?= htmlspecialchars($o['currency']) ?></td>
<td><?= htmlspecialchars($o['status']) ?></td>
<td><?= htmlspecialchars($o['created_at']) ?></td>
</tr>
<?php endforeach; ?>
</table>
</body>
</html>
